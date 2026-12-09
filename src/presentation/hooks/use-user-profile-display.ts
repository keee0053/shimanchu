import { resolveDisplayedIsland } from '@/domain/services/island';
import { useUserProfile } from '@/presentation/queries/profiles';
import { useAuthStore } from '@/presentation/stores/auth-store';
import { usePresenceEvaluationStore } from '@/presentation/stores/presence-evaluation-store';

/**
 * プロフィール詳細・簡易プロフィールシート共通で使う取得＆表示用島の解決フック。
 * 自分のプロフィールを表示しているときは、端末内の最新判定がサーバーより新しければそちらを使う
 */
export function useUserProfileDisplay(userId: string | undefined) {
  const myUserId = useAuthStore((s) => s.userId);
  const query = useUserProfile(userId);
  const latestEvaluation = usePresenceEvaluationStore((s) => s.latestEvaluation);

  const isMe = Boolean(userId && myUserId === userId);
  const serverPresence = query.data?.presence ?? null;
  const effectivePresence =
    isMe &&
    latestEvaluation &&
    (!serverPresence ||
      new Date(latestEvaluation.updatedAt).getTime() > new Date(serverPresence.updatedAt).getTime())
      ? {
          islandType: latestEvaluation.islandType,
          updatedAt: latestEvaluation.updatedAt,
        }
      : serverPresence;

  const displayedIsland = effectivePresence
    ? resolveDisplayedIsland(effectivePresence.islandType, effectivePresence.updatedAt)
    : null;

  return {
    query,
    isMe,
    effectivePresence,
    displayedIsland,
  };
}
