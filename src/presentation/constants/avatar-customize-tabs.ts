/**
 * アバター作成・カスタマイズ画面のカテゴリ別タブ定義（UI表示用定数）
 */
export const AVATAR_CUSTOMIZE_TABS = [
  { id: 'face', label: '顔' },
  { id: 'hair', label: '髪型' },
  { id: 'outfit', label: '服装' },
] as const;

export type AvatarCustomizeTab = (typeof AVATAR_CUSTOMIZE_TABS)[number]['id'];
