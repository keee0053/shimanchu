import { Stack, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { BackHandler } from 'react-native';

import { type AvatarConfig, DEFAULT_AVATAR_CONFIG } from '@/domain/entities/avatar';
import { AvatarEditor } from '@/presentation/components/avatar';
import { StateMessage } from '@/presentation/components/state-message';
import { useRefetchMyProfile } from '@/presentation/queries/profiles';
import { useRegister } from '@/presentation/queries/registration';
import { useRegistrationDraftStore } from '@/presentation/stores/registration-draft-store';

/**
 * 初回のアバター作成。決定すると、入力したプロフィールとアバターでアカウントを登録する（#16）
 */
export default function OnboardingAvatarScreen() {
  const router = useRouter();
  const draft = useRegistrationDraftStore((s) => s.draft);
  const isRegistering = useRegistrationDraftStore((s) => s.isRegistering);
  const setRegistering = useRegistrationDraftStore((s) => s.setRegistering);
  const clearDraft = useRegistrationDraftStore((s) => s.clearDraft);
  const register = useRegister();
  const refetchMyProfile = useRefetchMyProfile();
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [alreadyRegistered, setAlreadyRegistered] = useState(false);
  // 登録できたが、プロフィールを読み直せずホームへ移れなかった
  const [registered, setRegistered] = useState(false);
  const [homeFailed, setHomeFailed] = useState(false);

  const isSubmitting = register.isPending || isRegistering;
  const blockBackNavigation = isSubmitting || alreadyRegistered || registered;

  useEffect(() => {
    if (!blockBackNavigation) return;
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => true);
    return () => subscription.remove();
  }, [blockBackNavigation]);

  // プロフィールを読み直すと、画面の振り分け（src/app/_layout.tsx）がホームへ移す
  // 入力内容は読み直せたあとに消す（先に消すと「入力内容がありません」が一瞬出る。読み直せなかったときは残す）
  const goHome = async (): Promise<boolean> => {
    setHomeFailed(false);
    let found = false;
    try {
      found = await refetchMyProfile();
    } catch {
      // 下で失敗として扱う
    }
    if (!found) {
      setHomeFailed(true);
      return false;
    }
    clearDraft();
    return true;
  };

  // 登録は済んでいる（今回登録した・すでに登録済みだった）。ホームへ移れなかったときはもう一度試してもらう
  if (alreadyRegistered || registered) {
    const message = alreadyRegistered
      ? 'このアカウントはすでに登録されています。今回選んだアバターは保存していません。アバターはマイページの「アバター編集」から変えられます。'
      : '登録しました。';
    return (
      <>
        <Stack.Screen
          options={{
            headerBackVisible: !blockBackNavigation,
            gestureEnabled: !blockBackNavigation,
          }}
        />
        <StateMessage
          message={
            homeFailed
              ? `${message}\nホームを開けませんでした。通信状況を確認して、もう一度お試しください。`
              : message
          }
          action={{ label: 'ホームへ', onPress: () => void goHome() }}
        />
      </>
    );
  }

  // プロフィールの入力内容はメモリにだけあるので、アプリを閉じると消える
  if (!draft) {
    return (
      <StateMessage
        message="プロフィールの入力内容がありません。もう一度入力してください。"
        action={{ label: 'プロフィールの入力へ', onPress: () => router.replace('/onboarding') }}
      />
    );
  }

  const handleSubmit = async (avatarConfig: AvatarConfig) => {
    const { hasConsented, isRegistering: registeringNow } = useRegistrationDraftStore.getState();
    if (!hasConsented || registeringNow || register.isPending) return;

    setErrorMessage(null);
    setRegistering(true);
    try {
      const result = await register.mutateAsync({ draft, avatarConfig });
      if (!result.ok && result.reason === 'already_registered') {
        setAlreadyRegistered(true);
        return;
      }
      if (!result.ok) {
        setRegistering(false);
        setErrorMessage(
          'この公開 ID はほかの人が使い始めました。前の画面に戻って公開 ID を変えてください。',
        );
        return;
      }
    } catch (error) {
      setRegistering(false);
      setErrorMessage(
        `登録できませんでした。${
          error instanceof Error && error.message
            ? error.message
            : '通信状況を確認して、もう一度お試しください。'
        }`,
      );
      return;
    }

    if (!(await goHome())) setRegistered(true);
  };

  return (
    <>
      <Stack.Screen
        options={{
          headerBackVisible: !blockBackNavigation,
          gestureEnabled: !blockBackNavigation,
        }}
      />
      <AvatarEditor
        initialConfig={DEFAULT_AVATAR_CONFIG}
        submitLabel="このアバターで決定！"
        submittingLabel="登録中..."
        isSubmitting={isSubmitting}
        errorMessage={errorMessage}
        onSubmit={(config) => void handleSubmit(config)}
      />
    </>
  );
}
