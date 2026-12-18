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
    center: { x: 0.67, y: 0.34 },
    radius: { x: 0.28, y: 0.115 },
    shortLabel: '家',
    treeSide: 'right',
    hasHouse: true,
  },
  school: {
    center: { x: 0.33, y: 0.68 },
    radius: { x: 0.28, y: 0.115 },
    shortLabel: '学校',
    treeSide: 'left',
    hasHouse: false,
  },
  outside: {
    center: { x: 0.67, y: 1.02 },
    radius: { x: 0.28, y: 0.115 },
    shortLabel: '外出中',
    treeSide: 'right',
    hasHouse: false,
  },
};

/** 島シーン全体の高さ（キャンバス幅を 1 とした比率） */
export const ISLAND_SCENE_HEIGHT_RATIO = 1.24;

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
  { x: 0.18, y: 0.2 },
  { x: 0.11, y: 1.04 },
  { x: 0.27, y: 1.04 },
  { x: 0.18, y: 1.22 },
];

/** 拡大表示内の島の横・縦の半径（表示幅を 1 とした比率） */
export const FOCUSED_ISLAND_RADIUS: Point = { x: 0.44, y: 0.26 };

/**
 * 拡大表示内でアバターを置く位置（島の中心からの比率）。
 * 幅 280px（画面幅 320px - 余白 40px）でも横間隔 0.44 * 123.2 = 54.2px、縦間隔 0.75 * 72.8 = 54.6px で重ならない
 */
export const FOCUSED_ISLAND_SLOTS: Point[] = [
  { x: -0.66, y: 0.05 },
  { x: -0.22, y: 0.05 },
  { x: 0.22, y: 0.05 },
  { x: 0.66, y: 0.05 },
  { x: -0.66, y: 0.8 },
  { x: -0.22, y: 0.8 },
  { x: 0.22, y: 0.8 },
  { x: 0.66, y: 0.8 },
];
