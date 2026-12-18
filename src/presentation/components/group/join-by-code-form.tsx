import { zodResolver } from '@hookform/resolvers/zod';
import { useRef, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { Keyboard, Pressable, StyleSheet, TextInput, View } from 'react-native';

import type { JoinByCodeResult } from '@/domain/entities/group-join-request';
import { FormErrorText } from '@/presentation/components/form/form-field';
import { ThemedText } from '@/presentation/components/themed-text';
import { PROFILE_UI_COLORS } from '@/presentation/constants/profile';
import { Spacing } from '@/presentation/constants/theme';
import { useRequestJoinByCode } from '@/presentation/queries/group-join-requests';
import {
  type GroupInviteCodeInput,
  type GroupInviteCodeOutput,
  groupInviteCodeSchema,
} from '@/presentation/schemas/group';

/** 申請を送った結果の文言。申請できたときだけ成功の色で出す */
function resultMessage(result: JoinByCodeResult): { text: string; ok: boolean } {
  switch (result.status) {
    case 'requested':
      return {
        text: `「${result.groupName}」に参加申請を送りました。メンバーが承認すると参加できます。`,
        ok: true,
      };
    case 'already_requested':
      return {
        text: `「${result.groupName}」にはもう参加申請を送っています。メンバーの承認を待ってください。`,
        ok: true,
      };
    case 'already_member':
      return { text: `「${result.groupName}」にはもう参加しています。`, ok: true };
    case 'invalid_code':
      return {
        text: 'このコードの島は見つかりませんでした。コードが合っているか、作り直されていないか確認してください。',
        ok: false,
      };
    case 'account_deletion_requested':
      return {
        text: 'アカウントの削除を申し込んでいるため、参加申請を送れません。',
        ok: false,
      };
    case 'rate_limited':
      return {
        text: 'コードの間違いが続いたため、しばらく送れません。1時間ほどたってからお試しください。',
        ok: false,
      };
  }
}

/** 招待コードを入れて参加申請を送るフォーム（#186） */
export function JoinByCodeForm() {
  const requestJoin = useRequestJoinByCode();
  const [result, setResult] = useState<{ text: string; ok: boolean } | null>(null);
  // 送信キーとボタンをほぼ同時に押したときに2回送らないよう、送信中かを同期的に持つ
  // （isPending は次の描画まで変わらず、handleSubmit は入力の確かめを待つので間に合わない）
  const submittingRef = useRef(false);
  const {
    control,
    handleSubmit,
    reset,
    setError,
    clearErrors,
    formState: { errors },
  } = useForm<GroupInviteCodeInput, unknown, GroupInviteCodeOutput>({
    resolver: zodResolver(groupInviteCodeSchema),
    defaultValues: { code: '' },
  });

  const onSubmit = ({ code }: GroupInviteCodeOutput) => {
    // キーボードの送信キーからも送れるので、ここで止める（同じ申請を続けて送らないように）
    if (submittingRef.current) return;
    submittingRef.current = true;
    setResult(null);
    requestJoin.mutate(code, {
      onSettled: () => {
        submittingRef.current = false;
      },
      onSuccess: (joinResult) => {
        setResult(resultMessage(joinResult));
        if (joinResult.status === 'requested') reset();
        // 結果のメッセージや申請中の一覧がキーボードに隠れないよう閉じる（#229）。
        // コードが違うときは直して送り直すので、入力の確かめのエラーと同じく開いたままにする
        if (joinResult.status !== 'invalid_code') Keyboard.dismiss();
      },
      onError: () =>
        setError('root', {
          message: '参加申請を送れませんでした。通信状況を確認して、もう一度お試しください。',
        }),
    });
  };

  return (
    <View style={styles.form}>
      <Controller
        control={control}
        name="code"
        render={({ field: { value, onChange, onBlur, ref } }) => (
          <TextInput
            ref={ref}
            accessibilityLabel="招待コード"
            placeholder="例: ABCD-2345"
            placeholderTextColor={PROFILE_UI_COLORS.textSecondary}
            autoCapitalize="characters"
            autoCorrect={false}
            returnKeyType="send"
            // 送信キーで送っても、キーボードはここでは閉じない。申請を送った結果が出たときに onSubmit で閉じる。
            // 入力の確かめのエラー・コードが違う・通信エラーのときは、直して送り直せるよう開いたままにする（#229）
            submitBehavior="submit"
            onSubmitEditing={() => void handleSubmit(onSubmit)()}
            value={value}
            onChangeText={(text) => {
              onChange(text);
              setResult(null);
              clearErrors('root');
            }}
            onBlur={onBlur}
            style={[styles.input, errors.code && styles.inputError]}
          />
        )}
      />
      {errors.code?.message && <FormErrorText message={errors.code.message} />}
      {errors.root?.message && <FormErrorText message={errors.root.message} />}
      {result &&
        (result.ok ? (
          <ThemedText style={styles.resultText}>{result.text}</ThemedText>
        ) : (
          <FormErrorText message={result.text} />
        ))}

      <Pressable
        accessibilityRole="button"
        accessibilityState={{ disabled: requestJoin.isPending, busy: requestJoin.isPending }}
        disabled={requestJoin.isPending}
        onPress={() => void handleSubmit(onSubmit)()}
        style={({ pressed }) => [
          styles.submitButton,
          requestJoin.isPending && styles.disabled,
          pressed && styles.pressed,
        ]}
      >
        <ThemedText style={styles.submitButtonText}>
          {requestJoin.isPending ? '送信中...' : '参加申請を送る'}
        </ThemedText>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  form: {
    gap: Spacing.two,
  },
  input: {
    backgroundColor: PROFILE_UI_COLORS.field,
    color: PROFILE_UI_COLORS.text,
    borderWidth: 1,
    borderColor: 'transparent',
    borderRadius: 10,
    paddingVertical: Spacing.three,
    paddingHorizontal: Spacing.three,
    fontSize: 15,
  },
  inputError: {
    borderColor: PROFILE_UI_COLORS.error,
  },
  resultText: {
    fontSize: 13,
    lineHeight: 19,
    color: PROFILE_UI_COLORS.accentMutedText,
  },
  submitButton: {
    alignSelf: 'center',
    minWidth: 200,
    backgroundColor: PROFILE_UI_COLORS.accent,
    paddingVertical: 14,
    paddingHorizontal: Spacing.five,
    borderRadius: 999,
    alignItems: 'center',
    marginTop: Spacing.one,
  },
  submitButtonText: {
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
