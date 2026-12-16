import { zodResolver } from '@hookform/resolvers/zod';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';

import { GROUP_RULES } from '@/domain/entities/group';
import { FormErrorText } from '@/presentation/components/form/form-field';
import { ReceivedInvitations } from '@/presentation/components/group/received-invitations';
import { ThemedText } from '@/presentation/components/themed-text';
import { PROFILE_UI_COLORS } from '@/presentation/constants/profile';
import { Spacing } from '@/presentation/constants/theme';
import { useCurrentGroup } from '@/presentation/hooks/use-current-group';
import { useReceivedInvitations } from '@/presentation/queries/group-invitations';
import { useCreateGroup } from '@/presentation/queries/groups';
import { type GroupNameInput, groupNameSchema } from '@/presentation/schemas/group';

type Tab = 'create' | 'invitations';

/**
 * グループ追加（モーダル）。「新しい島を追加（作成）」と「コードで参加・届いている招待」を切り替える（#26・#27・#140）
 */
export default function GroupAddModal() {
  const { tab: initialTab } = useLocalSearchParams<{ tab?: string }>();
  const [tab, setTab] = useState<Tab>(initialTab === 'invitations' ? 'invitations' : 'create');
  const invitations = useReceivedInvitations();
  const invitationCount = invitations.data?.length ?? 0;

  return (
    <View style={styles.container}>
      <Stack.Screen
        options={{
          headerShown: false,
          contentStyle: { backgroundColor: PROFILE_UI_COLORS.surface },
        }}
      />
      <SafeAreaView edges={['top', 'bottom']} style={styles.flex}>
        <ScrollView
          style={styles.flex}
          contentInsetAdjustmentBehavior="automatic"
          keyboardShouldPersistTaps="handled"
          automaticallyAdjustKeyboardInsets
          contentContainerStyle={styles.content}
        >
          {/* 両方のタブを出したまま、表示だけを切り替える。
              隠したタブを外すと、入力中のグループ名が消え、作成・参加の途中で切り替えたときに
              完了後の処理（グループを開いて閉じる）が動かなくなるため */}
          <View style={tab !== 'create' && styles.hidden}>
            <CreateGroupCard
              onSwitchToJoin={() => setTab('invitations')}
              invitationCount={invitationCount}
            />
          </View>
          <View style={tab !== 'invitations' && styles.hidden}>
            <JoinGroupCard onSwitchToCreate={() => setTab('create')} />
          </View>
        </ScrollView>
      </SafeAreaView>
    </View>
  );
}

