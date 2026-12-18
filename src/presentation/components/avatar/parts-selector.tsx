import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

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
import { PROFILE_UI_COLORS } from '@/presentation/constants/profile';
import { Spacing } from '@/presentation/constants/theme';

import { AvatarPixelCanvas } from './avatar-pixel-canvas';

interface PartsSelectorProps {
  config: AvatarConfig;
  activeTab: AvatarCustomizeTab;
  onTabChange: (tab: AvatarCustomizeTab) => void;
  onChange: <K extends keyof AvatarConfig>(key: K, value: AvatarConfig[K]) => void;
}

/**
 * アバターの各カテゴリ（顔・髪型・服装）を選択するUIコンポーネント
 */
export function PartsSelector({ config, activeTab, onTabChange, onChange }: PartsSelectorProps) {
  return (
    <View style={styles.container}>
      {/* ミント色のピル型タブバー（顔 / 髪型 / 服装） */}
      <View style={styles.tabTrack} accessibilityRole="tablist">
        {AVATAR_CUSTOMIZE_TABS.map((tab) => {
          const isActive = tab.id === activeTab;
          return (
            <Pressable
              key={tab.id}
              accessibilityRole="tab"
              accessibilityLabel={tab.label}
              accessibilityState={{ selected: isActive }}
              style={[styles.tabItem, isActive && styles.tabItemActive]}
              onPress={() => onTabChange(tab.id)}
            >
              <ThemedText style={[styles.tabLabel, isActive && styles.tabLabelActive]}>
                {tab.label}
              </ThemedText>
            </Pressable>
          );
        })}
      </View>

      {/* 各カテゴリの選択肢 */}
      <View style={styles.contentContainer}>
        {/* 1. 顔（肌色 + 目・表情） */}
        {activeTab === 'face' && (
          <View style={styles.sectionGroup}>
            <View style={styles.paletteSection}>
              <ThemedText style={styles.sectionTitle}>肌色</ThemedText>
              <View style={styles.paletteRow}>
                {SKIN_TONES.map((toneId) => {
                  const s = SKIN_TONE_OPTIONS[toneId];
                  const isSelected = config.skinTone === toneId;
                  return (
                    <Pressable
                      key={toneId}
                      accessibilityRole="button"
                      accessibilityLabel={`肌色: ${s.name}`}
                      accessibilityState={{ selected: isSelected }}
                      style={[
                        styles.colorCircle,
                        { backgroundColor: s.hex },
                        isSelected && styles.colorCircleSelected,
                      ]}
                      onPress={() => onChange('skinTone', toneId)}
                    >
                      {isSelected && <View style={styles.innerDot} />}
                    </Pressable>
                  );
                })}
              </View>
            </View>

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
                    style={[styles.gridCard, isSelected && styles.gridCardSelected]}
                    onPress={() => onChange('eyeType', eyeId)}
                  >
                    <AvatarPixelCanvas config={{ ...config, eyeType: eyeId }} size={34} />
                    <ThemedText
                      numberOfLines={1}
                      style={[styles.cardTitle, isSelected && styles.cardTitleSelected]}
                    >
                      {name}
                    </ThemedText>
                  </Pressable>
                );
              })}
            </View>
          </View>
        )}

        {/* 2. 髪型（髪色 + 髪型） */}
        {activeTab === 'hair' && (
          <View style={styles.sectionGroup}>
            <View style={styles.paletteSection}>
              <ThemedText style={styles.sectionTitle}>髪色</ThemedText>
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
                        isSelected && styles.colorCircleSelected,
                      ]}
                      onPress={() => onChange('hairColor', colorId)}
                    >
                      {isSelected && <View style={styles.innerDot} />}
                    </Pressable>
                  );
                })}
              </View>
            </View>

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
                    style={[styles.gridCard, isSelected && styles.gridCardSelected]}
                    onPress={() => onChange('hairStyle', styleId)}
                  >
                    <AvatarPixelCanvas config={{ ...config, hairStyle: styleId }} size={34} />
                    <ThemedText
                      numberOfLines={1}
                      style={[styles.cardTitle, isSelected && styles.cardTitleSelected]}
                    >
                      {name}
                    </ThemedText>
                  </Pressable>
                );
              })}
            </View>
          </View>
        )}

        {/* 3. 服装 */}
        {activeTab === 'outfit' && (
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
                  style={[styles.gridCard, isSelected && styles.gridCardSelected]}
                  onPress={() => onChange('outfit', outfitId)}
                >
                  <AvatarPixelCanvas config={{ ...config, outfit: outfitId }} size={34} />
                  <ThemedText
                    numberOfLines={1}
                    style={[styles.cardTitle, isSelected && styles.cardTitleSelected]}
                  >
                    {o.name}
                  </ThemedText>
                </Pressable>
              );
            })}
          </View>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingHorizontal: Spacing.four,
  },
  tabTrack: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: PROFILE_UI_COLORS.accentSoft,
    borderRadius: 999,
    padding: 5,
    marginBottom: Spacing.four,
  },
  tabItem: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabItemActive: {
    backgroundColor: PROFILE_UI_COLORS.accent,
  },
  tabLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: PROFILE_UI_COLORS.accentMutedText,
  },
  tabLabelActive: {
    color: PROFILE_UI_COLORS.onAccent,
    fontWeight: '700',
  },
  contentContainer: {
    flex: 1,
  },
  sectionGroup: {
    gap: Spacing.three,
  },
  paletteSection: {
    gap: Spacing.two,
    alignItems: 'center',
  },
  sectionTitle: {
    fontSize: 13,
    fontWeight: '600',
    color: PROFILE_UI_COLORS.textSecondary,
  },
  paletteRow: {
    flexDirection: 'row',
    gap: 12,
    flexWrap: 'wrap',
    justifyContent: 'center',
  },
  colorCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: 'rgba(0, 0, 0, 0.12)',
  },
  colorCircleSelected: {
    borderWidth: 3,
    borderColor: PROFILE_UI_COLORS.accent,
    transform: [{ scale: 1.08 }],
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
    gap: 12,
  },
  gridCard: {
    width: '30.5%',
    minHeight: 104,
    backgroundColor: PROFILE_UI_COLORS.field,
    paddingVertical: 10,
    paddingHorizontal: 6,
    borderRadius: 20,
    borderWidth: 1.5,
    borderColor: 'transparent',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  gridCardSelected: {
    borderColor: PROFILE_UI_COLORS.accent,
  },
  cardTitle: {
    fontSize: 11,
    lineHeight: 15,
    fontWeight: '600',
    color: PROFILE_UI_COLORS.text,
    textAlign: 'center',
  },
  cardTitleSelected: {
    fontWeight: '700',
  },
});
