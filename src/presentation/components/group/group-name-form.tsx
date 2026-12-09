import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';

import { GROUP_RULES } from '@/domain/entities/group';
import { FormErrorText, FormField } from '@/presentation/components/form/form-field';
import { ThemedText } from '@/presentation/components/themed-text';
import { Spacing } from '@/presentation/constants/theme';
import { useTheme } from '@/presentation/hooks/use-theme';
import { useRenameGroup } from '@/presentation/queries/groups';
import { type GroupNameInput, groupNameSchema } from '@/presentation/schemas/group';

/** グループ名の変更（オーナーだけに出す。#28） */
export function GroupNameForm({ groupId, name }: { groupId: string; name: string }) {
  const theme = useTheme();
  const rename = useRenameGroup(groupId);
  const [saved, setSaved] = useState(false);
  const {
    control,
    handleSubmit,
    setError,
    reset,
    formState: { errors, isDirty },
  } = useForm<GroupNameInput>({
    resolver: zodResolver(groupNameSchema),
    defaultValues: { name },
  });
  const disabled = !isDirty || rename.isPending;

  const onSubmit = (input: GroupNameInput) => {
    // キーボードの完了ボタンからも送れるので、ここでも止める
    if (disabled) return;
    setSaved(false);
    rename.mutate(input.name, {
      onSuccess: () => {
        // 変更後の名前を、変更していない状態の値にする（もう一度押せないように）
        reset({ name: input.name });
        setSaved(true);
      },
      onError: () => {
        setError('root', {
          message:
            'グループ名を変更できませんでした。通信状況を確認して、もう一度お試しください。オーナーでなくなった場合は変更できません。',
        });
      },
    });
  };

  return (
    <View style={styles.form}>
      <FormField
        label="グループ名"
        required
        hint={`${GROUP_RULES.NAME_MAX_LENGTH}文字以内`}
        error={errors.name?.message}
      >
        <Controller
          control={control}
          name="name"
          render={({ field: { value, onChange, onBlur, ref } }) => (
            <TextInput
              ref={ref}
              accessibilityLabel="グループ名"
              // 変更中に書き換えると、成功したときに送った名前へ戻って消えてしまうので、編集させない
              editable={!rename.isPending}
              returnKeyType="done"
              onSubmitEditing={() => void handleSubmit(onSubmit)()}
              value={value}
              onChangeText={(text) => {
                setSaved(false);
                onChange(text);
              }}
              onBlur={onBlur}
              style={[styles.input, { color: theme.text }, errors.name && styles.inputError]}
            />
          )}
        />
      </FormField>

      {errors.root?.message && <FormErrorText message={errors.root.message} />}
      {saved && (
        <ThemedText type="small" themeColor="textSecondary">
          グループ名を変更しました。
        </ThemedText>
      )}

      <Pressable
        accessibilityRole="button"
        accessibilityState={{ disabled }}
        disabled={disabled}
        onPress={() => void handleSubmit(onSubmit)()}
        style={({ pressed }) => [
          styles.submitButton,
          disabled && styles.disabled,
          pressed && styles.pressed,
        ]}
      >
        <ThemedText style={styles.submitButtonText}>
          {rename.isPending ? '変更中...' : '名前を変更'}
        </ThemedText>
      </Pressable>
    </View>
  );
}

// TODO(#14): テーマカラーの整備にあわせてボタン・エラー色を共通テーマに統一する
const styles = StyleSheet.create({
  form: {
    gap: Spacing.three,
  },
  input: {
    borderWidth: 1,
    borderColor: '#94A3B8',
    borderRadius: 10,
    paddingVertical: Spacing.two + 2,
    paddingHorizontal: Spacing.three,
    fontSize: 16,
  },
  inputError: {
    borderColor: '#DC2626',
  },
  submitButton: {
    backgroundColor: '#0284C7',
    paddingVertical: Spacing.three,
    borderRadius: 12,
    alignItems: 'center',
  },
  submitButtonText: {
    color: '#FFFFFF',
    fontWeight: 700,
  },
  disabled: {
    opacity: 0.45,
  },
  pressed: {
    opacity: 0.75,
  },
});
