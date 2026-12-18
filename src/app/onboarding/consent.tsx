import { router, Stack } from 'expo-router';
import { useState } from 'react';
import { Pressable, SafeAreaView, ScrollView, StyleSheet, Text, View } from 'react-native';

import { PROFILE_UI_COLORS } from '@/presentation/constants/profile';
import { useRegistrationDraftStore } from '@/presentation/stores/registration-draft-store';

export default function ConsentScreen() {
  const hasConsented = useRegistrationDraftStore((s) => s.hasConsented);
  const isRegistering = useRegistrationDraftStore((s) => s.isRegistering);
  const setConsented = useRegistrationDraftStore((s) => s.setConsented);
  const [isAdult, setIsAdult] = useState(hasConsented);
  const [isAgreed, setIsAgreed] = useState(hasConsented);

  const toggleConsentCheck = (current: boolean, setter: (value: boolean) => void) => {
    if (isRegistering) return;
    const next = !current;
    setter(next);
    if (!next) setConsented(false);
  };

  const canContinue = isAdult && isAgreed;

  const handleContinue = () => {
    if (!canContinue) return;
    setConsented(true);
    router.push('/onboarding');
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <Stack.Screen
        options={{
          headerStyle: { backgroundColor: PROFILE_UI_COLORS.surface },
          contentStyle: { backgroundColor: PROFILE_UI_COLORS.surface },
          headerShadowVisible: false,
          headerTintColor: PROFILE_UI_COLORS.text,
          headerTitleStyle: { color: PROFILE_UI_COLORS.text },
        }}
      />
      <ScrollView contentContainerStyle={styles.container}>
        <View style={styles.heading}>
          <Text style={styles.eyebrow}>はじめる前に</Text>
          <Text style={styles.title}>しまんちゅへようこそ</Text>
          <Text style={styles.subtitle}>安心してご利用いただくため、内容をご確認ください。</Text>
        </View>

        <View style={styles.infoCard}>
          <View style={styles.infoIcon}>
            <Text style={styles.infoIconText}>i</Text>
          </View>
          <View style={styles.infoContent}>
            <Text style={styles.cardTitle}>位置情報について</Text>
            <Text style={styles.cardText}>
              位置情報を使って、アバターがいる島を表示します。正確な位置情報はサーバーに送信せず、端末内で島を判定します。
            </Text>
          </View>
        </View>

        <View style={styles.policySection}>
          <Text style={styles.sectionEyebrow}>DOCUMENTS</Text>
          <Text style={styles.sectionTitle}>ご利用にあたって</Text>

          {/* Link の asChild は子の関数の style を落とし、行レイアウトや枠線が崩れるため router.push で移る */}
          <Pressable
            accessibilityRole="link"
            onPress={() => router.push('/onboarding/terms')}
            style={({ pressed }) => [styles.policyLink, pressed && styles.pressed]}
          >
            <View style={styles.linkIcon}>
              <Text style={styles.linkIconText}>T</Text>
            </View>
            <Text style={styles.policyLinkText}>利用規約</Text>
            <Text style={styles.arrow}>›</Text>
          </Pressable>

          <Pressable
            accessibilityRole="link"
            onPress={() => router.push('/onboarding/privacy')}
            style={({ pressed }) => [styles.policyLink, pressed && styles.pressed]}
          >
            <View style={[styles.linkIcon, styles.privacyIcon]}>
              <Text style={[styles.linkIconText, styles.privacyIconText]}>P</Text>
            </View>
            <Text style={styles.policyLinkText}>プライバシーポリシー</Text>
            <Text style={styles.arrow}>›</Text>
          </Pressable>
          <Text style={styles.linkCaption}>タップすると各ページを表示します</Text>
        </View>

        <View style={styles.confirmations}>
          <Text style={styles.sectionEyebrow}>CONFIRMATION</Text>
          <Text style={styles.sectionTitle}>確認事項</Text>
          <CheckboxRow
            checked={isAdult}
            disabled={isRegistering}
            onPress={() => toggleConsentCheck(isAdult, setIsAdult)}
            label="私は18歳以上です"
          />
          <View style={styles.checkboxDivider} />
          <CheckboxRow
            checked={isAgreed}
            disabled={isRegistering}
            onPress={() => toggleConsentCheck(isAgreed, setIsAgreed)}
            label="利用規約とプライバシーポリシーに同意します"
          />
        </View>

        <Pressable
          style={({ pressed }) => [
            styles.continueButton,
            !canContinue && styles.buttonDisabled,
            pressed && canContinue && styles.buttonPressed,
          ]}
          onPress={handleContinue}
          disabled={!canContinue}
          accessibilityRole="button"
          accessibilityState={{ disabled: !canContinue }}
        >
          <Text style={styles.continueButtonText}>同意する</Text>
          <Text style={styles.buttonArrow}>→</Text>
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}

type CheckboxRowProps = {
  checked: boolean;
  disabled?: boolean;
  onPress: () => void;
  label: string;
};

function CheckboxRow({ checked, disabled = false, onPress, label }: CheckboxRowProps) {
  return (
    <Pressable
      style={({ pressed }) => [styles.checkboxRow, !disabled && pressed && styles.pressed]}
      disabled={disabled}
      onPress={onPress}
      accessibilityRole="checkbox"
      accessibilityState={{ checked, disabled }}
    >
      <View style={[styles.checkbox, checked && styles.checkboxChecked]}>
        {checked && <Text style={styles.checkmark}>✓</Text>}
      </View>
      <Text style={styles.checkboxText}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: PROFILE_UI_COLORS.surface,
  },
  container: {
    flexGrow: 1,
    paddingHorizontal: 24,
    paddingTop: 28,
    paddingBottom: 36,
  },
  heading: {
    marginBottom: 24,
  },
  eyebrow: {
    color: PROFILE_UI_COLORS.accentMutedText,
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 1.3,
    marginBottom: 10,
  },
  title: {
    color: PROFILE_UI_COLORS.text,
    fontSize: 27,
    fontWeight: '700',
    letterSpacing: 0.2,
    marginBottom: 8,
  },
  subtitle: {
    color: PROFILE_UI_COLORS.textSecondary,
    fontSize: 14,
    lineHeight: 22,
  },
  infoCard: {
    alignItems: 'flex-start',
    backgroundColor: PROFILE_UI_COLORS.accentFill,
    borderColor: PROFILE_UI_COLORS.accentSoft,
    borderRadius: 16,
    borderWidth: 1,
    flexDirection: 'row',
    marginBottom: 22,
    padding: 16,
  },
  infoIcon: {
    alignItems: 'center',
    backgroundColor: PROFILE_UI_COLORS.accentSoft,
    borderRadius: 20,
    height: 28,
    justifyContent: 'center',
    marginRight: 12,
    width: 28,
  },
  infoIconText: {
    color: PROFILE_UI_COLORS.accentMutedText,
    fontSize: 15,
    fontWeight: '700',
  },
  infoContent: {
    flex: 1,
  },
  cardTitle: {
    color: PROFILE_UI_COLORS.text,
    fontSize: 15,
    fontWeight: '700',
    marginBottom: 6,
  },
  cardText: {
    color: PROFILE_UI_COLORS.textSecondary,
    fontSize: 13,
    lineHeight: 20,
  },
  policySection: {
    backgroundColor: PROFILE_UI_COLORS.surfaceCard,
    borderColor: PROFILE_UI_COLORS.border,
    borderRadius: 16,
    borderWidth: 1,
    marginBottom: 22,
    paddingHorizontal: 16,
    paddingTop: 16,
  },
  sectionEyebrow: {
    color: PROFILE_UI_COLORS.textSecondary,
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 1.3,
  },
  sectionTitle: {
    color: PROFILE_UI_COLORS.text,
    fontSize: 17,
    fontWeight: '700',
    marginBottom: 10,
    marginTop: 5,
  },
  policyLink: {
    alignItems: 'center',
    borderTopColor: PROFILE_UI_COLORS.border,
    borderTopWidth: StyleSheet.hairlineWidth,
    flexDirection: 'row',
    minHeight: 54,
  },
  linkIcon: {
    alignItems: 'center',
    backgroundColor: PROFILE_UI_COLORS.accentFill,
    borderRadius: 9,
    height: 30,
    justifyContent: 'center',
    marginRight: 12,
    width: 30,
  },
  linkIconText: {
    color: PROFILE_UI_COLORS.accentMutedText,
    fontSize: 13,
    fontWeight: '700',
  },
  privacyIcon: {
    backgroundColor: PROFILE_UI_COLORS.primaryFill,
  },
  privacyIconText: {
    color: PROFILE_UI_COLORS.primary,
  },
  policyLinkText: {
    color: PROFILE_UI_COLORS.accent,
    flex: 1,
    fontSize: 14,
    fontWeight: '600',
  },
  arrow: {
    color: PROFILE_UI_COLORS.textSecondary,
    fontSize: 17,
  },
  linkCaption: {
    color: PROFILE_UI_COLORS.textSecondary,
    fontSize: 11,
    paddingBottom: 14,
    paddingTop: 4,
  },
  confirmations: {
    backgroundColor: PROFILE_UI_COLORS.surfaceCard,
    borderColor: PROFILE_UI_COLORS.border,
    borderRadius: 16,
    borderWidth: 1,
    marginBottom: 20,
    paddingHorizontal: 16,
    paddingTop: 16,
  },
  checkboxRow: {
    alignItems: 'center',
    flexDirection: 'row',
    minHeight: 54,
  },
  checkboxDivider: {
    backgroundColor: PROFILE_UI_COLORS.border,
    height: StyleSheet.hairlineWidth,
  },
  checkbox: {
    alignItems: 'center',
    borderColor: PROFILE_UI_COLORS.textSecondary,
    borderRadius: 6,
    borderWidth: 1.5,
    height: 23,
    justifyContent: 'center',
    marginRight: 12,
    width: 23,
  },
  checkboxChecked: {
    backgroundColor: PROFILE_UI_COLORS.accent,
    borderColor: PROFILE_UI_COLORS.accent,
  },
  checkmark: {
    color: PROFILE_UI_COLORS.onAccent,
    fontSize: 15,
    fontWeight: '700',
    lineHeight: 18,
  },
  checkboxText: {
    color: PROFILE_UI_COLORS.text,
    flex: 1,
    fontSize: 13,
    fontWeight: '500',
    lineHeight: 19,
  },
  continueButton: {
    alignItems: 'center',
    backgroundColor: PROFILE_UI_COLORS.accent,
    borderRadius: 14,
    flexDirection: 'row',
    justifyContent: 'center',
    minHeight: 54,
  },
  buttonDisabled: {
    opacity: 0.45,
  },
  buttonPressed: {
    opacity: 0.75,
  },
  continueButtonText: {
    color: PROFILE_UI_COLORS.onAccent,
    fontSize: 15,
    fontWeight: '700',
  },
  buttonArrow: {
    color: PROFILE_UI_COLORS.onAccent,
    fontSize: 18,
    marginLeft: 8,
  },
  pressed: {
    opacity: 0.72,
  },
});
