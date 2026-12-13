export const BIRTH_DATE_VISIBILITIES = ['full', 'age', 'hidden'] as const;
export type BirthDateVisibility = (typeof BIRTH_DATE_VISIBILITIES)[number];

export const GENDERS = ['male', 'female', 'other', 'unspecified'] as const;
export type Gender = (typeof GENDERS)[number];

export const EDITABLE_GENDERS = ['male', 'female', 'other'] as const;
export type EditableGender = (typeof EDITABLE_GENDERS)[number];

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
