import { useState } from 'react';
import { type LayoutChangeEvent, Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Ellipse } from 'react-native-svg';

import type { GroupMember } from '@/domain/entities/group';
import type { IslandType } from '@/domain/entities/island';
import { placeMembersOnSlots } from '@/domain/services/group-island';
import {
  DRIFTING_SLOTS,
  ISLAND_SHAPES,
  ISLAND_SLOTS,
  SEA_COLOR,
  SEA_HEIGHT_RATIO,
} from '@/presentation/constants/group-island';
import { ISLAND_LABELS } from '@/presentation/constants/island';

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
  /** 島（漂流は海）を押したとき。その島を大きく表示する */
  onPressIsland: (type: IslandType) => void;
};

/** アバターの幅の上限。画面が狭いときは、置く位置どうしで重ならない大きさまで小さくする */
const MAX_AVATAR_SIZE = 20;
const LANDS = ['home', 'school', 'outside'] as const;
/** 漂流中の人を大きく表示するボタンを置く帯の高さ */
const DRIFTING_BAND_HEIGHT = 36;

/**
 * グループの島（全体）。海の上に家・学校・外出中の島を並べ、メンバーのアバターを今いる島に置く。
 * 漂流中の人は海に浮かべる（#29）
 */
export function GroupIslandScene({
  membersByIsland,
  myUserId,
  onPressMember,
  onPressIsland,
}: GroupIslandSceneProps) {
  const [width, setWidth] = useState(0);
  const height = width * SEA_HEIGHT_RATIO;

  const handleLayout = (event: LayoutChangeEvent) => setWidth(event.nativeEvent.layout.width);

  // 3つの島は同じ大きさなので、どれか1つの大きさで決める
  const avatarSize = fitAvatarSize(
    ISLAND_SLOTS,
    ISLAND_SHAPES.home.radius.x * width,
    ISLAND_SHAPES.home.radius.y * width,
    MAX_AVATAR_SIZE,
  );
  const avatarWidth = memberAvatarWidth(avatarSize);
  const avatarHeight = memberAvatarHeight(avatarSize);

  // 足もとを (x, y) に合わせてアバターを置く。
  // 画面の幅が狭いとアバターが海からはみ出して切れるので、海の内側に収まるようにずらす
  const renderMember = (member: GroupMember, x: number, y: number, drifting: boolean) => (
    <View
      key={member.userId}
      style={[
        styles.absolute,
        {
          left: clamp(x - avatarWidth / 2, 0, width - avatarWidth),
          top: clamp(y - avatarHeight, 0, height - avatarHeight),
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

  const renderOverflow = (type: IslandType, count: number, x: number, y: number) =>
    count > 0 && (
      <Pressable
        key={`${type}-overflow`}
        accessibilityRole="button"
        accessibilityLabel={`ほかに${count}人。${ISLAND_LABELS[type].label}を大きく表示する`}
        onPress={() => onPressIsland(type)}
        hitSlop={8}
        style={({ pressed }) => [
          styles.absolute,
          styles.overflow,
          { left: x - 20, top: y - 12 },
          pressed && styles.pressed,
        ]}
      >
        <Text style={styles.overflowText}>+{count}</Text>
      </Pressable>
    );

  return (
    <View style={styles.sea} accessibilityLabel="グループの島">
      {/* 漂流は島がなく押せる場所がないので、人数によらず大きく表示するボタンを出す。
          島やアバターと重ならないよう、島を描く範囲の上に専用の帯を取る */}
      <View style={styles.driftingBand}>
        {membersByIsland.drifting.length > 0 && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`漂流中、${membersByIsland.drifting.length}人。大きく表示する`}
            onPress={() => onPressIsland('drifting')}
            hitSlop={{ top: 6, bottom: 6, left: 8, right: 8 }}
            style={({ pressed }) => [styles.driftingButton, pressed && styles.pressed]}
          >
            <Text style={styles.driftingButtonText}>
              漂流中 {membersByIsland.drifting.length}人 ›
            </Text>
          </Pressable>
        )}
      </View>

      <View style={[styles.canvas, { height: height || undefined }]} onLayout={handleLayout}>
        {width > 0 && (
          <>
            <Svg width={width} height={height} style={StyleSheet.absoluteFill}>
              {LANDS.map((type) => {
                const shape = ISLAND_SHAPES[type];
                const cx = shape.center.x * width;
                const cy = shape.center.y * width;
                const rx = shape.radius.x * width;
                const ry = shape.radius.y * width;
                return [
                  <Ellipse
                    key={`${type}-sand`}
                    cx={cx}
                    cy={cy}
                    rx={rx}
                    ry={ry}
                    fill={shape.sandColor}
                  />,
                  <Ellipse
                    key={`${type}-grass`}
                    cx={cx}
                    cy={cy - ry * 0.08}
                    rx={rx * 0.86}
                    ry={ry * 0.8}
                    fill={shape.grassColor}
                  />,
                ];
              })}
            </Svg>

            {/* 島を押せる範囲。すべての島のアバター・ラベルより先に描く
              （あとに描いたものが先にタッチを受け取るため、別の島のアバターに重なってもアバターを優先する） */}
            {LANDS.map((type) => {
              const shape = ISLAND_SHAPES[type];
              const rx = shape.radius.x * width;
              const ry = shape.radius.y * width;
              return (
                <Pressable
                  key={`${type}-press`}
                  accessibilityRole="button"
                  accessibilityLabel={`${ISLAND_LABELS[type].label}、${membersByIsland[type].length}人。大きく表示する`}
                  onPress={() => onPressIsland(type)}
                  style={[
                    styles.absolute,
                    {
                      left: shape.center.x * width - rx,
                      top: shape.center.y * width - ry,
                      width: rx * 2,
                      height: ry * 2,
                    },
                  ]}
                />
              );
            })}

            {LANDS.map((type) => {
              const shape = ISLAND_SHAPES[type];
              const cx = shape.center.x * width;
              const cy = shape.center.y * width;
              const rx = shape.radius.x * width;
              const ry = shape.radius.y * width;
              const { placed, overflow } = placeMembersOnSlots(
                membersByIsland[type],
                myUserId,
                ISLAND_SLOTS.length,
              );
              return [
                <Text
                  key={`${type}-label`}
                  style={[
                    styles.absolute,
                    styles.islandLabel,
                    { left: cx - rx, top: cy + ry + 2, width: rx * 2 },
                  ]}
                >
                  {ISLAND_LABELS[type].label}
                </Text>,
                ...placed.map(({ member, slot }) =>
                  renderMember(
                    member,
                    cx + ISLAND_SLOTS[slot].x * rx,
                    cy + ISLAND_SLOTS[slot].y * ry,
                    false,
                  ),
                ),
                renderOverflow(type, overflow.length, cx + rx * 0.9, cy - ry * 0.9),
              ];
            })}

            {(() => {
              const { placed, overflow } = placeMembersOnSlots(
                membersByIsland.drifting,
                myUserId,
                DRIFTING_SLOTS.length,
              );
              return [
                ...placed.map(({ member, slot }) =>
                  renderMember(
                    member,
                    DRIFTING_SLOTS[slot].x * width,
                    DRIFTING_SLOTS[slot].y * width,
                    true,
                  ),
                ),
                renderOverflow('drifting', overflow.length, width * 0.9, height * 0.04 + 12),
              ];
            })()}
          </>
        )}
      </View>
    </View>
  );
}

function clamp(value: number, min: number, max: number) {
  return Math.min(Math.max(value, min), max);
}

// TODO(#14): 初期デザインに合わせて色・文字をテーマにそろえる
const styles = StyleSheet.create({
  sea: {
    width: '100%',
    backgroundColor: SEA_COLOR,
  },
  driftingBand: {
    height: DRIFTING_BAND_HEIGHT,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
  },
  canvas: {
    width: '100%',
    overflow: 'hidden',
  },
  absolute: {
    position: 'absolute',
  },
  islandLabel: {
    textAlign: 'center',
    fontSize: 12,
    fontWeight: 700,
    color: '#0F3D57',
  },
  overflow: {
    width: 40,
    height: 24,
    borderRadius: 12,
    backgroundColor: 'rgba(15, 61, 87, 0.85)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: {
    opacity: 0.7,
  },
  driftingButton: {
    paddingVertical: 4,
    paddingHorizontal: 10,
    borderRadius: 12,
    backgroundColor: 'rgba(255, 255, 255, 0.85)',
  },
  driftingButtonText: {
    fontSize: 12,
    fontWeight: 700,
    color: '#0F3D57',
  },
  overflowText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: 700,
  },
});
