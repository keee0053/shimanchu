export type AccountDeletionRepository = {
  requestDeletion(): Promise<string>;
  cancelDeletion(): Promise<void>;
  /**
   * 開発用: 30日の猶予なしで、その場でアカウントを削除する。
   * 即時削除を許可していない環境（ホストの Supabase など）では 'unavailable' を返す
   */
  deleteImmediately(): Promise<'deleted' | 'unavailable'>;
};
