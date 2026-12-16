import { zodResolver } from '@hookform/resolvers/zod';
import { Controller, useForm } from 'react-hook-form';
import { ActivityIndicator, Pressable, StyleSheet, TextInput, View } from 'react-native';

import { FormErrorText, FormField } from '@/presentation/components/form/form-field';
import { ThemedText } from '@/presentation/components/themed-text';
import { Spacing } from '@/presentation/constants/theme';
import { useTheme } from '@/presentation/hooks/use-theme';
import { useSignInWithPassword } from '@/presentation/queries/auth';
import { type DevLoginInput, devLoginSchema } from '@/presentation/schemas/dev-login';

/**
 * 開発用のログイン。ローカルの Supabase では Google ログインを使えないので、
 * テストユーザー（docs/SETUP.md の「ローカルのテストユーザーでログインする」）でログインする。
 * 開発ビルド（`__DEV__`）のログイン画面にだけ出す
 */
export function DevLoginForm() {
  const theme = useTheme();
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
      onSuccess: (result) => {
        if (!result.ok)
          setError('root', { message: `ログインできませんでした。（${result.reason}）` });
      },
      onError: (error) => {
        setError('root', {
          message: `ログインできませんでした。${error instanceof Error ? error.message : ''}`,
        });
      },
    });
  };

  const inputStyle = [styles.input, { backgroundColor: theme.field, color: theme.text }];

  return (
    <View style={styles.container}>
      <FormField label="メールアドレス" error={errors.email?.message}>
        <Controller
          control={control}
          name="email"
          render={({ field: { onChange, onBlur, value, ref } }) => (
            <TextInput
              ref={ref}
              accessibilityLabel="メールアドレス"
              placeholder="例: tester1@example.test"
              placeholderTextColor={theme.textSecondary}
              autoCapitalize="none"
              autoCorrect={false}
              keyboardType="email-address"
              value={value}
              onChangeText={onChange}
              onBlur={onBlur}
              style={[inputStyle, errors.email && styles.inputError]}
            />
          )}
        />
      </FormField>

      <FormField label="パスワード" error={errors.password?.message}>
        <Controller
          control={control}
          name="password"
          render={({ field: { onChange, onBlur, value, ref } }) => (
            <TextInput
              ref={ref}
              accessibilityLabel="パスワード"
              placeholderTextColor={theme.textSecondary}
              autoCapitalize="none"
              autoCorrect={false}
              secureTextEntry
              value={value}
              onChangeText={onChange}
              onBlur={onBlur}
              style={[inputStyle, errors.password && styles.inputError]}
            />
          )}
        />
      </FormField>

      {errors.root?.message && <FormErrorText message={errors.root.message} />}

      <Pressable
        accessibilityRole="button"
        accessibilityState={{ disabled: signIn.isPending, busy: signIn.isPending }}
        disabled={signIn.isPending}
        onPress={() => void handleSubmit(onSubmit)()}
        style={({ pressed }) => [
          styles.button,
          { backgroundColor: theme.accent },
          signIn.isPending && styles.disabled,
          pressed && styles.pressed,
        ]}
      >
        {signIn.isPending ? (
          <ActivityIndicator color={theme.onAccent} />
        ) : (
          <ThemedText themeColor="onAccent" style={styles.buttonText}>
            ログイン
          </ThemedText>
        )}
      </Pressable>
    </View>
  );
}

// TODO(#14): エラーの色もテーマの整備にあわせて共通テーマに統一する
const styles = StyleSheet.create({
  container: {
    gap: Spacing.three,
  },
  input: {
    // エラーのときだけ枠線の色を付ける
    borderWidth: 1,
    borderColor: 'transparent',
    borderRadius: 10,
    paddingVertical: Spacing.two + 2,
    paddingHorizontal: Spacing.three,
    fontSize: 16,
  },
  inputError: {
    borderColor: '#DC2626',
  },
  // デザインどおり、ログインボタンは中央に小さめに置く
  button: {
    alignSelf: 'center',
    minWidth: 160,
    minHeight: 44,
    paddingHorizontal: Spacing.four,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 10,
    marginTop: Spacing.two,
  },
  buttonText: {
    fontWeight: 700,
  },
  disabled: {
    opacity: 0.45,
  },
  pressed: {
    opacity: 0.75,
  },
});
