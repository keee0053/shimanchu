import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/presentation/components/themed-text';
import { PROFILE_UI_COLORS } from '@/presentation/constants/profile';
import { Spacing } from '@/presentation/constants/theme';
import { useProfileImagePicker } from '@/presentation/hooks/use-profile-image-picker';

import { ProfileImage } from './profile-image';
import { ProfileImageCropModal } from './profile-image-crop-modal';

type ProfileImagePickerProps = Parameters<typeof useProfileImagePicker>[0];

/**
 * プロフィール画像の選択・切り抜き調整・アップロード・削除を行う UI コンポーネント。
 * 初回設定（`profiles` 行作成前）など、あとで確定する画面では `updateProfileRecord={false}` を指定すること。
 * 各 props の意味は `useProfileImagePicker` を参照
 */
export function ProfileImagePicker(props: ProfileImagePickerProps) {
  const { imagePath } = props;
  const {
    localPreviewUri,
    isBusy,
    isPicking,
    isUploading,
    isRemoving,
    errorMessage,
    noticeMessage,
    pickImage,
    removeImage,
    cropModal,
  } = useProfileImagePicker(props);

  const hasImage = Boolean(imagePath);

  return (
    <View style={styles.container}>
      <ProfileImage imagePath={imagePath} localUri={localPreviewUri} size={96} />

      <View style={styles.buttons}>
        <Pressable
          accessibilityRole="button"
          disabled={isBusy}
          onPress={() => void pickImage()}
          style={({ pressed }) => [
            styles.primaryButton,
            isBusy && styles.disabled,
            pressed && styles.pressed,
          ]}
        >
          <ThemedText type="smallBold" style={styles.primaryButtonText}>
            {isPicking
              ? '画像を選択中...'
              : isUploading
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
            onPress={() => void removeImage()}
            style={({ pressed }) => [
              styles.secondaryButton,
              isBusy && styles.disabled,
              pressed && styles.pressed,
            ]}
          >
            <ThemedText type="smallBold" style={styles.secondaryButtonText}>
              {isRemoving ? '削除中...' : '画像を削除'}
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

      <ProfileImageCropModal {...cropModal} />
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
  primaryButton: {
    backgroundColor: PROFILE_UI_COLORS.accent,
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 10,
  },
  primaryButtonText: {
    color: PROFILE_UI_COLORS.onAccent,
  },
  secondaryButton: {
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: PROFILE_UI_COLORS.error,
  },
  secondaryButtonText: {
    color: PROFILE_UI_COLORS.error,
  },
  feedbackText: {
    textAlign: 'center',
  },
  errorText: {
    color: PROFILE_UI_COLORS.error,
    textAlign: 'center',
  },
  disabled: {
    opacity: 0.45,
  },
  pressed: {
    opacity: 0.75,
  },
});
