import { Stack } from 'expo-router';

// 初回設定: 同意 → プロフィール → アバター
export default function OnboardingLayout() {
  return (
    <Stack screenOptions={{ headerBackButtonDisplayMode: 'minimal' }}>
      <Stack.Screen name="consent" options={{ title: '利用規約への同意' }} />
      <Stack.Screen name="index" options={{ title: 'プロフィール' }} />
      <Stack.Screen name="avatar" options={{ title: 'アバター' }} />
    </Stack>
  );
}
