import { router } from 'expo-router';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';

import type { Group } from '@/domain/entities/group';
import { ThemedText } from '@/presentation/components/themed-text';
import { ThemedView } from '@/presentation/components/themed-view';
import { Spacing } from '@/presentation/constants/theme';
import { useCurrentGroup } from '@/presentation/hooks/use-current-group';

/**
 * グループの切り替え（シート）。参加しているグループを参加が新しい順に並べ、選ぶとホームでそのグループの島を開く
 */
export default function GroupSwitcherSheet() {
  const { groups, group: currentGroup, openGroup } = useCurrentGroup();

  const handleSelect = (group: Group) => {
    openGroup(group.id);
    router.back();
  };

  return (
    // シート（formSheet）の中では ScrollView の中身が表示されないため、View で並べる
    <ThemedView style={styles.container}>
      <ThemedText type="subtitle">グループ</ThemedText>

      {groups.isError ? (
        <View style={styles.message}>
          <ThemedText themeColor="textSecondary">
            グループを読み込めませんでした。通信状況を確認して、もう一度お試しください。
          </ThemedText>
          <Pressable
            accessibilityRole="button"
            onPress={() => void groups.refetch()}
            style={({ pressed }) => pressed && styles.pressed}
          >
            <ThemedText type="linkPrimary">もう一度読み込む</ThemedText>
          </Pressable>
        </View>
      ) : groups.isPending || currentGroup === undefined ? (
        // 一覧と、最後に開いたグループの読み込みが終わるまでは選べないようにする
        // （先に選ぶと、あとから読み込んだ値で上書きされるため）
        <ActivityIndicator style={styles.message} />
      ) : groups.data.length === 0 ? (
        <ThemedText themeColor="textSecondary" style={styles.message}>
          まだグループに参加していません。
        </ThemedText>
      ) : (
        <View style={styles.list}>
          {groups.data.map((group) => {
            const selected = group.id === currentGroup?.id;
            return (
              <Pressable
                key={group.id}
                accessibilityRole="button"
                accessibilityState={{ selected }}
                accessibilityLabel={`${group.name}、${group.memberCount}人${selected ? '、表示中' : ''}`}
                onPress={() => handleSelect(group)}
                style={({ pressed }) => pressed && styles.pressed}
              >
                <ThemedView
                  type={selected ? 'backgroundSelected' : 'backgroundElement'}
                  style={styles.card}
                >
                  <ThemedText type="smallBold" numberOfLines={1} style={styles.name}>
                    {group.name}
                  </ThemedText>
                  <ThemedText type="small" themeColor="textSecondary">
                    {group.memberCount}人
                  </ThemedText>
                </ThemedView>
              </Pressable>
            );
          })}
        </View>
      )}

      <Pressable
        accessibilityRole="button"
        // シートをモーダルに置き換える（閉じてから開くと、閉じる途中で開けないことがある）
        onPress={() => router.replace('/group-add')}
        style={({ pressed }) => pressed && styles.pressed}
      >
        <ThemedView type="backgroundElement" style={styles.addButton}>
          <ThemedText>＋ グループを追加</ThemedText>
        </ThemedView>
      </Pressable>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: Spacing.four,
    gap: Spacing.three,
  },
  message: {
    gap: Spacing.two,
    paddingVertical: Spacing.three,
  },
  list: {
    gap: Spacing.two,
  },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    paddingVertical: Spacing.three,
    paddingHorizontal: Spacing.three,
    borderRadius: Spacing.three,
  },
  name: {
    flex: 1,
  },
  addButton: {
    alignItems: 'center',
    paddingVertical: Spacing.three,
    borderRadius: Spacing.three,
  },
  pressed: {
    opacity: 0.7,
  },
});
