import type { PostgrestError } from '@supabase/supabase-js';

import type {
  GroupJoinRequest,
  GroupJoinRequestFailure,
  GroupJoinRequestResult,
  JoinByCodeResult,
  MyGroupJoinRequest,
  RegenerateInviteCodeResult,
} from '@/domain/entities/group-join-request';
import type { GroupJoinRequestRepository } from '@/domain/repositories/group-join-request-repository';
import { normalizeAvatarConfig } from '@/domain/services/avatar';

import { supabase } from './client';

// 招待コードの DB 関数（supabase/migrations/*_add_group_invite_codes.sql）が raise exception で返すメッセージ
const FAILURE_BY_MESSAGE: Record<string, GroupJoinRequestFailure> = {
  'join request not found': 'join_request_not_found',
  'not a member of the group': 'not_group_member',
  'account deletion requested': 'account_deletion_requested',
};

/** DB 関数のエラーのうち、申請やグループの状態によるものは結果として返し、それ以外（通信エラーなど）は throw する */
function toResult(error: PostgrestError | null): GroupJoinRequestResult {
  if (!error) return { ok: true };
  const reason = FAILURE_BY_MESSAGE[error.message];
  if (reason) return { ok: false, reason };
  throw error;
}

export const supabaseGroupJoinRequestRepository: GroupJoinRequestRepository = {
  async findInviteCode(groupId: string): Promise<string> {
    const { data, error } = await supabase.rpc('get_group_invite_code', { p_group_id: groupId });
    if (error) throw error;
    return data;
  },

  async regenerateInviteCode(groupId: string): Promise<RegenerateInviteCodeResult> {
    const { data, error } = await supabase.rpc('regenerate_group_invite_code', {
      p_group_id: groupId,
    });
    if (error) {
      const reason = FAILURE_BY_MESSAGE[error.message];
      if (reason && reason !== 'join_request_not_found') return { ok: false, reason };
      throw error;
    }
    return { ok: true, code: data };
  },

  async findPendingForGroup(groupId: string): Promise<GroupJoinRequest[]> {
    const { data, error } = await supabase.rpc('group_pending_join_requests', {
      p_group_id: groupId,
    });
    // 抜けた・外されたグループには、扱える申請がない。エラーにすると読み直しを繰り返すので空にする
    if (error?.message === 'not a member of the group') return [];
    if (error) throw error;

    return data.map((row) => ({
      id: row.id,
      requesterId: row.requester_id,
      publicId: row.public_id,
      displayName: row.display_name,
      avatarConfig: normalizeAvatarConfig(row.avatar_config),
      requestedAt: row.created_at,
    }));
  },

  async findMine(): Promise<MyGroupJoinRequest[]> {
    const { data, error } = await supabase.rpc('my_group_join_requests');
    if (error) throw error;

    return data.map((row) => ({
      id: row.id,
      groupId: row.group_id,
      groupName: row.group_name,
      requestedAt: row.created_at,
    }));
  },

  async requestByCode(code: string): Promise<JoinByCodeResult> {
    const { data, error } = await supabase
      .rpc('request_to_join_group_by_code', { p_code: code })
      .single();
    if (error?.message === 'account deletion requested') {
      return { status: 'account_deletion_requested' };
    }
    if (error) throw error;

    // コードが違うとき・回数の上限のときは、グループの名前は null で返る
    const groupName = data.group_name ?? '';
    switch (data.status) {
      case 'requested':
        return { status: 'requested', groupName };
      case 'already_member':
        return { status: 'already_member', groupName };
      case 'already_requested':
        return { status: 'already_requested', groupName };
      case 'rate_limited':
        return { status: 'rate_limited' };
      case 'invalid_code':
        return { status: 'invalid_code' };
      default:
        throw new Error(`unknown join request status: ${data.status}`);
    }
  },

  async cancel(requestId: string) {
    const { error } = await supabase.rpc('cancel_group_join_request', {
      p_request_id: requestId,
    });
    return toResult(error);
  },

  async approve(requestId: string) {
    const { error } = await supabase.rpc('approve_group_join_request', {
      p_request_id: requestId,
    });
    return toResult(error);
  },

  async reject(requestId: string) {
    const { error } = await supabase.rpc('reject_group_join_request', {
      p_request_id: requestId,
    });
    return toResult(error);
  },
};
