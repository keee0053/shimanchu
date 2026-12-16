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

/** 3つの島の配置（右上: 家 / 左中: 学校 / 右下: その他） */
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
    shortLabel: 'その他',
    treeSide: 'right',
    hasHouse: false,
  },
};

/** 島シーン全体の高さ（キャンバス幅を 1 とした比率） */
export const ISLAND_SCENE_HEIGHT_RATIO = 1.2;

/**
 * 島の中でアバターを置く位置（島の中心からの比率。島の半径を 1 とした大きさ）。
 * 家や木と被りにくい手前寄りに配置する
 */
export const ISLAND_SLOTS: Point[] = [
  { x: -0.5, y: 0.2 },
  { x: 0, y: 0.3 },
  { x: 0.5, y: 0.2 },
  { x: -0.35, y: 0.72 },
  { x: 0.35, y: 0.72 },
];

/** 拡大モーダル内の島の横・縦の半径（表示幅を 1 とした比率） */
export const FOCUSED_ISLAND_RADIUS: Point = { x: 0.43, y: 0.21 };

/** 拡大モーダル内でアバターを置く位置（島の中心からの比率） */
export const FOCUSED_ISLAND_SLOTS: Point[] = [
  { x: -0.55, y: -0.1 },
  { x: -0.18, y: -0.1 },
  { x: 0.18, y: -0.1 },
  { x: 0.55, y: -0.1 },
  { x: -0.55, y: 0.45 },
  { x: -0.18, y: 0.45 },
  { x: 0.18, y: 0.45 },
  { x: 0.55, y: 0.45 },
  { x: -0.25, y: 0.85 },
  { x: 0.25, y: 0.85 },
];
