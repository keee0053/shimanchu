import type { InviteePerson } from '../entities/group-invitation';

export type FriendRepository = {
  /** ログイン中のユーザーの友達 */
  findMine(): Promise<InviteePerson[]>;
};
