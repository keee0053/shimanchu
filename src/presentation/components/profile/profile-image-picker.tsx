import React, { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { profileImagePickerRepository } from '@/container';
import type { PickedProfileImage, ProfileImageCropRect } from '@/domain/entities/profile-image';
import { ThemedText } from '@/presentation/components/themed-text';
import { Spacing } from '@/presentation/constants/theme';
import {
  useRemoveProfileImage,
  useUploadProfileImage,
} from '@/presentation/queries/profile-images';

import { ProfileImage } from './profile-image';
import { ProfileImageCropModal } from './profile-image-crop-modal';

type ProfileImagePickerProps = {
  imagePath: string | null;
  onChangeImagePath: (imagePath: string | null) => void;
  /**
   * 選択・解除を即座に `profiles.image_path` および Storage 上の旧ファイル整理へ反映するかどうか（必須）。
   * - `true`: 選んだ・解除した時点で保存する。プロフィール編集（`src/app/profile-edit.tsx`）は、アイコンだけ選んだ時点で保存する（#231）。
   *   ほかの項目を「保存」ボタンで確定する画面で使うときは、処理中に保存しないよう `onBusyChange` を見ること
   * - `false`: 呼び出し側があとで確定する。初回プロフィール設定（`profiles` 行作成前）など。保存・キャンセル時の最後の候補の整理を呼び出し側で行うこと（途中離脱時の孤立ファイル整理は #93）
   */
  updateProfileRecord: boolean;
  /**
   * 選択・切り抜き・アップロード・削除の途中かが変わったときに呼ぶ。
   * 途中で呼び出し側が保存（孤立ファイルの整理）や画面の移動をすると、新しい画像が消えたりエラーが出せなくなったりするので、
   * 呼び出し側はこれを見て保存などを止める（#231）
   */
  onBusyChange?: (busy: boolean) => void;
};

/**
 * プロフィール画像の選択・切り抜き調整・アップロード・削除を行う UI コンポーネント。
 * 初回設定（`profiles` 行作成前）など、あとで確定する画面では `updateProfileRecord={false}` を指定すること。
 */
export function ProfileImagePicker({
  imagePath,
  onChangeImagePath,
  updateProfileRecord,
  onBusyChange,
}: ProfileImagePickerProps) {
  const [localPreview, setLocalPreview] = useState<{
    imagePath: string;
    uri: string;
  } | null>(null);
  const [croppingImage, setCroppingImage] = useState<PickedProfileImage | null>(null);
  const [isPicking, setIsPicking] = useState(false);
  const [isCropping, setIsCropping] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [noticeMessage, setNoticeMessage] = useState<string | null>(null);

  const uploadMutation = useUploadProfileImage();
  const removeMutation = useRemoveProfileImage();

  const isBusy = isPicking || isCropping || uploadMutation.isPending || removeMutation.isPending;
  useEffect(() => {
    onBusyChange?.(isBusy);
  }, [isBusy, onBusyChange]);
  const unpersistedSessionImagePath =
    localPreview && localPreview.imagePath === imagePath ? localPreview.imagePath : null;
  const activeLocalPreviewUri = unpersistedSessionImagePath ? (localPreview?.uri ?? null) : null;

  const handlePickImage = async () => {
    setErrorMessage(null);
    setNoticeMessage(null);

    setIsPicking(true);
    try {
      const picked = await profileImagePickerRepository.pickProfileImage();
      if (picked) {
        setCroppingImage(picked);
      }
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : 'プロフィール画像の選択に失敗しました。',
      );
    } finally {
      setIsPicking(false);
    }
  };

  const handleCompleteCrop = async (cropRect: ProfileImageCropRect) => {
    if (!croppingImage) {
      return;
    }
    const source = croppingImage;
    setIsCropping(true);
    try {
      const prepared = await profileImagePickerRepository.cropAndPrepareProfileImage(
        source,
        cropRect,
      );
      setCroppingImage(null);
      const result = await uploadMutation.mutateAsync({
        image: prepared,
        previousImagePath: imagePath,
        unpersistedPreviousImagePath: updateProfileRecord ? null : unpersistedSessionImagePath,
        updateProfileRecord,
      });
      setLocalPreview({ imagePath: result.imagePath, uri: result.localPreviewUri });
      onChangeImagePath(result.imagePath);
      if (result.cleanupFailed) {
        setNoticeMessage('画像を更新しました（古い画像の削除は一部スキップされました）。');
      }
    } catch (error) {
      setCroppingImage(null);
      setErrorMessage(
        error instanceof Error ? error.message : 'プロフィール画像のアップロードに失敗しました。',
      );
    } finally {
      setIsCropping(false);
    }
  };

  const handleRemoveImage = async () => {
    if (!imagePath) {
      return;
    }
    setErrorMessage(null);
    setNoticeMessage(null);

    if (!updateProfileRecord) {
      if (unpersistedSessionImagePath) {
        try {
          await removeMutation.mutateAsync({
            unpersistedImagePath: unpersistedSessionImagePath,
            updateProfileRecord: false,
          });
        } catch {
          // 未保存候補の Storage 削除失敗でも画面上の選択解除は完了させる
        }
      }
      setLocalPreview(null);
      onChangeImagePath(null);
      return;
    }

    try {
      const result = await removeMutation.mutateAsync({
        currentImagePath: imagePath,
        updateProfileRecord: true,
      });
      setLocalPreview(null);
      onChangeImagePath(null);
      if (result.cleanupFailed) {
        setNoticeMessage('画像の設定を解除しました（Storage 上のファイル削除に失敗しました）。');
      }
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : 'プロフィール画像の削除に失敗しました。',
      );
    }
  };

  const hasImage = Boolean(imagePath);

  return (
    <View style={styles.container}>
      <ProfileImage imagePath={imagePath} localUri={activeLocalPreviewUri} size={96} />

      <View style={styles.buttons}>
        <Pressable
          accessibilityRole="button"
          disabled={isBusy}
          onPress={() => void handlePickImage()}
          style={({ pressed }) => [
            styles.primaryButton,
            isBusy && styles.disabled,
            pressed && styles.pressed,
          ]}
        >
          <ThemedText type="smallBold" style={styles.primaryButtonText}>
            {isPicking
              ? '画像を選択中...'
              : isCropping || uploadMutation.isPending
                ? 'アップロード中...'
                : hasImage
                  ? '画像を変更'
                  : '画像を選ぶ'}
          </ThemedText>
        </Pressable>

        {hasImage && (
          <Pressable
            accessibilityRole="button"
            disabled={isBusy}
            onPress={() => void handleRemoveImage()}
            style={({ pressed }) => [
              styles.secondaryButton,
              isBusy && styles.disabled,
              pressed && styles.pressed,
            ]}
          >
            <ThemedText type="smallBold" style={styles.secondaryButtonText}>
              {removeMutation.isPending ? '削除中...' : '画像を削除'}
            </ThemedText>
          </Pressable>
        )}
      </View>

      {noticeMessage && (
        <ThemedText type="small" themeColor="textSecondary" style={styles.feedbackText}>
          {noticeMessage}
        </ThemedText>
      )}
      {errorMessage && (
        <ThemedText type="small" style={styles.errorText}>
          {errorMessage}
        </ThemedText>
      )}

      <ProfileImageCropModal
        image={croppingImage}
        isSubmitting={isCropping}
        onCancel={() => setCroppingImage(null)}
        onComplete={(cropRect) => void handleCompleteCrop(cropRect)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    gap: Spacing.three,
  },
  buttons: {
    flexDirection: 'row',
    gap: Spacing.two,
  },
  // TODO(#14): テーマカラーの整備にあわせてボタン・エラー色を共通テーマに統一する
  primaryButton: {
    backgroundColor: '#0284C7',
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 10,
  },
  primaryButtonText: {
    color: '#FFFFFF',
  },
  secondaryButton: {
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#DC2626',
  },
  secondaryButtonText: {
    color: '#DC2626',
  },
  feedbackText: {
    textAlign: 'center',
  },
  errorText: {
    color: '#DC2626',
    textAlign: 'center',
  },
  disabled: {
    opacity: 0.45,
  },
  pressed: {
    opacity: 0.75,
  },
});
