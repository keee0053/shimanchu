/** アプリ全体で使うテーマの色・余白の定数（ライト・ダーク対応） */

import { Platform } from 'react-native';

export const Colors = {
  light: {
    text: '#000000',
    background: '#ffffff',
    backgroundElement: '#F0F0F3',
    textSecondary: '#60646C',
    // ここから下はワイヤーフレームのデザインの色（#14）。画面ごとに順に置き換えていく
    /** 画面の背景（クリーム色） */
    surface: '#FDF6EA',
    /** 入力欄・未選択のラジオボタン */
    field: '#FAEED9',
    /** 選択中のラジオボタンなど */
    accent: '#4A9FB0',
    /** accent の上の文字（ボタンの文字など） */
    onAccent: '#FFFFFF',
    /** 補助のボタン（「アバターを編集」など） */
    accentSoft: '#B6DCD8',
    /** 主なボタン（「変更を保存」など） */
    primary: '#EF8A6F',
    /** 主なボタンの上の文字 */
    onPrimary: '#FFFFFF',
    /** 画像がないときの枠 */
    placeholder: '#D9D9D9',
  },
  dark: {
    text: '#ffffff',
    background: '#000000',
    backgroundElement: '#212225',
    textSecondary: '#B0B4BA',
    surface: '#1F1B16',
    field: '#2E281F',
    accent: '#6FC1CF',
    // ダークの accent は明るいので、白では読みにくい（コントラスト比が約2:1）。濃い色にする
    onAccent: '#0B2A30',
    accentSoft: '#2B4A48',
    primary: '#E07A60',
    onPrimary: '#FFFFFF',
    placeholder: '#3A3A3A',
  },
} as const;

export type ThemeColor = keyof typeof Colors.light & keyof typeof Colors.dark;

export const Spacing = {
  half: 2,
  one: 4,
  two: 8,
  three: 16,
  four: 24,
  five: 32,
  six: 64,
} as const;

export const BottomTabInset = Platform.select({ ios: 50, android: 80 }) ?? 0;
