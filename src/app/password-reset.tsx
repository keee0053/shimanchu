import { zodResolver } from '@hookform/resolvers/zod';
import { router } from 'expo-router';
import { Controller, useForm } from 'react-hook-form';
import { StyleSheet, View } from 'react-native';

import { AuthScreenContainer } from '@/presentation/components/auth/auth-screen-container';
import { AuthSubmitButton } from '@/presentation/components/auth/auth-submit-button';
import { AuthTextInput } from '@/presentation/components/auth/auth-text-input';
import { FormErrorText, FormField } from '@/presentation/components/form/form-field';
import { Spacing } from '@/presentation/constants/theme';
import {
  AUTH_FAILURE_MESSAGES,
  AUTH_UNEXPECTED_ERROR_MESSAGE,
} from '@/presentation/constants/auth-messages';
import { useSendPasswordResetCode } from '@/presentation/queries/auth';
import {
  type PasswordResetRequestInput,
  passwordResetRequestSchema,
} from '@/presentation/schemas/email-auth';

/** パスワードの再設定。登録したメールアドレスに確認コードを送り、入力画面に進む */
export default function PasswordResetScreen() {
  const sendCode = useSendPasswordResetCode();
  const {
    control,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<PasswordResetRequestInput>({
    resolver: zodResolver(passwordResetRequestSchema),
    defaultValues: { email: '' },
  });

  const onSubmit = ({ email }: PasswordResetRequestInput) => {
    sendCode.mutate(email, {
      onSuccess: (result) => {
        if (result.ok) {
          router.push({ pathname: '/password-reset-code', params: { email } });
          return;
        }
        setError('root', { message: AUTH_FAILURE_MESSAGES[result.reason] });
      },
      onError: () => setError('root', { message: AUTH_UNEXPECTED_ERROR_MESSAGE }),
    });
  };

  return (
    <AuthScreenContainer
      title="パスワードの再設定"
      description="登録したメールアドレスに確認コードを送ります。Google で登録した場合も、ここでパスワードを決めるとメールアドレスでログインできるようになります。"
    >
      <View style={styles.form}>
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

        {errors.root?.message && <FormErrorText message={errors.root.message} />}

        <AuthSubmitButton
          label="確認コードを送る"
          isPending={sendCode.isPending}
          onPress={() => void handleSubmit(onSubmit)()}
        />
      </View>
    </AuthScreenContainer>
  );
}

const styles = StyleSheet.create({
  form: {
    gap: Spacing.three,
  },
});
