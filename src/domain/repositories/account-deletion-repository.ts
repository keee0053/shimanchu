export type AccountDeletionRepository = {
  requestDeletion(): Promise<string>;
  cancelDeletion(): Promise<void>;
};
