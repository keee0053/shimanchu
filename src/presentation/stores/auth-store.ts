import { create } from 'zustand';

type AuthState = {
  /** ログイン中のユーザーの ID。ログインしていなければ null、起動直後で確かめている間は undefined */
  userId: string | null | undefined;
  /**
   * ログイン中の人が替わるたびに 1 増える番号。
   * A → B → A と替わったときも、替わる前の A と区別するために使う
   */
  generation: number;
  setUserId: (userId: string | null) => void;
};

/**
 * ログイン状態。画面の振り分け（#21）に使う。
 * 値は `useAuthSubscription` が認証のリポジトリから受け取って入れる（ここで直接書き換えない）
 */
export const useAuthStore = create<AuthState>((set) => ({
  userId: undefined,
  generation: 0,
  setUserId: (userId) =>
    set((state) =>
      state.userId === userId ? state : { userId, generation: state.generation + 1 },
    ),
}));

/**
 * 今のログイン状態を覚えておき、あとで「そのあとログイン中の人が一度も替わっていないか」を返す関数を作る。
 * ログイン中の人が替わる前に始まった処理の結果を、替わったあとの状態に反映しないために使う（#94）。
 * ユーザー ID ではなく番号で比べるので、A → B → A と替わったときも替わったとみなす
 */
export function captureCurrentUser(): () => boolean {
  const { generation } = useAuthStore.getState();
  return () => useAuthStore.getState().generation === generation;
}

/**
 * 操作を受け付けた時点でログインしている人を覚えておく。ログインしていなければ、`action` を添えたエラーにする。
 * 返した `userId` をリポジトリまで渡し、途中でログイン中の人が替わっても、受け付けた人のデータとして扱う（#110）
 */
export function captureSignedInUser(action: string): {
  userId: string;
  isSameUser: () => boolean;
} {
  const { userId } = useAuthStore.getState();
  if (!userId) {
    throw new Error(`${action}にはログインが必要です。`);
  }
  return { userId, isSameUser: captureCurrentUser() };
}
