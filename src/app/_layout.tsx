import { QueryClientProvider } from '@tanstack/react-query';
import { DarkTheme, DefaultTheme, Stack, ThemeProvider, type Href } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect } from 'react';
import { Platform, useColorScheme } from 'react-native';

import { ForegroundLocationTracker } from '@/presentation/components/location/foreground-location-tracker';
import { StateMessage } from '@/presentation/components/state-message';
import { useAuthSubscription } from '@/presentation/hooks/use-auth-subscription';
import { useMyProfile } from '@/presentation/queries/profiles';
import { queryClient } from '@/presentation/query-client';
import { useAuthStore } from '@/presentation/stores/auth-store';
import { usePasswordRecoveryStore } from '@/presentation/stores/password-recovery-store';
import { useRegistrationDraftStore } from '@/presentation/stores/registration-draft-store';

// ログイン状態と初期設定の状態が分かるまで、スプラッシュ画面を出したままにする（ログイン画面が一瞬出ないように）
void SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const colorScheme = useColorScheme();

  return (
    <QueryClientProvider client={queryClient}>
      <ForegroundLocationTracker />
      <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
        <RootNavigator />
      </ThemeProvider>
    </QueryClientProvider>
  );
}

// 画面のつなぎ方は docs/ARCHITECTURE.md の「画面遷移」
//   Stack で進む画面: ここに並べ、タブより上に重ねる（開いている間はタブバーを出さない）
//   モーダル: presentation: 'modal'
//   シート: presentation: 'formSheet'
// ログイン状態と初期設定（プロフィールがあるか）で、見せる画面を Stack.Protected で振り分ける（#21）
//   未ログイン: ログイン（と利用規約・プライバシーポリシー）だけ
//   ログイン済み・プロフィールなし: 初回設定だけ
//   ログイン済み・プロフィールあり: タブとそこから開く画面
//   パスワードの再設定の途中（確認コードでログインした直後）: 新しいパスワードの画面だけ（#141）
// 見せられない画面にいるときは、Stack.Protected の redirectTo で今の状態に合う画面へ移す
function RootNavigator() {
  useAuthSubscription();
  const userId = useAuthStore((s) => s.userId);
  const isSignedIn = userId != null;
  const profile = useMyProfile({ enabled: isSignedIn });
  // 再設定中は新しいパスワードの画面だけを見せるので、プロフィールを待たない（読み込めなくてもパスワードを変えられるように）
  const isRecovering = usePasswordRecoveryStore((s) => s.isRecovering) && isSignedIn;
  const needsProfile = isSignedIn && !isRecovering;

  // ログイン状態を確かめている間・ログイン済みでプロフィールを読み込んでいる間
  const isChecking = userId === undefined || (needsProfile && profile.isPending);
  const hasProfile = isSignedIn && profile.data != null;
  const hasPendingDeletion = isSignedIn && profile.data?.deletionRequestedAt != null;
  const needsHomePlaceSetup = useRegistrationDraftStore((s) => s.needsHomePlaceSetup);
  const isSettingUpHomePlace =
    hasProfile && !hasPendingDeletion && !isRecovering && needsHomePlaceSetup;

  useEffect(() => {
    if (!isChecking) SplashScreen.hide();
  }, [isChecking]);

  // 起動直後はスプラッシュ画面が出ている。ログインしたあとはスプラッシュ画面がもう閉じているので、読み込み中を出す
  if (userId === undefined) return null;
  if (isChecking) return <StateMessage />;

  // プロフィールを読み込めないと、初回設定とホームのどちらを出すか決められない
  if (needsProfile && profile.data === undefined) {
    return (
      <StateMessage
        message="読み込めませんでした。通信状況を確認して、もう一度お試しください。"
        action={{ label: 'もう一度読み込む', onPress: () => void profile.refetch() }}
      />
    );
  }

  const fallbackHref: Href = !isSignedIn
    ? '/login'
    : isRecovering
      ? '/password-new'
      : hasPendingDeletion
        ? '/account-deletion'
        : isSettingUpHomePlace
          ? '/onboarding-place'
          : hasProfile
            ? '/'
            : '/onboarding/consent';

  return (
    <Stack screenOptions={{ headerBackButtonDisplayMode: 'minimal' }}>
      <Stack.Protected
        guard={hasProfile && !hasPendingDeletion && !isRecovering && !isSettingUpHomePlace}
        redirectTo={fallbackHref}
      >
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />

        <Stack.Screen name="users/[userId]/index" options={{ title: 'プロフィール' }} />
        <Stack.Screen name="profile-edit" options={{ title: 'プロフィール' }} />
        <Stack.Screen name="avatar-edit" options={{ title: 'アバター編集' }} />
        <Stack.Screen name="settings/presence" options={{ title: '島の公開設定' }} />
        <Stack.Screen name="settings/places" options={{ title: '家・学校の場所登録' }} />
        <Stack.Screen name="groups/[groupId]/manage" options={{ title: 'グループ管理' }} />

        <Stack.Screen
          name="users/[userId]/preview"
          options={{
            presentation: 'formSheet',
            headerShown: false,
            sheetAllowedDetents: [0.4, 0.8],
            sheetGrabberVisible: true,
          }}
        />
        <Stack.Screen
          name="group-switcher"
          options={{
            presentation: 'formSheet',
            headerShown: false,
            // Android のシートは、中身をいちばん高い位置の高さで並べたまま半分だけ見せるので、
            // 下に置いた「島を追加（招待を受け取る）」の＋ボタンが画面の外に出て見えない。Android は最初から全体を開く
            sheetAllowedDetents: Platform.OS === 'android' ? [1] : [0.5, 1],
            sheetGrabberVisible: true,
          }}
        />

        <Stack.Screen name="group-add" options={{ presentation: 'modal', title: 'グループ追加' }} />
        <Stack.Screen
          name="friend-search"
          options={{ presentation: 'modal', title: '友達を探す' }}
        />
        <Stack.Screen
          name="presence-prompt"
          options={{ presentation: 'modal', title: '島を見せるか' }}
        />
      </Stack.Protected>

      <Stack.Protected guard={isSettingUpHomePlace} redirectTo={fallbackHref}>
        {/* 新規登録の直後だけ見せる。戻る先がないので戻るボタン・スワイプ戻りを無効にする（#200） */}
        <Stack.Screen
          name="onboarding-place"
          options={{ title: '家の場所を登録', headerBackVisible: false, gestureEnabled: false }}
        />
      </Stack.Protected>

      <Stack.Protected guard={hasPendingDeletion && !isRecovering} redirectTo={fallbackHref}>
        <Stack.Screen name="account-deletion" options={{ headerShown: false }} />
      </Stack.Protected>

      <Stack.Protected guard={!isSignedIn} redirectTo={fallbackHref}>
        <Stack.Screen name="login" options={{ headerShown: false }} />
        <Stack.Screen name="signup" options={{ title: '新規登録' }} />
        <Stack.Screen name="email-verify" options={{ title: 'メールアドレスの確認' }} />
        <Stack.Screen name="password-reset" options={{ title: 'パスワードの再設定' }} />
        <Stack.Screen name="password-reset-code" options={{ title: 'パスワードの再設定' }} />
      </Stack.Protected>

      <Stack.Protected guard={isRecovering} redirectTo={fallbackHref}>
        {/* 戻る先がないので戻るボタンを出さない。アプリを閉じると再設定をやめ、ログインしたまま普段の画面に戻る */}
        <Stack.Screen
          name="password-new"
          options={{ title: 'パスワードの再設定', headerBackVisible: false, gestureEnabled: false }}
        />
      </Stack.Protected>

      {/* 利用規約・プライバシーポリシーはログイン画面からも開くので、未ログインでも入れる。中の画面は onboarding/_layout.tsx で守る */}
      <Stack.Protected guard={!hasProfile && !isRecovering} redirectTo={fallbackHref}>
        <Stack.Screen name="onboarding" options={{ headerShown: false }} />
      </Stack.Protected>

      <Stack.Screen name="terms" options={{ title: '利用規約' }} />
      <Stack.Screen name="privacy" options={{ title: 'プライバシーポリシー' }} />
    </Stack>
  );
}
