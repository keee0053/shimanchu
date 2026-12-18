import { resolveDisplayedIsland } from '@/domain/services/island';
import { useMyPresence } from '@/presentation/queries/presence';
import { usePresenceEvaluationStore } from '@/presentation/stores/presence-evaluation-store';

/**
 * 端末内の最新判定結果とサーバーの user_presence のうち新しい方と、漂流までの時間のルールから
 * 画面に表示する現在の島と最終判定時刻を決定するフック。
 * アプリを閉じている間にジオフェンスで保存した島（#71）は、サーバーの方が新しくなる
 */
export function useDisplayedIsland() {
  const latestEvaluation = usePresenceEvaluationStore((s) => s.latestEvaluation);
  const myPresenceQuery = useMyPresence();
  const serverPresence = myPresenceQuery.data;

  const latest =
    latestEvaluation &&
    (!serverPresence ||
      new Date(latestEvaluation.updatedAt).getTime() >=
        new Date(serverPresence.updatedAt).getTime())
      ? latestEvaluation
      : (serverPresence ?? null);

  const displayedIsland = latest
    ? resolveDisplayedIsland(latest.islandType, latest.updatedAt, new Date(), latest.source)
    : null;

  return { displayedIsland, lastUpdatedAt: latest?.updatedAt ?? null };
}
