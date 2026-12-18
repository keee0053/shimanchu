import type { GroupIconStorageRepository } from '@/domain/repositories/group-icon-repository';

type RemoveGroupIconDeps = {
  storageRepository: GroupIconStorageRepository;
};

export type RemoveGroupIconUseCaseInput = {
  groupId: string;
  currentIconPath?: string | null;
};

/**
 * グループアイコンの設定を解除し、Storage 上の画像ファイルを削除するユースケース（#198）
 */
export function createRemoveGroupIcon(deps: RemoveGroupIconDeps) {
  return async (input: RemoveGroupIconUseCaseInput): Promise<{ cleanupFailed: boolean }> => {
    const expectedCurrentPath = input.currentIconPath ?? null;
    await deps.storageRepository.updateGroupIconPath(input.groupId, null, expectedCurrentPath);

    if (!expectedCurrentPath) {
      return { cleanupFailed: false };
    }

    try {
      await deps.storageRepository.deleteGroupIcon(expectedCurrentPath);
      return { cleanupFailed: false };
    } catch {
      return { cleanupFailed: true };
    }
  };
}
