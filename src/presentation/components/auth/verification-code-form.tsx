import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { Pressable, StyleSheet, View } from 'react-native';

import type { SendCodeResult, VerifyCodeResult } from '@/domain/repositories/auth-repository';
import { EMAIL_AUTH_RULES } from '@/domain/entities/email-auth';
import { AuthSubmitButton } from '@/presentation/components/auth/auth-submit-button';
import { AuthTextInput } from '@/presentation/components/auth/auth-text-input';
import { FormErrorText, FormField } from '@/presentation/components/form/form-field';
import { ThemedText } from '@/presentation/components/themed-text';
import { PROFILE_UI_COLORS } from '@/presentation/constants/profile';
import { Spacing } from '@/presentation/constants/theme';
import {
  AUTH_FAILURE_MESSAGES,
  AUTH_UNEXPECTED_ERROR_MESSAGE,
} from '@/presentation/constants/auth-messages';
import {
  type VerificationCodeInput,
  verificationCodeSchema,
} from '@/presentation/schemas/email-auth';

type VerificationCodeFormProps = {
  /** コードを送ったメールアドレス（案内に出す） */
  email: string;
  submitLabel: string;
  onVerify: (code: string) => Promise<VerifyCodeResult>;
  onResend: () => Promise<SendCodeResult>;
};

/** メールで届いた確認コードを入力するフォーム。新規登録の確認とパスワードの再設定で使う */
export function VerificationCodeForm({
  email,
  submitLabel,
  onVerify,
  onResend,
}: VerificationCodeFormProps) {
  const [resendMessage, setResendMessage] = useState<string | null>(null);
  const [isResending, setIsResending] = useState(false);
  const {
    control,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<VerificationCodeInput>({
    resolver: zodResolver(verificationCodeSchema),
    defaultValues: { code: '' },
  });

  const onSubmit = async ({ code }: VerificationCodeInput) => {
    setResendMessage(null);
    try {
      const result = await onVerify(code);
      // 正しければログインした状態になり、画面の振り分け（src/app/_layout.tsx）が次の画面へ移す
      if (!result.ok) setError('code', { message: AUTH_FAILURE_MESSAGES[result.reason] });
    } catch {
      setError('root', { message: AUTH_UNEXPECTED_ERROR_MESSAGE });
    }
  };

  const handleResend = async () => {
    setIsResending(true);
    setResendMessage(null);
    try {
      const result = await onResend();
      setResendMessage(
        result.ok ? '確認コードを送り直しました。' : AUTH_FAILURE_MESSAGES[result.reason],
      );
    } catch {
      setResendMessage(AUTH_UNEXPECTED_ERROR_MESSAGE);
    } finally {
      setIsResending(false);
    }
  };

  return (
    <View style={styles.container}>
      <ThemedText type="small" themeColor="textSecondary">
        {email} に{EMAIL_AUTH_RULES.VERIFICATION_CODE_LENGTH}
        桁の確認コードを送りました。メールに書かれたコードを入力してください。届かないときは、迷惑メールのフォルダもご確認ください。
      </ThemedText>

      <FormField label="確認コード" error={errors.code?.message}>
        <Controller
          control={control}
          name="code"
          render={({ field: { onChange, onBlur, value, ref } }) => (
            <AuthTextInput
              ref={ref}
              accessibilityLabel="確認コード"
              placeholder="123456"
              keyboardType="number-pad"
              textContentType="oneTimeCode"
              autoComplete="one-time-code"
              maxLength={EMAIL_AUTH_RULES.VERIFICATION_CODE_LENGTH}
              value={value}
              onChangeText={onChange}
              onBlur={onBlur}
              hasError={errors.code != null}
            />
          )}
        />
      </FormField>

      {errors.root?.message && <FormErrorText message={errors.root.message} />}

      <AuthSubmitButton
        label={submitLabel}
        isPending={isSubmitting}
        onPress={() => void handleSubmit(onSubmit)()}
      />

      <Pressable
        accessibilityRole="button"
        accessibilityState={{ disabled: isResending, busy: isResending }}
        disabled={isResending}
        onPress={() => void handleResend()}
        style={({ pressed }) => [styles.resend, (pressed || isResending) && styles.pressed]}
      >
        <ThemedText type="smallBold" style={styles.link}>
          確認コードを送り直す
        </ThemedText>
      </Pressable>

      {resendMessage && (
        <ThemedText type="small" themeColor="textSecondary" style={styles.centerText}>
          {resendMessage}
        </ThemedText>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: Spacing.four,
  },
  resend: {
    alignSelf: 'center',
    paddingVertical: Spacing.two,
  },
  link: {
    color: PROFILE_UI_COLORS.accentMutedText,
    textDecorationLine: 'underline',
  },
  centerText: {
    textAlign: 'center',
  },
  pressed: {
    opacity: 0.75,
  },
});
