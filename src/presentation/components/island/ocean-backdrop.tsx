import { StyleSheet, View } from 'react-native';
import Svg, { Defs, Ellipse, LinearGradient, Rect, Stop } from 'react-native-svg';

import { OCEAN_UI_COLORS } from '@/presentation/constants/group-island';

/**
 * ホーム画面の背景に敷く海面のグラデーション。
 * ステータスバー裏から下部タブ上まで切れ目なく海が広がるように絶対配置で描く
 */
export function OceanBackdrop() {
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none" importantForAccessibility="no">
      <Svg width="100%" height="100%" viewBox="0 0 390 844" preserveAspectRatio="none">
        <Defs>
          <LinearGradient id="home-ocean-gradient" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0%" stopColor={OCEAN_UI_COLORS.top} />
            <Stop offset="52%" stopColor={OCEAN_UI_COLORS.middle} />
            <Stop offset="100%" stopColor={OCEAN_UI_COLORS.bottom} />
          </LinearGradient>
        </Defs>

        <Rect x="0" y="0" width="390" height="844" fill="url(#home-ocean-gradient)" />

        {/* 水面に差し込む柔らかな光の帯 */}
        <Ellipse cx="95" cy="140" rx="165" ry="62" fill={OCEAN_UI_COLORS.foam} opacity={0.14} />
        <Ellipse cx="310" cy="430" rx="185" ry="74" fill={OCEAN_UI_COLORS.foam} opacity={0.1} />
        <Ellipse cx="130" cy="700" rx="190" ry="68" fill={OCEAN_UI_COLORS.shallow} opacity={0.14} />
      </Svg>
    </View>
  );
}
