import { zodResolver } from '@hookform/resolvers/zod';
import { router } from 'expo-router';
import { Controller, useForm } from 'react-hook-form';
import { StyleSheet, View } from 'react-native';

import { EMAIL_AUTH_RULES } from '@/domain/entities/email-auth';
import { AuthSubmitButton } from '@/presentation/components/auth/auth-submit-button';
import { AuthTextInput } from '@/presentation/components/auth/auth-text-input';
import { CreamFormField, FormErrorText } from '@/presentation/components/form/form-field';
import {
  AUTH_FAILURE_MESSAGES,
  AUTH_UNEXPECTED_ERROR_MESSAGE,
} from '@/presentation/constants/auth-messages';
import { Spacing } from '@/presentation/constants/theme';
import { useSignUpWithEmail } from '@/presentation/queries/auth';
import { type EmailSignUpInput, emailSignUpSchema } from '@/presentation/schemas/email-auth';

/** メールアドレスとパスワードでの新規登録。登録できたら、確認コードの入力画面に進む */
export function EmailSignUpForm() {
  const signUp = useSignUpWithEmail();
  const {
    control,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<EmailSignUpInput>({
    resolver: zodResolver(emailSignUpSchema),
    defaultValues: { email: '', password: '', passwordConfirmation: '' },
  });

  const onSubmit = ({ email, password }: EmailSignUpInput) => {
    signUp.mutate(
      { email, password },
      {
        onSuccess: (result) => {
          if (result.ok) {
            router.push({ pathname: '/email-verify', params: { email } });
            return;
          }
          const field = result.reason === 'weak_password' ? 'password' : 'root';
          setError(field, { message: AUTH_FAILURE_MESSAGES[result.reason] });
        },
        onError: () => setError('root', { message: AUTH_UNEXPECTED_ERROR_MESSAGE }),
      },
    );
  };

  return (
    <View style={styles.container}>
      <CreamFormField label="メールアドレス" error={errors.email?.message}>
        <Controller
          control={control}
          name="email"
          render={({ field: { onChange, onBlur, value, ref } }) => (
            <AuthTextInput
              ref={ref}
              tone="cream"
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
      </CreamFormField>

      <CreamFormField
        label="パスワード"
        hint={`${EMAIL_AUTH_RULES.PASSWORD_MIN_LENGTH}文字以上で、半角の英字と数字を両方入れてください`}
        error={errors.password?.message}
      >
        <Controller
          control={control}
          name="password"
          render={({ field: { onChange, onBlur, value, ref } }) => (
            <AuthTextInput
              ref={ref}
              tone="cream"
              accessibilityLabel="パスワード"
              secureTextEntry
              textContentType="newPassword"
              autoComplete="new-password"
              value={value}
              onChangeText={onChange}
              onBlur={onBlur}
              hasError={errors.password != null}
            />
          )}
        />
      </CreamFormField>

      <CreamFormField label="パスワード（確認）" error={errors.passwordConfirmation?.message}>
        <Controller
          control={control}
          name="passwordConfirmation"
          render={({ field: { onChange, onBlur, value, ref } }) => (
            <AuthTextInput
              ref={ref}
              tone="cream"
              accessibilityLabel="パスワード（確認）"
              secureTextEntry
              textContentType="newPassword"
              autoComplete="new-password"
              value={value}
              onChangeText={onChange}
              onBlur={onBlur}
              hasError={errors.passwordConfirmation != null}
            />
          )}
        />
      </CreamFormField>

      {errors.root?.message && <FormErrorText message={errors.root.message} />}

      <AuthSubmitButton
        label="メールアドレスで新規登録"
        tone="cream"
        isPending={signUp.isPending}
        onPress={() => void handleSubmit(onSubmit)()}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: Spacing.three + 4,
  },
});
