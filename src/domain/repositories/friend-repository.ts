import type {
  FoundUser,
  FriendRequestResult,
  ReceivedFriendRequest,
  SendFriendRequestResult,
  SentFriendRequest,
} from '../entities/friend';
import type { InviteePerson } from '../entities/group-invitation';

export type FriendPerson = InviteePerson & {
  publicId: string;
  imagePath: string | null;
  /** 友達関係ができた日時（削除時に確認時点と同じ関係か確かめるために使う） */
  friendedAt: string;
};

export type FriendRepository = {
  /** ログイン中のユーザーの友達 */
  findMine(): Promise<FriendPerson[]>;
  /** 公開 ID で人を探す。見つからない（いない・退会を申請中）ときは null */
  findByPublicId(publicId: string): Promise<FoundUser | null>;
  /** 自分に届いている友達申請（申請中のもの。新しい順） */
  findReceivedRequests(): Promise<ReceivedFriendRequest[]>;
  /** 自分が送った友達申請（新しい順。拒否されたものも申請中として含む） */
  findSentRequests(): Promise<SentFriendRequest[]>;
  /** 友達申請を送る。相手からも届いていれば、その場で友達になる */
  sendRequest(recipientId: string): Promise<SendFriendRequestResult>;
  /** 届いた申請を承認して友達になる */
  acceptRequest(requestId: string): Promise<FriendRequestResult>;
  /** 届いた申請を拒否する（送った人には伝わらない） */
  rejectRequest(requestId: string): Promise<FriendRequestResult>;
  /** 送った申請を取り消す */
  cancelRequest(requestId: string): Promise<FriendRequestResult>;
  /** 友達をやめる（お互いの友達一覧から消える）。createdAt と一致する友達関係だけ消す */
  remove(friendId: string, createdAt: string): Promise<FriendRequestResult>;
};
