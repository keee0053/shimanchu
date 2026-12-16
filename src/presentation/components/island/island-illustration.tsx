import Svg, { Circle, Ellipse, G, Path, Polygon, Rect } from 'react-native-svg';

import { ISLAND_LAYOUTS, type LandIslandType } from '@/presentation/constants/group-island';
import { PROFILE_UI_COLORS } from '@/presentation/constants/profile';

type IslandIllustrationProps = {
  type: LandIslandType;
  /** 島本体（楕円）の幅 */
  width: number;
  /** 島本体（楕円）の高さ */
  height: number;
};

/**
 * 島の上部に飛び出す木や家を含めた SVG の余白（島本体の高さに対する比率）。
 * 楕円の中心は (width / 2, topPadding + height / 2) になる
 */
export const ISLAND_TOP_PADDING_RATIO = 0.72;

/**
 * 島のイラスト（砂浜・芝生・木・家の島には家）。
 * viewBox 座標 (0..220, 0..160) に収め、width / height に合わせて拡大縮小する
 */
export function IslandIllustration({ type, width, height }: IslandIllustrationProps) {
  const topPadding = height * ISLAND_TOP_PADDING_RATIO;
  const totalHeight = height + topPadding;
  const { hasHouse, treeSide } = ISLAND_LAYOUTS[type];
  const treeOnLeft = treeSide === 'left';

  return (
    <Svg width={width} height={totalHeight} viewBox="0 0 220 160">
      {/* 砂浜の土台（少し下に厚みを出す） */}
      <Ellipse cx="110" cy="118" rx="104" ry="38" fill="#F2D19E" />
      <Ellipse cx="110" cy="113" rx="104" ry="36" fill="#FBE3BC" />

      {/* 芝生 */}
      <Ellipse cx="110" cy="109" rx="96" ry="32" fill="#A9CF86" />

      {/* 芝生の明るい濃淡パッチ */}
      <Ellipse cx="152" cy="108" rx="22" ry="7.5" fill="#BCE09C" />
      <Ellipse cx="174" cy="113" rx="13" ry="5" fill="#BCE09C" />
      <Ellipse cx="64" cy="116" rx="16" ry="5.5" fill="#BCE09C" />

      {/* 木 */}
      {treeOnLeft ? <TreeSvg x={54} y={96} /> : <TreeSvg x={156} y={94} />}

      {/* 家（家の島のみ） */}
      {hasHouse && <HouseSvg x={92} y={108} />}
    </Svg>
  );
}

function TreeSvg({ x, y }: { x: number; y: number }) {
  return (
    <G>
      {/* 幹の足元の影 */}
      <Ellipse cx={x} cy={y + 2} rx="12" ry="4" fill="#92BB70" />
      {/* 幹 */}
      <Rect x={x - 4.5} y={y - 26} width="9" height="28" rx="3" fill="#946243" />
      {/* 葉（3つの丸でふんわり描く） */}
      <Circle cx={x - 13} cy={y - 30} r="14" fill="#6BB669" />
      <Circle cx={x + 13} cy={y - 30} r="14" fill="#65AF63" />
      <Circle cx={x} cy={y - 42} r="17" fill="#79C476" />
    </G>
  );
}

function HouseSvg({ x, y }: { x: number; y: number }) {
  return (
    <G>
      {/* 家の影 */}
      <Ellipse cx={x} cy={y + 3} rx="30" ry="6.5" fill="#92BB70" />
      {/* 壁 */}
      <Rect x={x - 24} y={y - 22} width="48" height="24" rx="2" fill="#FFF3D9" />
      {/* 屋根 */}
      <Polygon
        points={`${x - 31},${y - 20} ${x - 13},${y - 38} ${x + 13},${y - 38} ${x + 31},${y - 20}`}
        fill="#DE7756"
      />
      {/* ドア */}
      <Rect x={x - 5.5} y={y - 13} width="11" height="15" rx="1.5" fill="#966142" />
      {/* 窓（左右） */}
      <Rect x={x - 19} y={y - 14} width="9" height="8" rx="1" fill="#7BC2DF" />
      <Rect x={x + 10} y={y - 14} width="9" height="8" rx="1" fill="#7BC2DF" />
    </G>
  );
}

export function HomeOutlineIcon({
  size = 15,
  color = PROFILE_UI_COLORS.text,
}: {
  size?: number;
  color?: string;
}) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M4 10.5L12 4L20 10.5V19.5C20 20.05 19.55 20.5 19 20.5H5C4.45 20.5 4 20.05 4 19.5V10.5Z"
        stroke={color}
        strokeWidth={1.8}
        strokeLinejoin="round"
      />
      <Path
        d="M9.5 20.5V14.5C9.5 13.95 9.95 13.5 10.5 13.5H13.5C14.05 13.5 14.5 13.95 14.5 14.5V20.5"
        stroke={color}
        strokeWidth={1.8}
        strokeLinejoin="round"
      />
    </Svg>
  );
}

export function SchoolOutlineIcon({
  size = 15,
  color = PROFILE_UI_COLORS.text,
}: {
  size?: number;
  color?: string;
}) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M3 20H21M5 20V10L12 6L19 10V20"
        stroke={color}
        strokeWidth={1.8}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <Path d="M10 20V15H14V20" stroke={color} strokeWidth={1.8} strokeLinejoin="round" />
      <Circle cx="12" cy="11" r="1.4" stroke={color} strokeWidth={1.4} />
    </Svg>
  );
}

export function MapPinOutlineIcon({
  size = 16,
  color = PROFILE_UI_COLORS.text,
}: {
  size?: number;
  color?: string;
}) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M12 21C12 21 18.5 15.2 18.5 10.2C18.5 6.5 15.6 3.5 12 3.5C8.4 3.5 5.5 6.5 5.5 10.2C5.5 15.2 12 21 12 21Z"
        stroke={color}
        strokeWidth={1.8}
        strokeLinejoin="round"
      />
      <Circle cx="12" cy="10" r="2.5" stroke={color} strokeWidth={1.8} />
    </Svg>
  );
}

export function UserPlusOutlineIcon({
  size = 24,
  color = PROFILE_UI_COLORS.text,
}: {
  size?: number;
  color?: string;
}) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Circle cx="9.5" cy="7.5" r="3.5" stroke={color} strokeWidth={1.8} />
      <Path
        d="M3 19C3.4 15.6 6.1 13.5 9.5 13.5C12.9 13.5 15.6 15.6 16 19"
        stroke={color}
        strokeWidth={1.8}
        strokeLinecap="round"
      />
      <Path d="M19 8V14M16 11H22" stroke={color} strokeWidth={1.8} strokeLinecap="round" />
    </Svg>
  );
}

export function ChevronIcon({
  direction,
  size = 14,
  color = PROFILE_UI_COLORS.text,
}: {
  direction: 'left' | 'right';
  size?: number;
  color?: string;
}) {
  const d = direction === 'left' ? 'M14.5 5.5L8.5 12L14.5 18.5' : 'M9.5 5.5L15.5 12L9.5 18.5';
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path d={d} stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  );
}
