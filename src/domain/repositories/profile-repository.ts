import type { Profile, UpdateProfileInput } from '../entities/profile';

/** 保存の結果。公開 ID は保存するときに、ほかの人に使われていることがある */
export type SaveProfileResult = { ok: true } | { ok: false; reason: 'public_id_taken' };

// ログイン中のユーザー自身のプロフィール
export type ProfileRepository = {
  /** 自分のプロフィール。まだ作っていなければ null */
  findMine(): Promise<Profile | null>;
  saveMine(input: UpdateProfileInput): Promise<SaveProfileResult>;
};
