import type { PostgrestError } from '@supabase/supabase-js';

import type {
  FriendOfFriendCandidate,
  GroupInvitationFailure,
  GroupInvitationResult,
  InviteePerson,
  PendingGroupInvitation,
  ReceivedGroupInvitation,
} from '@/domain/entities/group-invitation';
import type { GroupInvitationRepository } from '@/domain/repositories/group-invitation-repository';
import { normalizeAvatarConfig } from '@/domain/services/avatar';

import { supabase } from './client';
import { findCurrentUserId } from './current-user';

const UNIQUE_VIOLATION = '23505';

// 招待の DB 関数（supabase/migrations/*_create_group_invitations.sql）が raise exception で返すメッセージ
const FAILURE_BY_MESSAGE: Record<string, GroupInvitationFailure> = {
  'already a member': 'already_member',
  'cannot invite this user': 'cannot_invite',
  'invitation not found': 'invitation_not_found',
  'not a member of the group': 'not_group_member',
};

/** DB 関数のエラーのうち、相手や招待の状態によるものは結果として返し、それ以外（通信エラーなど）は throw する */
function toResult(error: PostgrestError | null): GroupInvitationResult {
  if (!error) return { ok: true };
  const reason = FAILURE_BY_MESSAGE[error.message];
  if (reason) return { ok: false, reason };
  throw error;
}

export const supabaseGroupInvitationRepository: GroupInvitationRepository = {
  async findReceived(): Promise<ReceivedGroupInvitation[]> {
    const userId = await findCurrentUserId();
    if (!userId) return [];

    // 招待されているグループの名前と、招待した人のプロフィールは、pending の間だけ RLS で読める
    const { data, error } = await supabase
      .from('group_invitations')
      .select(
        'id, group_id, created_at, group:groups!inner(name), inviter:profiles!group_invitations_inviter_id_fkey(display_name)',
      )
      .eq('invitee_id', userId)
      .eq('status', 'pending')
      .order('created_at', { ascending: false });
    if (error) throw error;

    return data.map((row) => ({
      id: row.id,
      groupId: row.group_id,
      groupName: row.group.name,
      // 招待した人が退会の途中などで読めないときは、名前を出さない
      inviterName: row.inviter?.display_name ?? '',
      invitedAt: row.created_at,
    }));
  },

  async findPending(groupId: string): Promise<PendingGroupInvitation[]> {
    const { data, error } = await supabase
      .from('group_invitations')
      // 招待した相手のプロフィールは、pending の間だけメンバーが RLS で読める（has_pending_group_invitation_with）。
      // 相手が候補から外れても（discoverable をオフにしたなど）、送っている招待は名前つきで出して取り消せるようにする
      .select(
        'id, invitee_id, inviter_id, created_at, invitee:profiles!group_invitations_invitee_id_fkey(display_name)',
      )
      .eq('group_id', groupId)
      .eq('status', 'pending')
      .order('created_at', { ascending: false });
    if (error) throw error;

    return data.map((row) => ({
      id: row.id,
      inviteeId: row.invitee_id,
      inviteeName: row.invitee?.display_name ?? '',
      inviterId: row.inviter_id,
      invitedAt: row.created_at,
    }));
  },

  async findFriendOfFriendCandidates(groupId: string): Promise<FriendOfFriendCandidate[]> {
    const { data, error } = await supabase.rpc('group_fof_candidates', { p_group_id: groupId });
    if (error) throw error;

    return data.map((row) => ({
      userId: row.user_id,
      displayName: row.display_name,
      avatarConfig: normalizeAvatarConfig(row.avatar_config),
      mutualFriendIds: row.mutual_friend_ids,
    }));
  },

  async findDismissedCandidates(groupId: string): Promise<InviteePerson[]> {
    const { data, error } = await supabase.rpc('group_dismissed_candidates', {
      p_group_id: groupId,
    });
    if (error) throw error;

    return data.map((row) => ({
      userId: row.user_id,
      displayName: row.display_name,
      avatarConfig: normalizeAvatarConfig(row.avatar_config),
    }));
  },

  async send(groupId: string, inviteeId: string): Promise<GroupInvitationResult> {
    const { error } = await supabase.rpc('send_group_invitation', {
      p_group_id: groupId,
      p_invitee_id: inviteeId,
    });
    return toResult(error);
  },

  async accept(invitationId: string): Promise<GroupInvitationResult> {
    const { error } = await supabase.rpc('accept_group_invitation', {
      p_invitation_id: invitationId,
    });
    return toResult(error);
  },

  async decline(invitationId: string): Promise<GroupInvitationResult> {
    const { error } = await supabase.rpc('decline_group_invitation', {
      p_invitation_id: invitationId,
    });
    return toResult(error);
  },

  async cancel(invitationId: string): Promise<GroupInvitationResult> {
    const { error } = await supabase.rpc('cancel_group_invitation', {
      p_invitation_id: invitationId,
    });
    return toResult(error);
  },

  async dismissCandidate(groupId: string, userId: string): Promise<void> {
    const { error } = await supabase
      .from('group_candidate_dismissals')
      .insert({ group_id: groupId, candidate_user_id: userId });
    // ほかのメンバーが先に非表示にしていたときは、非表示になっているのでそのままでよい
    if (error && error.code !== UNIQUE_VIOLATION) throw error;
  },

  async restoreCandidate(groupId: string, userId: string): Promise<void> {
    const { error } = await supabase
      .from('group_candidate_dismissals')
      .delete()
      .eq('group_id', groupId)
      .eq('candidate_user_id', userId);
    if (error) throw error;
  },
};
