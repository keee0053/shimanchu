import { ProfileDetailView } from '@/presentation/components/profile/profile-detail-view';
import { StateMessage } from '@/presentation/components/state-message';
import { useAuthStore } from '@/presentation/stores/auth-store';

/** マイページ（自分のプロフィール詳細と設定への導線 #23） */
export default function MyPageScreen() {
  const myUserId = useAuthStore((s) => s.userId);

  if (!myUserId) {
    return <StateMessage />;
  }

  return <ProfileDetailView userId={myUserId} showSettingsButton includeTopInset />;
}
