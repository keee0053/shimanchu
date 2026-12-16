import { zodResolver } from '@hookform/resolvers/zod';
import { Link, router } from 'expo-router';
import { Controller, useForm } from 'react-hook-form';
import { Pressable, StyleSheet, View } from 'react-native';

import { AuthSubmitButton } from '@/presentation/components/auth/auth-submit-button';
import { AuthTextInput } from '@/presentation/components/auth/auth-text-input';
import { FormErrorText, FormField } from '@/presentation/components/form/form-field';
import { ThemedText } from '@/presentation/components/themed-text';
import { Spacing } from '@/presentation/constants/theme';
import {
  AUTH_FAILURE_MESSAGES,
  AUTH_UNEXPECTED_ERROR_MESSAGE,
} from '@/presentation/constants/auth-messages';
import { useResendSignUpCode, useSignInWithPassword } from '@/presentation/queries/auth';
import { type EmailSignInInput, emailSignInSchema } from '@/presentation/schemas/email-auth';

/**
 * メールアドレスとパスワードでのログイン。ログインできたら、画面の振り分け（src/app/_layout.tsx）が初回設定かホームへ移す。
 * 登録したがメールアドレスの確認が済んでいなければ、確認コードを送り直して入力画面に進む
 */
export function EmailSignInForm() {
  const signIn = useSignInWithPassword();
  const resend = useResendSignUpCode();
  const {
    control,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<EmailSignInInput>({
    resolver: zodResolver(emailSignInSchema),
    defaultValues: { email: '', password: '' },
  });

  const isPending = signIn.isPending || resend.isPending;

  const goToVerification = (email: string) => {
    // 送りすぎで断られても、前に届いたコードを入力できるので、入力画面には進む（送り直しは入力画面でもできる）
    resend.mutate(email, {
      onSettled: () => router.push({ pathname: '/email-verify', params: { email } }),
    });
  };

  const onSubmit = ({ email, password }: EmailSignInInput) => {
    signIn.mutate(
      { email, password },
      {
        onSuccess: (result) => {
          if (result.ok) return;
          if (result.reason === 'email_not_confirmed') {
            goToVerification(email);
            return;
          }
          setError('root', { message: AUTH_FAILURE_MESSAGES[result.reason] });
        },
        onError: () => setError('root', { message: AUTH_UNEXPECTED_ERROR_MESSAGE }),
      },
    );
  };

  return (
    <View style={styles.container}>
      <FormField label="メールアドレス" error={errors.email?.message}>
        <Controller
          control={control}
          name="email"
          render={({ field: { onChange, onBlur, value, ref } }) => (
            <AuthTextInput
              ref={ref}
              accessibilityLabel="メールアドレス"
              placeholder="例: shimanchu@example.com"
              keyboardType="email-address"
              textContentType="emailAddress"
              autoComplete="email"
              value={value}
              onChangeText={onChange}
              onBlur={onBlur}
              hasError={errors.email != null}
            />
          )}
        />
      </FormField>

      <FormField label="パスワード" error={errors.password?.message}>
        <Controller
          control={control}
          name="password"
          render={({ field: { onChange, onBlur, value, ref } }) => (
            <AuthTextInput
              ref={ref}
              accessibilityLabel="パスワード"
              secureTextEntry
              textContentType="password"
              autoComplete="current-password"
              value={value}
              onChangeText={onChange}
              onBlur={onBlur}
              hasError={errors.password != null}
            />
          )}
        />
      </FormField>

      {errors.root?.message && <FormErrorText message={errors.root.message} />}

      <AuthSubmitButton
        label="メールアドレスでログイン"
        isPending={isPending}
        onPress={() => void handleSubmit(onSubmit)()}
      />

      <Link href="/password-reset" asChild>
        <Pressable
          accessibilityRole="link"
          style={({ pressed }) => [styles.forgot, pressed && styles.pressed]}
        >
          <ThemedText type="small" style={styles.link}>
            パスワードを忘れた方
          </ThemedText>
        </Pressable>
      </Link>
    </View>
  );
}

// TODO(#14): テーマカラーの整備にあわせてリンクの色を共通テーマに統一する
const styles = StyleSheet.create({
  container: {
    gap: Spacing.three,
  },
  forgot: {
    alignSelf: 'center',
    paddingVertical: Spacing.one,
  },
  link: {
    color: '#0284C7',
    textDecorationLine: 'underline',
  },
  pressed: {
    opacity: 0.75,
  },
});
