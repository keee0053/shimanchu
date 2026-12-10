import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist, type StateStorage } from 'zustand/middleware';

type LastOpenedGroupState = {
  /** ユーザー ID ごとの、最後に開いたグループの ID */
  groupIdByUser: Record<string, string>;
  setLastOpenedGroup: (userId: string, groupId: string) => void;
  clearUser: (userId: string) => void;
};

// 端末から読み込めたあとだけ書き込む。
// 読み込みに失敗したまま書き込むと、ほかのユーザーの分まで空の内容で上書きしてしまう
let loadedFromDevice = false;
const deviceStorage: StateStorage = {
  getItem: async (name) => {
    const value = await AsyncStorage.getItem(name);
    loadedFromDevice = true;
    return value;
  },
  setItem: async (name, value) => {
    if (loadedFromDevice) await AsyncStorage.setItem(name, value);
  },
  removeItem: (name) => AsyncStorage.removeItem(name),
};

/** 端末からの読み込みが終わったか（失敗したときも終わったとみなす）。保存する値とは別に持つ */
export const useLastOpenedGroupReadyStore = create<{ ready: boolean }>(() => ({ ready: false }));

/**
 * 最後に開いたグループ。ホームでそのグループの島を出すために、端末に保存する（ARCHITECTURE.md の画面遷移）。
 * 別のアカウントでログインしたときに前の人のグループを開かないよう、ユーザーごとに分けて持つ。
 * グループの ID だけを持ち、グループの中身（名前など）はサーバーのデータとして TanStack Query で取る
 */
export const useLastOpenedGroupStore = create<LastOpenedGroupState>()(
  persist(
    (set) => ({
      groupIdByUser: {},
      setLastOpenedGroup: (userId, groupId) =>
        set((state) => ({ groupIdByUser: { ...state.groupIdByUser, [userId]: groupId } })),
      clearUser: (userId) =>
        set((state) => {
          const groupIdByUser = { ...state.groupIdByUser };
          delete groupIdByUser[userId];
          return { groupIdByUser };
        }),
    }),
    {
      name: 'shimanchu:last_opened_group_v1',
      // Web の SSR では window がなくストレージを使えないので、保存しない
      storage: typeof window === 'undefined' ? undefined : createJSONStorage(() => deviceStorage),
      partialize: (state) => ({ groupIdByUser: state.groupIdByUser }),
      onRehydrateStorage: () => () => {
        useLastOpenedGroupReadyStore.setState({ ready: true });
      },
    },
  ),
);
