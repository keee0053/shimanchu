import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { GROUP_RULES } from '@/domain/entities/group';
import { FormErrorText } from '@/presentation/components/form/form-field';
import { PROFILE_UI_COLORS } from '@/presentation/constants/profile';
import { useRenameGroup } from '@/presentation/queries/groups';
import { type GroupNameInput, groupNameSchema } from '@/presentation/schemas/group';

/** グループ名の表示・変更（オーナーのみ編集可。#28） */
export function GroupNameForm({ groupId, name }: { groupId: string; name: string }) {
  const rename = useRenameGroup(groupId);
  const [editing, setEditing] = useState(false);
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
    if (disabled) return;
    setSaved(false);
    rename.mutate(input.name, {
      onSuccess: () => {
        reset({ name: input.name });
        setSaved(true);
        setEditing(false);
      },
      onError: () => {
        setError('root', {
          message:
            'グループ名を変更できませんでした。通信状況を確認して、もう一度お試しください。オーナーでなくなった場合は変更できません。',
        });
      },
    });
  };

  const handleCancel = () => {
    reset({ name });
    setEditing(false);
  };

  if (!editing) {
    return (
      <View style={styles.wrapper}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`チーム名 ${name} を編集`}
          onPress={() => {
            setSaved(false);
            setEditing(true);
          }}
          style={({ pressed }) => [styles.namePill, pressed && styles.pressed]}
        >
          <View style={styles.pillSpacer} />
          <Text numberOfLines={1} style={styles.namePillText}>
            {name}
          </Text>
          <View style={styles.pillIcon}>
            <PencilIcon />
          </View>
        </Pressable>
        {saved && <Text style={styles.savedText}>グループ名を変更しました。</Text>}
      </View>
    );
  }

  return (
    <View style={styles.editBox}>
      <Controller
        control={control}
        name="name"
        render={({ field: { value, onChange, onBlur, ref } }) => (
          <TextInput
            ref={ref}
            accessibilityLabel="グループ名"
            autoFocus
            editable={!rename.isPending}
            maxLength={GROUP_RULES.NAME_MAX_LENGTH}
            returnKeyType="done"
            onSubmitEditing={() => void handleSubmit(onSubmit)()}
            value={value}
            onChangeText={(text) => {
              setSaved(false);
              onChange(text);
            }}
            onBlur={onBlur}
            placeholder="グループ名"
            placeholderTextColor={PROFILE_UI_COLORS.textSecondary}
            style={[styles.input, errors.name && styles.inputError]}
          />
        )}
      />

      {errors.name?.message && <FormErrorText message={errors.name.message} />}
      {errors.root?.message && <FormErrorText message={errors.root.message} />}

      <View style={styles.editActions}>
        <Pressable
          accessibilityRole="button"
          disabled={rename.isPending}
          onPress={handleCancel}
          style={({ pressed }) => [styles.cancelButton, pressed && styles.pressed]}
        >
          <Text style={styles.cancelButtonText}>キャンセル</Text>
        </Pressable>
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
          <Text style={styles.submitButtonText}>{rename.isPending ? '変更中...' : '保存'}</Text>
        </Pressable>
      </View>
    </View>
  );
}

function PencilIcon() {
  return (
    <Svg width={18} height={18} viewBox="0 0 24 24" fill="none">
      <Path
        d="M16.862 3.487a2.121 2.121 0 1 1 3 3L7.5 18.85 3 20l1.15-4.5L16.862 3.487Z"
        stroke={PROFILE_UI_COLORS.text}
        strokeWidth={1.8}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <Path
        d="m14.5 5.85 3 3"
        stroke={PROFILE_UI_COLORS.text}
        strokeWidth={1.8}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    gap: 6,
  },
  namePill: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: PROFILE_UI_COLORS.field,
    borderRadius: 16,
    paddingVertical: 14,
    paddingHorizontal: 18,
  },
  pillSpacer: {
    width: 24,
  },
  namePillText: {
    flex: 1,
    textAlign: 'center',
    fontSize: 15,
    fontWeight: '600',
    color: PROFILE_UI_COLORS.text,
  },
  pillIcon: {
    width: 24,
    alignItems: 'flex-end',
  },
  savedText: {
    fontSize: 12,
    color: PROFILE_UI_COLORS.accentMutedText,
    textAlign: 'center',
  },
  editBox: {
    backgroundColor: PROFILE_UI_COLORS.field,
    borderRadius: 16,
    padding: 14,
    gap: 10,
  },
  input: {
    backgroundColor: PROFILE_UI_COLORS.surfaceCard,
    borderRadius: 12,
    paddingVertical: 10,
    paddingHorizontal: 14,
    fontSize: 15,
    color: PROFILE_UI_COLORS.text,
    borderWidth: 1,
    borderColor: '#EBD0A4',
  },
  inputError: {
    borderColor: PROFILE_UI_COLORS.error,
  },
  editActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 10,
  },
  cancelButton: {
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 999,
    backgroundColor: PROFILE_UI_COLORS.surfaceCard,
  },
  cancelButtonText: {
    fontSize: 13,
    fontWeight: '600',
    color: PROFILE_UI_COLORS.textSecondary,
  },
  submitButton: {
    backgroundColor: PROFILE_UI_COLORS.accent,
    paddingVertical: 8,
    paddingHorizontal: 20,
    borderRadius: 999,
    alignItems: 'center',
  },
  submitButtonText: {
    fontSize: 13,
    color: PROFILE_UI_COLORS.onAccent,
    fontWeight: '700',
  },
  disabled: {
    opacity: 0.45,
  },
  pressed: {
    opacity: 0.75,
  },
});
