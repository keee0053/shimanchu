import type { IslandType } from '@/domain/entities/island';

// TODO(#14): 初期デザインができたら、島の形・色・配置をデザインに合わせる

/** 島がない場所（海）の色 */
export const SEA_COLOR = '#7CC6E8';

export type Point = { x: number; y: number };

type IslandShape = {
  /** 島の中心（海の幅を 1 とした位置） */
  center: Point;
  /** 島の横・縦の半径（海の幅を 1 とした大きさ） */
  radius: Point;
  sandColor: string;
  grassColor: string;
};

/** 海に並べる3つの島（#29 の B 案）。漂流（drifting）は島ではなく海に浮かべる */
export const ISLAND_SHAPES: Record<Exclude<IslandType, 'drifting'>, IslandShape> = {
  home: {
    center: { x: 0.3, y: 0.25 },
    radius: { x: 0.27, y: 0.17 },
    sandColor: '#F3DFA2',
    grassColor: '#8FD18B',
  },
  school: {
    center: { x: 0.71, y: 0.52 },
    radius: { x: 0.27, y: 0.17 },
    sandColor: '#F3DFA2',
    grassColor: '#9BC7F0',
  },
  outside: {
    center: { x: 0.33, y: 0.85 },
    radius: { x: 0.27, y: 0.17 },
    sandColor: '#F3DFA2',
    grassColor: '#F2B880',
  },
};

/** 海の高さ（海の幅を 1 とした大きさ） */
export const SEA_HEIGHT_RATIO = 1.15;

/**
 * 島の中でアバターを置く位置（島の中心からの位置。島の半径を 1 とした大きさ）。
 * アバターの足もとをこの位置に合わせる
 */
export const ISLAND_SLOTS: Point[] = [
  { x: -0.6, y: -0.05 },
  { x: 0, y: -0.15 },
  { x: 0.6, y: -0.05 },
  { x: -0.6, y: 0.8 },
  { x: 0, y: 0.7 },
  { x: 0.6, y: 0.8 },
];

/** 漂流中の人を浮かべる位置（海の幅を 1 とした位置） */
export const DRIFTING_SLOTS: Point[] = [
  { x: 0.82, y: 0.14 },
  { x: 0.1, y: 0.58 },
  { x: 0.88, y: 0.88 },
  { x: 0.75, y: 1.1 },
  { x: 0.1, y: 1.1 },
];

/** 島を大きく表示したときの、島の横・縦の半径（画面の幅を 1 とした大きさ） */
export const FOCUSED_ISLAND_RADIUS: Point = { x: 0.45, y: 0.28 };

/** 島を大きく表示したときに、アバターを置く位置（島の中心からの位置。島の半径を 1 とした大きさ） */
export const FOCUSED_ISLAND_SLOTS: Point[] = [
  { x: -0.6, y: -0.35 },
  { x: -0.2, y: -0.35 },
  { x: 0.2, y: -0.35 },
  { x: 0.6, y: -0.35 },
  { x: -0.6, y: 0.3 },
  { x: -0.2, y: 0.3 },
  { x: 0.2, y: 0.3 },
  { x: 0.6, y: 0.3 },
  { x: -0.3, y: 0.95 },
  { x: 0.3, y: 0.95 },
];
