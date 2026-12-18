import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import type { RemoveGroupIconUseCaseInput } from '@/application/remove-group-icon';
import type { UploadGroupIconUseCaseInput } from '@/application/upload-group-icon';
import { groupIconStorageRepository, removeGroupIcon, uploadGroupIcon } from '@/container';
import type { Group } from '@/domain/entities/group';

import { groupKeys } from './groups';

const SIGNED_URL_STALE_TIME_MS = 50 * 60 * 1000;
const SIGNED_URL_GC_TIME_MS = 55 * 60 * 1000;

const groupIconKeys = {
  signedUrl: (iconPath: string) => ['group-icons', 'signed-url', iconPath] as const,
};

/**
 * Storage パスから非公開グループアイコンの署名付き URL を取得する
 */
export function useGroupIconUrl(iconPath: string | null | undefined) {
  return useQuery<string>({
    queryKey: groupIconKeys.signedUrl(iconPath ?? ''),
    queryFn: () => {
      if (!iconPath) {
        throw new Error('グループアイコンのパスが未指定です');
      }
      return groupIconStorageRepository.getSignedGroupIconUrl(iconPath);
    },
    enabled: Boolean(iconPath),
    staleTime: SIGNED_URL_STALE_TIME_MS,
    gcTime: SIGNED_URL_GC_TIME_MS,
    refetchInterval: SIGNED_URL_STALE_TIME_MS,
  });
}

/**
 * 準備済みグループアイコンをアップロードして `groups.icon_path` を更新するミューテーション
 */
export function useUploadGroupIcon(groupId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: Omit<UploadGroupIconUseCaseInput, 'groupId'>) =>
      uploadGroupIcon({ ...input, groupId }),
    onSuccess: (result, variables) => {
      if (variables.previousIconPath) {
        queryClient.removeQueries({
          queryKey: groupIconKeys.signedUrl(variables.previousIconPath),
          exact: true,
        });
      }
      queryClient.setQueryData<Group[]>(groupKeys.mine(), (groups) =>
        groups?.map((group) =>
          group.id === groupId ? { ...group, iconPath: result.iconPath } : group,
        ),
      );
      void queryClient.invalidateQueries({ queryKey: groupKeys.mine() });
    },
    onError: () => {
      // 他端末の更新による競合や応答途絶後に、最新の iconPath を取り直す
      void queryClient.invalidateQueries({ queryKey: groupKeys.mine() });
    },
  });
}

/**
 * グループアイコンの設定を解除し、Storage 上のファイルを削除するミューテーション
 */
export function useRemoveGroupIcon(groupId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: Omit<RemoveGroupIconUseCaseInput, 'groupId'>) =>
      removeGroupIcon({ ...input, groupId }),
    onSuccess: (_result, variables) => {
      if (variables.currentIconPath) {
        queryClient.removeQueries({
          queryKey: groupIconKeys.signedUrl(variables.currentIconPath),
          exact: true,
        });
      }
      queryClient.setQueryData<Group[]>(groupKeys.mine(), (groups) =>
        groups?.map((group) => (group.id === groupId ? { ...group, iconPath: null } : group)),
      );
      void queryClient.invalidateQueries({ queryKey: groupKeys.mine() });
    },
    onError: () => {
      void queryClient.invalidateQueries({ queryKey: groupKeys.mine() });
    },
  });
}
