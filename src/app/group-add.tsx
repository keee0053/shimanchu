import { zodResolver } from '@hookform/resolvers/zod';
import { router } from 'expo-router';
import { Controller, useForm } from 'react-hook-form';
import { Pressable, ScrollView, StyleSheet, TextInput } from 'react-native';

import { GROUP_RULES } from '@/domain/entities/group';
import { FormErrorText, FormField } from '@/presentation/components/form/form-field';
import { ThemedText } from '@/presentation/components/themed-text';
import { ThemedView } from '@/presentation/components/themed-view';
import { Spacing } from '@/presentation/constants/theme';
import { useCurrentGroup } from '@/presentation/hooks/use-current-group';
import { useTheme } from '@/presentation/hooks/use-theme';
import { useCreateGroup } from '@/presentation/queries/groups';
import { type CreateGroupInput, createGroupSchema } from '@/presentation/schemas/group';

/**
 * グループ追加（モーダル）。グループを新しく作る。
 * 届いている招待から参加するタブは #27 で足す
 */
export default function GroupAddModal() {
  const theme = useTheme();
  const createGroup = useCreateGroup();
  const { ready, openGroup } = useCurrentGroup();
  // 最後に開いたグループを読み込み終わるまでは作成しない（作成したグループを開いても、あとから読み込んだ値で上書きされるため）
  const disabled = !ready || createGroup.isPending;
  const {
    control,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<CreateGroupInput>({
    resolver: zodResolver(createGroupSchema),
    defaultValues: { name: '' },
  });

  const onSubmit = (input: CreateGroupInput) => {
    // キーボードの完了ボタンからも送れるので、ここでも止める（作成中に送って同じグループを2つ作らないように）
    if (disabled) return;
    createGroup.mutate(input.name, {
      onSuccess: (groupId) => {
        // 作成したグループの島をホームで開く
        openGroup(groupId);
        router.back();
      },
      onError: () => {
        // Web では Alert が表示されないため、フォームの中にエラーを出す
        setError('root', {
          message: 'グループを作成できませんでした。通信状況を確認して、もう一度お試しください。',
        });
      },
    });
  };

  return (
    <ThemedView style={styles.container}>
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        keyboardShouldPersistTaps="handled"
        automaticallyAdjustKeyboardInsets
        contentContainerStyle={styles.content}
      >
        <ThemedText type="subtitle">新しく作る</ThemedText>
        <ThemedText type="small" themeColor="textSecondary">
          作ったあとに、友達をグループに招待できます。
        </ThemedText>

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
                placeholder="例: ゼミのみんな"
                placeholderTextColor={theme.textSecondary}
                returnKeyType="done"
                onSubmitEditing={() => void handleSubmit(onSubmit)()}
                value={value}
                onChangeText={onChange}
                onBlur={onBlur}
                style={[styles.input, { color: theme.text }, errors.name && styles.inputError]}
              />
            )}
          />
        </FormField>

        {errors.root?.message && <FormErrorText message={errors.root.message} />}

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
            {createGroup.isPending ? '作成中...' : 'グループを作成'}
          </ThemedText>
        </Pressable>
      </ScrollView>
    </ThemedView>
  );
}

// TODO(#14): テーマカラーの整備にあわせてボタン・エラー色を共通テーマに統一する
const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    padding: Spacing.four,
    gap: Spacing.four,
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
