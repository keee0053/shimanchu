import type { Profile, UpdateProfileInput } from '../entities/profile';

// ログイン中のユーザー自身のプロフィール
export type ProfileRepository = {
  /** 自分のプロフィール。まだ作っていなければ null */
  findMine(): Promise<Profile | null>;
  saveMine(input: UpdateProfileInput): Promise<void>;
};
