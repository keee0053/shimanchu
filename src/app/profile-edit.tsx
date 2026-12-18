import { zodResolver } from '@hookform/resolvers/zod';
import { Image } from 'expo-image';
import { router, Stack } from 'expo-router';
import { type ReactNode, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  TextInput,
  View,
} from 'react-native';

import { PROFILE_RULES, type BirthDateVisibility, type Gender } from '@/domain/entities/profile';
import { REGISTRATION_RULES } from '@/domain/entities/registration';
import { AvatarPixelCanvas } from '@/presentation/components/avatar/avatar-pixel-canvas';
import { BirthDateField } from '@/presentation/components/form/birth-date-field';
import { ProfileImageCropModal } from '@/presentation/components/profile/profile-image-crop-modal';
import { ThemedText } from '@/presentation/components/themed-text';
import { PROFILE_UI_COLORS } from '@/presentation/constants/profile';
import { Spacing } from '@/presentation/constants/theme';
import { useProfileImagePicker } from '@/presentation/hooks/use-profile-image-picker';
import { useTheme } from '@/presentation/hooks/use-theme';
import { useMyAvatarConfig } from '@/presentation/queries/avatar';
import { useProfileImageUrl } from '@/presentation/queries/profile-images';
import { useMyProfile, useUpdateMyProfile } from '@/presentation/queries/profiles';
import { profileFormSchema, type ProfileFormData } from '@/presentation/schemas/profile';

const BIRTH_DATE_VISIBILITY_OPTIONS: { value: BirthDateVisibility; label: string }[] = [
  { value: 'full', label: '生年月日と年齢' },
  { value: 'age', label: '年齢のみ' },
  { value: 'hidden', label: '非公開' },
];

const GENDER_OPTIONS: { value: Gender; label: string }[] = [
  { value: 'male', label: '男性' },
  { value: 'female', label: '女性' },
  { value: 'other', label: 'その他' },
  { value: 'unspecified', label: '回答しない' },
];

const { PUBLIC_ID_MIN_LENGTH, PUBLIC_ID_MAX_LENGTH } = REGISTRATION_RULES;

type FrameMode = 'avatar' | 'icon';

const FRAME_MODE_OPTIONS: { value: FrameMode; label: string }[] = [
  { value: 'avatar', label: 'アバター' },
  { value: 'icon', label: 'アイコン' },
];

