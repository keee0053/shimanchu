import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

type LastOpenedGroupState = {
  /** ユーザー ID ごとの、最後に開いたグループの ID */
  groupIdByUser: Record<string, string>;
  /** 端末から読み込み終わったか */
  hydrated: boolean;
  setLastOpenedGroup: (userId: string, groupId: string) => void;
};

/**
 * 最後に開いたグループ。ホームでそのグループの島を出すために、端末に保存する（ARCHITECTURE.md の画面遷移）。
 * 別のアカウントでログインしたときに前の人のグループを開かないよう、ユーザーごとに分けて持つ。
 * グループの ID だけを持ち、グループの中身（名前など）はサーバーのデータとして TanStack Query で取る
 */
export const useLastOpenedGroupStore = create<LastOpenedGroupState>()(
  persist(
    (set) => ({
      groupIdByUser: {},
      hydrated: false,
      setLastOpenedGroup: (userId, groupId) =>
        set((state) => ({ groupIdByUser: { ...state.groupIdByUser, [userId]: groupId } })),
    }),
    {
      name: 'shimanchu:last_opened_group_v1',
      // Web の SSR では window がなくストレージを使えないので、保存しない
      storage: typeof window === 'undefined' ? undefined : createJSONStorage(() => AsyncStorage),
      partialize: (state) => ({ groupIdByUser: state.groupIdByUser }),
      onRehydrateStorage: () => () => {
        useLastOpenedGroupStore.setState({ hydrated: true });
      },
    },
  ),
);
