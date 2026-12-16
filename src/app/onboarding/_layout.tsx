import { Stack } from 'expo-router';

import { useAuthStore } from '@/presentation/stores/auth-store';
import { useRegistrationDraftStore } from '@/presentation/stores/registration-draft-store';

// 初回設定: 同意 → プロフィール → アバター
// 利用規約・プライバシーポリシーはログイン画面からも開くので、未ログインでも見られるようにする（#21）
export default function OnboardingLayout() {
  const isSignedIn = useAuthStore((s) => s.userId != null);
  const hasConsented = useRegistrationDraftStore((s) => s.hasConsented);

  return (
    <Stack screenOptions={{ headerBackButtonDisplayMode: 'minimal' }}>
      <Stack.Protected guard={isSignedIn} redirectTo="/login">
        <Stack.Screen name="consent" options={{ title: '利用規約への同意' }} />
      </Stack.Protected>
      <Stack.Protected
        guard={isSignedIn && hasConsented}
        redirectTo={isSignedIn ? '/onboarding/consent' : '/login'}
      >
        <Stack.Screen name="index" options={{ title: 'プロフィール' }} />
        <Stack.Screen name="avatar" options={{ title: 'アバター' }} />
      </Stack.Protected>
    </Stack>
  );
}
