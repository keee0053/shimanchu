import { ISLAND_TYPES, type IslandType } from '@/domain/entities/island';
import {
  BIRTH_DATE_VISIBILITIES,
  GENDERS,
  type BirthDateVisibility,
  type Gender,
  type Profile,
  type UpdateProfileInput,
  type UserProfileView,
} from '@/domain/entities/profile';
import type { ProfileRepository, SaveProfileResult } from '@/domain/repositories/profile-repository';
import { normalizeAvatarConfig } from '@/domain/services/avatar';

import { supabase } from './client';
import { toPresenceSource } from './presence-source';
import { requireCurrentUserId } from './current-user';

const UNIQUE_VIOLATION = '23505';
const PUBLIC_ID_UNIQUE_CONSTRAINT = 'profiles_public_id_key';

function parseBirthDateVisibility(value: string): BirthDateVisibility {
  if ((BIRTH_DATE_VISIBILITIES as readonly string[]).includes(value)) {
    return value as BirthDateVisibility;
  }
  return 'age';
}

function parseGender(value: string): Gender {
  if ((GENDERS as readonly string[]).includes(value)) {
    return value as Gender;
  }
  return 'unspecified';
}

function toIslandType(value: string): IslandType {
  return (ISLAND_TYPES as readonly string[]).includes(value) ? (value as IslandType) : 'drifting';
}

export const supabaseProfileRepository: ProfileRepository = {
  async findMine(): Promise<Profile | null> {
    const userId = await requireCurrentUserId('プロフィールを読み込む');
    // profiles.birth_date は列単位 SELECT が取り消されているため、profile_birthdays ビューから取得する
    const [profileRes, birthdayRes] = await Promise.all([
      supabase
        .from('profiles')
        .select(
          'id, public_id, display_name, bio, birth_date_visibility, gender, discoverable, deletion_requested_at, image_path',
        )
        .eq('id', userId)
        .maybeSingle(),
      supabase.from('profile_birthdays').select('birth_date').eq('id', userId).maybeSingle(),
    ]);

    if (profileRes.error) throw profileRes.error;
    if (birthdayRes.error) throw birthdayRes.error;
    if (!profileRes.data) return null;

    return {
      id: profileRes.data.id,
      publicId: profileRes.data.public_id,
      displayName: profileRes.data.display_name,
      bio: profileRes.data.bio,
      birthDate: birthdayRes.data?.birth_date ?? null,
      birthDateVisibility: parseBirthDateVisibility(profileRes.data.birth_date_visibility),
      gender: parseGender(profileRes.data.gender),
      discoverable: profileRes.data.discoverable,
      deletionRequestedAt: profileRes.data.deletion_requested_at,
      imagePath: profileRes.data.image_path,
    };
  },

  async saveMine(input: UpdateProfileInput): Promise<SaveProfileResult> {
    const userId = await requireCurrentUserId('プロフィールの保存');
    // updated_at は列単位 UPDATE が許可されていないため含めない（トリガーで自動更新される）
    const { error } = await supabase
      .from('profiles')
      .update({
        public_id: input.publicId,
        display_name: input.displayName,
        bio: input.bio,
        birth_date: input.birthDate,
        birth_date_visibility: input.birthDateVisibility,
        gender: input.gender,
        discoverable: input.discoverable,
      })
      .eq('id', userId)
      .select('id')
      .single();

    if (error?.code === UNIQUE_VIOLATION && error.message.includes(PUBLIC_ID_UNIQUE_CONSTRAINT)) {
      return { ok: false, reason: 'public_id_taken' };
    }
    if (error) throw error;

    return { ok: true };
  },

  async findByUserId(userId: string): Promise<UserProfileView | null> {
    const [profileRes, birthdayRes, presenceRes] = await Promise.all([
      supabase
        .from('profiles')
        .select(
          'id, public_id, display_name, bio, avatar_config, image_path, birth_date_visibility, gender',
        )
        .eq('id', userId)
        .maybeSingle(),
      supabase.from('profile_birthdays').select('birth_date, age').eq('id', userId).maybeSingle(),
      supabase
        .from('user_presence')
        .select('island_type, updated_at, source')
        .eq('user_id', userId)
        .maybeSingle(),
    ]);

    if (profileRes.error) throw profileRes.error;
    if (birthdayRes.error) throw birthdayRes.error;
    if (presenceRes.error) throw presenceRes.error;
    if (!profileRes.data) return null;

    return {
      id: profileRes.data.id,
      publicId: profileRes.data.public_id,
      displayName: profileRes.data.display_name,
      bio: profileRes.data.bio,
      avatarConfig: normalizeAvatarConfig(profileRes.data.avatar_config),
      imagePath: profileRes.data.image_path,
      birthDate: birthdayRes.data?.birth_date ?? null,
      age: birthdayRes.data?.age ?? null,
      birthDateVisibility: parseBirthDateVisibility(profileRes.data.birth_date_visibility),
      gender: parseGender(profileRes.data.gender),
      presence: presenceRes.data
        ? {
            islandType: toIslandType(presenceRes.data.island_type),
            updatedAt: presenceRes.data.updated_at,
            source: toPresenceSource(presenceRes.data.source),
          }
        : null,
    };
  },
};
