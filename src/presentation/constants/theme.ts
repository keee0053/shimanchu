/**
 * Below are the colors that are used in the app. The colors are defined in the light and dark mode.
 * There are many other ways to style your app. For example, [Nativewind](https://www.nativewind.dev/), [Tamagui](https://tamagui.dev/), [unistyles](https://unistyl.es/), etc.
 */

import '@/presentation/global.css';

import { Platform } from 'react-native';

export const Colors = {
  light: {
    text: '#000000',
    background: '#ffffff',
    backgroundElement: '#F0F0F3',
    backgroundSelected: '#E0E1E6',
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
    backgroundSelected: '#2E3135',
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

export const Fonts = Platform.select({
  ios: {
    /** iOS `UIFontDescriptorSystemDesignDefault` */
    sans: 'system-ui',
    /** iOS `UIFontDescriptorSystemDesignSerif` */
    serif: 'ui-serif',
    /** iOS `UIFontDescriptorSystemDesignRounded` */
    rounded: 'ui-rounded',
    /** iOS `UIFontDescriptorSystemDesignMonospaced` */
    mono: 'ui-monospace',
  },
  default: {
    sans: 'normal',
    serif: 'serif',
    rounded: 'normal',
    mono: 'monospace',
  },
  web: {
    sans: 'var(--font-display)',
    serif: 'var(--font-serif)',
    rounded: 'var(--font-rounded)',
    mono: 'var(--font-mono)',
  },
});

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
export const MaxContentWidth = 800;
