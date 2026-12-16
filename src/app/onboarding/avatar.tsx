import { Stack, useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { BackHandler } from 'react-native';

import { type AvatarConfig, DEFAULT_AVATAR_CONFIG } from '@/domain/entities/avatar';
import { AvatarEditor } from '@/presentation/components/avatar';
import { StateMessage } from '@/presentation/components/state-message';
import { PROFILE_UI_COLORS } from '@/presentation/constants/profile';
import { useRefetchMyProfile } from '@/presentation/queries/profiles';
import { useRegister } from '@/presentation/queries/registration';
import { useAuthStore } from '@/presentation/stores/auth-store';
import { useRegistrationDraftStore } from '@/presentation/stores/registration-draft-store';

type ActiveSubmission = {
  token: number;
  authGeneration: number;
};

const isCurrentSubmission = (submission: ActiveSubmission | null): submission is ActiveSubmission =>
  submission != null &&
  useRegistrationDraftStore.getState().registrationToken === submission.token &&
  useAuthStore.getState().generation === submission.authGeneration;

/**
 * 初回のアバター作成。決定すると、入力したプロフィールとアバターでアカウントを登録する（#16）
 */
export default function OnboardingAvatarScreen() {
  const router = useRouter();
  const draft = useRegistrationDraftStore((s) => s.draft);
  const isRegistering = useRegistrationDraftStore((s) => s.isRegistering);
  const beginRegistration = useRegistrationDraftStore((s) => s.beginRegistration);
  const endRegistration = useRegistrationDraftStore((s) => s.endRegistration);
  const finishRegistration = useRegistrationDraftStore((s) => s.finishRegistration);
  const register = useRegister();
  const refetchMyProfile = useRefetchMyProfile();
  const activeSubmissionRef = useRef<ActiveSubmission | null>(null);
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
  const goHome = async (submission: ActiveSubmission | null): Promise<boolean> => {
    if (!isCurrentSubmission(submission)) return false;
    setHomeFailed(false);
    let found = false;
    try {
      found = await refetchMyProfile();
    } catch {
      // 下で失敗として扱う
    }
    if (!isCurrentSubmission(submission)) return false;
    if (!found) {
      setHomeFailed(true);
      return false;
    }
    activeSubmissionRef.current = null;
    finishRegistration(submission.token);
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
          action={{ label: 'ホームへ', onPress: () => void goHome(activeSubmissionRef.current) }}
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
    if (register.isPending) return;
    const token = beginRegistration();
    if (token == null) return;

    const submission: ActiveSubmission = {
      token,
      authGeneration: useAuthStore.getState().generation,
    };
    activeSubmissionRef.current = submission;
    setErrorMessage(null);
    try {
      const result = await register.mutateAsync({ draft, avatarConfig });
      if (!isCurrentSubmission(submission)) {
        endRegistration(token);
        return;
      }
      if (!result.ok && result.reason === 'already_registered') {
        setAlreadyRegistered(true);
        return;
      }
      if (!result.ok) {
        activeSubmissionRef.current = null;
        endRegistration(token);
        setErrorMessage(
          'この公開 ID はほかの人が使い始めました。前の画面に戻って公開 ID を変えてください。',
        );
        return;
      }
    } catch (error) {
      const stillCurrent = isCurrentSubmission(submission);
      endRegistration(token);
      if (!stillCurrent) return;
      activeSubmissionRef.current = null;
      setErrorMessage(
        `登録できませんでした。${
          error instanceof Error && error.message
            ? error.message
            : '通信状況を確認して、もう一度お試しください。'
        }`,
      );
      return;
    }

    if (!(await goHome(submission)) && isCurrentSubmission(submission)) setRegistered(true);
  };

  return (
    <>
      <Stack.Screen
        options={{
          title: 'アバターをつくる',
          headerStyle: { backgroundColor: PROFILE_UI_COLORS.surface },
          contentStyle: { backgroundColor: PROFILE_UI_COLORS.surface },
          headerShadowVisible: false,
          headerTintColor: PROFILE_UI_COLORS.text,
          headerTitleStyle: { color: PROFILE_UI_COLORS.text },
          headerBackVisible: !blockBackNavigation,
          gestureEnabled: !blockBackNavigation,
        }}
      />
      <AvatarEditor
        initialConfig={DEFAULT_AVATAR_CONFIG}
        submitLabel="決定"
        submittingLabel="登録中..."
        isSubmitting={isSubmitting}
        errorMessage={errorMessage}
        onSubmit={(config) => void handleSubmit(config)}
      />
    </>
  );
}
