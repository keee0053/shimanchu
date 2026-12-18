import type { IslandType } from '@/domain/entities/island';

export type Point = { x: number; y: number };

export type LandIslandType = Exclude<IslandType, 'drifting'>;

type IslandLayout = {
  /** 島の中心（キャンバス幅を 1 とした比率） */
  center: Point;
  /** 島の横・縦の半径（キャンバス幅を 1 とした比率） */
  radius: Point;
  /** 吹き出しタイトル */
  shortLabel: string;
  /** 木を置く側 */
  treeSide: 'left' | 'right';
  /** 家を描くかどうか */
  hasHouse: boolean;
};

/** 3つの島の配置（右上: 家 / 左中: 学校 / 右下: 外出中） */
export const ISLAND_LAYOUTS: Record<LandIslandType, IslandLayout> = {
  home: {
    center: { x: 0.68, y: 0.4 },
    radius: { x: 0.28, y: 0.115 },
    shortLabel: '家',
    treeSide: 'right',
    hasHouse: true,
  },
  school: {
    center: { x: 0.32, y: 0.79 },
    radius: { x: 0.28, y: 0.115 },
    shortLabel: '学校',
    treeSide: 'left',
    hasHouse: false,
  },
  outside: {
    center: { x: 0.68, y: 1.18 },
    radius: { x: 0.28, y: 0.115 },
    shortLabel: '外出中',
    treeSide: 'right',
    hasHouse: false,
  },
};

/** 島シーン全体の高さ（キャンバス幅を 1 とした比率） */
export const ISLAND_SCENE_HEIGHT_RATIO = 1.4;

/**
 * 島の中でアバターを置く位置（島の中心からの比率。島の半径を 1 とした大きさ）。
 * 幅 320px でも最小サイズ（12px: 幅 28.8px）で重ならない横間隔（0.40 * 89.6 = 35.84px）を確保する
 */
export const ISLAND_SLOTS: Point[] = [
  { x: -0.6, y: 0.25 },
  { x: -0.2, y: 0.65 },
  { x: 0.2, y: 0.25 },
  { x: 0.6, y: 0.65 },
];

/** 漂流中のメンバーを島の周りの空き領域に浮かべる位置（キャンバス幅を 1 とした比率。幅 320px でも島・吹き出し・超過バッジと重ならない） */
export const DRIFTING_SLOTS: Point[] = [
  { x: 0.17, y: 0.24 },
  { x: 0.11, y: 1.17 },
  { x: 0.27, y: 1.17 },
  { x: 0.18, y: 1.35 },
];

/** ホーム画面の海の色（端末のダークモード設定に左右されない固定カラー） */
export const OCEAN_UI_COLORS = {
  /** 画面上部の明るい海 */
  top: '#BDE9F2',
  /** 画面中央のターコイズブルー */
  middle: '#92D8E6',
  /** 画面下部のやや深い海 */
  bottom: '#72C4DA',
  /** 島の周りの浅瀬 */
  shallow: '#CCF4F6',
  /** 島・浮き輪のすぐ下に落ちる水影 */
  waterShadow: '#429BB3',
  /** 白い波打ち際・波の線・水面の波紋 */
  foam: '#FFFFFF',
  /** 波の線の下の控えめな影 */
  waveShade: '#4EA9C0',
  /** 海上に浮かぶピル・吹き出しの影 */
  floatingShadow: '#1D6B7D',
  /** メンバー一覧カード表示時の背景幕 */
  cardBackdrop: 'rgba(18, 70, 86, 0.42)',
  /** 読み込み中インジケーター */
  loader: '#1D6B7D',
} as const;

export type OceanWaveMark = {
  /** キャンバス幅を 1 とした比率 */
  x: number;
  y: number;
  /** 波の幅の拡大率 */
  scale: number;
  /** 0: 上下の位相をずらすためのグループ */
  group: 0 | 1;
};

/** 島や吹き出しを避けて海面に散らす波の線の位置 */
export const OCEAN_WAVE_MARKS: readonly OceanWaveMark[] = [
  { x: 0.11, y: 0.08, scale: 0.9, group: 0 },
  { x: 0.29, y: 0.17, scale: 1.05, group: 1 },
  { x: 0.09, y: 0.34, scale: 1.0, group: 1 },
  { x: 0.27, y: 0.4, scale: 0.85, group: 0 },
  { x: 0.87, y: 0.63, scale: 1.05, group: 0 },
  { x: 0.74, y: 0.73, scale: 0.9, group: 1 },
  { x: 0.91, y: 0.79, scale: 0.8, group: 0 },
  { x: 0.09, y: 1.01, scale: 1.0, group: 1 },
  { x: 0.25, y: 1.04, scale: 0.85, group: 0 },
  { x: 0.08, y: 1.29, scale: 0.95, group: 0 },
  { x: 0.35, y: 1.34, scale: 0.9, group: 1 },
  { x: 0.88, y: 1.36, scale: 1.0, group: 1 },
];
