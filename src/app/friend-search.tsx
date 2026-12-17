import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from 'react-native';

import type { FoundUser } from '@/domain/entities/friend';
import { findFriendRelation } from '@/domain/services/friend';
import { AuthSubmitButton } from '@/presentation/components/auth/auth-submit-button';
import { AuthTextInput } from '@/presentation/components/auth/auth-text-input';
import { FormErrorText, FormField } from '@/presentation/components/form/form-field';
import { PersonRow, RowActionButton } from '@/presentation/components/friend/person-row';
import { ThemedText } from '@/presentation/components/themed-text';
import { ThemedView } from '@/presentation/components/themed-view';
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

/** 友達を探す（モーダル、#151）: 公開 ID で相手を見つけて、友達申請を送る */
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
  const [notice, setNotice] = useState<string | null>(null);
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

  const onSearch = ({ publicId }: FriendSearchOutput) => {
    setFound(undefined);
    setNotice(null);
    setFailure(null);
    find.mutate(publicId, {
      onSuccess: (user) => setFound(user),
      onError: () => setError('root', { message: FRIEND_ERROR_MESSAGE }),
    });
  };

  const relation =
    found && myUserId
      ? findFriendRelation({
          userId: found.userId,
          myUserId,
          friendIds: friends.data?.map((friend) => friend.userId) ?? [],
          receivedFromIds: received.data?.map((request) => request.requesterId) ?? [],
          sentToIds: sent.data?.map((request) => request.recipientId) ?? [],
        })
      : null;
  const receivedRequest = found
    ? received.data?.find((request) => request.requesterId === found.userId)
    : undefined;
  const busy = send.isPending || accept.isPending;

  const handleSend = (user: FoundUser) => {
    setNotice(null);
    setFailure(null);
    send.mutate(user.userId, {
      onSuccess: (result) => {
        if (!result.ok) {
          setFailure(FRIEND_REQUEST_FAILURE_MESSAGES[result.reason]);
          return;
        }
        setNotice(
          result.status === 'accepted'
            ? `${user.displayName}さんからも申請が届いていたので、友達になりました。`
            : `${user.displayName}さんに友達申請を送りました。承認されると友達になります。`,
        );
      },
      onError: () => setFailure(FRIEND_ERROR_MESSAGE),
    });
  };

  const handleAccept = (user: FoundUser) => {
    if (!receivedRequest) return;
    setNotice(null);
    setFailure(null);
    accept.mutate(
      { id: receivedRequest.id, requesterId: receivedRequest.requesterId },
      {
        onSuccess: (result) => {
          if (!result.ok) {
            setFailure(FRIEND_REQUEST_FAILURE_MESSAGES[result.reason]);
            return;
          }
          setNotice(`${user.displayName}さんと友達になりました。`);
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
            onPress={() => handleAccept(user)}
          />
        );
      case 'sent':
        return <StatusLabel text="申請中" />;
      case 'friend':
        return <StatusLabel text="友達です" />;
      case 'self':
        return <StatusLabel text="あなたです" />;
      default:
        return null;
    }
  };

  return (
    <ThemedView style={styles.container}>
      <KeyboardAvoidingView
        style={styles.container}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <ThemedText type="small" themeColor="textSecondary">
            相手の公開 ID を入れて探します。公開 ID は、相手のマイページのプロフィールに出ています。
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
              {notice && (
                <ThemedText type="small" themeColor="textSecondary">
                  {notice}
                </ThemedText>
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
});
