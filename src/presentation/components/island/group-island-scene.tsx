import { useState } from 'react';
import { type LayoutChangeEvent, Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Polygon } from 'react-native-svg';

import type { GroupMember } from '@/domain/entities/group';
import type { IslandType } from '@/domain/entities/island';
import { placeMembersOnSlots } from '@/domain/services/group-island';
import {
  DRIFTING_SLOTS,
  ISLAND_LAYOUTS,
  ISLAND_SCENE_HEIGHT_RATIO,
  ISLAND_SLOTS,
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

type GroupIslandSceneProps = {
  /** 島ごとのメンバー（groupMembersByIsland の結果） */
  membersByIsland: Record<IslandType, GroupMember[]>;
  myUserId: string | null;
  onPressMember: (member: GroupMember) => void;
  /** 島や吹き出しを押したとき。その島を大きく表示する */
  onPressIsland: (type: IslandType) => void;
};

/** アバターの幅の上限 */
const MAX_AVATAR_SIZE = 18;
const LANDS: readonly LandIslandType[] = ['home', 'school', 'outside'];
const BUBBLE_WIDTH = 128;
const BUBBLE_HEIGHT = 60;
const POINTER_HEIGHT = 10;
const OVERFLOW_BADGE_HALF_WIDTH = 20;

/**
 * グループの島（全体）。右上（家）・左中（学校）・右下（その他）に3つの島を配置し、
 * それぞれの上に吹き出しとメンバーのアバターを表示する。漂流中のメンバーは島の周りに浮かべる
 */
export function GroupIslandScene({
  membersByIsland,
  myUserId,
  onPressMember,
  onPressIsland,
}: GroupIslandSceneProps) {
  const [width, setWidth] = useState(0);
  const height = width * ISLAND_SCENE_HEIGHT_RATIO;

  const handleLayout = (event: LayoutChangeEvent) => setWidth(event.nativeEvent.layout.width);

  const avatarSize = fitAvatarSize(
    ISLAND_SLOTS,
    ISLAND_LAYOUTS.home.radius.x * width,
    ISLAND_LAYOUTS.home.radius.y * width,
    MAX_AVATAR_SIZE,
  );
  const avatarWidth = memberAvatarWidth(avatarSize);
  const avatarHeight = memberAvatarHeight(avatarSize);

  const renderMember = (member: GroupMember, x: number, y: number, drifting: boolean) => (
    <View
      key={member.userId}
      style={[
        styles.absolute,
        {
          left: clamp(x - avatarWidth / 2, 4, width - avatarWidth - 4),
          top: clamp(y - avatarHeight, 4, height - avatarHeight - 4),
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

  const driftingPlacement = placeMembersOnSlots(
    membersByIsland.drifting,
    myUserId,
    DRIFTING_SLOTS.length,
  );

  return (
    <View style={styles.wrapper} accessibilityLabel="グループの島">
      <View style={[styles.canvas, { height: height || undefined }]} onLayout={handleLayout}>
        {width > 0 && (
          <>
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

              // 吹き出しを島の木・家の上にきれいに配置する
              const bubbleLeft = clamp(cx - BUBBLE_WIDTH / 2, 12, width - BUBBLE_WIDTH - 12);
              const bubbleTop = Math.max(4, cy - ry - topPadding - BUBBLE_HEIGHT + 12);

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
                      width={18}
                      height={POINTER_HEIGHT}
                      viewBox="0 0 18 10"
                      style={styles.bubblePointer}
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

            {/* 漂流中のメンバーを島の周りの空き領域に浮かべる */}
            {driftingPlacement.placed.map(({ member, slot }) =>
              renderMember(
                member,
                DRIFTING_SLOTS[slot].x * width,
                DRIFTING_SLOTS[slot].y * width,
                true,
              ),
            )}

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
    alignItems: 'center',
  },
  bubble: {
    width: BUBBLE_WIDTH,
    minHeight: BUBBLE_HEIGHT,
    borderRadius: 24,
    backgroundColor: PROFILE_UI_COLORS.surfaceCard,
    borderWidth: 1,
    borderColor: '#EBD0A4',
    paddingVertical: 8,
    paddingHorizontal: 14,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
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
    alignItems: 'center',
    justifyContent: 'center',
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
