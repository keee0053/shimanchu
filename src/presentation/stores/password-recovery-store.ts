import { create } from 'zustand';

type PasswordRecoveryState = {
  /**
   * パスワードの再設定の途中か。確認コードを確かめるとログインした状態になるので、
   * 新しいパスワードを決めるまでは、画面の振り分け（src/app/_layout.tsx）が新しいパスワードの画面だけを見せる。
   * 端末には保存しない（アプリを閉じたら、ログインした状態のまま普段の画面に戻る）
   */
  isRecovering: boolean;
  startRecovery: () => void;
  endRecovery: () => void;
};

export const usePasswordRecoveryStore = create<PasswordRecoveryState>((set) => ({
  isRecovering: false,
  startRecovery: () => set({ isRecovering: true }),
  endRecovery: () => set({ isRecovering: false }),
}));
