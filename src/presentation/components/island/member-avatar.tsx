import { Pressable, StyleSheet, Text, View } from 'react-native';

import type { GroupMember } from '@/domain/entities/group';
import { AvatarPixelCanvas } from '@/presentation/components/avatar/avatar-pixel-canvas';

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

/** 名前の幅。アバターより長い名前も読めるように、アバターより広く取る */
export function memberAvatarWidth(size: number) {
  return Math.max(size * 2.4, 56);
}

const NAME_TAG_HEIGHT = 18;

// TODO(#14): 初期デザインに合わせて色をテーマにそろえる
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
    backgroundColor: 'rgba(255, 255, 255, 0.85)',
    justifyContent: 'center',
  },
  myNameTag: {
    backgroundColor: '#F59E0B',
  },
  name: {
    fontSize: 11,
    color: '#1F2937',
  },
  myName: {
    color: '#FFFFFF',
    fontWeight: 700,
  },
});
