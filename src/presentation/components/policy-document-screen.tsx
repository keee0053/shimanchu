import { Stack } from 'expo-router';
import { SafeAreaView, ScrollView, StyleSheet, Text, View } from 'react-native';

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
      <Stack.Screen options={{ title }} />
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
    backgroundColor: '#F5F7F8',
    flex: 1,
  },
  container: {
    paddingHorizontal: 22,
    paddingTop: 24,
    paddingBottom: 40,
  },
  eyebrow: {
    color: '#198D83',
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1.4,
    marginBottom: 8,
  },
  title: {
    color: '#193833',
    fontSize: 26,
    fontWeight: '700',
    lineHeight: 34,
  },
  date: {
    color: '#75827D',
    fontSize: 12,
    marginTop: 8,
    marginBottom: 18,
  },
  draftNotice: {
    backgroundColor: '#FFF7E8',
    borderColor: '#F1DDAF',
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 20,
    padding: 14,
  },
  draftTitle: {
    color: '#76551A',
    fontSize: 14,
    fontWeight: '700',
    marginBottom: 5,
  },
  draftText: {
    color: '#796846',
    fontSize: 12,
    lineHeight: 19,
  },
  section: {
    marginTop: 18,
  },
  sectionHeading: {
    color: '#2D5149',
    fontSize: 16,
    fontWeight: '700',
    lineHeight: 24,
    marginBottom: 8,
  },
  paragraph: {
    color: '#485852',
    fontSize: 14,
    lineHeight: 23,
    marginBottom: 10,
  },
  listItem: {
    color: '#485852',
    fontSize: 14,
    lineHeight: 23,
    marginBottom: 8,
    paddingLeft: 2,
  },
});