export default function ProfileEditScreen() {
  const theme = useTheme();
  const { data: profile, isLoading, isError, isFetching, refetch } = useMyProfile();
  const avatarConfig = useMyAvatarConfig();
  // 画像は選んだ時点で保存する（#231）。プロフィールを読み直すまでの間も、選んだ画像を出す。
  // 変えたときのサーバーの値（from）を覚えておき、サーバーの値が変わったら（読み直した・ほかの端末で変えた）サーバーの値を使う
  const [changedImage, setChangedImage] = useState<{
    from: string | null;
    to: string | null;
  } | null>(null);
  // アイコンの選択・アップロード・削除の途中は保存しない。保存のときの孤立ファイルの整理で、
  // まだプロフィールに結びついていない新しい画像が消され、保存後に画面を離れるとエラーも出せないため
  const [isImageBusy, setIsImageBusy] = useState(false);
  const imagePath = profile
    ? changedImage && changedImage.from === profile.imagePath
      ? changedImage.to
      : profile.imagePath
    : null;
  const iconPicker = useProfileImagePicker({
    imagePath,
    onChangeImagePath: (to) => setChangedImage({ from: profile?.imagePath ?? null, to }),
    updateProfileRecord: true,
    onBusyChange: setIsImageBusy,
  });
  // 選んだばかりの画像は端末内の画像を、それ以外はサーバーの画像を出す。読めなかったらそう出す
  const signedUrlQuery = useProfileImageUrl(iconPicker.localPreviewUri ? null : imagePath);
  const signedUrl = signedUrlQuery.data ?? null;
  const iconUri = iconPicker.localPreviewUri ?? signedUrl;
  const [failedIconUri, setFailedIconUri] = useState<string | null>(null);
  // 枠にアバターとアイコンのどちらを出すか。切り替えて、それぞれを編集する
  const [frameMode, setFrameMode] = useState<FrameMode>('avatar');
  const shownIconUri = iconUri && iconUri !== failedIconUri ? iconUri : null;
  const iconLoadFailed =
    Boolean(iconUri && iconUri === failedIconUri) ||
    (!iconPicker.localPreviewUri && signedUrlQuery.isError);
  // 削除はすぐサーバーに反映され、小さいボタンで押し間違えやすいので、確かめてから消す
  const confirmRemoveIcon = () => {
    Alert.alert('アイコンを削除しますか？', '削除すると、アバターの表示に戻ります。', [
      { text: 'キャンセル', style: 'cancel' },
      { text: '削除', style: 'destructive', onPress: () => void iconPicker.removeImage() },
    ]);
  };
  const updateMutation = useUpdateMyProfile();
  const [saveStatus, setSaveStatus] = useState<'idle' | 'error'>('idle');

  const {
    control,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<ProfileFormData>({
    resolver: zodResolver(profileFormSchema),
    values: {
      displayName: profile?.displayName ?? '',
      publicId: profile?.publicId ?? '',
      bio: profile?.bio ?? '',
      birthDate: profile?.birthDate ?? '',
      birthDateVisibility: profile?.birthDateVisibility ?? 'age',
      gender: profile?.gender ?? 'unspecified',
      discoverable: profile?.discoverable ?? true,
    },
  });

  const handleBack = () => {
    if (router.canGoBack()) {
      router.back();
      return;
    }
    router.replace('/me');
  };

  const onSubmit = (data: ProfileFormData) => {
    if (isImageBusy) return;
    setSaveStatus('idle');
    updateMutation.mutate(
      {
        displayName: data.displayName,
        publicId: data.publicId,
        bio: data.bio || null,
        birthDate: data.birthDate,
        birthDateVisibility: data.birthDateVisibility,
        gender: data.gender,
        discoverable: data.discoverable,
      },
      {
        onSuccess: (result) => {
          if (!result.ok) {
            setError(
              'publicId',
              { message: 'この公開 ID はすでに使われています' },
              { shouldFocus: true },
            );
            return;
          }
          // 保存できたら前の画面に戻る（変更はプロフィールのキャッシュから反映される）
          handleBack();
        },
        onError: () => {
          setSaveStatus('error');
        },
      },
    );
  };

  // ヘッダーも画面の背景と同じ色にする（デザインどおり、境界線を出さない）
  const header = (
    <Stack.Screen
      options={{
        headerStyle: { backgroundColor: theme.surface },
        headerShadowVisible: false,
      }}
    />
  );

  const inputStyle = [styles.input, { backgroundColor: theme.field, color: theme.text }];

  if (isLoading) {
    return (
      <View style={[styles.center, { backgroundColor: theme.surface }]}>
        {header}
        <ActivityIndicator size="large" />
      </View>
    );
  }

  if (isError) {
    return (
      <View style={[styles.stateContainer, { backgroundColor: theme.surface }]}>
        {header}
        <ThemedText style={styles.stateMessage}>
          プロフィールの取得に失敗しました。通信状況を確認して再読み込みしてください。
        </ThemedText>
        <PrimaryButton
          label="再読み込み"
          loading={isFetching}
          onPress={() => {
            void refetch();
          }}
        />
        <SecondaryButton label="前の画面に戻る" onPress={handleBack} />
      </View>
    );
  }

  if (!profile) {
    return (
      <View style={[styles.stateContainer, { backgroundColor: theme.surface }]}>
        {header}
        <ThemedText style={styles.stateMessage}>
          プロフィールがまだ作成されていません。初回設定を完了してから編集してください。
        </ThemedText>
        <SecondaryButton label="前の画面に戻る" onPress={handleBack} />
      </View>
    );
  }

  return (
    <ScrollView
      style={{ backgroundColor: theme.surface }}
      contentContainerStyle={styles.content}
      contentInsetAdjustmentBehavior="automatic"
      keyboardShouldPersistTaps="handled"
      automaticallyAdjustKeyboardInsets
    >
      {header}

      {/* アバターとアイコン（プロフィール画像）。上の切り替えで、枠にどちらを出して編集するかを選ぶ。
          アイコンは選ぶ・削除するとすぐ保存し、「保存」ボタンを待たない（#231） */}
      <View style={[styles.frameModeToggle, { backgroundColor: theme.field }]}>
        {FRAME_MODE_OPTIONS.map((option) => {
          const selected = frameMode === option.value;
          return (
            <Pressable
              key={option.value}
              accessibilityRole="button"
              accessibilityLabel={`${option.label}を表示`}
              accessibilityState={{ selected }}
              onPress={() => setFrameMode(option.value)}
              style={[styles.frameModeButton, selected && { backgroundColor: theme.accent }]}
            >
              <ThemedText
                type="smallBold"
                style={{ color: selected ? theme.onAccent : theme.textSecondary }}
              >
                {option.label}
              </ThemedText>
            </Pressable>
          );
        })}
      </View>

      {frameMode === 'avatar' ? (
        <View style={styles.avatarSection}>
          <View style={[styles.avatarFrame, { backgroundColor: theme.placeholder }]}>
            {avatarConfig.data && <AvatarPixelCanvas config={avatarConfig.data} size={120} />}
          </View>
          <Pressable
            accessibilityRole="button"
            onPress={() => router.push('/avatar-edit')}
            style={({ pressed }) => [
              styles.avatarEditButton,
              { backgroundColor: theme.accentSoft },
              pressed && styles.pressed,
            ]}
          >
            <ThemedText type="small">✎ アバターを編集</ThemedText>
          </Pressable>
        </View>
      ) : (
        <View style={styles.avatarSection}>
          {/* 枠を押しても画像を選べる。「削除」は枠のボタンの中に入れると VoiceOver で選べないので、枠の外に重ねる */}
          <View style={styles.iconFrameWrap}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={imagePath ? 'アイコンを変更' : 'アイコンを設定'}
              accessibilityState={{ disabled: iconPicker.isBusy, busy: iconPicker.isBusy }}
              disabled={iconPicker.isBusy}
              onPress={() => void iconPicker.pickImage()}
              style={({ pressed }) => [
                styles.avatarFrame,
                styles.iconFrame,
                { backgroundColor: theme.placeholder },
                pressed && styles.pressed,
              ]}
            >
              {shownIconUri ? (
                <Image
                  source={
                    iconPicker.localPreviewUri || !imagePath
                      ? { uri: shownIconUri }
                      : { uri: shownIconUri, cacheKey: imagePath }
                  }
                  style={StyleSheet.absoluteFill}
                  contentFit="cover"
                  transition={150}
                  onError={() => setFailedIconUri(shownIconUri)}
                  accessibilityLabel="アイコン"
                />
              ) : (
                <ThemedText type="small" themeColor="textSecondary">
                  {!imagePath
                    ? 'アイコンは未設定です'
                    : iconLoadFailed
                      ? 'アイコンを読み込めませんでした'
                      : '読込中'}
                </ThemedText>
              )}
            </Pressable>
            {/* 削除は枠の右上に重ねる（枠の下に置くと、アバター側とユーザーネームまでの余白が変わるため） */}
            {imagePath && (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="アイコンを削除"
                disabled={iconPicker.isBusy}
                hitSlop={Spacing.two}
                onPress={confirmRemoveIcon}
                style={({ pressed }) => [
                  styles.iconRemoveButton,
                  { backgroundColor: theme.surface },
                  iconPicker.isBusy && styles.disabled,
                  pressed && styles.pressed,
                ]}
              >
                <ThemedText type="smallBold" style={styles.errorText}>
                  削除
                </ThemedText>
              </Pressable>
            )}
          </View>
          <Pressable
            accessibilityRole="button"
            disabled={iconPicker.isBusy}
            onPress={() => void iconPicker.pickImage()}
            style={({ pressed }) => [
              styles.avatarEditButton,
              { backgroundColor: theme.accentSoft },
              iconPicker.isBusy && styles.disabled,
              pressed && styles.pressed,
            ]}
          >
            <ThemedText type="small">
              {iconPicker.isPicking
                ? '画像を選択中...'
                : iconPicker.isUploading
                  ? 'アップロード中...'
                  : iconPicker.isRemoving
                    ? '削除中...'
                    : imagePath
                      ? '📷 アイコンを変更'
                      : '📷 アイコンを設定'}
            </ThemedText>
          </Pressable>
        </View>
      )}

      {/* 結果のメッセージは、届いたときに切り替えていても見えるよう、どちらでも出す */}
      {(iconPicker.noticeMessage || iconPicker.errorMessage) && (
        <View style={styles.iconInfo}>
          {iconPicker.noticeMessage && (
            <ThemedText type="small" themeColor="textSecondary" style={styles.iconInfoText}>
              {iconPicker.noticeMessage}
            </ThemedText>
          )}
          {iconPicker.errorMessage && (
            <ThemedText type="small" style={[styles.iconInfoText, styles.errorText]}>
              {iconPicker.errorMessage}
            </ThemedText>
          )}
        </View>
      )}
      <ProfileImageCropModal {...iconPicker.cropModal} />

      {/* ユーザーネーム（公開 ID） */}
      <Field
        label="ユーザーネーム"
        hint={`半角英小文字と数字 ${PUBLIC_ID_MIN_LENGTH}〜${PUBLIC_ID_MAX_LENGTH} 文字。友達があなたを探すときに使います`}
        error={errors.publicId?.message}
      >
        <Controller
          control={control}
          name="publicId"
          render={({ field: { onChange, onBlur, value } }) => (
            <TextInput
              accessibilityLabel="ユーザーネーム"
              style={[inputStyle, errors.publicId && styles.inputError]}
              placeholder="例: taro1234"
              placeholderTextColor={theme.textSecondary}
              autoCapitalize="none"
              autoCorrect={false}
              onBlur={onBlur}
              onChangeText={onChange}
              value={value}
            />
          )}
        />
      </Field>

      {/* 名前（表示名） */}
      <Field label="名前" error={errors.displayName?.message}>
        <Controller
          control={control}
          name="displayName"
          render={({ field: { onChange, onBlur, value } }) => (
            <TextInput
              accessibilityLabel="名前"
              style={[inputStyle, errors.displayName && styles.inputError]}
              placeholder="例: たろう"
              placeholderTextColor={theme.textSecondary}
              onBlur={onBlur}
              onChangeText={onChange}
              value={value}
            />
          )}
        />
      </Field>

      {/* 生年月日と、その公開範囲 */}
      <Field label="生年月日" error={errors.birthDate?.message}>
        <Controller
          control={control}
          name="birthDate"
          render={({ field: { onChange, onBlur, value } }) => (
            <BirthDateField
              value={value}
              onChange={onChange}
              onBlur={onBlur}
              hasError={Boolean(errors.birthDate)}
              style={[styles.input, styles.birthDateInput, { backgroundColor: theme.field }]}
            />
          )}
        />
        <ThemedText type="small" themeColor="textSecondary">
          ほかの人に見せる範囲
        </ThemedText>
        <Controller
          control={control}
          name="birthDateVisibility"
          render={({ field: { onChange, value } }) => (
            <RadioGroup
              label="生年月日の公開範囲"
              options={BIRTH_DATE_VISIBILITY_OPTIONS}
              value={value}
              onChange={onChange}
            />
          )}
        />
      </Field>

      {/* 性別 */}
      <Field label="性別">
        <Controller
          control={control}
          name="gender"
          render={({ field: { onChange, value } }) => (
            <RadioGroup label="性別" options={GENDER_OPTIONS} value={value} onChange={onChange} />
          )}
        />
      </Field>

      {/* ひとこと（自己紹介） */}
      <Field
        label="ひとこと"
        hint={`${PROFILE_RULES.BIO_MAX_LENGTH}文字以内`}
        error={errors.bio?.message}
      >
        <Controller
          control={control}
          name="bio"
          render={({ field: { onChange, onBlur, value } }) => (
            <TextInput
              accessibilityLabel="ひとこと"
              style={[inputStyle, styles.textArea, errors.bio && styles.inputError]}
              multiline
              numberOfLines={4}
              onBlur={onBlur}
              onChangeText={onChange}
              value={value}
            />
          )}
        />
      </Field>

      {/* グループ候補に表示する */}
      <View style={styles.switchField}>
        <ThemedText type="smallBold" style={styles.switchLabel}>
          友達の友達としてグループ候補に表示する
        </ThemedText>
        <Controller
          control={control}
          name="discoverable"
          render={({ field: { onChange, value } }) => (
            <Switch
              accessibilityLabel="友達の友達としてグループ候補に表示する"
              value={value}
              onValueChange={onChange}
              trackColor={{ true: theme.accent }}
            />
          )}
        />
      </View>

      {saveStatus === 'error' && (
        <View
          accessibilityRole="alert"
          accessibilityLiveRegion="assertive"
          style={[styles.statusBanner, styles.errorBanner]}
        >
          <ThemedText type="smallBold" style={[styles.bannerText, styles.errorText]}>
            保存に失敗しました。時間をおいて再試行してください。
          </ThemedText>
          <Pressable
            accessibilityRole="button"
            style={styles.bannerActionButton}
            onPress={() => {
              void handleSubmit(onSubmit)();
            }}
            disabled={updateMutation.isPending || isImageBusy}
          >
            <ThemedText type="smallBold" style={[styles.bannerAction, styles.errorText]}>
              再試行
            </ThemedText>
          </Pressable>
        </View>
      )}

      <PrimaryButton
        label="変更を保存"
        loading={updateMutation.isPending}
        disabled={isImageBusy}
        onPress={() => {
          void handleSubmit(onSubmit)();
        }}
      />
    </ScrollView>
  );
}

/** 項目の見出し・補足・エラーと入力欄 */
function Field({
  label,
  hint,
  error,
  children,
}: {
  label: string;
  hint?: string;
  error?: string;
  children: ReactNode;
}) {
  return (
    <View style={styles.field}>
      <ThemedText style={styles.label}>{label}</ThemedText>
      {children}
      {hint && (
        <ThemedText type="small" themeColor="textSecondary">
          {hint}
        </ThemedText>
      )}
      {error && (
        <ThemedText type="small" style={styles.errorText}>
          {error}
        </ThemedText>
      )}
    </View>
  );
}

/** 丸いラジオボタンを横に並べる（折り返す） */
function RadioGroup<T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
}) {
  const theme = useTheme();
  return (
    <View accessibilityRole="radiogroup" accessibilityLabel={label} style={styles.radioRow}>
      {options.map((option) => {
        const selected = value === option.value;
        return (
          <Pressable
            key={option.value}
            accessibilityRole="radio"
            accessibilityState={{ selected }}
            hitSlop={Spacing.one}
            onPress={() => onChange(option.value)}
            style={({ pressed }) => [styles.radio, pressed && styles.pressed]}
          >
            <View
              style={[styles.radioDot, { backgroundColor: selected ? theme.accent : theme.field }]}
            />
            <ThemedText>{option.label}</ThemedText>
          </Pressable>
        );
      })}
    </View>
  );
}

