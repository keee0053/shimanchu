import type { Profile, UpdateProfileInput, UserProfileView } from '../entities/profile';

/** 保存の結果。公開 ID は保存するときに、ほかの人に使われていることがある */
export type SaveProfileResult = { ok: true } | { ok: false; reason: 'public_id_taken' };

// プロフィール（自分・他人共通の表示と自分の更新）
export type ProfileRepository = {
  /** 自分のプロフィール。まだ作っていなければ null */
  findMine(): Promise<Profile | null>;
  saveMine(input: UpdateProfileInput): Promise<SaveProfileResult>;
  /** 指定ユーザーの表示用プロフィール。読めない・存在しないときは null */
  findByUserId(userId: string): Promise<UserProfileView | null>;
};
