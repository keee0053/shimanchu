import { zodResolver } from '@hookform/resolvers/zod';
import { Controller, useForm } from 'react-hook-form';
import { StyleSheet, View } from 'react-native';

import { EMAIL_AUTH_RULES } from '@/domain/entities/email-auth';
import { AuthScreenContainer } from '@/presentation/components/auth/auth-screen-container';
import { AuthSubmitButton } from '@/presentation/components/auth/auth-submit-button';
import { AuthTextInput } from '@/presentation/components/auth/auth-text-input';
import { FormErrorText, FormField } from '@/presentation/components/form/form-field';
import { Spacing } from '@/presentation/constants/theme';
import {
  AUTH_FAILURE_MESSAGES,
  AUTH_UNEXPECTED_ERROR_MESSAGE,
} from '@/presentation/constants/auth-messages';
import { useUpdatePassword } from '@/presentation/queries/auth';
import { type NewPasswordInput, newPasswordSchema } from '@/presentation/schemas/email-auth';

/**
 * パスワードの再設定で、新しいパスワードを決める。確認コードでログインした直後にだけ開く。
 * 決めたら、画面の振り分け（src/app/_layout.tsx）が初回設定かホームへ移す
 */
export default function PasswordNewScreen() {
  const updatePassword = useUpdatePassword();
  const {
    control,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<NewPasswordInput>({
    resolver: zodResolver(newPasswordSchema),
    defaultValues: { password: '', passwordConfirmation: '' },
  });

  const onSubmit = ({ password }: NewPasswordInput) => {
    updatePassword.mutate(password, {
      onSuccess: (result) => {
        if (!result.ok) setError('password', { message: AUTH_FAILURE_MESSAGES[result.reason] });
      },
      onError: () => setError('root', { message: AUTH_UNEXPECTED_ERROR_MESSAGE }),
    });
  };

  return (
    <AuthScreenContainer title="新しいパスワード">
      <View style={styles.form}>
        <FormField
          label="新しいパスワード"
          hint={`${EMAIL_AUTH_RULES.PASSWORD_MIN_LENGTH}文字以上で、半角の英字と数字を両方入れてください`}
          error={errors.password?.message}
        >
          <Controller
            control={control}
            name="password"
            render={({ field: { onChange, onBlur, value, ref } }) => (
              <AuthTextInput
                ref={ref}
                accessibilityLabel="新しいパスワード"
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
        </FormField>

        <FormField label="新しいパスワード（確認）" error={errors.passwordConfirmation?.message}>
          <Controller
            control={control}
            name="passwordConfirmation"
            render={({ field: { onChange, onBlur, value, ref } }) => (
              <AuthTextInput
                ref={ref}
                accessibilityLabel="新しいパスワード（確認）"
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
        </FormField>

        {errors.root?.message && <FormErrorText message={errors.root.message} />}

        <AuthSubmitButton
          label="パスワードを変更する"
          isPending={updatePassword.isPending}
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
