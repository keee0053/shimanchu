import { Pressable, StyleSheet, View } from 'react-native';

import type { GroupMember } from '@/domain/entities/group';
import { AvatarPixelCanvas } from '@/presentation/components/avatar/avatar-pixel-canvas';
import { ThemedText } from '@/presentation/components/themed-text';
import { ThemedView } from '@/presentation/components/themed-view';
import { Spacing } from '@/presentation/constants/theme';

type MemberListProps = {
  /** グループの全メンバー（参加が古い順） */
  members: GroupMember[];
  myUserId: string | null;
  onPressMember: (member: GroupMember) => void;
};

/**
 * グループのメンバー一覧。島を見せていない人も含めて全員を出す。
 * 島を見せていないことが分からないよう、今いる島は出さない（#63）
 */
export function MemberList({ members, myUserId, onPressMember }: MemberListProps) {
  // 自分を先頭に、あとは参加が古い順
  const listed = [...members].sort(
    (a, b) => Number(b.userId === myUserId) - Number(a.userId === myUserId),
  );

  return (
    <View style={styles.list}>
      <ThemedText type="smallBold">メンバー（{members.length}人）</ThemedText>
      {listed.map((member) => (
        <Pressable
          key={member.userId}
          accessibilityRole="button"
          accessibilityLabel={`${member.displayName}${member.userId === myUserId ? '（あなた）' : ''}${member.role === 'owner' ? '、オーナー' : ''}`}
          onPress={() => onPressMember(member)}
          style={({ pressed }) => pressed && styles.pressed}
        >
          <ThemedView type="backgroundElement" style={styles.row}>
            <View style={styles.avatar}>
              <AvatarPixelCanvas config={member.avatarConfig} size={16} />
            </View>
            <ThemedText numberOfLines={1} style={styles.name}>
              {member.displayName}
              {member.userId === myUserId && (
                <ThemedText type="small" themeColor="textSecondary">
                  {' '}
                  （あなた）
                </ThemedText>
              )}
            </ThemedText>
            {member.role === 'owner' && (
              <ThemedText type="small" themeColor="textSecondary">
                オーナー
              </ThemedText>
            )}
          </ThemedView>
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  list: {
    gap: Spacing.two,
    paddingHorizontal: Spacing.four,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    paddingVertical: Spacing.two,
    paddingHorizontal: Spacing.three,
    borderRadius: Spacing.three,
  },
  avatar: {
    height: 30,
    overflow: 'hidden',
  },
  name: {
    flex: 1,
  },
  pressed: {
    opacity: 0.7,
  },
});
