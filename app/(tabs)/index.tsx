import { FeatureMenuRow } from '@/components/feature-menu-row';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Colors } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { useRouter } from 'expo-router';
import { useMemo } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

const MENU = [
  {
    key: 'checkin',
    href: '/checkin' as const,
    title: 'Check-in',
    subtitle: 'Record your arrival or start of shift',
    icon: 'clock.fill' as const,
  },
  {
    key: 'attendance',
    href: '/attendance' as const,
    title: 'Attendance',
    subtitle: 'View your attendance history',
    icon: 'rectangle.stack.fill' as const,
  },
  {
    key: 'payroll',
    href: '/payroll' as const,
    title: 'Payroll',
    subtitle: 'Payslips and salary details',
    icon: 'banknote.fill' as const,
  },
  {
    key: 'leave',
    href: '/leave' as const,
    title: 'Leave',
    subtitle: 'Apply for leave and track requests',
    icon: 'calendar.badge.plus' as const,
  },
  {
    key: 'profile',
    href: '/profile' as const,
    title: 'Profile',
    subtitle: 'Your account and connection details',
    icon: 'person.fill' as const,
  },
];

function greetingLabel(): string {
  const h = new Date().getHours();
  if (h < 12) return 'Good morning';
  if (h < 17) return 'Good afternoon';
  return 'Good evening';
}

export default function HomeScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const colorScheme = useColorScheme() ?? 'light';
  const c = Colors[colorScheme];
  const greeting = useMemo(() => greetingLabel(), []);

  return (
    <ThemedView style={styles.screen}>
      <View style={[styles.topBar, { paddingTop: insets.top + 12, backgroundColor: c.background }]}>
        <View style={[styles.accentLine, { backgroundColor: c.link }]} />
        <ThemedText type="title" style={styles.greetingTitle}>
          {greeting}
        </ThemedText>
        <ThemedText style={[styles.greetingSub, { color: c.textMuted }]}>
          Choose a task below. Everything stays on this screen until you open a section.
        </ThemedText>
      </View>
      <ScrollView
        contentContainerStyle={[styles.scroll, { paddingBottom: insets.bottom + 24 }]}
        showsVerticalScrollIndicator={false}>
        {MENU.map((item) => (
          <FeatureMenuRow
            key={item.key}
            title={item.title}
            subtitle={item.subtitle}
            icon={item.icon}
            onPress={() => router.push(item.href)}
          />
        ))}
      </ScrollView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  topBar: {
    paddingHorizontal: 24,
    paddingBottom: 20,
  },
  accentLine: {
    width: 40,
    height: 3,
    borderRadius: 2,
    marginBottom: 16,
    opacity: 0.85,
  },
  greetingTitle: {
    marginBottom: 8,
  },
  greetingSub: {
    fontSize: 15,
    lineHeight: 22,
    maxWidth: 400,
  },
  scroll: {
    paddingHorizontal: 20,
    paddingTop: 4,
  },
});
