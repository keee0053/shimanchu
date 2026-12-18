import { Stack } from 'expo-router';
import { SafeAreaView, ScrollView, StyleSheet, Text, View } from 'react-native';

import { PROFILE_UI_COLORS } from '@/presentation/constants/profile';

export type PolicySection = {
  heading: string;
  paragraphs?: string[];
  items?: string[];
};

type PolicyDocumentScreenProps = {
  title: string;
  enactmentDate: string;
  introduction: string[];
  sections: PolicySection[];
};

export function PolicyDocumentScreen({
  title,
  enactmentDate,
  introduction,
  sections,
}: PolicyDocumentScreenProps) {
  return (
    <>
      <Stack.Screen
        options={{
          title,
          headerStyle: { backgroundColor: PROFILE_UI_COLORS.surface },
          contentStyle: { backgroundColor: PROFILE_UI_COLORS.surface },
          headerShadowVisible: false,
          headerTintColor: PROFILE_UI_COLORS.text,
          headerTitleStyle: { color: PROFILE_UI_COLORS.text },
        }}
      />
      <SafeAreaView style={styles.safeArea}>
        <ScrollView contentContainerStyle={styles.container}>
          <Text style={styles.eyebrow}>DOCUMENT</Text>
          <Text style={styles.title}>{title}</Text>
          <Text style={styles.date}>制定日：{enactmentDate}</Text>

          <View style={styles.draftNotice}>
            <Text style={styles.draftTitle}>公開前の確認が必要です</Text>
            <Text style={styles.draftText}>
              [ ]
              の項目は未確定です。位置情報の取得・表示範囲・外部サービスの説明は、実装と一致する内容に置き換えてください。
            </Text>
          </View>

          {introduction.map((paragraph, index) => (
            <Text key={`intro-${index}`} style={styles.paragraph}>
              {paragraph}
            </Text>
          ))}

          {sections.map((section) => (
            <View key={section.heading} style={styles.section}>
              <Text style={styles.sectionHeading}>{section.heading}</Text>
              {section.paragraphs?.map((paragraph, index) => (
                <Text key={`paragraph-${index}`} style={styles.paragraph}>
                  {paragraph}
                </Text>
              ))}
              {section.items?.map((item, index) => (
                <Text key={`item-${index}`} style={styles.listItem}>
                  {item}
                </Text>
              ))}
            </View>
          ))}
        </ScrollView>
      </SafeAreaView>
    </>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    backgroundColor: PROFILE_UI_COLORS.surface,
    flex: 1,
  },
  container: {
    paddingHorizontal: 22,
    paddingTop: 24,
    paddingBottom: 40,
  },
  eyebrow: {
    color: PROFILE_UI_COLORS.accentMutedText,
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1.4,
    marginBottom: 8,
  },
  title: {
    color: PROFILE_UI_COLORS.text,
    fontSize: 26,
    fontWeight: '700',
    lineHeight: 34,
  },
  date: {
    color: PROFILE_UI_COLORS.textSecondary,
    fontSize: 12,
    marginTop: 8,
    marginBottom: 18,
  },
  draftNotice: {
    backgroundColor: PROFILE_UI_COLORS.primaryFill,
    borderColor: PROFILE_UI_COLORS.primary,
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 20,
    padding: 14,
  },
  draftTitle: {
    color: PROFILE_UI_COLORS.primary,
    fontSize: 14,
    fontWeight: '700',
    marginBottom: 5,
  },
  draftText: {
    color: PROFILE_UI_COLORS.textSecondary,
    fontSize: 12,
    lineHeight: 19,
  },
  section: {
    marginTop: 18,
  },
  sectionHeading: {
    color: PROFILE_UI_COLORS.text,
    fontSize: 16,
    fontWeight: '700',
    lineHeight: 24,
    marginBottom: 8,
  },
  paragraph: {
    color: PROFILE_UI_COLORS.textSecondary,
    fontSize: 14,
    lineHeight: 23,
    marginBottom: 10,
  },
  listItem: {
    color: PROFILE_UI_COLORS.textSecondary,
    fontSize: 14,
    lineHeight: 23,
    marginBottom: 8,
    paddingLeft: 2,
  },
});
