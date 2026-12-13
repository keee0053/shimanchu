import { zodResolver } from '@hookform/resolvers/zod';
import { router, Stack } from 'expo-router';
import { type ReactNode, useEffect, useRef, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';

import {
  PROFILE_RULES,
  type EditableGender,
  type Gender,
  type Profile,
} from '@/domain/entities/profile';
import { REGISTRATION_RULES } from '@/domain/entities/registration';
import { AvatarPixelCanvas } from '@/presentation/components/avatar/avatar-pixel-canvas';
import { BirthDateField } from '@/presentation/components/form/birth-date-field';
import { ThemedText } from '@/presentation/components/themed-text';
import { Spacing } from '@/presentation/constants/theme';
import { useTheme } from '@/presentation/hooks/use-theme';
import { useMyAvatarConfig } from '@/presentation/queries/avatar';
import { useMyProfile, useUpdateMyProfile } from '@/presentation/queries/profiles';
import { profileFormSchema, type ProfileFormData } from '@/presentation/schemas/profile';

const GENDER_OPTIONS: { value: EditableGender; label: string }[] = [
  { value: 'male', label: '男性' },
  { value: 'female', label: '女性' },
  { value: 'other', label: 'その他' },
];

const DEFAULT_PROFILE_FORM_VALUES: ProfileFormData = {
  displayName: '',
  publicId: '',
  bio: '',
  birthDate: '',
  gender: 'other',
};

function normalizeGenderForForm(gender: Gender): EditableGender {
  return gender === 'unspecified' ? 'other' : gender;
}

function toProfileFormValues(profile: Profile): ProfileFormData {
  return {
    displayName: profile.displayName,
    publicId: profile.publicId,
    bio: profile.bio ?? '',
    birthDate: profile.birthDate ?? '',
    gender: normalizeGenderForForm(profile.gender),
  };
}

const { PUBLIC_ID_MIN_LENGTH, PUBLIC_ID_MAX_LENGTH } = REGISTRATION_RULES;

export default function ProfileEditScreen() {
  const theme = useTheme();
  const { data: profile, isLoading, isError, isFetching, refetch } = useMyProfile();
  const avatarConfig = useMyAvatarConfig();
  const updateMutation = useUpdateMyProfile();
  const [saveStatus, setSaveStatus] = useState<'idle' | 'success' | 'error'>('idle');
  const initializedProfileIdRef = useRef<string | null>(profile?.id ?? null);

  const {
    control,
    handleSubmit,
    reset,
    setError,
    formState: { errors },
  } = useForm<ProfileFormData>({
    resolver: zodResolver(profileFormSchema),
    defaultValues: profile ? toProfileFormValues(profile) : DEFAULT_PROFILE_FORM_VALUES,
  });

  useEffect(() => {
    if (!profile) {
      initializedProfileIdRef.current = null;
      return;
    }
    if (initializedProfileIdRef.current === profile.id) {
      return;
    }
    initializedProfileIdRef.current = profile.id;
    reset(toProfileFormValues(profile));
  }, [profile, reset]);

  const handleBack = () => {
    if (router.canGoBack()) {
      router.back();
      return;
    }
    router.replace('/me');
  };

  const onSubmit = (data: ProfileFormData) => {
    if (!profile) return;
    setSaveStatus('idle');
    updateMutation.mutate(
      {
        displayName: data.displayName,
        publicId: data.publicId,
        bio: data.bio || null,
        birthDate: data.birthDate,
        birthDateVisibility: profile.birthDateVisibility,
        gender: data.gender,
        discoverable: profile.discoverable,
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
          setSaveStatus('success');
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

      {/* アバター */}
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

      {/* 生年月日 */}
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
              displayFormat="slash"
              style={[styles.input, styles.birthDateInput, { backgroundColor: theme.field }]}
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

      {saveStatus === 'success' && (
        <View
          accessibilityRole="alert"
          accessibilityLiveRegion="polite"
          style={[styles.statusBanner, styles.successBanner]}
        >
          <ThemedText type="smallBold" style={[styles.bannerText, styles.successText]}>
            プロフィールを更新しました
          </ThemedText>
          <Pressable
            accessibilityRole="button"
            style={styles.bannerActionButton}
            onPress={handleBack}
          >
            <ThemedText type="smallBold" style={[styles.bannerAction, styles.successText]}>
              前の画面に戻る
            </ThemedText>
          </Pressable>
        </View>
      )}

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
            disabled={updateMutation.isPending}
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
  onPress,
}: {
  label: string;
  loading: boolean;
  onPress: () => void;
}) {
  const theme = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: loading }}
      disabled={loading}
      onPress={onPress}
      style={({ pressed }) => [
        styles.primaryButton,
        { backgroundColor: theme.primary },
        loading && styles.disabled,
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

// TODO(#14): 保存結果のバナー・エラーの色も、テーマの整備にあわせて共通テーマに移す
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
  avatarEditButton: {
    position: 'absolute',
    bottom: -Spacing.three,
    paddingVertical: Spacing.two,
    paddingHorizontal: Spacing.three,
    borderRadius: 999,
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
    borderColor: '#DC2626',
  },
  textArea: {
    minHeight: 90,
    textAlignVertical: 'top',
  },
  errorText: {
    color: '#DC2626',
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
  statusBanner: {
    borderRadius: 10,
    borderWidth: 1,
    padding: Spacing.three,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.three,
  },
  successBanner: {
    backgroundColor: '#ebfbee',
    borderColor: '#69db7c',
  },
  errorBanner: {
    backgroundColor: '#fff5f5',
    borderColor: '#ffa8a8',
  },
  bannerText: {
    flex: 1,
  },
  successText: {
    color: '#2b8a3e',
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