/** グループを新しく作るカード（新しい島を追加） */
function CreateGroupCard({
  onSwitchToJoin,
  invitationCount,
}: {
  onSwitchToJoin: () => void;
  invitationCount: number;
}) {
  const createGroup = useCreateGroup();
  const { ready, openGroup } = useCurrentGroup();
  // 最後に開いたグループを読み込み終わるまでは作成しない（作成したグループを開いても、あとから読み込んだ値で上書きされるため）
  const disabled = !ready || createGroup.isPending;
  const {
    control,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<GroupNameInput>({
    resolver: zodResolver(groupNameSchema),
    defaultValues: { name: '' },
  });

  const onSubmit = (input: GroupNameInput) => {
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
    <View style={styles.cardWrap}>
      <View style={styles.modalCard}>
        <View style={styles.cardHeader}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="閉じる"
            hitSlop={Spacing.two}
            onPress={() => router.back()}
            style={({ pressed }) => [styles.closeButton, pressed && styles.pressed]}
          >
            <CloseIcon color={PROFILE_UI_COLORS.text} />
          </Pressable>
          <ThemedText style={styles.cardTitle}>新しい島を追加</ThemedText>
        </View>

        <View style={styles.iconBox}>
          <ThemedText style={styles.iconBoxText}>あいこん</ThemedText>
        </View>

        <View style={styles.inputGroup}>
          <Controller
            control={control}
            name="name"
            render={({ field: { value, onChange, onBlur, ref } }) => (
              <TextInput
                ref={ref}
                accessibilityLabel="グループ名"
                placeholder="グループ名"
                placeholderTextColor={PROFILE_UI_COLORS.textSecondary}
                maxLength={GROUP_RULES.NAME_MAX_LENGTH}
                returnKeyType="done"
                onSubmitEditing={() => void handleSubmit(onSubmit)()}
                value={value}
                onChangeText={onChange}
                onBlur={onBlur}
                style={[styles.input, errors.name && styles.inputError]}
              />
            )}
          />
          {errors.name?.message && <FormErrorText message={errors.name.message} />}
          {errors.root?.message && <FormErrorText message={errors.root.message} />}
        </View>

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
            {createGroup.isPending ? '作成中...' : '島をつくる'}
          </ThemedText>
        </Pressable>
      </View>

      <Pressable
        accessibilityRole="button"
        onPress={onSwitchToJoin}
        style={({ pressed }) => [styles.switchLink, pressed && styles.pressed]}
      >
        <ThemedText style={styles.switchLinkText}>
          {invitationCount > 0
            ? `コード・招待で参加する（${invitationCount}件）`
            : 'コード・招待で参加する'}
        </ThemedText>
      </Pressable>
    </View>
  );
}

/** 既存の島に参加するカード（コードで参加＋届いている招待） */
function JoinGroupCard({ onSwitchToCreate }: { onSwitchToCreate: () => void }) {
  const [inviteCode, setInviteCode] = useState('');

  return (
    <View style={styles.cardWrap}>
      <View style={styles.modalCard}>
        <View style={styles.cardHeader}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="閉じる"
            hitSlop={Spacing.two}
            onPress={() => router.back()}
            style={({ pressed }) => [styles.closeButton, pressed && styles.pressed]}
          >
            <CloseIcon color={PROFILE_UI_COLORS.text} />
          </Pressable>
          <ThemedText style={styles.cardTitle}>コードで参加</ThemedText>
        </View>

        <View style={styles.inputGroup}>
          <TextInput
            accessibilityLabel="招待コード"
            placeholder="招待コードを入力"
            placeholderTextColor={PROFILE_UI_COLORS.textSecondary}
            autoCapitalize="none"
            autoCorrect={false}
            value={inviteCode}
            onChangeText={setInviteCode}
            style={styles.input}
          />
          {inviteCode.trim().length > 0 && (
            <ThemedText style={styles.hintText}>
              コードでの参加機能は準備中です。届いている招待から参加してください。
            </ThemedText>
          )}
        </View>

        <View style={styles.invitationsSection}>
          <ThemedText style={styles.subHeading}>届いている招待</ThemedText>
          <ReceivedInvitations />
        </View>
      </View>

      <Pressable
        accessibilityRole="button"
        onPress={onSwitchToCreate}
        style={({ pressed }) => [styles.switchLink, pressed && styles.pressed]}
      >
        <ThemedText style={styles.switchLinkText}>新しく島をつくる</ThemedText>
      </Pressable>
    </View>
  );
}

function CloseIcon({ color }: { color: string }) {
  return (
    <Svg width={20} height={20} viewBox="0 0 24 24" fill="none">
      <Path
        d="M6 6l12 12M18 6L6 18"
        stroke={color}
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: PROFILE_UI_COLORS.surface,
  },
  flex: {
    flex: 1,
  },
  content: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: Spacing.four,
    paddingVertical: Spacing.five,
  },
  hidden: {
    display: 'none',
  },
  cardWrap: {
    gap: Spacing.four,
  },
  modalCard: {
    backgroundColor: PROFILE_UI_COLORS.surfaceCard,
    borderColor: PROFILE_UI_COLORS.field,
    borderWidth: 1.5,
    borderRadius: 24,
    padding: Spacing.four,
    gap: Spacing.four,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
  },
  closeButton: {
    padding: Spacing.one,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: PROFILE_UI_COLORS.text,
  },
  iconBox: {
    alignSelf: 'center',
    width: 96,
    height: 96,
    borderRadius: 20,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: Spacing.two,
  },
  iconBoxText: {
    fontSize: 14,
    color: PROFILE_UI_COLORS.textSecondary,
  },
  inputGroup: {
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
  hintText: {
    fontSize: 12,
    lineHeight: 18,
    color: PROFILE_UI_COLORS.textSecondary,
  },
  submitButton: {
    alignSelf: 'center',
    minWidth: 200,
    backgroundColor: PROFILE_UI_COLORS.accent,
    paddingVertical: 14,
    paddingHorizontal: Spacing.five,
    borderRadius: 999,
    alignItems: 'center',
    marginTop: Spacing.two,
  },
  submitButtonText: {
    color: PROFILE_UI_COLORS.onAccent,
    fontSize: 16,
    fontWeight: '700',
  },
  invitationsSection: {
    gap: Spacing.two,
    paddingTop: Spacing.one,
  },
  subHeading: {
    fontSize: 13,
    fontWeight: '600',
    color: PROFILE_UI_COLORS.textSecondary,
  },
  switchLink: {
    alignSelf: 'center',
    paddingVertical: Spacing.two,
    paddingHorizontal: Spacing.three,
  },
  switchLinkText: {
    fontSize: 14,
    fontWeight: '600',
    color: PROFILE_UI_COLORS.accentMutedText,
    textDecorationLine: 'underline',
  },
  disabled: {
    opacity: 0.45,
  },
  pressed: {
    opacity: 0.75,
  },
});
