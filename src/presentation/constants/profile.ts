import type { Gender } from '@/domain/entities/profile';

/** 性別の表示文言（「回答しない」も行を消さずに「未回答」と出す） */
export const GENDER_LABELS: Record<Gender, string> = {
  male: '男性',
  female: '女性',
  other: 'その他',
  unspecified: '未回答',
};

/** 生年月日の公開範囲が「非表示」のときに、行を消さずに出す文言 */
export const BIRTH_DATE_HIDDEN_LABEL = '非表示';

/**
 * プロフィール関連画面（表示・友達一覧・初回設定）のデザイン固定カラー（#140）。
 * 端末のダークモード設定に左右されず、デザインどおりのクリーム系配色で表示する
 */
export const PROFILE_UI_COLORS = {
  surface: '#FBEBD0',
  surfaceCard: '#FFF8EB',
  card: '#D9D9D9',
  field: '#F4D5A6',
  border: 'rgba(92, 84, 75, 0.22)',
  /** プロフィールの編集ボタンを囲むグレーの縁 */
  editButtonBorder: '#B4B0AA',
  accent: '#37B1BB',
  accentSoft: '#A9D9D7',
  accentFill: 'rgba(55, 177, 187, 0.18)',
  accentMutedText: '#2A8D97',
  onAccent: '#FFFFFF',
  primary: '#EF8A6F',
  primaryFill: 'rgba(239, 138, 111, 0.2)',
  onPrimary: '#FFFFFF',
  text: '#000000',
  textSecondary: '#5C544B',
  error: '#DC2626',
  /** エラーのバナーなどの薄い赤の背景 */
  errorFill: 'rgba(220, 38, 38, 0.08)',
} as const;
