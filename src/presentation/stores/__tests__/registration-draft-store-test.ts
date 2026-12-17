import type { RegistrationDraft } from '@/domain/entities/registration';
import { useRegistrationDraftStore } from '@/presentation/stores/registration-draft-store';

const sampleDraft: RegistrationDraft = {
  displayName: 'テストユーザー',
  publicId: 'testuser1',
  birthDate: '2000-01-01',
  gender: 'unspecified',
  bio: null,
};

const nextDraft: RegistrationDraft = {
  displayName: '次のユーザー',
  publicId: 'nextuser2',
  birthDate: '2001-02-03',
  gender: 'unspecified',
  bio: null,
};

describe('useRegistrationDraftStore', () => {
  beforeEach(() => {
    useRegistrationDraftStore.getState().clearDraft();
  });

  it.each<{
    name: string;
    setup: () => { oldToken: number | null; activeToken: number | null };
    action: (tokens: { oldToken: number | null; activeToken: number | null }) => void;
    expected: {
      hasConsented: boolean;
      isRegistering: boolean;
      hasToken: boolean;
      draft: RegistrationDraft | null;
    };
  }>([
    {
      name: '未同意のときは beginRegistration が null を返しロックしない',
      setup: () => ({ oldToken: null, activeToken: null }),
      action: () => {
        expect(useRegistrationDraftStore.getState().beginRegistration()).toBeNull();
      },
      expected: {
        hasConsented: false,
        isRegistering: false,
        hasToken: false,
        draft: null,
      },
    },
    {
      name: '同意済みならトークンを発行し、二重開始や送信中の同意取消を防ぐ',
      setup: () => {
        const store = useRegistrationDraftStore.getState();
        store.setConsented(true);
        const token = store.beginRegistration();
        expect(token).not.toBeNull();
        return { oldToken: null, activeToken: token };
      },
      action: () => {
        expect(useRegistrationDraftStore.getState().beginRegistration()).toBeNull();
        useRegistrationDraftStore.getState().setConsented(false);
      },
      expected: {
        hasConsented: true,
        isRegistering: true,
        hasToken: true,
        draft: null,
      },
    },
    {
      name: 'clearDraft 後に別の登録が始まった場合、古いトークンの終了・完了は無視される',
      setup: () => {
        const store = useRegistrationDraftStore.getState();
        store.setConsented(true);
        store.setDraft(sampleDraft);
        const oldToken = store.beginRegistration();
        expect(oldToken).not.toBeNull();

        store.clearDraft();
        store.setConsented(true);
        store.setDraft(nextDraft);
        const activeToken = store.beginRegistration();
        expect(activeToken).not.toBeNull();
        expect(activeToken).not.toBe(oldToken);
        return { oldToken, activeToken };
      },
      action: ({ oldToken }) => {
        useRegistrationDraftStore.getState().endRegistration(oldToken!);
        useRegistrationDraftStore.getState().finishRegistration(oldToken!);
      },
      expected: {
        hasConsented: true,
        isRegistering: true,
        hasToken: true,
        draft: nextDraft,
      },
    },
    {
      name: 'endRegistration は一致するトークンのロックだけを解除し、同意とドラフトは残す',
      setup: () => {
        const store = useRegistrationDraftStore.getState();
        store.setConsented(true);
        store.setDraft(sampleDraft);
        return { oldToken: null, activeToken: store.beginRegistration() };
      },
      action: ({ activeToken }) => {
        useRegistrationDraftStore.getState().endRegistration(activeToken!);
      },
      expected: {
        hasConsented: true,
        isRegistering: false,
        hasToken: false,
        draft: sampleDraft,
      },
    },
    {
      name: 'finishRegistration は一致するトークンのときだけ全状態を初期化する',
      setup: () => {
        const store = useRegistrationDraftStore.getState();
        store.setConsented(true);
        store.setDraft(sampleDraft);
        return { oldToken: null, activeToken: store.beginRegistration() };
      },
      action: ({ activeToken }) => {
        useRegistrationDraftStore.getState().finishRegistration(activeToken!);
      },
      expected: {
        hasConsented: false,
        isRegistering: false,
        hasToken: false,
        draft: null,
      },
    },
  ])('$name', ({ setup, action, expected }) => {
    const tokens = setup();
    action(tokens);

    const state = useRegistrationDraftStore.getState();
    expect(state.hasConsented).toBe(expected.hasConsented);
    expect(state.isRegistering).toBe(expected.isRegistering);
    expect(state.registrationToken).toBe(expected.hasToken ? tokens.activeToken : null);
    expect(state.draft).toEqual(expected.draft);
  });
});
