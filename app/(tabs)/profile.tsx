import { ScreenHeader } from '@/components/screen-header';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Colors } from '@/constants/theme';
import { useAuth } from '@/contexts/auth-context';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { useRouter } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

function initialFromEmail(email: string | undefined): string {
  if (!email) return '?';
  const ch = email.trim()[0];
  return ch ? ch.toUpperCase() : '?';
}

export default function ProfileScreen() {
  const insets = useSafeAreaInsets();
  const colorScheme = useColorScheme() ?? 'light';
  const c = Colors[colorScheme];
  const { session, logout } = useAuth();
  const router = useRouter();

  async function onLogout() {
    await logout();
    router.replace('/login');
  }

  return (
    <ThemedView style={styles.screen}>
      <ScreenHeader title="Profile" />
      <ScrollView
        contentContainerStyle={[styles.body, { paddingBottom: insets.bottom + 28 }]}
        showsVerticalScrollIndicator={false}>
        <View style={styles.avatarRow}>
          <View style={[styles.avatar, { backgroundColor: `${c.tint}28` }]}>
            <ThemedText style={[styles.avatarLetter, { color: c.tint }]}>
              {initialFromEmail(session?.email)}
            </ThemedText>
          </View>
          <View style={styles.avatarText}>
            <ThemedText type="defaultSemiBold" style={styles.name}>
              {session?.email ?? 'Signed in'}
            </ThemedText>
            <ThemedText style={[styles.sub, { color: c.textMuted }]} numberOfLines={2}>
              {session?.baseUrl ?? ''}
            </ThemedText>
          </View>
        </View>
        <View style={[styles.block, { borderColor: c.border, backgroundColor: c.surface }]}>
          <Row label="Email" value={session?.email ?? '—'} muted={c.textMuted} />
          <Row label="Site URL" value={session?.baseUrl ?? '—'} muted={c.textMuted} />
          <Row label="Session" value="Active" muted={c.textMuted} />
        </View>
        <Pressable
          onPress={onLogout}
          style={({ pressed }) => [
            styles.logout,
            { borderColor: c.error, opacity: pressed ? 0.85 : 1 },
          ]}
          accessibilityRole="button"
          accessibilityLabel="Log out">
          <ThemedText style={[styles.logoutText, { color: c.error }]}>Log out</ThemedText>
        </Pressable>
      </ScrollView>
    </ThemedView>
  );
}

function Row({
  label,
  value,
  muted,
}: {
  label: string;
  value: string;
  muted: string;
}) {
  return (
    <View style={styles.row}>
      <ThemedText style={[styles.rowLabel, { color: muted }]}>{label}</ThemedText>
      <ThemedText style={styles.rowValue} numberOfLines={3}>
        {value}
      </ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  body: {
    paddingHorizontal: 24,
    paddingTop: 20,
  },
  avatarRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    marginBottom: 28,
  },
  avatar: {
    width: 72,
    height: 72,
    borderRadius: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarLetter: {
    fontSize: 28,
    fontWeight: '600',
  },
  avatarText: {
    flex: 1,
    gap: 6,
  },
  name: {
    fontSize: 18,
  },
  sub: {
    fontSize: 14,
    lineHeight: 20,
  },
  block: {
    borderRadius: 14,
    borderWidth: 1,
    paddingVertical: 4,
    marginBottom: 24,
  },
  row: {
    paddingHorizontal: 16,
    paddingVertical: 14,
    gap: 6,
  },
  rowLabel: {
    fontSize: 12,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  rowValue: {
    fontSize: 16,
  },
  logout: {
    borderRadius: 14,
    borderWidth: 1,
    paddingVertical: 16,
    alignItems: 'center',
  },
  logoutText: {
    fontSize: 17,
    fontWeight: '600',
  },
});
