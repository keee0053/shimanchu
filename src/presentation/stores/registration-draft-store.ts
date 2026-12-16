import { create } from 'zustand';

import type { RegistrationDraft } from '@/domain/entities/registration';

type RegistrationDraftState = {
  hasConsented: boolean;
  isRegistering: boolean;
  registrationToken: number | null;
  draft: RegistrationDraft | null;
  setConsented: (hasConsented: boolean) => void;
  beginRegistration: () => number | null;
  endRegistration: (token: number) => void;
  finishRegistration: (token: number) => void;
  setDraft: (draft: RegistrationDraft) => void;
  clearDraft: () => void;
};

let nextRegistrationToken = 0;

/**
 * アカウント登録で入力したプロフィール。
 * profiles の行はアバター作成の最後にまとめて1回で作る（#16）ため、それまでは端末のメモリにだけ持つ。
 * 生年月日を含むので端末のストレージには書かない（アプリを閉じたら入力し直す）
 */
export const useRegistrationDraftStore = create<RegistrationDraftState>((set, get) => ({
  hasConsented: false,
  isRegistering: false,
  registrationToken: null,
  draft: null,
  setConsented: (hasConsented) =>
    set((state) => (state.isRegistering && !hasConsented ? state : { hasConsented })),
  beginRegistration: () => {
    const state = get();
    if (!state.hasConsented || state.isRegistering) return null;
    const token = ++nextRegistrationToken;
    set({ isRegistering: true, registrationToken: token });
    return token;
  },
  endRegistration: (token) =>
    set((state) =>
      state.registrationToken === token ? { isRegistering: false, registrationToken: null } : state,
    ),
  finishRegistration: (token) =>
    set((state) =>
      state.registrationToken === token
        ? { hasConsented: false, isRegistering: false, registrationToken: null, draft: null }
        : state,
    ),
  setDraft: (draft) => set({ draft }),
  clearDraft: () =>
    set({ hasConsented: false, isRegistering: false, registrationToken: null, draft: null }),
}));
