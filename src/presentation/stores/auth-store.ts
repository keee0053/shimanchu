import { create } from 'zustand';

type AuthState = {
  /** ログイン中のユーザーの ID。ログインしていなければ null、起動直後で確かめている間は undefined */
  userId: string | null | undefined;
  setUserId: (userId: string | null) => void;
};

/**
 * ログイン状態。画面の振り分け（#21）に使う。
 * 値は `useAuthSubscription` が認証のリポジトリから受け取って入れる（ここで直接書き換えない）
 */
export const useAuthStore = create<AuthState>((set) => ({
  userId: undefined,
  setUserId: (userId) => set({ userId }),
}));
