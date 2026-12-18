import React, { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { profileImagePickerRepository } from '@/container';
import type { PickedProfileImage, ProfileImageCropRect } from '@/domain/entities/profile-image';
import { confirmAction } from '@/presentation/components/confirm-dialog';
import { ProfileImageCropModal } from '@/presentation/components/profile/profile-image-crop-modal';
import { PencilSmallIcon } from '@/presentation/components/ui/cream-icons';
import { PROFILE_UI_COLORS } from '@/presentation/constants/profile';
import { useRemoveGroupIcon, useUploadGroupIcon } from '@/presentation/queries/group-icons';

import { GroupIcon } from './group-icon';

type GroupIconEditorProps = {
  groupId: string;
  iconPath: string | null;
  isOwner: boolean;
};

/**
 * グループ管理画面のアイコン表示・編集コンポーネント（#198）。
 * オーナーはタップして画像選択・切り抜き・差し替え・削除でき、メンバーは閲覧のみ
 */
export function GroupIconEditor({ groupId, iconPath, isOwner }: GroupIconEditorProps) {
  const [localPreview, setLocalPreview] = useState<{
    iconPath: string;
    uri: string;
  } | null>(null);
  const [croppingImage, setCroppingImage] = useState<PickedProfileImage | null>(null);
  const [isPicking, setIsPicking] = useState(false);
  const [isCropping, setIsCropping] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [noticeMessage, setNoticeMessage] = useState<string | null>(null);

  const uploadMutation = useUploadGroupIcon(groupId);
  const removeMutation = useRemoveGroupIcon(groupId);

  const isBusy = isPicking || isCropping || uploadMutation.isPending || removeMutation.isPending;
  const activeLocalPreviewUri =
    localPreview && localPreview.iconPath === iconPath ? localPreview.uri : null;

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
        error instanceof Error ? error.message : 'アイコン画像の選択に失敗しました。',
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
        previousIconPath: iconPath,
      });
      setLocalPreview({ iconPath: result.iconPath, uri: result.localPreviewUri });
      if (result.cleanupFailed) {
        setNoticeMessage('アイコンを更新しました（古い画像の削除は一部スキップされました）。');
      }
    } catch (error) {
      setCroppingImage(null);
      setErrorMessage(
        error instanceof Error ? error.message : 'アイコン画像のアップロードに失敗しました。',
      );
    } finally {
      setIsCropping(false);
    }
  };

  const handleRemoveIcon = async () => {
    if (!iconPath) {
      return;
    }
    setErrorMessage(null);
    setNoticeMessage(null);

    try {
      const result = await removeMutation.mutateAsync({
        currentIconPath: iconPath,
      });
      setLocalPreview(null);
      if (result.cleanupFailed) {
        setNoticeMessage('アイコンを削除しました（古い画像の削除は一部スキップされました）。');
      }
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'アイコンの削除に失敗しました。');
    }
  };

  const confirmRemoveIcon = () => {
    confirmAction({
      title: 'グループアイコンを削除しますか？',
      message: 'グループのアイコンが未設定に戻ります。',
      confirmLabel: '削除する',
      destructive: true,
      onConfirm: () => void handleRemoveIcon(),
    });
  };

  const handlePressIcon = () => {
    if (!isOwner || isBusy) {
      return;
    }
    if (!iconPath || Platform.OS === 'web') {
      void handlePickImage();
      return;
    }
    Alert.alert(
      'グループアイコン',
      undefined,
      [
        { text: '画像を変更', onPress: () => void handlePickImage() },
        { text: 'アイコンを削除', style: 'destructive', onPress: confirmRemoveIcon },
        { text: 'キャンセル', style: 'cancel' },
      ],
      { cancelable: true },
    );
  };

  if (!isOwner) {
    return (
      <View style={styles.iconSection}>
        <GroupIcon
          iconPath={iconPath}
          size={96}
          borderRadius={20}
          backgroundColor={PROFILE_UI_COLORS.field}
        />
      </View>
    );
  }

  return (
    <View style={styles.iconSection}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={iconPath ? 'グループアイコンを編集' : 'グループアイコンを設定'}
        disabled={isBusy}
        onPress={handlePressIcon}
        style={({ pressed }) => [styles.iconPressable, pressed && !isBusy && styles.pressed]}
      >
        <GroupIcon
          iconPath={iconPath}
          localUri={activeLocalPreviewUri}
          size={96}
          borderRadius={20}
          backgroundColor={PROFILE_UI_COLORS.field}
        />
        {isBusy && (
          <View style={[StyleSheet.absoluteFill, styles.busyOverlay]}>
            <ActivityIndicator color={PROFILE_UI_COLORS.onAccent} />
          </View>
        )}
        <View style={styles.iconEditBadge}>
          <PencilSmallIcon />
        </View>
      </Pressable>

      {Platform.OS === 'web' && iconPath ? (
        <Pressable
          accessibilityRole="button"
          disabled={isBusy}
          onPress={confirmRemoveIcon}
          style={({ pressed }) => [styles.webRemoveButton, pressed && styles.pressed]}
        >
          <Text style={styles.webRemoveText}>アイコンを削除</Text>
        </Pressable>
      ) : null}

      {noticeMessage ? <Text style={styles.noticeText}>{noticeMessage}</Text> : null}
      {errorMessage ? <Text style={styles.errorText}>{errorMessage}</Text> : null}

      <ProfileImageCropModal
        image={croppingImage}
        isSubmitting={isCropping || uploadMutation.isPending}
        guideShape="roundedSquare"
        onCancel={() => setCroppingImage(null)}
        onComplete={(cropRect) => void handleCompleteCrop(cropRect)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  iconSection: {
    alignItems: 'center',
    paddingTop: 4,
    gap: 8,
  },
  iconPressable: {
    width: 96,
    height: 96,
    position: 'relative',
  },
  busyOverlay: {
    borderRadius: 20,
    backgroundColor: 'rgba(0, 0, 0, 0.35)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconEditBadge: {
    position: 'absolute',
    right: -6,
    bottom: -6,
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: PROFILE_UI_COLORS.accentSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  webRemoveButton: {
    paddingVertical: 4,
    paddingHorizontal: 8,
  },
  webRemoveText: {
    fontSize: 12,
    color: PROFILE_UI_COLORS.error,
  },
  noticeText: {
    fontSize: 12,
    color: PROFILE_UI_COLORS.textSecondary,
    textAlign: 'center',
  },
  errorText: {
    fontSize: 12,
    color: PROFILE_UI_COLORS.error,
    textAlign: 'center',
  },
  pressed: {
    opacity: 0.75,
  },
});