function PrimaryButton({
  label,
  loading,
  disabled = false,
  onPress,
}: {
  label: string;
  loading: boolean;
  disabled?: boolean;
  onPress: () => void;
}) {
  const theme = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: loading || disabled }}
      disabled={loading || disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.primaryButton,
        { backgroundColor: theme.primary },
        (loading || disabled) && styles.disabled,
        pressed && styles.pressed,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={theme.onPrimary} />
      ) : (
        <ThemedText themeColor="onPrimary" style={styles.primaryButtonText}>
          {label}
        </ThemedText>
      )}
    </Pressable>
  );
}

function SecondaryButton({ label, onPress }: { label: string; onPress: () => void }) {
  const theme = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [
        styles.secondaryButton,
        { backgroundColor: theme.field },
        pressed && styles.pressed,
      ]}
    >
      <ThemedText>{label}</ThemedText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingHorizontal: Spacing.four,
    paddingTop: Spacing.three,
    paddingBottom: Spacing.six,
    gap: Spacing.four,
  },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  stateContainer: {
    flex: 1,
    justifyContent: 'center',
    padding: Spacing.four,
    gap: Spacing.three,
  },
  stateMessage: {
    textAlign: 'center',
    marginBottom: Spacing.two,
  },
  avatarSection: {
    alignItems: 'center',
    // 「アバターを編集」が枠の下にはみ出す分
    marginBottom: Spacing.three,
  },
  avatarFrame: {
    width: '85%',
    aspectRatio: 354 / 252,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  // アイコン側の枠。中のボタンを枠いっぱいに広げ、「削除」を重ねる
  iconFrameWrap: {
    width: '85%',
    aspectRatio: 354 / 252,
  },
  iconFrame: {
    width: '100%',
  },
  avatarEditButton: {
    position: 'absolute',
    bottom: -Spacing.three,
    paddingVertical: Spacing.two,
    paddingHorizontal: Spacing.three,
    borderRadius: 999,
  },
  frameModeToggle: {
    flexDirection: 'row',
    alignSelf: 'center',
    borderRadius: 999,
    padding: 3,
    gap: Spacing.one,
  },
  frameModeButton: {
    paddingVertical: Spacing.one,
    paddingHorizontal: Spacing.three,
    borderRadius: 999,
  },
  iconRemoveButton: {
    position: 'absolute',
    top: Spacing.three,
    right: Spacing.three,
    paddingVertical: Spacing.one,
    paddingHorizontal: Spacing.three,
    borderRadius: 999,
  },
  iconInfo: {
    alignItems: 'center',
    gap: Spacing.two,
  },
  iconInfoText: {
    textAlign: 'center',
  },
  field: {
    gap: Spacing.two,
  },
  label: {
    fontWeight: 600,
  },
  input: {
    borderRadius: 10,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.three,
    fontSize: 16,
  },
  // BirthDateField の枠線を消す（エラーのときの枠線は BirthDateField が付ける）
  birthDateInput: {
    borderWidth: 0,
  },
  inputError: {
    borderWidth: 1,
    borderColor: PROFILE_UI_COLORS.error,
  },
  textArea: {
    minHeight: 90,
    textAlignVertical: 'top',
  },
  errorText: {
    color: PROFILE_UI_COLORS.error,
  },
  radioRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    columnGap: Spacing.four,
    rowGap: Spacing.two,
  },
  radio: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
  radioDot: {
    width: 18,
    height: 18,
    borderRadius: 9,
  },
  switchField: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.three,
  },
  switchLabel: {
    flex: 1,
  },
  statusBanner: {
    borderRadius: 10,
    borderWidth: 1,
    padding: Spacing.three,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.three,
  },
  errorBanner: {
    backgroundColor: PROFILE_UI_COLORS.surfaceCard,
    borderColor: PROFILE_UI_COLORS.error,
  },
  bannerText: {
    flex: 1,
  },
  bannerActionButton: {
    paddingHorizontal: Spacing.two,
    paddingVertical: Spacing.one,
  },
  bannerAction: {
    textDecorationLine: 'underline',
  },
  primaryButton: {
    alignSelf: 'center',
    width: '70%',
    paddingVertical: Spacing.three,
    borderRadius: 999,
    alignItems: 'center',
    marginTop: Spacing.three,
  },
  primaryButtonText: {
    fontWeight: 700,
  },
  secondaryButton: {
    borderRadius: 999,
    paddingVertical: Spacing.three,
    alignItems: 'center',
  },
  disabled: {
    opacity: 0.6,
  },
  pressed: {
    opacity: 0.75,
  },
});
