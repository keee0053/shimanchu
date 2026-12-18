import type { AvatarConfig } from './avatar';

// 友達・友達申請（#151）
// 申請・承認・拒否・取り消し・友達の削除は DB の関数で行う（supabase/migrations/*_create_friend_requests.sql）

/** 公開 ID で見つけた人 */
export type FoundUser = {
  userId: string;
  publicId: string;
  displayName: string;
  avatarConfig: AvatarConfig;
};

/** 自分に届いている友達申請（申請中のものだけ） */
export type ReceivedFriendRequest = {
  id: string;
  requesterId: string;
  publicId: string;
  displayName: string;
  avatarConfig: AvatarConfig;
  requestedAt: string;
};

/**
 * 自分が送った友達申請。拒否されたものも「申請中」として含む
 * （拒否されたことは送った人に伝えない仕様のため、DB の my_sent_friend_requests が区別せずに返す）
 */
export type SentFriendRequest = {
  id: string;
  recipientId: string;
  publicId: string;
  displayName: string;
  avatarConfig: AvatarConfig;
  requestedAt: string;
};

/**
 * 友達申請・友達の削除ができなかった理由
 * - yourself: 自分に申請しようとした
 * - user_not_found: 相手がいない（退会した など）
 * - already_friends: もう友達
 * - request_not_found: 申請がもうない（取り消された・答え済み）
 * - friendship_not_found: もう友達ではない、または確認時と別の友達関係に変わっている
 */
export type FriendRequestFailure =
  'yourself' | 'user_not_found' | 'already_friends' | 'request_not_found' | 'friendship_not_found';

export type FriendRequestResult = { ok: true } | { ok: false; reason: FriendRequestFailure };

/**
 * 友達申請を送った結果。
 * 相手からも申請が届いていたときは、その場で友達になる（accepted）
 */
export type SendFriendRequestResult =
  { ok: true; status: 'pending' | 'accepted' } | { ok: false; reason: FriendRequestFailure };

/**
 * 見つけた人と自分の関係
 * - self: 自分
 * - friend: もう友達
 * - received: 相手から申請が届いている
 * - sent: 自分が申請している
 * - none: まだ何もない
 */
export type FriendRelation = 'self' | 'friend' | 'received' | 'sent' | 'none';
