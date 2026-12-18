import { useCallback } from 'react';
import { Platform } from 'react-native';

import { geofenceRepository, syncGeofences } from '@/container';
import { confirmAction } from '@/presentation/components/confirm-dialog';
import { useUpdateMyLocation } from '@/presentation/queries/presence';
import { useAuthStore } from '@/presentation/stores/auth-store';
import { usePasswordRecoveryStore } from '@/presentation/stores/password-recovery-store';

/**
 * 家・学校を登録したあとに、アプリを閉じていても出入りを反映するための「常に許可」を求める（#71）。
 * - 先に理由を説明し、「許可する」を選んだときだけ OS の確認を出す
 * - この端末でまだ聞いていないときだけ聞く（説明を閉じられた・断られたら、もう聞かない。設定アプリからは変えられる）
 * - 許可されたら、登録した家・学校の見張りを始め、島を判定し直す（家・学校にいたら、更新元をジオフェンスにして
 *   閉じても1時間で漂流にしないため）。断られても、アプリを開いている間はこれまでどおり動く
 * - 説明や OS の確認に答えるまでの間に、パスワードの再設定に移った・ログイン中の人が替わったときは、見張りを始めない
 *   （そのときに見張りを止めているので、あとから前の人の場所で見張りを始め直さないように）
 */
export function useAskBackgroundLocation() {
  const userId = useAuthStore((s) => s.userId);
  const { mutateAsync: updateMyLocation } = useUpdateMyLocation();

  return useCallback(async () => {
    // Web はジオフェンスを使えない
    if (Platform.OS === 'web' || !userId) return;
    // パスワードの再設定の途中は見張りを止めているので聞かない（#141）
    if (usePasswordRecoveryStore.getState().isRecovering) return;
    const ticket = syncGeofences.capture();
    if (!(await geofenceRepository.shouldAskBackgroundPermission())) return;
    await geofenceRepository.markBackgroundPermissionAsked();

    confirmAction({
      title: 'アプリを閉じていても島に反映しますか？',
      message:
        '位置情報を「常に許可」にすると、アプリを閉じていても、登録した家・学校に出入りしたときに島が変わります。' +
        '使うのは家・学校に入った・出たことだけで、正確な位置はサーバーに送りません。',
      confirmLabel: '許可する',
      onConfirm: () => {
        void (async () => {
          const granted = await geofenceRepository.requestBackgroundPermission();
          if (!granted) return;
          if (await syncGeofences(userId, ticket)) await updateMyLocation({});
        })().catch(() => {
          // 許可や登録に失敗しても、アプリを開いている間の判定はこれまでどおり動く
        });
      },
    });
  }, [userId, updateMyLocation]);
}
