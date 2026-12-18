import type { PostgrestError } from '@supabase/supabase-js';

import type {
  FoundUser,
  FriendRequestFailure,
  FriendRequestResult,
  ReceivedFriendRequest,
  SentFriendRequest,
} from '@/domain/entities/friend';
import type { FriendPerson, FriendRepository } from '@/domain/repositories/friend-repository';
import { normalizeAvatarConfig } from '@/domain/services/avatar';

import { supabase } from './client';
import { findCurrentUserId } from './current-user';

// 友達申請・友達の DB 関数（supabase/migrations/*_create_friend_requests.sql・*_create_friendships.sql）が
// raise exception で返すメッセージ
const FAILURE_BY_MESSAGE: Record<string, FriendRequestFailure> = {
  'cannot send a friend request to yourself': 'yourself',
  'user not found': 'user_not_found',
  'already friends': 'already_friends',
  'friend request not found': 'request_not_found',
  'friendship not found': 'friendship_not_found',
};

/** DB 関数のエラーのうち、相手や申請の状態によるものは結果として返し、それ以外（通信エラーなど）は throw する */
function toResult(error: PostgrestError | null): FriendRequestResult {
  if (!error) return { ok: true };
  const reason = FAILURE_BY_MESSAGE[error.message];
  if (reason) return { ok: false, reason };
  throw error;
}

export const supabaseFriendRepository: FriendRepository = {
  async findMine(): Promise<FriendPerson[]> {
    const userId = await findCurrentUserId();
    if (!userId) return [];

    // friendships は自分が user_id の行だけ読める。友達のプロフィールも RLS で読める
    const { data, error } = await supabase
      .from('friendships')
      .select(
        'created_at, friend:profiles!friendships_friend_id_fkey!inner(id, public_id, display_name, avatar_config, image_path)',
      )
      .eq('user_id', userId);
    if (error) throw error;

    return data.map(({ created_at, friend }) => ({
      userId: friend.id,
      publicId: friend.public_id,
      displayName: friend.display_name,
      avatarConfig: normalizeAvatarConfig(friend.avatar_config),
      imagePath: friend.image_path,
      friendedAt: created_at,
    }));
  },

  async findByPublicId(publicId: string): Promise<FoundUser | null> {
    // 退会を申請中の人は返らない
    const { data, error } = await supabase
      .rpc('find_profile_by_public_id', { p_public_id: publicId })
      .maybeSingle();
    if (error) throw error;
    if (!data) return null;
    return {
      userId: data.id,
      publicId: data.public_id,
      displayName: data.display_name,
      avatarConfig: normalizeAvatarConfig(data.avatar_config),
    };
  },

  async findReceivedRequests(): Promise<ReceivedFriendRequest[]> {
    const userId = await findCurrentUserId();
    if (!userId) return [];

    // 自分が受け取った申請と、申請中の相手のプロフィールは RLS で読める
    const { data, error } = await supabase
      .from('friend_requests')
      .select(
        'id, created_at, requester:profiles!friend_requests_requester_id_fkey!inner(id, public_id, display_name, avatar_config)',
      )
      .eq('recipient_id', userId)
      .eq('status', 'pending')
      .order('created_at', { ascending: false });
    if (error) throw error;

    return data.map((request) => ({
      id: request.id,
      requesterId: request.requester.id,
      publicId: request.requester.public_id,
      displayName: request.requester.display_name,
      avatarConfig: normalizeAvatarConfig(request.requester.avatar_config),
      requestedAt: request.created_at,
    }));
  },

  async findSentRequests(): Promise<SentFriendRequest[]> {
    // 送った人は friend_requests を直接読めない（拒否されたことが分かってしまうため）。関数で受け取る
    const { data, error } = await supabase.rpc('my_sent_friend_requests');
    if (error) throw error;

    return data.map((request) => ({
      id: request.id,
      recipientId: request.recipient_id,
      publicId: request.public_id,
      displayName: request.display_name,
      avatarConfig: normalizeAvatarConfig(request.avatar_config),
      requestedAt: request.created_at,
    }));
  },

  async sendRequest(recipientId: string) {
    const { data, error } = await supabase.rpc('send_friend_request', {
      p_recipient_id: recipientId,
    });
    const result = toResult(error);
    if (!result.ok) return result;
    // 相手からも申請が届いていたら、その場で友達になって 'accepted' が返る
    return { ok: true, status: data === 'accepted' ? 'accepted' : 'pending' };
  },

  async acceptRequest(requestId: string) {
    const { error } = await supabase.rpc('accept_friend_request', { p_request_id: requestId });
    return toResult(error);
  },

  async rejectRequest(requestId: string) {
    const { error } = await supabase.rpc('reject_friend_request', { p_request_id: requestId });
    return toResult(error);
  },

  async cancelRequest(requestId: string) {
    const { error } = await supabase.rpc('cancel_friend_request', { p_request_id: requestId });
    return toResult(error);
  },

  async remove(friendId: string, createdAt: string) {
    const { error } = await supabase.rpc('remove_friend', {
      p_friend_id: friendId,
      p_created_at: createdAt,
    });
    return toResult(error);
  },
};
