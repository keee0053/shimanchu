import React from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import {
  EYE_TYPES,
  HAIR_COLORS,
  HAIR_STYLES,
  OUTFIT_TYPES,
  SKIN_TONES,
  type AvatarConfig,
} from '@/domain/entities/avatar';
import { ThemedText } from '@/presentation/components/themed-text';
import {
  AVATAR_CUSTOMIZE_TABS,
  type AvatarCustomizeTab,
} from '@/presentation/constants/avatar-customize-tabs';
import {
  EYE_TYPE_LABELS,
  HAIR_COLOR_OPTIONS,
  HAIR_STYLE_LABELS,
  OUTFIT_OPTIONS,
  SKIN_TONE_OPTIONS,
} from '@/presentation/constants/avatar-parts';
import { Spacing } from '@/presentation/constants/theme';
import { useTheme } from '@/presentation/hooks/use-theme';

import { AvatarPixelCanvas } from './avatar-pixel-canvas';

interface PartsSelectorProps {
  config: AvatarConfig;
  activeTab: AvatarCustomizeTab;
  onTabChange: (tab: AvatarCustomizeTab) => void;
  onChange: <K extends keyof AvatarConfig>(key: K, value: AvatarConfig[K]) => void;
}

/**
 * アバターの各カテゴリ（髪型・髪色・目・肌色・服）を選択するUIコンポーネント
 */
