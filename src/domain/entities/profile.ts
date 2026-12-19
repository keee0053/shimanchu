import type { AvatarConfig } from './avatar';
import type { IslandType, PresenceSource } from './island';

export const BIRTH_DATE_VISIBILITIES = ['full', 'age', 'hidden'] as const;
export type BirthDateVisibility = (typeof BIRTH_DATE_VISIBILITIES)[number];

export const GENDERS = ['male', 'female', 'other', 'unspecified'] as const;
export type Gender = (typeof GENDERS)[number];

// 表示名・公開 ID・生年月日のルールはアカウント登録と同じ（REGISTRATION_RULES）
export const PROFILE_RULES = {
  BIO_MAX_LENGTH: 100,
} as const;

export type Profile = {
  id: string;
  publicId: string;
  displayName: string;
  bio: string | null;
  birthDate: string | null;
  birthDateVisibility: BirthDateVisibility;
  gender: Gender;
  discoverable: boolean;
  deletionRequestedAt: string | null;
  /** プロフィール画像の Storage のパス。設定していなければ null（#231） */
  imagePath: string | null;
};

export type UpdateProfileInput = {
  publicId: string;
  displayName: string;
  bio: string | null;
  birthDate: string;
  birthDateVisibility: BirthDateVisibility;
  gender: Gender;
  discoverable: boolean;
};

/** 自分・他人共通のプロフィール表示用データ（#23） */
export type UserProfileView = {
  id: string;
  publicId: string;
  displayName: string;
  bio: string | null;
  avatarConfig: AvatarConfig;
  imagePath: string | null;
  birthDate: string | null;
  age: number | null;
  birthDateVisibility: BirthDateVisibility;
  gender: Gender;
  /** 島を見せてもらえていない相手、または未保存のときは null（画面では漂流として見せる #63） */
  presence: {
    islandType: IslandType;
    updatedAt: string;
    source: PresenceSource;
  } | null;
};
