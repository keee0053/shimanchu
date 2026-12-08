import { router } from 'expo-router';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, View } from 'react-native';

import type { Group } from '@/domain/entities/group';
import { ThemedText } from '@/presentation/components/themed-text';
import { ThemedView } from '@/presentation/components/themed-view';
import { Spacing } from '@/presentation/constants/theme';
import { useCurrentGroup } from '@/presentation/hooks/use-current-group';
import { useTheme } from '@/presentation/hooks/use-theme';

/**
 * グループの切り替え（シート）。参加しているグループを参加が新しい順に並べ、選ぶとホームでそのグループの島を開く
 */
export default function GroupSwitcherSheet() {
  const theme = useTheme();
  const { groups, group: currentGroup, openGroup } = useCurrentGroup();

  const handleSelect = (group: Group) => {
    openGroup(group.id);
    router.back();
  };

  const addButton = (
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
  );

  const renderGroups = () => {
    // 読み込めなかったときは上のメッセージだけを出す
    if (groups.data === undefined && groups.isError) return null;
    // 一覧と、最後に開いたグループの読み込みが終わるまでは選べないようにする
    // （先に選ぶと、あとから読み込んだ値で上書きされるため）
    if (groups.isPending || currentGroup === undefined) {
      return <ActivityIndicator style={styles.message} />;
    }
    if (groups.data.length === 0) {
      return (
        <ThemedText themeColor="textSecondary" style={styles.message}>
          まだグループに参加していません。
        </ThemedText>
      );
    }
    return (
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
    );
  };

  return (
    // シート（formSheet）では、ScrollView をシートの中身のいちばん外側に置く
    // （View の中に入れると、シートの左上に貼り付いてほかの要素と重なる）。
    // グループが多くてもすぐ押せるよう、「グループを追加」は一覧の上に置く
    <ScrollView
      style={{ backgroundColor: theme.background }}
      contentContainerStyle={styles.content}
    >
      <ThemedText type="subtitle">グループ</ThemedText>
      {addButton}

      {groups.isError && (
        // 前に読み込めた一覧があるときは、知らせたうえでその一覧を出す
        <View style={styles.message}>
          <ThemedText themeColor="textSecondary">
            {groups.data === undefined
              ? 'グループを読み込めませんでした。通信状況を確認して、もう一度お試しください。'
              : '最新のグループを読み込めませんでした。通信状況を確認して、もう一度お試しください。'}
          </ThemedText>
          <Pressable
            accessibilityRole="button"
            onPress={() => void groups.refetch()}
            style={({ pressed }) => pressed && styles.pressed}
          >
            <ThemedText type="linkPrimary">もう一度読み込む</ThemedText>
          </Pressable>
        </View>
      )}

      {renderGroups()}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: {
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
