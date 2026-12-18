import { useEffect } from 'react';
import { BackHandler, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import type { GroupMember } from '@/domain/entities/group';
import type { IslandType } from '@/domain/entities/island';
import { AvatarPixelCanvas } from '@/presentation/components/avatar/avatar-pixel-canvas';
import { ISLAND_LAYOUTS, OCEAN_UI_COLORS } from '@/presentation/constants/group-island';
import { PROFILE_UI_COLORS } from '@/presentation/constants/profile';

import { HomeOutlineIcon, SchoolOutlineIcon } from './island-illustration';

type IslandMembersCardProps = {
  /** 開いている島 */
  type: IslandType;
  /** この島にいるメンバー */
  members: GroupMember[];
  myUserId: string | null;
  onPressMember: (member: GroupMember) => void;
  onClose: () => void;
};

/**
 * 島を押したときに、島のシーンの上に重ねて出すカード（#176）。
 * 島の名前と、その島にいる人の一覧（自分を先頭に名前順）を出す。カードの外・Android の戻るボタンで閉じる。
 * 一覧からプレビューの画面に進めるように、Modal ではなく画面の上に重ねて出す（Modal はほかの画面より上に出てしまう）
 */
export function IslandMembersCard({
  type,
  members,
  myUserId,
  onPressMember,
  onClose,
}: IslandMembersCardProps) {
  const drifting = type === 'drifting';
  const title = drifting ? '漂流中' : ISLAND_LAYOUTS[type].shortLabel;

  // Android の戻るボタンでは、画面を戻らずにカードを閉じる
  useEffect(() => {
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      onClose();
      return true;
    });
    return () => subscription.remove();
  }, [onClose]);

  const listed = [...members].sort((a, b) => {
    if (a.userId === myUserId) return -1;
    if (b.userId === myUserId) return 1;
    return a.displayName.localeCompare(b.displayName, 'ja');
  });

  return (
    <View style={[StyleSheet.absoluteFill, styles.overlay]}>
      {/* 背景の閉じる操作とカードを兄弟に置き、VoiceOver でカードの中の人を選べるようにする */}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="閉じる"
        style={[StyleSheet.absoluteFill, styles.backdrop]}
        onPress={onClose}
      />
      <View style={styles.card}>
        <View style={styles.titleRow}>
          {type === 'home' && <HomeOutlineIcon size={20} />}
          {type === 'school' && <SchoolOutlineIcon size={20} />}
          <Text style={styles.title}>{title}</Text>
        </View>

        {listed.length === 0 ? (
          <Text style={styles.emptyText}>まだ誰もいません</Text>
        ) : (
          <ScrollView style={styles.list} contentContainerStyle={styles.listContent}>
            {listed.map((member) => (
              <Pressable
                key={member.userId}
                accessibilityRole="button"
                accessibilityLabel={`${member.displayName}のプロフィールを見る`}
                onPress={() => onPressMember(member)}
                style={({ pressed }) => [styles.row, pressed && styles.pressed]}
              >
                <View style={styles.avatar}>
                  <AvatarPixelCanvas
                    config={member.avatarConfig}
                    mode={drifting ? 'drifting' : 'standing'}
                    size={22}
                  />
                </View>
                <Text numberOfLines={1} style={styles.name}>
                  {member.displayName}
                  {member.userId === myUserId ? '（あなた）' : ''}
                </Text>
              </Pressable>
            ))}
          </ScrollView>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 36,
  },
  backdrop: {
    backgroundColor: OCEAN_UI_COLORS.cardBackdrop,
  },
  card: {
    width: '100%',
    maxHeight: '60%',
    paddingVertical: 20,
    paddingHorizontal: 24,
    gap: 12,
    borderRadius: 24,
    backgroundColor: PROFILE_UI_COLORS.surfaceCard,
    borderWidth: 1,
    borderColor: '#EBD0A4',
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 16,
  },
  title: {
    fontSize: 16,
    fontWeight: 600,
    color: PROFILE_UI_COLORS.text,
  },
  list: {
    flexGrow: 0,
  },
  listContent: {
    gap: 4,
  },
  emptyText: {
    fontSize: 14,
    color: PROFILE_UI_COLORS.textSecondary,
    textAlign: 'center',
    paddingVertical: 12,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 24,
    paddingVertical: 8,
  },
  avatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#FBE6C8',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  name: {
    flex: 1,
    fontSize: 15,
    fontWeight: 600,
    color: PROFILE_UI_COLORS.text,
  },
  pressed: {
    opacity: 0.72,
  },
});
