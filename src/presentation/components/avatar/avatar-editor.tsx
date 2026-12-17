import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import type { AvatarConfig, AvatarPreviewMode } from '@/domain/entities/avatar';
import { ThemedText } from '@/presentation/components/themed-text';
import type { AvatarCustomizeTab } from '@/presentation/constants/avatar-customize-tabs';
import { PROFILE_UI_COLORS } from '@/presentation/constants/profile';
import { Spacing } from '@/presentation/constants/theme';

import { AvatarPreviewSection } from './avatar-preview-section';
import { PartsSelector } from './parts-selector';

type AvatarEditorProps = {
  initialConfig: AvatarConfig;
  submitLabel: string;
  submittingLabel: string;
  isSubmitting: boolean;
  /** 保存に失敗したときなどに、決定ボタンの上に出すメッセージ */
  errorMessage: string | null;
  onSubmit: (config: AvatarConfig) => void;
};

/**
 * アバターのプレビューとパーツの選択（初回の作成と編集で共通）
 */
export function AvatarEditor({
  initialConfig,
  submitLabel,
  submittingLabel,
  isSubmitting,
  errorMessage,
  onSubmit,
}: AvatarEditorProps) {
  const [config, setConfig] = useState<AvatarConfig>(initialConfig);
  const [previewMode, setPreviewMode] = useState<AvatarPreviewMode>('standing');
  const [activeTab, setActiveTab] = useState<AvatarCustomizeTab>('face');

  const handlePartChange = <K extends keyof AvatarConfig>(key: K, value: AvatarConfig[K]) => {
    if (isSubmitting) return;
    setConfig((prev) => ({ ...prev, [key]: value }));
  };

  return (
    <View style={styles.container}>
      <SafeAreaView style={styles.safeArea} edges={['bottom']}>
        {/* スクロールコンテンツ */}
        <ScrollView style={styles.scrollView} contentContainerStyle={styles.scrollContent}>
          {/* 上部: プレビューエリア（立ち姿・浮き輪姿） */}
          <AvatarPreviewSection config={config} mode={previewMode} onModeChange={setPreviewMode} />

          {/* 下部: パーツ・カラーセレクター（保存中は、送った設定と表示がずれないよう変更させない） */}
          <View
            pointerEvents={isSubmitting ? 'none' : 'auto'}
            accessibilityState={{ disabled: isSubmitting }}
            style={isSubmitting && styles.disabled}
          >
            <PartsSelector
              config={config}
              activeTab={activeTab}
              onTabChange={setActiveTab}
              onChange={handlePartChange}
            />
          </View>
        </ScrollView>

        {/* フッター固定: 決定ボタン */}
        <View style={styles.footer}>
          {errorMessage && (
            <ThemedText type="small" accessibilityRole="alert" style={styles.errorText}>
              {errorMessage}
            </ThemedText>
          )}
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={submitLabel}
            disabled={isSubmitting}
            style={({ pressed }) => [
              styles.submitButton,
              isSubmitting && styles.disabled,
              pressed && styles.pressed,
            ]}
            onPress={() => onSubmit(config)}
          >
            <ThemedText style={styles.submitButtonText}>
              {isSubmitting ? submittingLabel : submitLabel}
            </ThemedText>
          </Pressable>
        </View>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: PROFILE_UI_COLORS.surface,
  },
  safeArea: {
    flex: 1,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 24,
  },
  footer: {
    backgroundColor: PROFILE_UI_COLORS.surface,
    gap: Spacing.two,
    paddingHorizontal: Spacing.four,
    paddingTop: Spacing.two,
    paddingBottom: Spacing.four,
  },
  errorText: {
    color: PROFILE_UI_COLORS.error,
    textAlign: 'center',
  },
  submitButton: {
    alignSelf: 'center',
    minWidth: 180,
    backgroundColor: PROFILE_UI_COLORS.primary,
    paddingVertical: 14,
    paddingHorizontal: Spacing.five,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
  },
  submitButtonText: {
    color: PROFILE_UI_COLORS.onPrimary,
    fontSize: 16,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  disabled: {
    opacity: 0.45,
  },
  pressed: {
    opacity: 0.75,
  },
});
