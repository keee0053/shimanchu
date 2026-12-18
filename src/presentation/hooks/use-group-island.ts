import { useEffect, useMemo, useRef, useState } from 'react';
import { AppState } from 'react-native';

import { groupMembersByIsland } from '@/domain/services/group-island';
import { useGroupMembers } from '@/presentation/queries/groups';
import { useAuthStore } from '@/presentation/stores/auth-store';
import { usePresenceEvaluationStore } from '@/presentation/stores/presence-evaluation-store';

/**
 * 漂流（1時間以上更新がない）かを決める現在時刻を、画面を開いている間に進める間隔。
 * 開いたまま1時間を過ぎた人も、この間隔のうちに漂流に移す
 */
const NOW_REFRESH_INTERVAL_MS = 60 * 1000;

/**
 * アプリに戻ってきたあと、メンバーを読み直せないときに時刻を止めておく長さ。
 * 読み直しに失敗し続けても、この時間がたったら時刻を進める
 */
const RESUME_REFETCH_TIMEOUT_MS = 30 * 1000;

/**
 * グループの島に出すメンバー。どの島に置くかは domain の groupMembersByIsland で決める。
 * 自分の島は、サーバーに保存した値より新しい端末の判定があればそちらを使う（移動したらすぐ自分のアバターが動くように）
 */
export function useGroupIsland(groupId: string) {
  const myUserId = useAuthStore((s) => s.userId) ?? null;
  const members = useGroupMembers(groupId);
  const latestEvaluation = usePresenceEvaluationStore((s) => s.latestEvaluation);
  const now = useInactivityNow(members.dataUpdatedAt);

  const membersByIsland = useMemo(() => {
    if (!members.data) return undefined;
    const withMyLatest = members.data.map((member) =>
      member.userId === myUserId &&
      latestEvaluation &&
      // ほかの端末であとから保存した島のほうが新しいときは、サーバーの値を使う
      (!member.presence || isLater(latestEvaluation.updatedAt, member.presence.updatedAt))
        ? {
            ...member,
            presence: {
              islandType: latestEvaluation.islandType,
              updatedAt: latestEvaluation.updatedAt,
              // 端末の判定はアプリを開いている間のもの
              source: 'app' as const,
            },
          }
        : member,
    );
    // 自分はアプリを開いて島を見ているので、更新は止まっていない（開いている間は15分ごとに送り直す）。
    // 戻ってきた直後、最初の位置の判定が終わる前に自分が海に落ちないよう、自分には「1時間更新がない」を当てない
    // （位置が取れないときは、判定の結果そのものが漂流になる）
    const withMeActive = withMyLatest.map((member) =>
      member.userId === myUserId && member.presence
        ? { ...member, presence: { ...member.presence, updatedAt: now.toISOString() } }
        : member,
    );
    return groupMembersByIsland(withMeActive, now);
  }, [members.data, myUserId, latestEvaluation, now]);

  return {
    members,
    myUserId,
    /** 島ごとのメンバー。読み込み中・読み込めなかったときは undefined */
    membersByIsland,
  };
}

function isLater(a: string, b: string) {
  return new Date(a).getTime() > new Date(b).getTime();
}

/**
 * 漂流（1時間以上更新がない）かを決めるための現在時刻。画面を開いている間は1分ごとに進める（#220）。
 * アプリを離れている間は Realtime を受け取れず、メンバーの最終更新が古いままになる。
 * そのまま時刻だけ進めると、戻ってきた直後に動いていた友達まで海に落ちるので、
 * 離れている間と、戻ってきてメンバーを読み直すまでは時刻を進めない
 */
function useInactivityNow(membersUpdatedAt: number) {
  const [now, setNow] = useState(() => new Date());
  // アプリに戻ってきた時刻。読み直しを待っている間だけ入れる
  const [resumedAt, setResumedAt] = useState<number | null>(null);
  const activeRef = useRef(AppState.currentState === 'active');

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => {
      const wasActive = activeRef.current;
      activeRef.current = state === 'active';
      if (!wasActive && state === 'active') setResumedAt(Date.now());
    });
    return () => subscription.remove();
  }, []);

  // 戻ってきたあとに読み直せたら（読み直せないまま時間がたったら）、時刻を進める
  useEffect(() => {
    if (resumedAt === null) return;
    const resume = () => {
      setResumedAt(null);
      setNow(new Date());
    };
    if (membersUpdatedAt > resumedAt) {
      resume();
      return;
    }
    const timer = setTimeout(resume, RESUME_REFETCH_TIMEOUT_MS);
    return () => clearTimeout(timer);
  }, [membersUpdatedAt, resumedAt]);

  useEffect(() => {
    if (resumedAt !== null) return;
    const timer = setInterval(() => {
      if (activeRef.current) setNow(new Date());
    }, NOW_REFRESH_INTERVAL_MS);
    return () => clearInterval(timer);
  }, [resumedAt]);

  return now;
}
