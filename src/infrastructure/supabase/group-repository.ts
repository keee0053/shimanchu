import {
  GROUP_MEMBER_ROLES,
  GROUP_RULES,
  type Group,
  type GroupMember,
  type GroupMemberRole,
  type IslandChangeEvent,
} from '@/domain/entities/group';
import { ISLAND_TYPES, type IslandType } from '@/domain/entities/island';
import type { GroupRepository } from '@/domain/repositories/group-repository';
import { normalizeAvatarConfig } from '@/domain/services/avatar';

import { supabase } from './client';
import { toPresenceSource } from './presence-source';
import { findCurrentUserId } from './current-user';

function toGroupMemberRole(value: string): GroupMemberRole {
  return (GROUP_MEMBER_ROLES as readonly string[]).includes(value)
    ? (value as GroupMemberRole)
    : 'member';
}

function toIslandType(value: string): IslandType {
  return (ISLAND_TYPES as readonly string[]).includes(value) ? (value as IslandType) : 'drifting';
}

export const supabaseGroupRepository: GroupRepository = {
  async findMine(): Promise<Group[]> {
    const userId = await findCurrentUserId();
    if (!userId) return [];

    // groups は招待されているだけのグループも読める（#60）ので、自分の group_members の行から取る。
    // group_members は同じグループのメンバーの行も読めるので、自分の行に絞る。
    // 一覧に顔を出すメンバーは、参加が古い順に先頭の数人だけ取る（プロフィールは同じグループの人なら読める）
    const { data, error } = await supabase
      .from('group_members')
      .select(
        'group:groups!inner(id, name, icon_path, member_count:group_members(count), members:group_members(user_id, joined_at, profile:profiles!group_members_user_id_fkey!inner(display_name, avatar_config, image_path)))',
      )
      .eq('user_id', userId)
      .order('joined_at', { ascending: false })
      .order('joined_at', { referencedTable: 'group.members', ascending: true })
      .limit(GROUP_RULES.MEMBER_PREVIEW_COUNT, { referencedTable: 'group.members' });
    if (error) throw error;

    return data.map(({ group }) => ({
      id: group.id,
      name: group.name,
      iconPath: group.icon_path,
      memberCount: group.member_count[0]?.count ?? 0,
      memberPreviews: group.members.map(({ user_id, profile }) => ({
        userId: user_id,
        displayName: profile.display_name,
        avatarConfig: normalizeAvatarConfig(profile.avatar_config),
        imagePath: profile.image_path,
      })),
    }));
  },

  async findMembers(groupId: string): Promise<GroupMember[]> {
    // メンバーのプロフィールは同じグループの人なら読める。今いる島（user_presence）は、
    // 見てよい相手（本人・島を見せてくれている人）の分だけ返り、それ以外は null になる（RLS）
    const { data, error } = await supabase
      .from('group_members')
      .select(
        'user_id, role, joined_at, profile:profiles!group_members_user_id_fkey!inner(display_name, avatar_config, presence:user_presence(island_type, updated_at, source))',
      )
      .eq('group_id', groupId)
      .order('joined_at', { ascending: true });
    if (error) throw error;

    return data.map(({ user_id, role, profile }) => ({
      userId: user_id,
      displayName: profile.display_name,
      // 一覧にない値が保存されていても画面が壊れないよう、その項目だけ初期値に戻す
      avatarConfig: normalizeAvatarConfig(profile.avatar_config),
      role: toGroupMemberRole(role),
      presence: profile.presence
        ? {
            islandType: toIslandType(profile.presence.island_type),
            updatedAt: profile.presence.updated_at,
            source: toPresenceSource(profile.presence.source),
          }
        : null,
    }));
  },

  async create(name: string): Promise<string> {
    // グループの作成と、作成者をオーナーとしてメンバーに加えるのを、DB 関数で1回で行う（#59）
    const { data, error } = await supabase.rpc('create_group', { p_name: name });
    if (error) throw error;
    return data;
  },

  async rename(groupId: string, name: string): Promise<void> {
    // オーナーでないときは RLS で更新されず、エラーにもならないので、更新した行が返ったかで確かめる
    const { data, error } = await supabase
      .from('groups')
      .update({ name })
      .eq('id', groupId)
      .select('id');
    if (error) throw error;
    if (data.length === 0) throw new Error('only the owner can rename the group');
  },

  async transferOwnership(groupId: string, newOwnerId: string): Promise<void> {
    const { error } = await supabase.rpc('transfer_group_ownership', {
      p_group_id: groupId,
      p_new_owner_id: newOwnerId,
    });
    if (error) throw error;
  },

  async removeMember(groupId: string, userId: string): Promise<void> {
    // 行が消えると、ほかのメンバーの島からも消える（#49）
    const { error } = await supabase.rpc('remove_group_member', {
      p_group_id: groupId,
      p_user_id: userId,
    });
    if (error) throw error;
  },

  async leave(groupId: string): Promise<void> {
    // オーナーの自動譲渡・最後の1人が抜けたときのグループの削除は DB のトリガーで行う（#59）
    const { error } = await supabase.rpc('leave_group', { p_group_id: groupId });
    if (error) throw error;
  },

  subscribeToIsland(groupId: string, onChange: (event: IslandChangeEvent) => void): () => void {
    let active = true;
    const handlePresencePayload = (newRow: Record<string, unknown>) => {
      if (!active) return;
      const userId = newRow.user_id;
      const islandType = newRow.island_type;
      const updatedAt = newRow.updated_at;
      if (
        typeof userId !== 'string' ||
        typeof islandType !== 'string' ||
        typeof updatedAt !== 'string'
      ) {
        return;
      }
      onChange({
        type: 'presence_updated',
        userId,
        islandType: toIslandType(islandType),
        updatedAt,
        source: toPresenceSource(newRow.source),
      });
    };

    const handleMemberChange = () => {
      if (!active) return;
      onChange({ type: 'member_changed', groupId });
    };

    const handleMemberDelete = (oldRow: Record<string, unknown>) => {
      if (!active) return;
      const oldGroupId = oldRow.group_id;
      const userId = oldRow.user_id;
      if (typeof oldGroupId !== 'string' || typeof userId !== 'string') {
        return;
      }
      if (oldGroupId !== groupId) {
        return;
      }
      onChange({ type: 'member_removed', groupId, userId });
    };

    // 島の画面を開いている間だけ 1 チャンネルで購読する（#33 / #48）。
    // DELETE イベントは Supabase Realtime の filter が効かないため、複合主キーの group_id を受信側で絞る
    const channel = supabase
      .channel(`group:${groupId}`)
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'user_presence' },
        (payload) => handlePresencePayload(payload.new),
      )
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'user_presence' },
        (payload) => handlePresencePayload(payload.new),
      )
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'group_members',
          filter: `group_id=eq.${groupId}`,
        },
        handleMemberChange,
      )
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'group_members',
          filter: `group_id=eq.${groupId}`,
        },
        handleMemberChange,
      )
      .on('postgres_changes', { event: 'DELETE', schema: 'public', table: 'group_members' }, (p) =>
        handleMemberDelete(p.old),
      )
      .subscribe((status) => {
        if (active && status === 'SUBSCRIBED') {
          onChange({ type: 'subscribed', groupId });
        }
      });

    return () => {
      active = false;
      void supabase.removeChannel(channel);
    };
  },
};
