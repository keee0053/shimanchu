import { useState } from 'react';
import { type LayoutChangeEvent, Pressable, StyleSheet, Text, View } from 'react-native';

import type { GroupMember } from '@/domain/entities/group';
import type { IslandType } from '@/domain/entities/island';
import { placeMembersOnSlots } from '@/domain/services/group-island';
import { AvatarPixelCanvas } from '@/presentation/components/avatar/avatar-pixel-canvas';
import {
  FOCUSED_ISLAND_RADIUS,
  FOCUSED_ISLAND_SLOTS,
  ISLAND_LAYOUTS,
} from '@/presentation/constants/group-island';
import { PROFILE_UI_COLORS } from '@/presentation/constants/profile';

import { ChevronIcon, ISLAND_TOP_PADDING_RATIO, IslandIllustration } from './island-illustration';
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

/** アバターの幅の上限 */
const MAX_AVATAR_SIZE = 26;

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

  const drifting = type === 'drifting';
  const title = drifting ? '漂流中' : ISLAND_LAYOUTS[type].shortLabel;

  const rx = FOCUSED_ISLAND_RADIUS.x * width;
  const ry = FOCUSED_ISLAND_RADIUS.y * width;
  const islandWidth = rx * 2;
  const islandHeight = ry * 2;
  const topPadding = islandHeight * ISLAND_TOP_PADDING_RATIO;

  const avatarSize = fitAvatarSize(FOCUSED_ISLAND_SLOTS, rx, ry, MAX_AVATAR_SIZE);
  const avatarWidth = memberAvatarWidth(avatarSize);
  const avatarHeight = memberAvatarHeight(avatarSize);

  const cx = width / 2;
  const cy = Math.max(avatarHeight, topPadding) + ry;
  const height = cy + ry + 16;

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
          style={({ pressed }) => [styles.backButton, pressed && styles.pressed]}
        >
          <ChevronIcon direction="left" size={14} color={PROFILE_UI_COLORS.accentMutedText} />
          <Text style={styles.backText}>全体に戻る</Text>
        </Pressable>
        <Text style={styles.title}>
          {title} {members.length}人
        </Text>
      </View>

      <View
        style={[
          styles.stage,
          drifting && styles.driftingStage,
          { height: width > 0 ? height : 180 },
        ]}
        onLayout={handleLayout}
      >
        {width > 0 && (
          <>
            {!drifting && (
              <View
                style={[
                  styles.absolute,
                  {
                    left: cx - rx,
                    top: cy - ry - topPadding,
                    width: islandWidth,
                    height: islandHeight + topPadding,
                  },
                ]}
              >
                <IslandIllustration type={type} width={islandWidth} height={islandHeight} />
              </View>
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
          <Text style={styles.emptyText}>この島にはだれもいません。</Text>
        ) : (
          listed.map((member) => (
            <Pressable
              key={member.userId}
              accessibilityRole="button"
              onPress={() => onPressMember(member)}
              style={({ pressed }) => [styles.row, pressed && styles.pressed]}
            >
              <View style={styles.rowAvatar}>
                <AvatarPixelCanvas
                  config={member.avatarConfig}
                  mode={drifting ? 'drifting' : 'standing'}
                  size={18}
                />
              </View>
              <Text numberOfLines={1} style={styles.rowName}>
                {member.displayName}
                {member.userId === myUserId ? '（あなた）' : ''}
              </Text>
            </Pressable>
          ))
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 12,
    paddingHorizontal: 20,
    paddingTop: 8,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  backButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  backText: {
    fontSize: 14,
    fontWeight: 600,
    color: PROFILE_UI_COLORS.accentMutedText,
  },
  title: {
    fontSize: 15,
    fontWeight: 700,
    color: PROFILE_UI_COLORS.text,
  },
  stage: {
    width: '100%',
    borderRadius: 20,
    backgroundColor: PROFILE_UI_COLORS.surfaceCard,
    borderWidth: 1,
    borderColor: '#EBD0A4',
    overflow: 'hidden',
  },
  driftingStage: {
    backgroundColor: '#C5E6F3',
  },
  absolute: {
    position: 'absolute',
  },
  list: {
    gap: 8,
  },
  emptyText: {
    fontSize: 13,
    color: PROFILE_UI_COLORS.textSecondary,
    textAlign: 'center',
    paddingVertical: 12,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 14,
    backgroundColor: PROFILE_UI_COLORS.field,
  },
  rowAvatar: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: PROFILE_UI_COLORS.surfaceCard,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  rowName: {
    flex: 1,
    fontSize: 14,
    fontWeight: 500,
    color: PROFILE_UI_COLORS.text,
  },
  pressed: {
    opacity: 0.72,
  },
});
