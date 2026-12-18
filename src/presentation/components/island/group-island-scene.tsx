import { useEffect, useMemo, useState } from 'react';
import {
  AccessibilityInfo,
  Animated,
  AppState,
  Easing,
  type LayoutChangeEvent,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import Svg, { Polygon } from 'react-native-svg';

import type { GroupMember } from '@/domain/entities/group';
import type { IslandType } from '@/domain/entities/island';
import { placeMembersOnSlots } from '@/domain/services/group-island';
import {
  DRIFTING_SLOTS,
  ISLAND_LAYOUTS,
  ISLAND_SCENE_HEIGHT_RATIO,
  ISLAND_SLOTS,
  OCEAN_UI_COLORS,
  type LandIslandType,
} from '@/presentation/constants/group-island';
import { ISLAND_LABELS } from '@/presentation/constants/island';
import { PROFILE_UI_COLORS } from '@/presentation/constants/profile';

import {
  ChevronIcon,
  HomeOutlineIcon,
  ISLAND_TOP_PADDING_RATIO,
  IslandIllustration,
  SchoolOutlineIcon,
} from './island-illustration';
import {
  fitAvatarSize,
  MemberAvatar,
  memberAvatarHeight,
  memberAvatarWidth,
} from './member-avatar';
import { type DriftingRipple, OceanSceneLayer } from './ocean-scene-layer';

type GroupIslandSceneProps = {
  /** 島ごとのメンバー（groupMembersByIsland の結果） */
  membersByIsland: Record<IslandType, GroupMember[]>;
  myUserId: string | null;
  onPressMember: (member: GroupMember) => void;
  /** 島や吹き出しを押したとき。その島を大きく表示する */
  onPressIsland: (type: IslandType) => void;
  /** ホームタブが表示中か（裏に回ったときは波・漂流のアニメーションを止めて電池を守る） */
  isFocused?: boolean;
};

/** アバターの幅の上限 */
const MAX_AVATAR_SIZE = 18;
const LANDS: readonly LandIslandType[] = ['home', 'school', 'outside'];
const BUBBLE_WIDTH = 128;
const BUBBLE_HEIGHT = 60;
const BUBBLE_RADIUS = 24;
const POINTER_WIDTH = 18;
const POINTER_HEIGHT = 10;
// 隣の島のアバターと重ならないよう、吹き出しを外側へ寄せる比率（0: 島中心が端寄り / 0.5: 完全中央）
const BUBBLE_OUTWARD_ANCHOR_RATIO = 0.2;
const OVERFLOW_BADGE_HALF_WIDTH = 20;
const DRIFTING_BOB_PX = 2.2;

/**
 * 画面表示中・アプリ前面・「視差効果を減らす」無効のときだけ海のアニメーションを有効にする
 */
function useShouldAnimateOcean(isFocused: boolean) {
  const [appActive, setAppActive] = useState(AppState.currentState === 'active');
  // 初期取得が終わるまでは安全側（アニメーション停止）にしておく
  const [reduceMotion, setReduceMotion] = useState(true);

  useEffect(() => {
    let cancelled = false;
    let changedSinceQuery = false;
    const motionSub = AccessibilityInfo.addEventListener('reduceMotionChanged', (enabled) => {
      changedSinceQuery = true;
      setReduceMotion(enabled);
    });
    void AccessibilityInfo.isReduceMotionEnabled().then((enabled) => {
      if (!cancelled && !changedSinceQuery) setReduceMotion(enabled);
    });
    const appSub = AppState.addEventListener('change', (nextState) => {
      setAppActive(nextState === 'active');
    });
    return () => {
      cancelled = true;
      motionSub.remove();
      appSub.remove();
    };
  }, []);

  return isFocused && appActive && !reduceMotion;
}

/**
 * グループの島（全体）。海の上に右上（家）・左中（学校）・右下（外出中）の3つの島を配置し、
 * それぞれの上に吹き出しとメンバーのアバターを表示する。漂流中のメンバーは波紋の上に浮かべる
 */
export function GroupIslandScene({
  membersByIsland,
  myUserId,
  onPressMember,
  onPressIsland,
  isFocused = true,
}: GroupIslandSceneProps) {
  const [width, setWidth] = useState(0);
  const height = width * ISLAND_SCENE_HEIGHT_RATIO;
  const shouldAnimate = useShouldAnimateOcean(isFocused);
  const [bobPhase] = useState(() => new Animated.Value(0));

  const handleLayout = (event: LayoutChangeEvent) => setWidth(event.nativeEvent.layout.width);

  const avatarSize = fitAvatarSize(
    ISLAND_SLOTS,
    ISLAND_LAYOUTS.home.radius.x * width,
    ISLAND_LAYOUTS.home.radius.y * width,
    MAX_AVATAR_SIZE,
  );
  const avatarWidth = memberAvatarWidth(avatarSize);
  const avatarHeight = memberAvatarHeight(avatarSize);

  const driftingPlacement = useMemo(
    () => placeMembersOnSlots(membersByIsland.drifting, myUserId, DRIFTING_SLOTS.length),
    [membersByIsland.drifting, myUserId],
  );

  const hasDrifting = driftingPlacement.placed.length > 0;

  useEffect(() => {
    if (!shouldAnimate || !hasDrifting) {
      bobPhase.stopAnimation();
      bobPhase.setValue(0);
      return;
    }

    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(bobPhase, {
          toValue: 1,
          duration: 2400,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(bobPhase, {
          toValue: 0,
          duration: 2400,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ]),
    );
    loop.start();
    return () => {
      loop.stop();
    };
  }, [bobPhase, hasDrifting, shouldAnimate]);

  const { bobEven, bobOdd } = useMemo(
    () => ({
      bobEven: bobPhase.interpolate({
        inputRange: [0, 1],
        outputRange: [-DRIFTING_BOB_PX, DRIFTING_BOB_PX],
      }),
      bobOdd: bobPhase.interpolate({
        inputRange: [0, 1],
        outputRange: [DRIFTING_BOB_PX, -DRIFTING_BOB_PX],
      }),
    }),
    [bobPhase],
  );

  const clampedPosition = (x: number, y: number) => ({
    left: clamp(x - avatarWidth / 2, 4, width - avatarWidth - 4),
    top: clamp(y - avatarHeight, 4, height - avatarHeight - 4),
  });

  const driftingPositions =
    width > 0
      ? driftingPlacement.placed.map(({ member, slot }, index) => {
          const pos = clampedPosition(
            DRIFTING_SLOTS[slot].x * width,
            DRIFTING_SLOTS[slot].y * width,
          );
          return { member, index, ...pos };
        })
      : [];

  // AvatarPixelCanvas（20x38）の浮き輪下端〜水面ライン（行33付近）に波紋の中心を合わせる
  const rippleOffsetY = Math.round((avatarSize * 33) / 20);
  const driftingRipples: DriftingRipple[] = driftingPositions.map(({ member, left, top }) => ({
    id: member.userId,
    x: left + avatarWidth / 2,
    y: top + rippleOffsetY,
  }));

  const renderMember = (member: GroupMember, x: number, y: number, drifting: boolean) => {
    const pos = clampedPosition(x, y);
    return (
      <View
        key={member.userId}
        style={[
          styles.absolute,
          {
            left: pos.left,
            top: pos.top,
            width: avatarWidth,
          },
        ]}
      >
        <MemberAvatar
          member={member}
          isMe={member.userId === myUserId}
          drifting={drifting}
          size={avatarSize}
          onPress={() => onPressMember(member)}
        />
      </View>
    );
  };

  return (
    <View style={styles.wrapper} accessibilityLabel="グループの島">
      <View style={[styles.canvas, { height: height || undefined }]} onLayout={handleLayout}>
        {width > 0 && (
          <>
            <OceanSceneLayer
              width={width}
              height={height}
              driftingRipples={driftingRipples}
              animate={shouldAnimate}
            />

            {LANDS.map((type) => {
              const layout = ISLAND_LAYOUTS[type];
              const cx = layout.center.x * width;
              const cy = layout.center.y * width;
              const rx = layout.radius.x * width;
              const ry = layout.radius.y * width;
              const islandWidth = rx * 2;
              const islandHeight = ry * 2;
              const topPadding = islandHeight * ISLAND_TOP_PADDING_RATIO;
              const members = membersByIsland[type];
              const { placed, overflow } = placeMembersOnSlots(
                members,
                myUserId,
                ISLAND_SLOTS.length,
              );

              // 隣の島のアバターと重ならないよう、吹き出しは島の配置側（学校は左、家・外出中は右）へ少し寄せて配置する（#222）。
              // 三角のしっぽは常に島の中央を指すように角丸の内側で位置を調整する
              const bubbleAnchor =
                type === 'school'
                  ? cx - BUBBLE_WIDTH * (1 - BUBBLE_OUTWARD_ANCHOR_RATIO)
                  : cx - BUBBLE_WIDTH * BUBBLE_OUTWARD_ANCHOR_RATIO;
              const bubbleLeft = clamp(bubbleAnchor, 12, width - BUBBLE_WIDTH - 12);
              const bubbleTop = Math.max(4, cy - ry - topPadding - BUBBLE_HEIGHT + 4);
              const pointerLeft = clamp(
                cx - bubbleLeft - POINTER_WIDTH / 2,
                BUBBLE_RADIUS,
                BUBBLE_WIDTH - BUBBLE_RADIUS - POINTER_WIDTH,
              );

              return (
                <View key={type} style={StyleSheet.absoluteFill} pointerEvents="box-none">
                  {/* 吹き出し（タップでこの島にいる人のカードを開く） */}
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`${ISLAND_LABELS[type].label}、${members.length}人。詳しく見る`}
                    onPress={() => onPressIsland(type)}
                    style={({ pressed }) => [
                      styles.absolute,
                      styles.bubbleWrapper,
                      { left: bubbleLeft, top: bubbleTop, width: BUBBLE_WIDTH },
                      pressed && styles.pressed,
                    ]}
                  >
                    <View style={styles.bubble}>
                      <View style={styles.bubbleTitleRow}>
                        {type === 'home' && <HomeOutlineIcon size={15} />}
                        {type === 'school' && <SchoolOutlineIcon size={15} />}
                        <Text style={styles.bubbleTitle}>{layout.shortLabel}</Text>
                      </View>
                      <View style={styles.bubbleCountRow}>
                        <Text style={styles.bubbleCount}>{members.length}人</Text>
                        <ChevronIcon
                          direction="right"
                          size={12}
                          color={PROFILE_UI_COLORS.textSecondary}
                        />
                      </View>
                    </View>
                    <Svg
                      width={POINTER_WIDTH}
                      height={POINTER_HEIGHT}
                      viewBox="0 0 18 10"
                      style={[styles.bubblePointer, { marginLeft: pointerLeft }]}
                    >
                      <Polygon points="0,0 18,0 9,10" fill={PROFILE_UI_COLORS.surfaceCard} />
                    </Svg>
                  </Pressable>

                  {/* 島のイラスト（タップでこの島にいる人のカードを開く） */}
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`${ISLAND_LABELS[type].label}、${members.length}人。詳しく見る`}
                    onPress={() => onPressIsland(type)}
                    style={({ pressed }) => [
                      styles.absolute,
                      {
                        left: cx - rx,
                        top: cy - ry - topPadding,
                        width: islandWidth,
                        height: islandHeight + topPadding,
                      },
                      pressed && styles.pressed,
                    ]}
                  >
                    <IslandIllustration type={type} width={islandWidth} height={islandHeight} />
                  </Pressable>

                  {/* 島の上のメンバーアバター */}
                  {placed.map(({ member, slot }) =>
                    renderMember(
                      member,
                      cx + ISLAND_SLOTS[slot].x * rx,
                      cy + ISLAND_SLOTS[slot].y * ry,
                      false,
                    ),
                  )}

                  {/* 収まりきらない人数のバッジ（島の下の空き領域に置き、アバターと重ねない） */}
                  {overflow.length > 0 && (
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={`ほかに${overflow.length}人。${ISLAND_LABELS[type].label}を詳しく見る`}
                      onPress={() => onPressIsland(type)}
                      hitSlop={8}
                      style={({ pressed }) => [
                        styles.absolute,
                        styles.overflow,
                        { left: cx - OVERFLOW_BADGE_HALF_WIDTH, top: cy + ry + 2 },
                        pressed && styles.pressed,
                      ]}
                    >
                      <Text style={styles.overflowText}>+{overflow.length}</Text>
                    </Pressable>
                  )}
                </View>
              );
            })}

            {/* 漂流中のメンバーを海上の波紋の上に浮かべてゆっくり揺らす */}
            {driftingPositions.map(({ member, index, left, top }) => (
              <Animated.View
                key={member.userId}
                style={[
                  styles.absolute,
                  {
                    left,
                    top,
                    width: avatarWidth,
                    transform: [{ translateY: index % 2 === 0 ? bobEven : bobOdd }],
                  },
                ]}
              >
                <MemberAvatar
                  member={member}
                  isMe={member.userId === myUserId}
                  drifting
                  size={avatarSize}
                  onPress={() => onPressMember(member)}
                />
              </Animated.View>
            ))}

            {driftingPlacement.overflow.length > 0 && (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`ほかに${driftingPlacement.overflow.length}人。${ISLAND_LABELS.drifting.label}を詳しく見る`}
                onPress={() => onPressIsland('drifting')}
                hitSlop={8}
                style={({ pressed }) => [
                  styles.absolute,
                  styles.overflow,
                  { left: width * 0.3, top: 12 },
                  pressed && styles.pressed,
                ]}
              >
                <Text style={styles.overflowText}>+{driftingPlacement.overflow.length}</Text>
              </Pressable>
            )}
          </>
        )}
      </View>
    </View>
  );
}

