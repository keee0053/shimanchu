import { zodResolver } from '@hookform/resolvers/zod';
import { Controller, useForm } from 'react-hook-form';
import { ActivityIndicator, Pressable, StyleSheet, TextInput, View } from 'react-native';

import { FormErrorText } from '@/presentation/components/form/form-field';
import { ThemedText } from '@/presentation/components/themed-text';
import { PROFILE_UI_COLORS } from '@/presentation/constants/profile';
import { Spacing } from '@/presentation/constants/theme';
import { useSignInWithPassword } from '@/presentation/queries/auth';
import { type DevLoginInput, devLoginSchema } from '@/presentation/schemas/dev-login';

/**
 * 開発用のログイン。ローカルの Supabase では Google ログインを使えないので、
 * テストユーザー（docs/SETUP.md の「ローカルのテストユーザーでログインする」）でログインする。
 * 開発ビルド（`__DEV__`）のログイン画面にだけ出す
 */
export function DevLoginForm() {
  const signIn = useSignInWithPassword();
  const {
    control,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<DevLoginInput>({
    resolver: zodResolver(devLoginSchema),
    defaultValues: { email: '', password: '' },
  });

  // ログインできたら、画面の振り分け（src/app/_layout.tsx）が初回設定かホームへ移す
  const onSubmit = (input: DevLoginInput) => {
    signIn.mutate(input, {
      onError: (error) => {
        setError('root', {
          message: `ログインできませんでした。${error instanceof Error ? error.message : ''}`,
        });
      },
    });
  };

  return (
    <View style={styles.container}>
      <View style={styles.field}>
        <ThemedText style={styles.label}>メールアドレス</ThemedText>
        <Controller
          control={control}
          name="email"
          render={({ field: { onChange, onBlur, value, ref } }) => (
            <TextInput
              ref={ref}
              accessibilityLabel="メールアドレス"
              placeholder="例: tester1@example.test"
              placeholderTextColor={PROFILE_UI_COLORS.textSecondary}
              autoCapitalize="none"
              autoCorrect={false}
              keyboardType="email-address"
              value={value}
              onChangeText={onChange}
              onBlur={onBlur}
              style={[styles.input, errors.email && styles.inputError]}
            />
          )}
        />
        {errors.email?.message && <FormErrorText message={errors.email.message} />}
      </View>

      <View style={styles.field}>
        <ThemedText style={styles.label}>パスワード</ThemedText>
        <Controller
          control={control}
          name="password"
          render={({ field: { onChange, onBlur, value, ref } }) => (
            <TextInput
              ref={ref}
              accessibilityLabel="パスワード"
              placeholderTextColor={PROFILE_UI_COLORS.textSecondary}
              autoCapitalize="none"
              autoCorrect={false}
              secureTextEntry
              value={value}
              onChangeText={onChange}
              onBlur={onBlur}
              style={[styles.input, errors.password && styles.inputError]}
            />
          )}
        />
        {errors.password?.message && <FormErrorText message={errors.password.message} />}
      </View>

      {errors.root?.message && <FormErrorText message={errors.root.message} />}

      <Pressable
        accessibilityRole="button"
        accessibilityState={{ disabled: signIn.isPending, busy: signIn.isPending }}
        disabled={signIn.isPending}
        onPress={() => void handleSubmit(onSubmit)()}
        style={({ pressed }) => [
          styles.button,
          signIn.isPending && styles.disabled,
          pressed && styles.pressed,
        ]}
      >
        {signIn.isPending ? (
          <ActivityIndicator color={PROFILE_UI_COLORS.onAccent} />
        ) : (
          <ThemedText style={styles.buttonText}>ログイン</ThemedText>
        )}
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: Spacing.four,
  },
  field: {
    gap: Spacing.two,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: PROFILE_UI_COLORS.text,
  },
  input: {
    backgroundColor: PROFILE_UI_COLORS.field,
    color: PROFILE_UI_COLORS.text,
    borderWidth: 1,
    borderColor: 'transparent',
    borderRadius: 10,
    paddingVertical: Spacing.three,
    paddingHorizontal: Spacing.three,
    fontSize: 16,
  },
  inputError: {
    borderColor: PROFILE_UI_COLORS.error,
  },
  // デザインどおり、ログインボタンは中央に小さめに置く
  button: {
    alignSelf: 'center',
    minWidth: 170,
    minHeight: 48,
    paddingHorizontal: Spacing.four,
    backgroundColor: PROFILE_UI_COLORS.accent,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 10,
    marginTop: Spacing.two,
  },
  buttonText: {
    color: PROFILE_UI_COLORS.onAccent,
    fontSize: 16,
    fontWeight: '700',
  },
  disabled: {
    opacity: 0.45,
  },
  pressed: {
    opacity: 0.75,
  },
});
