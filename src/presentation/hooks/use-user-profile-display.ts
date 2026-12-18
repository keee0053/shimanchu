import { resolveDisplayedPresence } from '@/domain/services/island';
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
          source: latestEvaluation.source,
        }
      : serverPresence;

  // 島を見せてもらえていない・まだ島を保存していない相手（presence が null）は漂流として見せる（#63）
  const displayedIsland = query.data ? resolveDisplayedPresence(effectivePresence) : null;
  // 漂流のときは最終更新を出さない（最終更新の有無で、共有を止めていることが分からないようにする #63）
  const displayedUpdatedAt =
    displayedIsland !== 'drifting' && effectivePresence ? effectivePresence.updatedAt : null;

  return {
    query,
    isMe,
    displayedIsland,
    displayedUpdatedAt,
  };
}
