import type {
  FriendPresenceSetting,
  GroupMemberIdentity,
  PresenceSettings,
} from '@/domain/entities/presence-settings';
import type { PresenceSettingsRepository } from '@/domain/repositories/presence-settings-repository';
import { normalizeAvatarConfig } from '@/domain/services/avatar';
import { buildNonFriendPresenceMembers } from '@/domain/services/presence-settings';

import { supabase } from './client';
import { findCurrentUserId } from './current-user';

async function assertCurrentUser(userId: string): Promise<void> {
  if ((await findCurrentUserId()) !== userId) {
    throw new Error('ログイン状態が変わったため保存できませんでした。');
  }
}

export const supabasePresenceSettingsRepository: PresenceSettingsRepository = {
  async findSettings(): Promise<PresenceSettings> {
    const userId = await findCurrentUserId();
    if (!userId) {
      return { friends: [], shareWithNonFriends: null, nonFriendMembers: [] };
    }

    const [friendsResult, settingResult, overridesResult, myGroupsResult] = await Promise.all([
      supabase
        .from('friendships')
        .select(
          'friend_id, share_presence, friend:profiles!friendships_friend_id_fkey!inner(display_name, avatar_config)',
        )
        .eq('user_id', userId),
      supabase
        .from('group_presence_settings')
        .select('share_with_non_friends')
        .eq('user_id', userId)
        .maybeSingle(),
      supabase
        .from('group_presence_overrides')
        .select('target_user_id, visible')
        .eq('user_id', userId),
      supabase.from('group_members').select('group_id').eq('user_id', userId),
    ]);

    if (friendsResult.error) throw friendsResult.error;
    if (settingResult.error) throw settingResult.error;
    if (overridesResult.error) throw overridesResult.error;
    if (myGroupsResult.error) throw myGroupsResult.error;

    const friends: FriendPresenceSetting[] = friendsResult.data
      .map((row) => ({
        userId: row.friend_id,
        displayName: row.friend.display_name,
        avatarConfig: normalizeAvatarConfig(row.friend.avatar_config),
        sharePresence: row.share_presence,
      }))
      .sort(
        (a, b) =>
          a.displayName.localeCompare(b.displayName, 'ja') || a.userId.localeCompare(b.userId),
      );

    const myGroupIds = myGroupsResult.data.map((row) => row.group_id);
    let groupMembers: GroupMemberIdentity[] = [];
    if (myGroupIds.length > 0) {
      const membersResult = await supabase
        .from('group_members')
        .select(
          'user_id, profile:profiles!group_members_user_id_fkey!inner(display_name, avatar_config)',
        )
        .in('group_id', myGroupIds);
      if (membersResult.error) throw membersResult.error;

      groupMembers = membersResult.data.map((row) => ({
        userId: row.user_id,
        displayName: row.profile.display_name,
        avatarConfig: normalizeAvatarConfig(row.profile.avatar_config),
      }));
    }

    const overrides: Record<string, boolean | null> = {};
    for (const row of overridesResult.data) {
      overrides[row.target_user_id] = row.visible;
    }

    return {
      friends,
      shareWithNonFriends: settingResult.data?.share_with_non_friends ?? null,
      nonFriendMembers: buildNonFriendPresenceMembers({
        myUserId: userId,
        groupMembers,
        friendIds: friends.map((friend) => friend.userId),
        overrides,
      }),
    };
  },

  async updateFriendSharePresence(
    userId: string,
    friendId: string,
    sharePresence: boolean,
  ): Promise<void> {
    await assertCurrentUser(userId);

    const { error } = await supabase
      .from('friendships')
      .update({ share_presence: sharePresence })
      .eq('user_id', userId)
      .eq('friend_id', friendId);

    if (error) throw error;
  },

  async updateShareWithNonFriends(userId: string, shareWithNonFriends: boolean): Promise<void> {
    await assertCurrentUser(userId);

    const { error } = await supabase
      .from('group_presence_settings')
      .upsert(
        {
          user_id: userId,
          share_with_non_friends: shareWithNonFriends,
        },
        { onConflict: 'user_id' },
      );

    if (error) throw error;
  },

  async updateNonFriendOverride(
    userId: string,
    targetUserId: string,
    visible: boolean | null,
  ): Promise<void> {
    await assertCurrentUser(userId);

    // 削除ポリシーがないため、全体の設定に戻すときも visible = null で upsert する（#67）
    const { error } = await supabase
      .from('group_presence_overrides')
      .upsert(
        {
          user_id: userId,
          target_user_id: targetUserId,
          visible,
        },
        { onConflict: 'user_id,target_user_id' },
      );

    if (error) throw error;
  },
};
