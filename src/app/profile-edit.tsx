import type { EditableGender, Gender, Profile } from '@/domain/entities/profile';
import { PROFILE_RULES } from '@/domain/entities/profile';
import { REGISTRATION_RULES } from '@/domain/entities/registration';
import { AvatarPixelCanvas } from '@/presentation/components/avatar/avatar-pixel-canvas';
import { BirthDateField } from '@/presentation/components/form/birth-date-field';
import { useMyAvatarConfig } from '@/presentation/queries/avatar';
import { useMyProfile, useUpdateMyProfile } from '@/presentation/queries/profiles';
import { profileFormSchema, type ProfileFormData } from '@/presentation/schemas/profile';
import { zodResolver } from '@hookform/resolvers/zod';
import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import Svg, { Path } from 'react-native-svg';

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

export default function ProfileEditScreen() {
  const { data: profile, isLoading, isError, isFetching, refetch } = useMyProfile();
  const { data: avatarConfig } = useMyAvatarConfig();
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

  if (isLoading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#00A6B4" />
      </View>
    );
  }

  if (isError) {
    return (
      <View style={styles.stateContainer}>
        <Text style={styles.stateMessage}>
          プロフィールの取得に失敗しました。通信状況を確認して再読み込みしてください。
        </Text>
        <TouchableOpacity
          accessibilityRole="button"
          style={[styles.saveButton, isFetching && styles.buttonDisabled]}
          onPress={() => {
            void refetch();
          }}
          disabled={isFetching}
        >
          {isFetching ? (
            <ActivityIndicator color="#ffffff" />
          ) : (
            <Text style={styles.saveButtonText}>再読み込み</Text>
          )}
        </TouchableOpacity>
        <TouchableOpacity
          accessibilityRole="button"
          style={styles.secondaryButton}
          onPress={handleBack}
        >
          <Text style={styles.secondaryButtonText}>前の画面に戻る</Text>
        </TouchableOpacity>
      </View>
    );
  }

  if (!profile) {
    return (
      <View style={styles.stateContainer}>
        <Text style={styles.stateMessage}>
          プロフィールがまだ作成されていません。初回設定を完了してから編集してください。
        </Text>
        <TouchableOpacity
          accessibilityRole="button"
          style={styles.secondaryButton}
          onPress={handleBack}
        >
          <Text style={styles.secondaryButtonText}>前の画面に戻る</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
      automaticallyAdjustKeyboardInsets
    >
      {/* アバター表示・編集ボタン */}
      <View style={styles.avatarSection}>
        <View style={styles.avatarCard}>
          {avatarConfig ? (
            <AvatarPixelCanvas config={avatarConfig} mode="standing" size={116} />
          ) : null}
        </View>
        <Pressable
          accessibilityRole="button"
          style={({ pressed }) => [styles.avatarEditButton, pressed && styles.buttonPressed]}
          onPress={() => router.push('/avatar-edit')}
        >
          <Svg width={14} height={14} viewBox="0 0 24 24" fill="none">
            <Path
              d="M12 20h9M16.5 3.5a2.121 2.121 0 1 1 3 3L7 19l-4 1 1-4L16.5 3.5z"
              stroke="#1A1A1A"
              strokeWidth={2}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </Svg>
          <Text style={styles.avatarEditButtonText}>アバターを編集</Text>
        </Pressable>
      </View>

      {/* ユーザーネーム */}
      <View style={styles.field}>
        <Text style={styles.label}>ユーザーネーム</Text>
        <Controller
          control={control}
          name="publicId"
          render={({ field: { onChange, onBlur, value } }) => (
            <TextInput
              style={[styles.input, errors.publicId && styles.inputError]}
              placeholder="半角英小文字と数字 4〜20 文字"
              placeholderTextColor="#9A8C7A"
              autoCapitalize="none"
              autoCorrect={false}
              maxLength={REGISTRATION_RULES.PUBLIC_ID_MAX_LENGTH}
              onBlur={onBlur}
              onChangeText={onChange}
              value={value}
            />
          )}
        />
        {errors.publicId && <Text style={styles.errorText}>{errors.publicId.message}</Text>}
      </View>

      {/* 名前 */}
      <View style={styles.field}>
        <Text style={styles.label}>名前</Text>
        <Controller
          control={control}
          name="displayName"
          render={({ field: { onChange, onBlur, value } }) => (
            <TextInput
              style={[styles.input, errors.displayName && styles.inputError]}
              placeholder="例: たろう"
              placeholderTextColor="#9A8C7A"
              maxLength={REGISTRATION_RULES.DISPLAY_NAME_MAX_LENGTH}
              onBlur={onBlur}
              onChangeText={onChange}
              value={value}
            />
          )}
        />
        {errors.displayName && <Text style={styles.errorText}>{errors.displayName.message}</Text>}
      </View>

      {/* 生年月日 */}
      <View style={styles.field}>
        <Text style={styles.label}>生年月日</Text>
        <Controller
          control={control}
          name="birthDate"
          render={({ field: { onChange, onBlur, value } }) => (
            <BirthDateField
              value={value}
              onChange={onChange}
              onBlur={onBlur}
              hasError={Boolean(errors.birthDate)}
              variant="soft"
              displayFormat="slash"
            />
          )}
        />
        {errors.birthDate && <Text style={styles.errorText}>{errors.birthDate.message}</Text>}
      </View>

      {/* 性別 */}
      <View style={styles.field}>
        <Text style={styles.label}>性別</Text>
        <Controller
          control={control}
          name="gender"
          render={({ field: { onChange, value } }) => (
            <View style={styles.radioRow}>
              {GENDER_OPTIONS.map((option) => {
                const selected = value === option.value;
                return (
                  <Pressable
                    key={option.value}
                    accessibilityRole="radio"
                    accessibilityState={{ selected }}
                    hitSlop={8}
                    style={styles.radioOption}
                    onPress={() => onChange(option.value)}
                  >
                    <View style={[styles.radioDot, selected && styles.radioDotSelected]} />
                    <Text style={styles.radioLabel}>{option.label}</Text>
                  </Pressable>
                );
              })}
            </View>
          )}
        />
      </View>

      {/* ひとこと */}
      <View style={styles.field}>
        <Text style={styles.label}>ひとこと</Text>
        <Controller
          control={control}
          name="bio"
          render={({ field: { onChange, onBlur, value } }) => (
            <TextInput
              style={[styles.input, styles.textArea, errors.bio && styles.inputError]}
              placeholder="ひとことを入力（100文字以内）"
              placeholderTextColor="#9A8C7A"
              multiline
              numberOfLines={4}
              maxLength={PROFILE_RULES.BIO_MAX_LENGTH}
              onBlur={onBlur}
              onChangeText={onChange}
              value={value}
            />
          )}
        />
        {errors.bio && <Text style={styles.errorText}>{errors.bio.message}</Text>}
      </View>

      {saveStatus === 'success' && (
        <View
          accessibilityRole="alert"
          accessibilityLiveRegion="polite"
          style={[styles.statusBanner, styles.successBanner]}
        >
          <Text style={styles.successBannerText}>プロフィールを更新しました</Text>
          <TouchableOpacity
            accessibilityRole="button"
            style={styles.bannerActionButton}
            onPress={handleBack}
          >
            <Text style={styles.successActionText}>前の画面に戻る</Text>
          </TouchableOpacity>
        </View>
      )}

      {saveStatus === 'error' && (
        <View
          accessibilityRole="alert"
          accessibilityLiveRegion="assertive"
          style={[styles.statusBanner, styles.errorBanner]}
        >
          <Text style={styles.errorBannerText}>
            保存に失敗しました。時間をおいて再試行してください。
          </Text>
          <TouchableOpacity
            accessibilityRole="button"
            style={styles.bannerActionButton}
            onPress={() => {
              void handleSubmit(onSubmit)();
            }}
            disabled={updateMutation.isPending}
          >
            <Text style={styles.errorActionText}>再試行</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* 保存ボタン */}
      <TouchableOpacity
        accessibilityRole="button"
        style={[styles.saveButton, updateMutation.isPending && styles.buttonDisabled]}
        onPress={() => {
          void handleSubmit(onSubmit)();
        }}
        disabled={updateMutation.isPending}
      >
        {updateMutation.isPending ? (
          <ActivityIndicator color="#ffffff" />
        ) : (
          <Text style={styles.saveButtonText}>変更を保存</Text>
        )}
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFF9F0',
  },
  content: {
    paddingHorizontal: 24,
    paddingTop: 12,
    paddingBottom: 40,
  },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#FFF9F0',
  },
  stateContainer: {
    flex: 1,
    justifyContent: 'center',
    padding: 24,
    backgroundColor: '#FFF9F0',
    gap: 12,
  },
  stateMessage: {
    fontSize: 15,
    lineHeight: 22,
    textAlign: 'center',
    color: '#495057',
    marginBottom: 8,
  },
  secondaryButton: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E6D5BD',
    borderRadius: 999,
    paddingVertical: 12,
    paddingHorizontal: 28,
    alignSelf: 'center',
    alignItems: 'center',
  },
  secondaryButtonText: {
    color: '#495057',
    fontSize: 15,
    fontWeight: '600',
  },
  avatarSection: {
    alignItems: 'center',
    marginBottom: 24,
  },
  avatarCard: {
    width: '84%',
    maxWidth: 320,
    height: 176,
    borderRadius: 24,
    backgroundColor: '#DCDCDC',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  avatarEditButton: {
    marginTop: -18,
    backgroundColor: '#B5DCE0',
    borderRadius: 999,
    paddingHorizontal: 18,
    paddingVertical: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  avatarEditButtonText: {
    color: '#1A1A1A',
    fontSize: 13,
    fontWeight: '600',
  },
  buttonPressed: {
    opacity: 0.8,
  },
  statusBanner: {
    borderRadius: 12,
    borderWidth: 1,
    padding: 12,
    marginBottom: 8,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  successBanner: {
    backgroundColor: '#ebfbee',
    borderColor: '#69db7c',
  },
  errorBanner: {
    backgroundColor: '#fff5f5',
    borderColor: '#ffa8a8',
  },
  successBannerText: {
    flex: 1,
    color: '#2b8a3e',
    fontSize: 14,
    fontWeight: '600',
  },
  errorBannerText: {
    flex: 1,
    color: '#c92a2a',
    fontSize: 14,
    fontWeight: '600',
  },
  bannerActionButton: {
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  successActionText: {
    color: '#2b8a3e',
    fontSize: 14,
    fontWeight: 'bold',
    textDecorationLine: 'underline',
  },
  errorActionText: {
    color: '#c92a2a',
    fontSize: 14,
    fontWeight: 'bold',
    textDecorationLine: 'underline',
  },
  field: {
    marginBottom: 18,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 8,
    color: '#1A1A1A',
  },
  input: {
    backgroundColor: '#FDECD2',
    borderWidth: 1,
    borderColor: 'transparent',
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
    color: '#1A1A1A',
  },
  inputError: {
    borderColor: '#E03131',
  },
  textArea: {
    minHeight: 100,
    textAlignVertical: 'top',
  },
  errorText: {
    color: '#E03131',
    fontSize: 12,
    marginTop: 4,
  },
  radioRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 24,
    paddingVertical: 4,
  },
  radioOption: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  radioDot: {
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: '#FDECD2',
  },
  radioDotSelected: {
    backgroundColor: '#00A6B4',
  },
  radioLabel: {
    fontSize: 15,
    color: '#1A1A1A',
  },
  saveButton: {
    backgroundColor: '#FA7A5E',
    borderRadius: 999,
    paddingVertical: 14,
    paddingHorizontal: 48,
    minWidth: 200,
    alignSelf: 'center',
    alignItems: 'center',
    marginTop: 16,
  },
  buttonDisabled: {
    opacity: 0.6,
  },
  saveButtonText: {
    color: '#ffffff',
    fontSize: 15,
    fontWeight: 'bold',
  },
});
