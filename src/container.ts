// 依存の組み立て（Composition Root）
// infrastructure の実装を domain のインターフェースに当てはめ、presentation に渡す。
// 層をまたいで import してよいのはこのファイルだけ（eslint.config.js のルール参照）。

import { createCleanupOrphanedProfileImages } from '@/application/cleanup-orphaned-profile-images';
import { createRemoveGroupIcon } from '@/application/remove-group-icon';
import { createRemoveProfileImage } from '@/application/remove-profile-image';
import { createRemoveRegisteredPlace } from '@/application/remove-registered-place';
import { createSaveRegisteredPlace } from '@/application/save-registered-place';
import { createSyncGeofences } from '@/application/sync-geofences';
import { createUpdateMyLocation } from '@/application/update-my-location';
import { createUploadGroupIcon } from '@/application/upload-group-icon';
import { createUploadProfileImage } from '@/application/upload-profile-image';
import type { AccountRepository } from '@/domain/repositories/account-repository';
import type { AccountDeletionRepository } from '@/domain/repositories/account-deletion-repository';
import type { AuthRepository } from '@/domain/repositories/auth-repository';
import type { AvatarRepository } from '@/domain/repositories/avatar-repository';
import type { FriendRepository } from '@/domain/repositories/friend-repository';
import type { GroupIconStorageRepository } from '@/domain/repositories/group-icon-repository';
import type { GroupInvitationRepository } from '@/domain/repositories/group-invitation-repository';
import type { GroupJoinRequestRepository } from '@/domain/repositories/group-join-request-repository';
import type { GroupRepository } from '@/domain/repositories/group-repository';
import type { GeofenceRepository } from '@/domain/repositories/geofence-repository';
import type { LocationRepository } from '@/domain/repositories/location-repository';
import type { PlaceRepository } from '@/domain/repositories/place-repository';
import type { PresenceRepository } from '@/domain/repositories/presence-repository';
import type { PresenceSettingsRepository } from '@/domain/repositories/presence-settings-repository';
import type {
  ProfileImagePickerRepository,
  ProfileImageStorageRepository,
} from '@/domain/repositories/profile-image-repository';
import type { ProfileRepository } from '@/domain/repositories/profile-repository';
import { secureStorePlaceRepository } from '@/infrastructure/location/secure-store-place-repository';
import { PRESENCE_HEARTBEAT_INTERVAL_MS } from '@/infrastructure/location/constants';
import { expoGeofenceRepository } from '@/infrastructure/location/expo-geofence-repository';
import { expoLocationRepository } from '@/infrastructure/location/expo-location-repository';
// 家・学校の出入りを受け取るタスクを、アプリの読み込み時に定義する（アプリを閉じていても OS から呼ばれるため。#71）
import '@/infrastructure/location/geofence-task';
import { expoProfileImagePickerRepository } from '@/infrastructure/media/expo-profile-image-picker-repository';
import { supabaseAccountRepository } from '@/infrastructure/supabase/account-repository';
import { supabaseAccountDeletionRepository } from '@/infrastructure/supabase/account-deletion-repository';
import {
  isAuthCallbackUrl,
  supabaseAuthRepository,
} from '@/infrastructure/supabase/auth-repository';
import { supabaseAvatarRepository } from '@/infrastructure/supabase/avatar-repository';
import { supabaseFriendRepository } from '@/infrastructure/supabase/friend-repository';
import { supabaseGroupIconRepository } from '@/infrastructure/supabase/group-icon-repository';
import { supabaseGroupInvitationRepository } from '@/infrastructure/supabase/group-invitation-repository';
import { supabaseGroupJoinRequestRepository } from '@/infrastructure/supabase/group-join-request-repository';
import { supabaseGroupRepository } from '@/infrastructure/supabase/group-repository';
import { supabasePresenceRepository } from '@/infrastructure/supabase/presence-repository';
import { supabasePresenceSettingsRepository } from '@/infrastructure/supabase/presence-settings-repository';
import { supabaseProfileImageRepository } from '@/infrastructure/supabase/profile-image-repository';
import { supabaseProfileRepository } from '@/infrastructure/supabase/profile-repository';

export const locationRepository: LocationRepository = expoLocationRepository;
export const geofenceRepository: GeofenceRepository = expoGeofenceRepository;
export const placeRepository: PlaceRepository = secureStorePlaceRepository;
export const presenceRepository: PresenceRepository = supabasePresenceRepository;
export const presenceSettingsRepository: PresenceSettingsRepository =
  supabasePresenceSettingsRepository;

export const updateMyLocation = createUpdateMyLocation({
  locationRepository,
  placeRepository,
  presenceRepository,
  geofenceRepository,
});

export const saveRegisteredPlace = createSaveRegisteredPlace({
  placeRepository,
  updateMyLocation,
  geofenceRepository,
});

export const removeRegisteredPlace = createRemoveRegisteredPlace({
  placeRepository,
  updateMyLocation,
  geofenceRepository,
});

export const syncGeofences = createSyncGeofences({ placeRepository, geofenceRepository });

export { PRESENCE_HEARTBEAT_INTERVAL_MS };

export const profileImagePickerRepository: ProfileImagePickerRepository =
  expoProfileImagePickerRepository;
export const profileImageStorageRepository: ProfileImageStorageRepository =
  supabaseProfileImageRepository;

export const uploadProfileImage = createUploadProfileImage({
  storageRepository: profileImageStorageRepository,
});

export const removeProfileImage = createRemoveProfileImage({
  storageRepository: profileImageStorageRepository,
});

export const cleanupOrphanedProfileImages = createCleanupOrphanedProfileImages({
  storageRepository: profileImageStorageRepository,
});

export const authRepository: AuthRepository = supabaseAuthRepository;
export { isAuthCallbackUrl };
export const accountRepository: AccountRepository = supabaseAccountRepository;
export const accountDeletionRepository: AccountDeletionRepository =
  supabaseAccountDeletionRepository;
export const avatarRepository: AvatarRepository = supabaseAvatarRepository;
export const profileRepository: ProfileRepository = supabaseProfileRepository;
export const groupRepository: GroupRepository = supabaseGroupRepository;
export const groupIconStorageRepository: GroupIconStorageRepository = supabaseGroupIconRepository;

export const uploadGroupIcon = createUploadGroupIcon({
  storageRepository: groupIconStorageRepository,
});

export const removeGroupIcon = createRemoveGroupIcon({
  storageRepository: groupIconStorageRepository,
});

export const friendRepository: FriendRepository = supabaseFriendRepository;
export const groupInvitationRepository: GroupInvitationRepository =
  supabaseGroupInvitationRepository;
export const groupJoinRequestRepository: GroupJoinRequestRepository =
  supabaseGroupJoinRequestRepository;
