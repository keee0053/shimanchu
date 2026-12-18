import { zodResolver } from '@hookform/resolvers/zod';
import { router, Stack } from 'expo-router';
import { useState } from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import type { FoundUser } from '@/domain/entities/friend';
import { findFriendRelation } from '@/domain/services/friend';
import { CreamFormField, FormErrorText } from '@/presentation/components/form/form-field';
import { PersonRow, RowActionButton } from '@/presentation/components/friend/person-row';
import { ThemedText } from '@/presentation/components/themed-text';
import { CloseIcon } from '@/presentation/components/ui/cream-icons';
import {
  FRIEND_ERROR_MESSAGE,
  FRIEND_REQUEST_FAILURE_MESSAGES,
} from '@/presentation/constants/friend';
import { PROFILE_UI_COLORS } from '@/presentation/constants/profile';
import { Spacing } from '@/presentation/constants/theme';
import {
  useAcceptFriendRequest,
  useFindUserByPublicId,
  useMyFriends,
  useReceivedFriendRequests,
  useSendFriendRequest,
  useSentFriendRequests,
} from '@/presentation/queries/friends';
import {
  type FriendSearchInput,
  type FriendSearchOutput,
  friendSearchSchema,
} from '@/presentation/schemas/friend-search';
import { useAuthStore } from '@/presentation/stores/auth-store';

/**
 * 友達を探す（モーダル、#151 #164）: 公開 ID で相手を見つけて、友達申請を送る。
 * 申請を送った・承認したら閉じて友達タブに戻る（結果は友達タブの「送った申請」・友達一覧に出る）
 */
