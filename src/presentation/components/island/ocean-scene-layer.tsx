import { useEffect, useMemo, useState } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';
import Svg, { Ellipse, G, Path } from 'react-native-svg';

import {
  ISLAND_LAYOUTS,
  OCEAN_UI_COLORS,
  OCEAN_WAVE_MARKS,
  type LandIslandType,
} from '@/presentation/constants/group-island';

export type DriftingRipple = {
  id: string;
  x: number;
  y: number;
};

type OceanSceneLayerProps = {
  width: number;
  height: number;
  driftingRipples: readonly DriftingRipple[];
  /** 画面が表示中で「視差効果を減らす」が無効なときだけ波をゆっくり揺らす */
  animate: boolean;
};

const LANDS: readonly LandIslandType[] = ['home', 'school', 'outside'];
const WAVE_DRIFT_PX = 5;

/**
 * 島のシーンに同期してスクロールする海面装飾レイヤー。
 * 島の周りの浅瀬・白い波打ち際、海面の波の線、漂流中メンバーの水面の波紋を描く
 */
export function OceanSceneLayer({ width, height, driftingRipples, animate }: OceanSceneLayerProps) {
  const [wavePhase] = useState(() => new Animated.Value(0));

  useEffect(() => {
    if (!animate) {
      wavePhase.stopAnimation();
      wavePhase.setValue(0);
      return;
    }

    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(wavePhase, {
          toValue: 1,
          duration: 3800,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(wavePhase, {
          toValue: 0,
          duration: 3800,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ]),
    );
    loop.start();
    return () => {
      loop.stop();
    };
  }, [animate, wavePhase]);

  const { driftForward, driftReverse } = useMemo(
    () => ({
      driftForward: wavePhase.interpolate({
        inputRange: [0, 1],
        outputRange: [-WAVE_DRIFT_PX, WAVE_DRIFT_PX],
      }),
      driftReverse: wavePhase.interpolate({
        inputRange: [0, 1],
        outputRange: [WAVE_DRIFT_PX, -WAVE_DRIFT_PX],
      }),
    }),
    [wavePhase],
  );

  return (
    <View
      style={[StyleSheet.absoluteFill, styles.container]}
      pointerEvents="none"
      importantForAccessibility="no"
    >
      {/* 1. 島の周りの浅瀬・白い波打ち際・漂流中メンバーの水面の波紋 */}
      <Svg width={width} height={height} style={StyleSheet.absoluteFill}>
        {LANDS.map((type) => {
          const layout = ISLAND_LAYOUTS[type];
          const cx = layout.center.x * width;
          const cy = layout.center.y * width;
          const rx = layout.radius.x * width;
          const ry = layout.radius.y * width;
          // IslandIllustration の砂浜楕円（cy=118/160）の中心に合わせて同心円状に広げる
          const sandCenterY = cy + ry * 0.1;

          return (
            <G key={type}>
              {/* 外側の浅瀬 */}
              <Ellipse
                cx={cx}
                cy={sandCenterY + ry * 0.04}
                rx={rx * 1.18}
                ry={ry * 1.18}
                fill={OCEAN_UI_COLORS.shallow}
                opacity={0.5}
              />
              {/* 砂浜に近い明るい浅瀬 */}
              <Ellipse
                cx={cx}
                cy={sandCenterY + ry * 0.02}
                rx={rx * 1.09}
                ry={ry * 1.04}
                fill={OCEAN_UI_COLORS.shallow}
                opacity={0.48}
              />
              {/* 白い波打ち際のライン */}
              <Ellipse
                cx={cx}
                cy={sandCenterY + ry * 0.02}
                rx={rx * 1.04}
                ry={ry * 0.96}
                fill="none"
                stroke={OCEAN_UI_COLORS.foam}
                strokeWidth={2.2}
                strokeOpacity={0.78}
                strokeLinecap="round"
                strokeDasharray="16 7 9 6"
              />
              {/* 砂浜のすぐ下に落ちる柔らかな水影 */}
              <Ellipse
                cx={cx}
                cy={sandCenterY + ry * 0.06}
                rx={rx * 0.97}
                ry={ry * 0.85}
                fill={OCEAN_UI_COLORS.waterShadow}
                opacity={0.2}
              />
            </G>
          );
        })}

        {/* 漂流中メンバーの浮き輪の下に広がる波紋 */}
        {driftingRipples.map((ripple) => (
          <G key={ripple.id}>
            <Ellipse
              cx={ripple.x}
              cy={ripple.y + 1}
              rx={19}
              ry={6.8}
              fill="none"
              stroke={OCEAN_UI_COLORS.foam}
              strokeWidth={1.3}
              strokeOpacity={0.5}
              strokeLinecap="round"
              strokeDasharray="9 6"
            />
            <Ellipse
              cx={ripple.x}
              cy={ripple.y}
              rx={13}
              ry={4.6}
              fill={OCEAN_UI_COLORS.shallow}
              fillOpacity={0.48}
              stroke={OCEAN_UI_COLORS.foam}
              strokeWidth={1.3}
              strokeOpacity={0.78}
            />
            <Ellipse
              cx={ripple.x}
              cy={ripple.y + 1}
              rx={8.5}
              ry={2.8}
              fill={OCEAN_UI_COLORS.waterShadow}
              opacity={0.2}
            />
          </G>
        ))}
      </Svg>

      {/* 2. 海面の波の線（2グループを逆位相でゆっくり揺らす） */}
      <Animated.View
        style={[StyleSheet.absoluteFill, { transform: [{ translateX: driftForward }] }]}
      >
        <Svg width={width} height={height}>
          {OCEAN_WAVE_MARKS.filter((mark) => mark.group === 0).map((mark) => (
            <WaveStroke
              key={`wave-0-${mark.x}-${mark.y}`}
              x={mark.x * width}
              y={mark.y * width}
              scale={mark.scale}
            />
          ))}
        </Svg>
      </Animated.View>

      <Animated.View
        style={[StyleSheet.absoluteFill, { transform: [{ translateX: driftReverse }] }]}
      >
        <Svg width={width} height={height}>
          {OCEAN_WAVE_MARKS.filter((mark) => mark.group === 1).map((mark) => (
            <WaveStroke
              key={`wave-1-${mark.x}-${mark.y}`}
              x={mark.x * width}
              y={mark.y * width}
              scale={mark.scale}
            />
          ))}
        </Svg>
      </Animated.View>
    </View>
  );
}

function WaveStroke({ x, y, scale }: { x: number; y: number; scale: number }) {
  const half = 14 * scale;
  const quarter = 7 * scale;
  const arch = 3.6 * scale;
  const shadowY = y + 2.2;
  const d = `M ${x - half} ${y} Q ${x - quarter} ${y - arch} ${x} ${y} Q ${x + quarter} ${y - arch} ${x + half} ${y}`;
  const dShadow = `M ${x - half} ${shadowY} Q ${x - quarter} ${shadowY - arch} ${x} ${shadowY} Q ${x + quarter} ${shadowY - arch} ${x + half} ${shadowY}`;

  return (
    <G>
      <Path
        d={dShadow}
        fill="none"
        stroke={OCEAN_UI_COLORS.waveShade}
        strokeWidth={2}
        strokeOpacity={0.2}
        strokeLinecap="round"
      />
      <Path
        d={d}
        fill="none"
        stroke={OCEAN_UI_COLORS.foam}
        strokeWidth={2}
        strokeOpacity={0.58}
        strokeLinecap="round"
      />
    </G>
  );
}

const styles = StyleSheet.create({
  container: {
    overflow: 'hidden',
  },
});
