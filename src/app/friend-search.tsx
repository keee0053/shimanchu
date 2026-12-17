import { zodResolver } from '@hookform/resolvers/zod';
import { router, Stack } from 'expo-router';
import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';

import type { FoundUser } from '@/domain/entities/friend';
import { findFriendRelation } from '@/domain/services/friend';
import { AuthSubmitButton } from '@/presentation/components/auth/auth-submit-button';
import { AuthTextInput } from '@/presentation/components/auth/auth-text-input';
import { FormErrorText, FormField } from '@/presentation/components/form/form-field';
import { PersonRow, RowActionButton } from '@/presentation/components/friend/person-row';
import { ThemedText } from '@/presentation/components/themed-text';
import { ThemedView } from '@/presentation/components/themed-view';
import { CloseIcon } from '@/presentation/components/ui/cream-icons';
import {
  FRIEND_ERROR_MESSAGE,
  FRIEND_REQUEST_FAILURE_MESSAGES,
} from '@/presentation/constants/friend';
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
 * 友達を探す（モーダル、#151）: 公開 ID で相手を見つけて、友達申請を送る。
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

  const {
    control,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<FriendSearchInput, unknown, FriendSearchOutput>({
    resolver: zodResolver(friendSearchSchema),
    defaultValues: { publicId: '' },
  });

  // 申請・承認の途中は別の人を探させない（終わったときの結果が、あとから探した人の行に出てしまうため）
  const busy = send.isPending || accept.isPending;

  const onSearch = ({ publicId }: FriendSearchOutput) => {
    if (busy) return;
    setFound(undefined);
    setFailure(null);
    find.mutate(publicId, {
      onSuccess: (user) => setFound(user),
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
          <ActivityIndicator accessibilityLabel="友達・申請の状況を読み込んでいます" />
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

  return (
    <ThemedView style={styles.container}>
      {/* モーダルを閉じて友達タブに戻るボタン（iOS で下にスワイプしなくても閉じられるように） */}
      <Stack.Screen
        options={{
          headerLeft: () => (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="閉じる"
              hitSlop={Spacing.two}
              onPress={handleClose}
              style={({ pressed }) => [styles.closeButton, pressed && styles.pressed]}
            >
              <CloseIcon />
            </Pressable>
          ),
        }}
      />
      <KeyboardAvoidingView
        style={styles.container}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentInsetAdjustmentBehavior="automatic"
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
        >
          <ThemedText type="small" themeColor="textSecondary">
            相手の公開 ID を入れて探します。{'\n'}
            公開 ID は、相手のマイページの @に続く文字列です。
          </ThemedText>

          <FormField label="公開 ID" error={errors.publicId?.message}>
            <Controller
              control={control}
              name="publicId"
              render={({ field: { onChange, onBlur, value, ref } }) => (
                <AuthTextInput
                  ref={ref}
                  accessibilityLabel="公開 ID"
                  placeholder="例: shimanchu01"
                  returnKeyType="search"
                  onSubmitEditing={() => void handleSubmit(onSearch)()}
                  value={value}
                  onChangeText={onChange}
                  onBlur={onBlur}
                  hasError={errors.publicId != null}
                />
              )}
            />
          </FormField>

          {errors.root?.message && <FormErrorText message={errors.root.message} />}

          <AuthSubmitButton
            label="探す"
            isPending={find.isPending}
            disabled={busy}
            onPress={() => void handleSubmit(onSearch)()}
          />

          {found === null && (
            <ThemedText themeColor="textSecondary">
              この公開 ID の人は見つかりませんでした。入力を確かめてください。
            </ThemedText>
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
    </ThemedView>
  );
}

function StatusLabel({ text }: { text: string }) {
  return (
    <ThemedText type="small" themeColor="textSecondary">
      {text}
    </ThemedText>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    padding: Spacing.four,
    gap: Spacing.three,
  },
  result: {
    gap: Spacing.two,
    marginTop: Spacing.two,
  },
  closeButton: {
    padding: Spacing.one,
  },
  pressed: {
    opacity: 0.6,
  },
});
