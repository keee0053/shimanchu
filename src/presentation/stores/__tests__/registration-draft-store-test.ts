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
      needsHomePlaceSetup: boolean;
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
        needsHomePlaceSetup: false,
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
        needsHomePlaceSetup: false,
      },
    },
    {
      name: 'clearDraft 後に別の登録が始まった場合、古いトークンの終了・完了・場所登録要求は無視される',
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
        useRegistrationDraftStore.getState().markHomePlaceSetupNeeded(oldToken!);
        useRegistrationDraftStore.getState().endRegistration(oldToken!);
        useRegistrationDraftStore.getState().finishRegistration(oldToken!);
      },
      expected: {
        hasConsented: true,
        isRegistering: true,
        hasToken: true,
        draft: nextDraft,
        needsHomePlaceSetup: false,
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
        needsHomePlaceSetup: false,
      },
    },
    {
      name: 'finishRegistration は一致するトークンのときだけ入力状態を初期化し、場所登録フラグは保つ',
      setup: () => {
        const store = useRegistrationDraftStore.getState();
        store.setConsented(true);
        store.setDraft(sampleDraft);
        const activeToken = store.beginRegistration();
        store.markHomePlaceSetupNeeded(activeToken!);
        return { oldToken: null, activeToken };
      },
      action: ({ activeToken }) => {
        useRegistrationDraftStore.getState().finishRegistration(activeToken!);
      },
      expected: {
        hasConsented: false,
        isRegistering: false,
        hasToken: false,
        draft: null,
        needsHomePlaceSetup: true,
      },
    },
    {
      name: 'finishHomePlaceSetup で初回の場所登録フラグが下がる',
      setup: () => {
        const store = useRegistrationDraftStore.getState();
        store.setConsented(true);
        store.setDraft(sampleDraft);
        const activeToken = store.beginRegistration();
        store.markHomePlaceSetupNeeded(activeToken!);
        store.finishRegistration(activeToken!);
        return { oldToken: null, activeToken: null };
      },
      action: () => {
        useRegistrationDraftStore.getState().finishHomePlaceSetup();
      },
      expected: {
        hasConsented: false,
        isRegistering: false,
        hasToken: false,
        draft: null,
        needsHomePlaceSetup: false,
      },
    },
    {
      name: 'clearDraft は初回の場所登録フラグも含めて全状態を初期化する',
      setup: () => {
        const store = useRegistrationDraftStore.getState();
        store.setConsented(true);
        store.setDraft(sampleDraft);
        const activeToken = store.beginRegistration();
        store.markHomePlaceSetupNeeded(activeToken!);
        store.finishRegistration(activeToken!);
        return { oldToken: null, activeToken: null };
      },
      action: () => {
        useRegistrationDraftStore.getState().clearDraft();
      },
      expected: {
        hasConsented: false,
        isRegistering: false,
        hasToken: false,
        draft: null,
        needsHomePlaceSetup: false,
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
    expect(state.needsHomePlaceSetup).toBe(expected.needsHomePlaceSetup);
  });
});
