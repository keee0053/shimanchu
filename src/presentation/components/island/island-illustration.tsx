import Svg, { Circle, Ellipse, G, Line, Path, Polygon, Rect } from 'react-native-svg';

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
 * 島の上部に飛び出す木や建物を含めた SVG の余白（島本体の高さに対する比率）。
 * 楕円の中心は (width / 2, topPadding + height / 2) になる
 */
export const ISLAND_TOP_PADDING_RATIO = 0.72;

/**
 * 島のイラスト（砂浜・芝生・木・島ごとの建物やベンチ）。
 * viewBox 座標 (0..220, 0..160) に収め、width / height に合わせて拡大縮小する
 */
export function IslandIllustration({ type, width, height }: IslandIllustrationProps) {
  const topPadding = height * ISLAND_TOP_PADDING_RATIO;
  const totalHeight = height + topPadding;
  const { treeSide } = ISLAND_LAYOUTS[type];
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

      {/* 木（学校の島は校舎と重ならないよう少し左寄せ） */}
      {treeOnLeft ? (
        <TreeSvg x={type === 'school' ? 40 : 54} y={96} />
      ) : (
        <TreeSvg x={type === 'outside' ? 160 : 156} y={94} />
      )}

      {/* 島ごとのランドマーク（家 / 校舎 / 公園のベンチとお花） */}
      {type === 'home' && <HouseSvg x={92} y={108} />}
      {type === 'school' && <SchoolSvg x={122} y={108} />}
      {type === 'outside' && <OutsideParkSvg benchX={96} benchY={110} />}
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

/** 校舎の4分割ガラス窓 */
function SchoolWindowSvg({ x, y }: { x: number; y: number }) {
  return (
    <G>
      <Rect x={x} y={y} width="10" height="10" rx="1" fill="#8C684C" />
      <Rect x={x + 1.1} y={y + 1.1} width="3.4" height="3.4" fill="#7CC2DF" />
      <Rect x={x + 5.5} y={y + 1.1} width="3.4" height="3.4" fill="#7CC2DF" />
      <Rect x={x + 1.1} y={y + 5.5} width="3.4" height="3.4" fill="#7CC2DF" />
      <Rect x={x + 5.5} y={y + 5.5} width="3.4" height="3.4" fill="#7CC2DF" />
    </G>
  );
}

/** 時計台付きの校舎（学校の島） */
function SchoolSvg({ x, y }: { x: number; y: number }) {
  return (
    <G>
      {/* 校舎の足元の影 */}
      <Ellipse cx={x} cy={y + 3} rx="55" ry="7.5" fill="#92BB70" />

      {/* 左右のウィング（壁） */}
      <Rect x={x - 48} y={y - 38} width="36" height="38" fill="#E8CFAF" />
      <Rect x={x + 12} y={y - 38} width="36" height="38" fill="#E8CFAF" />

      {/* レンガ調のさりげない濃淡アクセント */}
      <Rect x={x - 45} y={y - 34} width="7" height="3" fill="#DEC19B" />
      <Rect x={x - 24} y={y - 20} width="8" height="3" fill="#DEC19B" />
      <Rect x={x - 46} y={y - 8} width="6" height="3" fill="#DEC19B" />
      <Rect x={x + 17} y={y - 34} width="7" height="3" fill="#DEC19B" />
      <Rect x={x + 36} y={y - 20} width="8" height="3" fill="#DEC19B" />
      <Rect x={x + 20} y={y - 8} width="7" height="3" fill="#DEC19B" />

      {/* 左右ウィングの屋根 */}
      <Polygon
        points={`${x - 51},${y - 36} ${x - 44},${y - 47} ${x - 12},${y - 47} ${x - 12},${y - 36}`}
        fill="#7C5038"
      />
      <Polygon
        points={`${x + 12},${y - 36} ${x + 12},${y - 47} ${x + 44},${y - 47} ${x + 51},${y - 36}`}
        fill="#7C5038"
      />
      <Rect x={x - 49} y={y - 37} width="37" height="2" fill="#68412C" />
      <Rect x={x + 12} y={y - 37} width="37" height="2" fill="#68412C" />

      {/* 左ウィングの窓（2×2） */}
      <SchoolWindowSvg x={x - 42} y={y - 31} />
      <SchoolWindowSvg x={x - 26} y={y - 31} />
      <SchoolWindowSvg x={x - 42} y={y - 16} />
      <SchoolWindowSvg x={x - 26} y={y - 16} />

      {/* 右ウィングの窓（2×2） */}
      <SchoolWindowSvg x={x + 16} y={y - 31} />
      <SchoolWindowSvg x={x + 32} y={y - 31} />
      <SchoolWindowSvg x={x + 16} y={y - 16} />
      <SchoolWindowSvg x={x + 32} y={y - 16} />

      {/* 中央の時計塔 */}
      <Rect x={x - 13} y={y - 68} width="26" height="68" fill="#F0DAB9" />
      <Rect x={x - 13} y={y - 68} width="1.5" height="68" fill="#D5B892" />
      <Rect x={x + 11.5} y={y - 68} width="1.5" height="68" fill="#D5B892" />

      {/* 時計塔の三角屋根 */}
      <Polygon points={`${x - 16},${y - 67} ${x},${y - 93} ${x + 16},${y - 67}`} fill="#734731" />
      <Rect x={x - 14} y={y - 68} width="28" height="2" fill="#5E3825" />

      {/* 時計の文字盤と針 */}
      <Circle cx={x} cy={y - 57} r="8" fill="#7C5038" />
      <Circle cx={x} cy={y - 57} r="6.4" fill="#FFFDF7" />
      <Line
        x1={x}
        y1={y - 57}
        x2={x + 1.6}
        y2={y - 61}
        stroke="#5A3927"
        strokeWidth={1.3}
        strokeLinecap="round"
      />
      <Line
        x1={x}
        y1={y - 57}
        x2={x + 3.8}
        y2={y - 55.2}
        stroke="#5A3927"
        strokeWidth={1.3}
        strokeLinecap="round"
      />
      <Circle cx={x} cy={y - 57} r="0.9" fill="#5A3927" />

      {/* 中央の窓（上下2つ） */}
      <SchoolWindowSvg x={x - 5} y={y - 44} />
      <SchoolWindowSvg x={x - 5} y={y - 29} />

      {/* 校舎の土台ライン */}
      <Rect x={x - 50} y={y - 2} width="100" height="3.5" rx="1" fill="#8C5D42" />

      {/* 中央の玄関ドアとステップ */}
      <Path d={`M${x - 6} ${y}V${y - 10}L${x} ${y - 15}L${x + 6} ${y - 10}V${y}Z`} fill="#734731" />
      <Rect x={x - 8} y={y - 0.5} width="16" height="2.8" rx="0.8" fill="#B9926E" />
    </G>
  );
}

/** 芝生に咲く小さな5弁花 */
function FlowerSvg({
  x,
  y,
  petalColor,
  centerColor,
}: {
  x: number;
  y: number;
  petalColor: string;
  centerColor: string;
}) {
  return (
    <G>
      <Circle cx={x} cy={y - 2.4} r="2.2" fill={petalColor} />
      <Circle cx={x + 2.3} cy={y - 0.7} r="2.2" fill={petalColor} />
      <Circle cx={x + 1.4} cy={y + 2} r="2.2" fill={petalColor} />
      <Circle cx={x - 1.4} cy={y + 2} r="2.2" fill={petalColor} />
      <Circle cx={x - 2.3} cy={y - 0.7} r="2.2" fill={petalColor} />
      <Circle cx={x} cy={y} r="1.4" fill={centerColor} />
    </G>
  );
}

/** 公園の木製ベンチとお花（外出中の島） */
function OutsideParkSvg({ benchX, benchY }: { benchX: number; benchY: number }) {
  return (
    <G>
      {/* 芝生のお花（左右） */}
      <FlowerSvg x={48} y={114} petalColor="#F6DC78" centerColor="#E5B742" />
      <FlowerSvg x={55} y={120} petalColor="#F6DC78" centerColor="#E5B742" />
      <FlowerSvg x={165} y={124} petalColor="#F6DC78" centerColor="#E5B742" />
      <FlowerSvg x={175} y={120} petalColor="#F2B4D0" centerColor="#E08EB4" />

      {/* ベンチの影 */}
      <Ellipse cx={benchX} cy={benchY + 5} rx="31" ry="5.5" fill="#92BB70" />

      {/* 脚（左右） */}
      <Rect x={benchX - 24} y={benchY - 18} width="4" height="23" rx="1.2" fill="#5C3B28" />
      <Rect x={benchX + 20} y={benchY - 18} width="4" height="23" rx="1.2" fill="#5C3B28" />

      {/* 背もたれの板（上下2枚） */}
      <Rect x={benchX - 27} y={benchY - 21} width="54" height="6" rx="1.5" fill="#B57E55" />
      <Rect x={benchX - 27} y={benchY - 21} width="54" height="1.5" rx="0.8" fill="#C99268" />
      <Rect x={benchX - 27} y={benchY - 13} width="54" height="6" rx="1.5" fill="#A67049" />
      <Rect x={benchX - 27} y={benchY - 13} width="54" height="1.4" rx="0.8" fill="#BC855B" />

      {/* 座面 */}
      <Rect x={benchX - 30} y={benchY - 4} width="60" height="5" rx="1.5" fill="#C2895F" />
      <Rect x={benchX - 29} y={benchY + 0.5} width="58" height="3.2" rx="1" fill="#8C5B39" />

      {/* 金具（ボルト） */}
      <Circle cx={benchX - 22} cy={benchY - 18} r="0.9" fill="#6E472F" />
      <Circle cx={benchX + 22} cy={benchY - 18} r="0.9" fill="#6E472F" />
      <Circle cx={benchX - 22} cy={benchY - 10} r="0.9" fill="#6E472F" />
      <Circle cx={benchX + 22} cy={benchY - 10} r="0.9" fill="#6E472F" />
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
