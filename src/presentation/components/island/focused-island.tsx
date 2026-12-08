import { useState } from 'react';
import { type LayoutChangeEvent, Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Ellipse } from 'react-native-svg';

import type { GroupMember } from '@/domain/entities/group';
import type { IslandType } from '@/domain/entities/island';
import { placeMembersOnSlots } from '@/domain/services/group-island';
import { ThemedText } from '@/presentation/components/themed-text';
import { ThemedView } from '@/presentation/components/themed-view';
import {
  FOCUSED_ISLAND_RADIUS,
  FOCUSED_ISLAND_SLOTS,
  ISLAND_SHAPES,
  SEA_COLOR,
} from '@/presentation/constants/group-island';
import { ISLAND_LABELS } from '@/presentation/constants/island';
import { Spacing } from '@/presentation/constants/theme';

import {
  fitAvatarSize,
  MemberAvatar,
  memberAvatarHeight,
  memberAvatarWidth,
} from './member-avatar';

type FocusedIslandProps = {
  type: IslandType;
  /** この島にいるメンバー */
  members: GroupMember[];
  myUserId: string | null;
  onPressMember: (member: GroupMember) => void;
  onClose: () => void;
};

/** アバターの幅の上限。画面が狭いときは、置く位置どうしで重ならない大きさまで小さくする */
const MAX_AVATAR_SIZE = 28;

/**
 * 1つの島を大きく表示する（#29: 島を押すとその島を大きく表示する）。
 * 島に入りきらない人もいるので、下にこの島にいる全員の一覧を出す
 */
export function FocusedIsland({
  type,
  members,
  myUserId,
  onPressMember,
  onClose,
}: FocusedIslandProps) {
  const [width, setWidth] = useState(0);
  const handleLayout = (event: LayoutChangeEvent) => setWidth(event.nativeEvent.layout.width);

  const rx = FOCUSED_ISLAND_RADIUS.x * width;
  const ry = FOCUSED_ISLAND_RADIUS.y * width;
  const avatarSize = fitAvatarSize(FOCUSED_ISLAND_SLOTS, rx, ry, MAX_AVATAR_SIZE);
  const avatarWidth = memberAvatarWidth(avatarSize);
  const avatarHeight = memberAvatarHeight(avatarSize);
  // 上の段のアバターが島からはみ出しても切れないよう、島の上に余白を取る
  const cx = width / 2;
  const cy = avatarHeight + ry * 0.4;
  const height = cy + ry + Spacing.four;

  const drifting = type === 'drifting';
  const shape = drifting ? null : ISLAND_SHAPES[type];
  const { placed } = placeMembersOnSlots(members, myUserId, FOCUSED_ISLAND_SLOTS.length);

  // 自分を先頭に、あとは名前順で一覧にする
  const listed = [...members].sort((a, b) => {
    if (a.userId === myUserId) return -1;
    if (b.userId === myUserId) return 1;
    return a.displayName.localeCompare(b.displayName, 'ja');
  });

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Pressable
          accessibilityRole="button"
          onPress={onClose}
          hitSlop={8}
          style={({ pressed }) => pressed && styles.pressed}
        >
          <ThemedText type="linkPrimary">‹ 全体に戻る</ThemedText>
        </Pressable>
        <ThemedText type="smallBold">
          {ISLAND_LABELS[type].label} {members.length}人
        </ThemedText>
      </View>

      <View style={[styles.sea, { height: height || undefined }]} onLayout={handleLayout}>
        {width > 0 && (
          <>
            {shape && (
              <Svg width={width} height={height} style={StyleSheet.absoluteFill}>
                <Ellipse cx={cx} cy={cy} rx={rx} ry={ry} fill={shape.sandColor} />
                <Ellipse
                  cx={cx}
                  cy={cy - ry * 0.08}
                  rx={rx * 0.88}
                  ry={ry * 0.82}
                  fill={shape.grassColor}
                />
              </Svg>
            )}
            {placed.map(({ member, slot }) => (
              <View
                key={member.userId}
                style={[
                  styles.absolute,
                  {
                    left: cx + FOCUSED_ISLAND_SLOTS[slot].x * rx - avatarWidth / 2,
                    top: cy + FOCUSED_ISLAND_SLOTS[slot].y * ry - avatarHeight,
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
            ))}
          </>
        )}
      </View>

      <View style={styles.list}>
        {listed.length === 0 ? (
          <ThemedText type="small" themeColor="textSecondary">
            この島にはだれもいません。
          </ThemedText>
        ) : (
          listed.map((member) => (
            <Pressable
              key={member.userId}
              accessibilityRole="button"
              onPress={() => onPressMember(member)}
              style={({ pressed }) => pressed && styles.pressed}
            >
              <ThemedView type="backgroundElement" style={styles.row}>
                <Text numberOfLines={1} style={styles.rowName}>
                  <ThemedText>{member.displayName}</ThemedText>
                  {member.userId === myUserId && (
                    <ThemedText type="small" themeColor="textSecondary">
                      {' '}
                      （あなた）
                    </ThemedText>
                  )}
                </Text>
              </ThemedView>
            </Pressable>
          ))
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: Spacing.two,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    paddingHorizontal: Spacing.four,
  },
  sea: {
    width: '100%',
    backgroundColor: SEA_COLOR,
    overflow: 'hidden',
  },
  absolute: {
    position: 'absolute',
  },
  list: {
    gap: Spacing.two,
    paddingHorizontal: Spacing.four,
  },
  row: {
    paddingVertical: Spacing.two + 2,
    paddingHorizontal: Spacing.three,
    borderRadius: Spacing.three,
  },
  rowName: {
    flexShrink: 1,
  },
  pressed: {
    opacity: 0.7,
  },
});
