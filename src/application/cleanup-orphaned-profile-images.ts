import type { ProfileImageStorageRepository } from '@/domain/repositories/profile-image-repository';
import { findOrphanedProfileImagePaths } from '@/domain/services/profile-image';

type CleanupOrphanedProfileImagesDeps = {
  storageRepository: Pick<
    ProfileImageStorageRepository,
    'findMyActiveProfileImagePath' | 'listMyProfileImagePaths' | 'deleteProfileImages'
  >;
};

/**
 * 自分のフォルダ（profile-images/{userId}/）配下から、
 * 現在 DB の profiles.image_path で参照されていない孤立ファイルを削除する（#93）。
 */
export function createCleanupOrphanedProfileImages(deps: CleanupOrphanedProfileImagesDeps) {
  return async (): Promise<{ deletedPaths: string[] }> => {
    const active = await deps.storageRepository.findMyActiveProfileImagePath();
    // profiles 行の作成前（オンボーディング完了前）は誤削除を防ぐため整理しない
    if (!active.exists) {
      return { deletedPaths: [] };
    }

    const storedPaths = await deps.storageRepository.listMyProfileImagePaths(active.userId);
    const orphanedPaths = findOrphanedProfileImagePaths(
      storedPaths,
      active.imagePath,
      active.userId,
    );
    if (orphanedPaths.length === 0) {
      return { deletedPaths: [] };
    }

    await deps.storageRepository.deleteProfileImages(orphanedPaths);
    return { deletedPaths: orphanedPaths };
  };
}
