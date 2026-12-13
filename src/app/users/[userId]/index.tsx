import { useLocalSearchParams } from 'expo-router';

import { ProfileDetailView } from '@/presentation/components/profile/profile-detail-view';
import { StateMessage } from '@/presentation/components/state-message';

/** 自分・他人共通のプロフィール詳細画面（#23） */
export default function UserProfileScreen() {
  const { userId } = useLocalSearchParams<{ userId?: string }>();

  if (!userId) {
    return <StateMessage message="プロフィールが見つかりませんでした。" />;
  }

  return <ProfileDetailView userId={userId} />;
}
