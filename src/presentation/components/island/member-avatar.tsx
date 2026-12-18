import { Pressable, StyleSheet, Text, View } from 'react-native';

import type { GroupMember } from '@/domain/entities/group';
import { AvatarPixelCanvas } from '@/presentation/components/avatar/avatar-pixel-canvas';
import type { Point } from '@/presentation/constants/group-island';
import { PROFILE_UI_COLORS } from '@/presentation/constants/profile';

type MemberAvatarProps = {
  member: GroupMember;
  isMe: boolean;
  drifting: boolean;
  /** アバターの幅 */
  size: number;
  onPress: () => void;
};

/** 島に置くメンバーのアバターと名前。自分は名前の下地の色を変えて目立たせる */
export function MemberAvatar({ member, isMe, drifting, size, onPress }: MemberAvatarProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${member.displayName}${isMe ? '（あなた）' : ''}${drifting ? '、漂流中' : ''}`}
      onPress={onPress}
      hitSlop={4}
      style={({ pressed }) => [styles.container, pressed && styles.pressed]}
    >
      <AvatarPixelCanvas
        config={member.avatarConfig}
        mode={drifting ? 'drifting' : 'standing'}
        size={size}
      />
      <View style={[styles.nameTag, isMe && styles.myNameTag]}>
        <Text numberOfLines={1} style={[styles.name, isMe && styles.myName]}>
          {isMe ? 'あなた' : member.displayName}
        </Text>
      </View>
    </Pressable>
  );
}

/** アバターの高さ（AvatarPixelCanvas は幅:高さ = 20:38）と名前の高さを足した、置いたときの高さ */
export function memberAvatarHeight(size: number) {
  return Math.round((size * 38) / 20) + NAME_TAG_HEIGHT;
}

/** 名前の幅。アバターより長い名前も読めるように、アバターより広く取る（入りきらない名前は省略する） */
export function memberAvatarWidth(size: number) {
  return size * 2.4;
}

const MIN_AVATAR_SIZE = 12;

/**
 * どの2つの位置に置いても、アバターと名前が重ならない、いちばん大きいアバターの幅（maxSize まで）。
 * 置く位置は島の中心からの位置（島の半径を 1 とした大きさ）で、rx・ry は島の横・縦の半径
 */
export function fitAvatarSize(slots: Point[], rx: number, ry: number, maxSize: number) {
  for (let size = maxSize; size > MIN_AVATAR_SIZE; size--) {
    const width = memberAvatarWidth(size);
    const height = memberAvatarHeight(size);
    const overlaps = slots.some((a, i) =>
      slots
        .slice(i + 1)
        .some((b) => Math.abs(a.x - b.x) * rx < width && Math.abs(a.y - b.y) * ry < height),
    );
    if (!overlaps) return size;
  }
  return MIN_AVATAR_SIZE;
}

const NAME_TAG_HEIGHT = 18;

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
  },
  pressed: {
    opacity: 0.7,
  },
  nameTag: {
    height: NAME_TAG_HEIGHT,
    maxWidth: '100%',
    paddingHorizontal: 6,
    borderRadius: 9,
    backgroundColor: PROFILE_UI_COLORS.surfaceCard,
    borderWidth: 1,
    borderColor: '#EBD0A4',
    justifyContent: 'center',
  },
  myNameTag: {
    backgroundColor: PROFILE_UI_COLORS.accent,
    borderWidth: 1.5,
    borderColor: PROFILE_UI_COLORS.surfaceCard,
  },
  name: {
    fontSize: 10,
    color: PROFILE_UI_COLORS.text,
  },
  myName: {
    color: PROFILE_UI_COLORS.onAccent,
    fontWeight: 700,
  },
});
