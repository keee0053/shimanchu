import { zodResolver } from '@hookform/resolvers/zod';
import { Stack, useRouter } from 'expo-router';
import { type ComponentRef, type ReactNode, useEffect, useRef, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import {
  Keyboard,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';

import { type Gender, PROFILE_RULES } from '@/domain/entities/profile';
import { REGISTRATION_RULES } from '@/domain/entities/registration';
import { BirthDateField } from '@/presentation/components/form/birth-date-field';
import { FormErrorText } from '@/presentation/components/form/form-field';
import { ThemedText } from '@/presentation/components/themed-text';
import { PROFILE_UI_COLORS } from '@/presentation/constants/profile';
import { Spacing } from '@/presentation/constants/theme';
import { useCheckPublicIdTaken } from '@/presentation/queries/registration';
import { type RegistrationInput, registrationSchema } from '@/presentation/schemas/registration';
import { useRegistrationDraftStore } from '@/presentation/stores/registration-draft-store';

const GENDER_OPTIONS: { value: Exclude<Gender, 'unspecified'>; label: string }[] = [
  { value: 'male', label: '男性' },
  { value: 'female', label: '女性' },
  { value: 'other', label: 'その他' },
];

const { DISPLAY_NAME_MAX_LENGTH, PUBLIC_ID_MIN_LENGTH, PUBLIC_ID_MAX_LENGTH } = REGISTRATION_RULES;

export default function OnboardingProfileScreen() {
  const router = useRouter();
  const draft = useRegistrationDraftStore((s) => s.draft);
  const setDraft = useRegistrationDraftStore((s) => s.setDraft);
  const checkPublicIdTaken = useCheckPublicIdTaken();
  const scrollViewRef = useRef<ComponentRef<typeof ScrollView>>(null);
  const bioFocusedRef = useRef(false);
  const [androidKeyboardHeight, setAndroidKeyboardHeight] = useState(0);

  useEffect(() => {
    if (Platform.OS !== 'android') return;
    const showSub = Keyboard.addListener('keyboardDidShow', (event) => {
      setAndroidKeyboardHeight(event.endCoordinates.height);
    });
    const hideSub = Keyboard.addListener('keyboardDidHide', () => {
      setAndroidKeyboardHeight(0);
    });
    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, []);

  const {
    control,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<RegistrationInput>({
    resolver: zodResolver(registrationSchema),
    defaultValues: {
      publicId: draft?.publicId ?? '',
      displayName: draft?.displayName ?? '',
      birthDate: draft?.birthDate ?? '',
      gender: draft?.gender ?? 'unspecified',
      bio: draft?.bio ?? '',
    },
  });

  const onSubmit = async (input: RegistrationInput) => {
    let taken: boolean;
    try {
      taken = await checkPublicIdTaken.mutateAsync(input.publicId);
    } catch (error) {
      // Web では Alert が表示されないため、フォームの中にエラーを出す
      setError('root.publicIdCheck', {
        message: `ユーザーネームを確かめられませんでした。${
          error instanceof Error && error.message
            ? error.message
            : '通信状況を確認して、もう一度お試しください。'
        }`,
      });
      return;
    }
    if (taken) {
      setError(
        'publicId',
        { message: 'このユーザーネームはすでに使われています' },
        { shouldFocus: true },
      );
      return;
    }

    // profiles の行はアバター作成の最後にまとめて作る（#16）。ここでは DB に保存しない
    setDraft({
      displayName: input.displayName,
      publicId: input.publicId,
      birthDate: input.birthDate,
      gender: input.gender,
      bio: input.bio || null,
    });
    router.push('/onboarding/avatar');
  };

  return (
    <ScrollView
      ref={scrollViewRef}
      style={styles.scrollView}
      contentInsetAdjustmentBehavior="automatic"
      keyboardShouldPersistTaps="handled"
      automaticallyAdjustKeyboardInsets
      onContentSizeChange={() => {
        if (Platform.OS === 'android' && androidKeyboardHeight > 0 && bioFocusedRef.current) {
          scrollViewRef.current?.scrollToEnd({ animated: true });
        }
      }}
      contentContainerStyle={[
        styles.content,
        androidKeyboardHeight > 0 && { paddingBottom: Spacing.six + androidKeyboardHeight },
      ]}
    >
      <Stack.Screen
        options={{
          title: '',
          headerStyle: { backgroundColor: PROFILE_UI_COLORS.surface },
          contentStyle: { backgroundColor: PROFILE_UI_COLORS.surface },
          headerShadowVisible: false,
          headerTintColor: PROFILE_UI_COLORS.text,
        }}
      />

      <ThemedText style={styles.title}>プロフィール設定</ThemedText>

      <Field
        label="ユーザーネーム"
        hint={`半角英小文字と数字 ${PUBLIC_ID_MIN_LENGTH}〜${PUBLIC_ID_MAX_LENGTH} 文字`}
        error={errors.publicId?.message}
      >
        <Controller
          control={control}
          name="publicId"
          render={({ field: { value, onChange, onBlur, ref } }) => (
            <TextInput
              ref={ref}
              accessibilityLabel="ユーザーネーム"
              placeholder="例: taro1234"
              placeholderTextColor={PROFILE_UI_COLORS.textSecondary}
              autoCapitalize="none"
              autoCorrect={false}
              keyboardType="ascii-capable"
              maxLength={PUBLIC_ID_MAX_LENGTH}
              value={value}
              onChangeText={onChange}
              onBlur={onBlur}
              style={[styles.input, errors.publicId && styles.inputError]}
            />
          )}
        />
      </Field>

      <Field label="名前" error={errors.displayName?.message}>
        <Controller
          control={control}
          name="displayName"
          render={({ field: { value, onChange, onBlur, ref } }) => (
            <TextInput
              ref={ref}
              accessibilityLabel="名前"
              placeholder="例: たろう"
              placeholderTextColor={PROFILE_UI_COLORS.textSecondary}
              autoCapitalize="none"
              maxLength={DISPLAY_NAME_MAX_LENGTH}
              value={value}
              onChangeText={onChange}
              onBlur={onBlur}
              style={[styles.input, errors.displayName && styles.inputError]}
            />
          )}
        />
      </Field>

      <Field label="生年月日" error={errors.birthDate?.message}>
        <Controller
          control={control}
          name="birthDate"
          render={({ field: { value, onChange, onBlur } }) => (
            <BirthDateField
              value={value}
              onChange={onChange}
              onBlur={onBlur}
              hasError={Boolean(errors.birthDate)}
              displayFormat="slash"
              placeholder="xxxx/xx/xx"
              textColor={PROFILE_UI_COLORS.text}
              placeholderTextColor={PROFILE_UI_COLORS.textSecondary}
              style={[styles.input, styles.birthDateInput]}
            />
          )}
        />
      </Field>

      <Field label="性別">
        <Controller
          control={control}
          name="gender"
          render={({ field: { value, onChange } }) => (
            <View accessibilityRole="radiogroup" accessibilityLabel="性別" style={styles.radioRow}>
              {GENDER_OPTIONS.map((option) => {
                const selected = value === option.value;
                return (
                  <Pressable
                    key={option.value}
                    accessibilityRole="radio"
                    accessibilityState={{ selected }}
                    hitSlop={Spacing.one}
                    onPress={() => onChange(selected ? 'unspecified' : option.value)}
                    style={({ pressed }) => [styles.radio, pressed && styles.pressed]}
                  >
                    <View
                      style={[
                        styles.radioDot,
                        selected ? styles.radioDotSelected : styles.radioDotUnselected,
                      ]}
                    />
                    <ThemedText style={styles.radioLabel}>{option.label}</ThemedText>
                  </Pressable>
                );
              })}
            </View>
          )}
        />
      </Field>

      <Field
        label="ひとこと"
        hint={`${PROFILE_RULES.BIO_MAX_LENGTH}文字以内`}
        error={errors.bio?.message}
      >
        <Controller
          control={control}
          name="bio"
          render={({ field: { value, onChange, onBlur, ref } }) => (
            <TextInput
              ref={ref}
              accessibilityLabel="ひとこと"
              multiline
              numberOfLines={4}
              maxLength={PROFILE_RULES.BIO_MAX_LENGTH}
              value={value}
              onChangeText={onChange}
              onFocus={() => {
                bioFocusedRef.current = true;
                if (Platform.OS === 'android' && androidKeyboardHeight > 0) {
                  scrollViewRef.current?.scrollToEnd({ animated: true });
                }
              }}
              onBlur={() => {
                bioFocusedRef.current = false;
                onBlur();
              }}
              style={[styles.input, styles.textArea, errors.bio && styles.inputError]}
            />
          )}
        />
      </Field>

      {errors.root?.publicIdCheck?.message && (
        <FormErrorText message={errors.root.publicIdCheck.message} />
      )}

      <Pressable
        accessibilityRole="button"
        accessibilityState={{ disabled: isSubmitting }}
        disabled={isSubmitting}
        onPress={() => void handleSubmit(onSubmit)()}
        style={({ pressed }) => [
          styles.submitButton,
          isSubmitting && styles.disabled,
          pressed && styles.pressed,
        ]}
      >
        <ThemedText style={styles.submitButtonText}>
          {isSubmitting ? '確認中...' : 'アバターを作る'}
        </ThemedText>
        {!isSubmitting && <ThemedText style={styles.submitArrow}>›</ThemedText>}
      </Pressable>
    </ScrollView>
  );
}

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
      {hint && <ThemedText style={styles.hint}>{hint}</ThemedText>}
      {error && <ThemedText style={styles.errorText}>{error}</ThemedText>}
    </View>
  );
}

const styles = StyleSheet.create({
  scrollView: {
    backgroundColor: PROFILE_UI_COLORS.surface,
  },
  content: {
    paddingHorizontal: Spacing.four,
    paddingTop: Spacing.two,
    paddingBottom: Spacing.six,
    gap: Spacing.four,
  },
  title: {
    fontSize: 22,
    fontWeight: '700',
    color: PROFILE_UI_COLORS.text,
    marginBottom: Spacing.one,
  },
  field: {
    gap: Spacing.two,
  },
  label: {
    fontWeight: '600',
    color: PROFILE_UI_COLORS.text,
  },
  hint: {
    fontSize: 13,
    lineHeight: 18,
    color: PROFILE_UI_COLORS.textSecondary,
  },
  input: {
    backgroundColor: PROFILE_UI_COLORS.field,
    color: PROFILE_UI_COLORS.text,
    borderRadius: 10,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.three,
    fontSize: 16,
  },
  // BirthDateField のデフォルト枠線を消す（エラー時の枠線は BirthDateField が付ける）
  birthDateInput: {
    borderWidth: 0,
  },
  inputError: {
    borderWidth: 1,
    borderColor: PROFILE_UI_COLORS.error,
  },
  textArea: {
    minHeight: 100,
    textAlignVertical: 'top',
  },
  errorText: {
    fontSize: 13,
    lineHeight: 18,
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
  radioDotSelected: {
    backgroundColor: PROFILE_UI_COLORS.accent,
  },
  radioDotUnselected: {
    backgroundColor: PROFILE_UI_COLORS.field,
  },
  radioLabel: {
    color: PROFILE_UI_COLORS.text,
  },
  submitButton: {
    alignSelf: 'center',
    minWidth: 210,
    backgroundColor: PROFILE_UI_COLORS.accent,
    paddingVertical: Spacing.three,
    paddingHorizontal: Spacing.four,
    borderRadius: 999,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.two,
    marginTop: Spacing.two,
  },
  submitButtonText: {
    color: PROFILE_UI_COLORS.onAccent,
    fontWeight: '700',
  },
  submitArrow: {
    color: PROFILE_UI_COLORS.onAccent,
    fontSize: 20,
    lineHeight: 22,
    fontWeight: '700',
  },
  disabled: {
    opacity: 0.45,
  },
  pressed: {
    opacity: 0.75,
  },
});
