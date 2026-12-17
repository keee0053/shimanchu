import type { InviteePerson } from '../entities/group-invitation';

export type FriendPerson = InviteePerson & {
  publicId: string;
  imagePath: string | null;
};

export type FriendRepository = {
  /** ログイン中のユーザーの友達 */
  findMine(): Promise<FriendPerson[]>;
};
