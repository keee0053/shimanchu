import type { PreparedProfileImage, ProfileImageMimeType } from '@/domain/entities/profile-image';
import type { GroupIconStorageRepository } from '@/domain/repositories/group-icon-repository';
import {
  isAllowedProfileImageMimeType,
  isValidProfileImageSize,
} from '@/domain/services/profile-image';

type UploadGroupIconDeps = {
  storageRepository: GroupIconStorageRepository;
};

export type UploadGroupIconUseCaseInput = {
  groupId: string;
  image: PreparedProfileImage;
  previousIconPath?: string | null;
};

type UploadGroupIconResult = {
  iconPath: string;
  localPreviewUri: string;
  mimeType: ProfileImageMimeType;
  sizeBytes: number;
  cleanupFailed: boolean;
};

/**
 * 準備済みグループアイコン画像を検証のうえ Storage へアップロードして `groups.icon_path` を更新し、
 * 古いアイコン画像を削除するユースケース（#198）
 */
export function createUploadGroupIcon(deps: UploadGroupIconDeps) {
  return async (input: UploadGroupIconUseCaseInput): Promise<UploadGroupIconResult> => {
    const { groupId, image } = input;

    if (!isAllowedProfileImageMimeType(image.mimeType)) {
      throw new Error('対応していない画像形式です（JPEG・PNG・WebP のみアップロードできます）。');
    }
    if (!isValidProfileImageSize(image.sizeBytes)) {
      throw new Error('画像サイズが上限（2MB）を超えています。別の画像を選択してください。');
    }

    const newPath = await deps.storageRepository.uploadGroupIcon(groupId, {
      uri: image.uri,
      mimeType: image.mimeType,
      sizeBytes: image.sizeBytes,
    });

    const expectedPreviousPath = input.previousIconPath ?? null;

    try {
      await deps.storageRepository.updateGroupIconPath(groupId, newPath, expectedPreviousPath);
    } catch (error) {
      // DB 更新が実際には確定して応答だけ失われた場合に新画像を誤削除しないよう、
      // DB が新パスを参照していないと確認できたときだけロールバック削除を行う
      let shouldRollbackUpload = false;
      try {
        const persistedPath = await deps.storageRepository.getGroupIconPath(groupId);
        shouldRollbackUpload = persistedPath !== newPath;
      } catch {
        // DB の現在値を確認できないときは誤削除を避けて元の更新エラーを優先する
      }
      if (shouldRollbackUpload) {
        try {
          await deps.storageRepository.deleteGroupIcon(newPath);
        } catch {
          // 孤立ファイル削除の失敗は元の更新エラーを優先する
        }
      }
      throw error;
    }

    let cleanupFailed = false;
    if (expectedPreviousPath) {
      try {
        await deps.storageRepository.deleteGroupIcon(expectedPreviousPath);
      } catch {
        cleanupFailed = true;
      }
    }

    return {
      iconPath: newPath,
      localPreviewUri: image.uri,
      mimeType: image.mimeType,
      sizeBytes: image.sizeBytes,
      cleanupFailed,
    };
  };
}