export function PartsSelector({ config, activeTab, onTabChange, onChange }: PartsSelectorProps) {
  const theme = useTheme();
  // 選択肢のカードの背景と、選んでいるときの見た目（テーマの色）
  const card = { backgroundColor: theme.field };
  const selectedCard = { backgroundColor: theme.accentSoft, borderColor: theme.accent };

  return (
    <View style={styles.container}>
      {/* 仕様通りのカテゴリ別タブバー */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.tabScrollContainer}
      >
        {AVATAR_CUSTOMIZE_TABS.map((tab) => {
          const isActive = tab.id === activeTab;
          return (
            <Pressable
              key={tab.id}
              accessibilityRole="tab"
              accessibilityLabel={tab.label}
              accessibilityState={{ selected: isActive }}
              style={[styles.tabItem, { backgroundColor: isActive ? theme.accent : theme.field }]}
              onPress={() => onTabChange(tab.id)}
            >
              <ThemedText
                themeColor={isActive ? 'onPrimary' : 'textSecondary'}
                style={styles.tabLabel}
              >
                {tab.label}
              </ThemedText>
            </Pressable>
          );
        })}
      </ScrollView>

      {/* 各カテゴリの選択肢 */}
      <View style={styles.contentContainer}>
        {/* 1. 髪型・髪色 */}
        {activeTab === 'hair' && (
          <View>
            <ThemedText themeColor="textSecondary" style={styles.sectionTitle}>
              髪色を選ぶ
            </ThemedText>
            <View style={styles.paletteRow}>
              {HAIR_COLORS.map((colorId) => {
                const c = HAIR_COLOR_OPTIONS[colorId];
                const isSelected = config.hairColor === colorId;
                return (
                  <Pressable
                    key={colorId}
                    accessibilityRole="button"
                    accessibilityLabel={`髪色: ${c.name}`}
                    accessibilityState={{ selected: isSelected }}
                    style={[
                      styles.colorCircle,
                      { backgroundColor: c.hex },
                      isSelected && [styles.colorCircleSelected, { borderColor: theme.accent }],
                    ]}
                    onPress={() => onChange('hairColor', colorId)}
                  >
                    {isSelected && <View style={styles.innerDot} />}
                  </Pressable>
                );
              })}
            </View>

            <ThemedText themeColor="textSecondary" style={[styles.sectionTitle, { marginTop: 16 }]}>
              髪型を選ぶ
            </ThemedText>
            <View style={styles.grid}>
              {HAIR_STYLES.map((styleId) => {
                const name = HAIR_STYLE_LABELS[styleId];
                const isSelected = config.hairStyle === styleId;
                return (
                  <Pressable
                    key={styleId}
                    accessibilityRole="button"
                    accessibilityLabel={`髪型: ${name}`}
                    accessibilityState={{ selected: isSelected }}
                    style={[styles.gridCard, card, isSelected && selectedCard]}
                    onPress={() => onChange('hairStyle', styleId)}
                  >
                    <AvatarPixelCanvas config={{ ...config, hairStyle: styleId }} size={40} />
                    <ThemedText
                      style={[
                        styles.cardTitle,
                        { marginTop: 6 },
                        isSelected && styles.cardTitleSelected,
                      ]}
                    >
                      {name}
                    </ThemedText>
                  </Pressable>
                );
              })}
            </View>
          </View>
        )}

        {/* 2. 目・表情 */}
        {activeTab === 'face' && (
          <View>
            <ThemedText themeColor="textSecondary" style={styles.sectionTitle}>
              目・表情を選ぶ
            </ThemedText>
            <View style={styles.grid}>
              {EYE_TYPES.map((eyeId) => {
                const name = EYE_TYPE_LABELS[eyeId];
                const isSelected = config.eyeType === eyeId;
                return (
                  <Pressable
                    key={eyeId}
                    accessibilityRole="button"
                    accessibilityLabel={`目・表情: ${name}`}
                    accessibilityState={{ selected: isSelected }}
                    style={[styles.gridCard, card, isSelected && selectedCard]}
                    onPress={() => onChange('eyeType', eyeId)}
                  >
                    <AvatarPixelCanvas config={{ ...config, eyeType: eyeId }} size={40} />
                    <ThemedText
                      style={[
                        styles.cardTitle,
                        { marginTop: 6 },
                        isSelected && styles.cardTitleSelected,
                      ]}
                    >
                      {name}
                    </ThemedText>
                  </Pressable>
                );
              })}
            </View>
          </View>
        )}

        {/* 3. 肌色 */}
        {activeTab === 'skin' && (
          <View>
            <ThemedText themeColor="textSecondary" style={styles.sectionTitle}>
              肌色パレット（4〜5段階）
            </ThemedText>
            <View style={styles.skinList}>
              {SKIN_TONES.map((toneId) => {
                const s = SKIN_TONE_OPTIONS[toneId];
                const isSelected = config.skinTone === toneId;
                return (
                  <Pressable
                    key={toneId}
                    accessibilityRole="button"
                    accessibilityLabel={`肌色: ${s.name}`}
                    accessibilityState={{ selected: isSelected }}
                    style={[styles.skinCard, card, isSelected && selectedCard]}
                    onPress={() => onChange('skinTone', toneId)}
                  >
                    <View style={[styles.skinColorPreview, { backgroundColor: s.hex }]} />
                    <ThemedText style={styles.skinName}>{s.name}</ThemedText>
                  </Pressable>
                );
              })}
            </View>
          </View>
        )}

        {/* 4. 服（胴体） */}
        {activeTab === 'outfit' && (
          <View>
            <ThemedText themeColor="textSecondary" style={styles.sectionTitle}>
              服（胴体）を選ぶ
            </ThemedText>
            <View style={styles.grid}>
              {OUTFIT_TYPES.map((outfitId) => {
                const o = OUTFIT_OPTIONS[outfitId];
                const isSelected = config.outfit === outfitId;
                return (
                  <Pressable
                    key={outfitId}
                    accessibilityRole="button"
                    accessibilityLabel={`服: ${o.name}`}
                    accessibilityState={{ selected: isSelected }}
                    style={[styles.gridCard, card, isSelected && selectedCard]}
                    onPress={() => onChange('outfit', outfitId)}
                  >
                    <AvatarPixelCanvas config={{ ...config, outfit: outfitId }} size={40} />
                    <ThemedText
                      style={[
                        styles.cardTitle,
                        { marginTop: 6 },
                        isSelected && styles.cardTitleSelected,
                      ]}
                    >
                      {o.name}
                    </ThemedText>
                    <ThemedText themeColor="textSecondary" style={styles.cardDesc}>
                      {o.description}
                    </ThemedText>
                  </Pressable>
                );
              })}
            </View>
          </View>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  tabScrollContainer: {
    paddingHorizontal: Spacing.three,
    gap: 8,
    paddingBottom: 8,
  },
  tabItem: {
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 20,
  },
  tabLabel: {
    fontSize: 13,
    fontWeight: '600',
  },
  contentContainer: {
    paddingHorizontal: Spacing.three,
    paddingTop: 12,
  },
  sectionTitle: {
    fontSize: 13,
    fontWeight: '700',
    marginBottom: 10,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  paletteRow: {
    flexDirection: 'row',
    gap: 12,
    flexWrap: 'wrap',
  },
  colorCircle: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: 'rgba(0, 0, 0, 0.12)',
  },
  colorCircleSelected: {
    borderWidth: 3,
    transform: [{ scale: 1.1 }],
  },
  innerDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: '#FFFFFF',
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  gridCard: {
    flexBasis: '47%',
    flexGrow: 1,
    paddingVertical: 14,
    paddingHorizontal: 12,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: 'transparent',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardTitle: {
    fontSize: 13,
    fontWeight: '600',
    textAlign: 'center',
  },
  cardTitleSelected: {
    fontWeight: '700',
  },
  cardDesc: {
    fontSize: 11,
    textAlign: 'center',
    marginTop: 4,
  },
  skinList: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  skinCard: {
    flexBasis: '47%',
    flexGrow: 1,
    flexDirection: 'row',
    alignItems: 'center',
    padding: 10,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: 'transparent',
    gap: 10,
  },
  skinColorPreview: {
    width: 28,
    height: 28,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(0, 0, 0, 0.1)',
  },
  skinName: {
    fontSize: 13,
    fontWeight: '600',
  },
});