function clamp(value: number, min: number, max: number) {
  return Math.min(Math.max(value, min), max);
}

const styles = StyleSheet.create({
  wrapper: {
    width: '100%',
  },
  canvas: {
    width: '100%',
  },
  absolute: {
    position: 'absolute',
  },
  bubbleWrapper: {
    alignItems: 'flex-start',
  },
  bubble: {
    width: BUBBLE_WIDTH,
    minHeight: BUBBLE_HEIGHT,
    borderRadius: BUBBLE_RADIUS,
    backgroundColor: PROFILE_UI_COLORS.surfaceCard,
    borderWidth: 1,
    borderColor: '#EBD0A4',
    paddingVertical: 8,
    paddingHorizontal: 14,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    shadowColor: OCEAN_UI_COLORS.floatingShadow,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.14,
    shadowRadius: 5,
    elevation: 3,
  },
  bubblePointer: {
    marginTop: -1,
  },
  bubbleTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  bubbleTitle: {
    fontSize: 13,
    fontWeight: 600,
    color: PROFILE_UI_COLORS.text,
  },
  bubbleCountRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  bubbleCount: {
    fontSize: 12,
    color: PROFILE_UI_COLORS.textSecondary,
  },
  overflow: {
    minWidth: 34,
    height: 22,
    paddingHorizontal: 8,
    borderRadius: 11,
    backgroundColor: PROFILE_UI_COLORS.accent,
    borderWidth: 1.5,
    borderColor: PROFILE_UI_COLORS.surfaceCard,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: OCEAN_UI_COLORS.floatingShadow,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.16,
    shadowRadius: 3,
    elevation: 2,
  },
  overflowText: {
    color: PROFILE_UI_COLORS.onAccent,
    fontSize: 11,
    fontWeight: 700,
  },
  pressed: {
    opacity: 0.78,
  },
});
