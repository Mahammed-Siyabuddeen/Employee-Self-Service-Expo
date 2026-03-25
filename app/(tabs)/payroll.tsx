import { ScreenHeader } from '@/components/screen-header';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Colors } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export default function PayrollScreen() {
  const insets = useSafeAreaInsets();
  const colorScheme = useColorScheme() ?? 'light';
  const c = Colors[colorScheme];

  return (
    <ThemedView style={styles.screen}>
      <ScreenHeader title="Payroll" />
      <ScrollView
        contentContainerStyle={[styles.body, { paddingBottom: insets.bottom + 28 }]}
        showsVerticalScrollIndicator={false}>
        <ThemedText style={[styles.intro, { color: c.textMuted }]}>
          Overview for the current period. Link to Salary Slip in ERPNext when APIs are ready.
        </ThemedText>
        <View style={[styles.hero, { borderColor: c.border, backgroundColor: c.surface }]}>
          <ThemedText style={[styles.heroLabel, { color: c.textMuted }]}>Net pay (sample)</ThemedText>
          <ThemedText style={styles.heroAmount}>—</ThemedText>
          <ThemedText style={[styles.heroPeriod, { color: c.textMuted }]}>March 2025</ThemedText>
        </View>
        <ThemedText type="defaultSemiBold" style={styles.sectionLabel}>
          Breakdown
        </ThemedText>
        {[
          { label: 'Basic', value: '—' },
          { label: 'Allowances', value: '—' },
          { label: 'Deductions', value: '—' },
        ].map((row) => (
          <View key={row.label} style={[styles.row, { borderColor: c.border }]}>
            <ThemedText style={{ color: c.textMuted }}>{row.label}</ThemedText>
            <ThemedText type="defaultSemiBold">{row.value}</ThemedText>
          </View>
        ))}
      </ScrollView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  body: {
    paddingHorizontal: 24,
    paddingTop: 16,
  },
  intro: {
    fontSize: 14,
    lineHeight: 20,
    marginBottom: 20,
  },
  hero: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 22,
    marginBottom: 24,
    alignItems: 'center',
  },
  heroLabel: {
    fontSize: 13,
    marginBottom: 6,
  },
  heroAmount: {
    fontSize: 36,
    fontWeight: '300',
    letterSpacing: -0.5,
    marginBottom: 4,
  },
  heroPeriod: {
    fontSize: 14,
  },
  sectionLabel: {
    fontSize: 15,
    marginBottom: 12,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
});
