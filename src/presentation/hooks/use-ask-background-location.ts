import { useCallback } from 'react';
import { Platform } from 'react-native';

import { geofenceRepository, syncGeofences } from '@/container';
import { confirmAction } from '@/presentation/components/confirm-dialog';
import { useAuthStore } from '@/presentation/stores/auth-store';

/**
 * 家・学校を登録したあとに、アプリを閉じていても出入りを反映するための「常に許可」を求める（#71）。
 * - 先に理由を説明し、「許可する」を選んだときだけ OS の確認を出す
 * - この端末でまだ聞いていないときだけ聞く（説明を閉じられた・断られたら、もう聞かない。設定アプリからは変えられる）
 * - 許可されたら、登録した家・学校の見張りを始める。断られても、アプリを開いている間はこれまでどおり動く
 */
export function useAskBackgroundLocation() {
  const userId = useAuthStore((s) => s.userId);

  return useCallback(async () => {
    // Web はジオフェンスを使えない
    if (Platform.OS === 'web' || !userId) return;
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
          if (granted) await syncGeofences(userId);
        })().catch(() => {
          // 許可や登録に失敗しても、アプリを開いている間の判定はこれまでどおり動く
        });
      },
    });
  }, [userId]);
}
