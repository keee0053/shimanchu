import type { FriendRequestFailure } from '@/domain/entities/friend';

/** 友達申請・友達の削除ができなかったときに出すメッセージ */
export const FRIEND_REQUEST_FAILURE_MESSAGES: Record<FriendRequestFailure, string> = {
  yourself: '自分には友達申請を送れません。',
  user_not_found: 'この人は見つかりませんでした。退会した可能性があります。',
  already_friends: 'この人とはもう友達です。',
  request_not_found: 'この申請はもうありません。取り消されたか、すでに答えています。',
  friendship_not_found: 'すでに友達ではないか、状態が変わったため削除できませんでした。',
};

/** 通信エラーなどで操作できなかったときのメッセージ */
export const FRIEND_ERROR_MESSAGE =
  'できませんでした。通信状況を確認して、もう一度お試しください。';
