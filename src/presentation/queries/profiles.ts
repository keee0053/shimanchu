import { skipToken, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { cleanupOrphanedProfileImages, profileRepository } from '@/container';
import type { Profile, UpdateProfileInput } from '@/domain/entities/profile';

import { profileImageKeys } from './profile-images';

export const profileKeys = {
  all: ['profiles'] as const,
  mine: () => ['profiles', 'mine'] as const,
  byUserId: (userId: string) => ['profiles', 'detail', userId] as const,
};

/** 自分のプロフィール。`enabled: false` のときは取得しない（ログインしていないときなど） */
export function useMyProfile({ enabled = true }: { enabled?: boolean } = {}) {
  return useQuery({
    queryKey: profileKeys.mine(),
    queryFn: () => profileRepository.findMine(),
    enabled,
  });
}

/** 自分・他人共通の表示用プロフィールを取得する */
export function useUserProfile(userId: string | undefined) {
  return useQuery({
    queryKey: profileKeys.byUserId(userId ?? ''),
    queryFn: userId ? () => profileRepository.findByUserId(userId) : skipToken,
  });
}

/**
 * 自分のプロフィールを読み直し、プロフィールがあるかを返す関数を返す。
 * アカウント登録のあとに呼ぶと、プロフィールがあることが分かり、画面の振り分けでホームへ移る（#21）。
 * 読み直しに失敗したときは reject する
 */
export function useRefetchMyProfile() {
  const queryClient = useQueryClient();
  return async (): Promise<boolean> => {
    // 読み直しに失敗したら例外にする（失敗に気づかないと、登録できたのに初回設定に残ってしまう）
    await queryClient.refetchQueries({ queryKey: profileKeys.mine() }, { throwOnError: true });
    // オフラインと判断されると、取得を止めたまま成功で終わる。取得できたかはキャッシュの値で確かめる
    return queryClient.getQueryData<Profile | null>(profileKeys.mine()) != null;
  };
}

export function useUpdateMyProfile() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: UpdateProfileInput) => profileRepository.saveMine(input),
    onSuccess: (result) => {
      void queryClient.invalidateQueries({ queryKey: profileKeys.all });
      if (result.ok) {
        // 途中離脱などで残った孤立ファイルは保存確定後に整理する（失敗しても保存自体は成功扱い）
        void cleanupOrphanedProfileImages()
          .then(({ deletedPaths }) => {
            for (const path of deletedPaths) {
              queryClient.removeQueries({
                queryKey: profileImageKeys.signedUrl(path),
                exact: true,
              });
            }
          })
          .catch(() => undefined);
      }
    },
  });
}