export default function FriendSearchModal() {
  const myUserId = useAuthStore((s) => s.userId);
  const find = useFindUserByPublicId();
  const friends = useMyFriends();
  const received = useReceivedFriendRequests();
  const sent = useSentFriendRequests();
  const send = useSendFriendRequest();
  const accept = useAcceptFriendRequest();
  // 見つけた人。null は「見つからなかった」、undefined は「まだ探していない」
  const [found, setFound] = useState<FoundUser | null | undefined>(undefined);
  const [failure, setFailure] = useState<string | null>(null);
  // 最後に探し終わった公開 ID。同じ ID のままでは結果が変わらないので、もう一度は探させない（#199）
  const [searchedPublicId, setSearchedPublicId] = useState<string | null>(null);

  const {
    control,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<FriendSearchInput, unknown, FriendSearchOutput>({
    resolver: zodResolver(friendSearchSchema),
    defaultValues: { publicId: '' },
  });

  // 入力を検索と同じ形（前後の空白を除いて小文字）にして、最後に探した ID と比べる
  const publicIdInput = useWatch({ control, name: 'publicId' });
  const normalizedInput = friendSearchSchema.shape.publicId.safeParse(publicIdInput);
  const alreadySearched = normalizedInput.success && normalizedInput.data === searchedPublicId;

  // 申請・承認の途中は別の人を探させない（終わったときの結果が、あとから探した人の行に出てしまうため）
  const busy = send.isPending || accept.isPending;

  const onSearch = ({ publicId }: FriendSearchOutput) => {
    if (busy || publicId === searchedPublicId) return;
    setFound(undefined);
    setFailure(null);
    setSearchedPublicId(null);
    find.mutate(publicId, {
      onSuccess: (user) => {
        setFound(user);
        setSearchedPublicId(publicId);
      },
      // 通信エラーのときは覚えないので、同じ ID でやり直せる
      onError: () => setError('root', { message: FRIEND_ERROR_MESSAGE }),
    });
  };

  // 友達・申請を読み込めるまでは関係を決めない（読めていないのを「何もない」として「申請する」を出さないため）
  const relationQueries = [friends, received, sent];
  const relationsFailed = relationQueries.some((query) => query.isError && query.data == null);
  const relation =
    found && myUserId && friends.data && received.data && sent.data
      ? findFriendRelation({
          userId: found.userId,
          myUserId,
          friendIds: friends.data.map((friend) => friend.userId),
          receivedFromIds: received.data.map((request) => request.requesterId),
          sentToIds: sent.data.map((request) => request.recipientId),
        })
      : null;
  const refetchFailedRelations = () => {
    for (const query of relationQueries) {
      if (query.isError) void query.refetch();
    }
  };
  const receivedRequest = found
    ? received.data?.find((request) => request.requesterId === found.userId)
    : undefined;

  const handleSend = (user: FoundUser) => {
    setFailure(null);
    send.mutate(user.userId, {
      onSuccess: (result) => {
        if (!result.ok) {
          setFailure(FRIEND_REQUEST_FAILURE_MESSAGES[result.reason]);
          return;
        }
        router.back();
        if (result.status === 'accepted') {
          // 相手からも申請が届いていたので、承認を待たずにその場で友達になった。
          // 友達に見せる設定の島が相手に見えるようになるので、申請を送っただけではないことを伝える
          Alert.alert(
            `${user.displayName}と友達になりました`,
            '相手からも友達申請が届いていたので、そのまま友達になりました。',
          );
        }
      },
      onError: () => setFailure(FRIEND_ERROR_MESSAGE),
    });
  };

  const handleAccept = () => {
    if (!receivedRequest) return;
    setFailure(null);
    accept.mutate(
      { id: receivedRequest.id, requesterId: receivedRequest.requesterId },
      {
        onSuccess: (result) => {
          if (!result.ok) {
            setFailure(FRIEND_REQUEST_FAILURE_MESSAGES[result.reason]);
            return;
          }
          router.back();
        },
        onError: () => setFailure(FRIEND_ERROR_MESSAGE),
      },
    );
  };

  const renderAction = (user: FoundUser) => {
    switch (relation) {
      case 'none':
        return (
          <RowActionButton
            label="申請する"
            accessibilityLabel={`${user.displayName}に友達申請を送る`}
            primary
            disabled={busy}
            onPress={() => handleSend(user)}
          />
        );
      case 'received':
        return (
          <RowActionButton
            label="承認する"
            accessibilityLabel={`${user.displayName}の友達申請を承認する`}
            primary
            disabled={busy || !receivedRequest}
            onPress={handleAccept}
          />
        );
      case 'sent':
        return <StatusLabel text="申請中" />;
      case 'friend':
        return <StatusLabel text="友達です" />;
      case 'self':
        return <StatusLabel text="あなたです" />;
      default:
        return relationsFailed ? (
          <RowActionButton
            label="再読み込み"
            accessibilityLabel="友達・申請の状況を読み込み直す"
            onPress={refetchFailedRelations}
          />
        ) : (
          <ActivityIndicator
            color={PROFILE_UI_COLORS.accent}
            accessibilityLabel="友達・申請の状況を読み込んでいます"
          />
        );
    }
  };

  // 戻る先がない（リンクから直接開いた）ときは、友達タブに移る
  const handleClose = () => {
    if (router.canGoBack()) {
      router.back();
      return;
    }
    router.replace('/friends');
  };

  const submitDisabled = find.isPending || busy || alreadySearched;

  return (
    <View style={styles.container}>
      {/* モーダルを閉じて友達タブに戻るボタン（iOS で下にスワイプしなくても閉じられるように） */}
      <Stack.Screen
        options={{
          title: '友達を探す',
          headerStyle: { backgroundColor: PROFILE_UI_COLORS.surface },
          contentStyle: { backgroundColor: PROFILE_UI_COLORS.surface },
          headerShadowVisible: false,
          headerTintColor: PROFILE_UI_COLORS.text,
          headerTitleStyle: { color: PROFILE_UI_COLORS.text },
          headerLeft: () => (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="閉じる"
              hitSlop={Spacing.two}
              onPress={handleClose}
              style={({ pressed }) => [styles.closeButton, pressed && styles.pressed]}
            >
              <CloseIcon color={PROFILE_UI_COLORS.text} />
            </Pressable>
          ),
        }}
      />
      <SafeAreaView edges={['bottom']} style={styles.flex}>
        <KeyboardAvoidingView
          style={styles.flex}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <ScrollView
            style={styles.flex}
            contentInsetAdjustmentBehavior="automatic"
            contentContainerStyle={styles.content}
            keyboardShouldPersistTaps="handled"
          >
            <ThemedText style={styles.helperText}>
              相手の公開 ID（マイページの @ に続く文字）を入力してください。
            </ThemedText>

            <CreamFormField label="公開 ID" error={errors.publicId?.message}>
              <Controller
                control={control}
                name="publicId"
                render={({ field: { onChange, onBlur, value, ref } }) => (
                  <TextInput
                    ref={ref}
                    accessibilityLabel="公開 ID"
                    placeholder="例: shimanchu01"
                    placeholderTextColor={PROFILE_UI_COLORS.textSecondary}
                    autoCapitalize="none"
                    autoCorrect={false}
                    returnKeyType="search"
                    onSubmitEditing={() => void handleSubmit(onSearch)()}
                    value={value}
                    onChangeText={onChange}
                    onBlur={onBlur}
                    style={[styles.input, errors.publicId != null && styles.inputError]}
                  />
                )}
              />
            </CreamFormField>

            {errors.root?.message && <FormErrorText message={errors.root.message} />}

            <Pressable
              accessibilityRole="button"
              accessibilityState={{ disabled: submitDisabled, busy: find.isPending }}
              disabled={submitDisabled}
              onPress={() => void handleSubmit(onSearch)()}
              style={({ pressed }) => [
                styles.submitButton,
                submitDisabled && styles.disabled,
                pressed && styles.pressed,
              ]}
            >
              {find.isPending ? (
                <ActivityIndicator color={PROFILE_UI_COLORS.onAccent} />
              ) : (
                <ThemedText style={styles.submitButtonText}>探す</ThemedText>
              )}
            </Pressable>

            {found === null && (
              <View style={styles.emptyCard}>
                <ThemedText style={styles.emptyText}>
                  この公開 ID の人は見つかりませんでした。
                </ThemedText>
              </View>
            )}

            {found && (
              <View style={styles.result}>
                <PersonRow
                  displayName={found.displayName}
                  avatarConfig={found.avatarConfig}
                  subtitle={`@${found.publicId}`}
                >
                  {renderAction(found)}
                </PersonRow>
                {relation == null && relationsFailed && (
                  <FormErrorText message="友達・申請の状況を読み込めませんでした。読み込み直してください。" />
                )}
                {failure && <FormErrorText message={failure} />}
              </View>
            )}
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </View>
  );
}

function StatusLabel({ text }: { text: string }) {
  return <ThemedText style={styles.statusLabel}>{text}</ThemedText>;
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
    paddingHorizontal: Spacing.four,
    paddingTop: Spacing.three,
    paddingBottom: Spacing.six,
    gap: Spacing.three,
  },
  helperText: {
    fontSize: 13,
    lineHeight: 20,
    color: PROFILE_UI_COLORS.textSecondary,
  },
  input: {
    backgroundColor: PROFILE_UI_COLORS.field,
    color: PROFILE_UI_COLORS.text,
    borderWidth: 1,
    borderColor: 'transparent',
    borderRadius: 14,
    paddingVertical: Spacing.three,
    paddingHorizontal: Spacing.three + 2,
    fontSize: 16,
  },
  inputError: {
    borderColor: PROFILE_UI_COLORS.error,
  },
  submitButton: {
    minHeight: 48,
    paddingHorizontal: Spacing.four,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 999,
    backgroundColor: PROFILE_UI_COLORS.accent,
  },
  submitButtonText: {
    color: PROFILE_UI_COLORS.onAccent,
    fontSize: 15,
    fontWeight: '700',
  },
  emptyCard: {
    backgroundColor: PROFILE_UI_COLORS.surfaceCard,
    borderWidth: 1,
    borderColor: PROFILE_UI_COLORS.border,
    borderRadius: 18,
    paddingVertical: Spacing.three + 2,
    paddingHorizontal: Spacing.four,
  },
  emptyText: {
    fontSize: 13,
    lineHeight: 20,
    color: PROFILE_UI_COLORS.textSecondary,
  },
  result: {
    gap: Spacing.two,
    marginTop: Spacing.one,
  },
  statusLabel: {
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '600',
    color: PROFILE_UI_COLORS.textSecondary,
    paddingHorizontal: Spacing.one,
  },
  closeButton: {
    padding: Spacing.one,
  },
  disabled: {
    opacity: 0.45,
  },
  pressed: {
    opacity: 0.75,
  },
});
