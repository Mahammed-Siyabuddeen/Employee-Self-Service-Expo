import { ScreenHeader } from '@/components/screen-header';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Colors } from '@/constants/theme';
import { useAuth } from '@/contexts/auth-context';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { formatGregorianLongDate, formatGregorianTimeHms } from '@/lib/display-datetime';
import { frappeFetch } from '@/lib/frappe-api';
import { sessionIdentityKey } from '@/lib/session';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

function formatNow(): string {
  return formatGregorianTimeHms(new Date());
}

function formatDate(): string {
  return formatGregorianLongDate(new Date());
}

function formatErpDateTime(d: Date): string {
  const dd = String(d.getDate()).padStart(2, '0');
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const yyyy = d.getFullYear();
  const hh = String(d.getHours()).padStart(2, '0');
  const min = String(d.getMinutes()).padStart(2, '0');
  const ss = String(d.getSeconds()).padStart(2, '0');
  return `${dd}-${mm}-${yyyy} ${hh}:${min}:${ss}`;
}

function formatErpQueryDateTime(d: Date): string {
  const dd = String(d.getDate()).padStart(2, '0');
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const yyyy = d.getFullYear();
  const hh = String(d.getHours()).padStart(2, '0');
  const min = String(d.getMinutes()).padStart(2, '0');
  const ss = String(d.getSeconds()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd} ${hh}:${min}:${ss}`;
}

type EmployeeListResponse = { data?: { name?: string }[] };
type EmployeeCheckinResponse = { data?: { name?: string } };
type EmployeeCheckinListResponse = { data?: { name?: string; log_type?: string; time?: string }[] };
type LogType = 'IN' | 'OUT';

export default function CheckinScreen() {
  const insets = useSafeAreaInsets();
  const colorScheme = useColorScheme() ?? 'light';
  const c = Colors[colorScheme];
  const { session } = useAuth();
  const sessionIdentity = useMemo(() => sessionIdentityKey(session ?? null), [session]);
  const [time, setTime] = useState(formatNow);
  const [lastAction, setLastAction] = useState<string | null>(null);
  const [todayStatus, setTodayStatus] = useState<'IN' | 'OUT' | null>(null);
  const [pendingType, setPendingType] = useState<LogType | null>(null);
  const [error, setError] = useState<string | null>(null);

  const tick = useCallback(() => setTime(formatNow), []);

  useEffect(() => {
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [tick]);

  const getEmployeeId = useCallback(async (): Promise<string> => {
    const email = session?.email?.trim();
    if (!email) {
      throw new Error('Missing user email in session. Please login again.');
    }
    const filters = encodeURIComponent(JSON.stringify([['user_id', '=', email]]));
    const employeeRes = await frappeFetch(`/api/resource/Employee?filters=${filters}`, { method: 'GET' });
    if (!employeeRes.ok) {
      throw new Error('Failed to fetch Employee for this user.');
    }
    const employeeJson = (await employeeRes.json()) as EmployeeListResponse;
    const employeeId = employeeJson.data?.[0]?.name;
    if (!employeeId) {
      throw new Error(`No Employee found for ${email}.`);
    }
    return employeeId;
  }, [session?.email]);

  const loadTodayStatus = useCallback(async () => {
    try {
      const employeeId = await getEmployeeId();
      const now = new Date();
      const start = new Date(now);
      start.setHours(0, 0, 0, 0);
      const end = new Date(now);
      end.setHours(23, 59, 59, 999);
      const filters = encodeURIComponent(
        JSON.stringify([
          ['employee', '=', employeeId],
          ['time', '>=', formatErpQueryDateTime(start)],
          ['time', '<=', formatErpQueryDateTime(end)],
        ])
      );
      const fields = encodeURIComponent(JSON.stringify(['name', 'log_type', 'time']));
      const res = await frappeFetch(
        `/api/resource/${encodeURIComponent('Employee Checkin')}?fields=${fields}&filters=${filters}&order_by=time%20desc&limit_page_length=1`,
        { method: 'GET' }
      );
      if (!res.ok) {
        throw new Error('Failed to fetch today status.');
      }
      const data = (await res.json()) as EmployeeCheckinListResponse;
      const latest = data.data?.[0];
      const logType = latest?.log_type === 'OUT' ? 'OUT' : latest?.log_type === 'IN' ? 'IN' : null;
      setTodayStatus(logType);
      if (latest?.time && logType) {
        setLastAction(`${logType === 'IN' ? 'Checked in' : 'Checked out'} at ${latest.time}`);
      } else if (!latest) {
        setLastAction(null);
      }
    } catch {
      setTodayStatus(null);
    }
  }, [getEmployeeId]);

  useEffect(() => {
    setLastAction(null);
    setTodayStatus(null);
    setError(null);
  }, [sessionIdentity]);

  useEffect(() => {
    loadTodayStatus();
  }, [loadTodayStatus]);

  async function submitCheckin(logType: LogType) {
    if (pendingType) return;
    setError(null);
    setPendingType(logType);
    try {
      const employeeId = await getEmployeeId();
      const checkinTime = formatErpDateTime(new Date());
      const createRes = await frappeFetch(`/api/resource/${encodeURIComponent('Employee Checkin')}`, {
        method: 'POST',
        body: JSON.stringify({
          employee: employeeId,
          time: checkinTime,
          log_type: logType,
        }),
      });
      if (!createRes.ok) {
        const text = await createRes.text();
        throw new Error(text || `Failed to create ${logType === 'IN' ? 'check-in' : 'check-out'}.`);
      }
      const checkinJson = (await createRes.json()) as EmployeeCheckinResponse;
      const checkinName = checkinJson.data?.name;
      const actionLabel = logType === 'IN' ? 'Checked in' : 'Checked out';
      const actionText = checkinName
        ? `${actionLabel} at ${formatNow()} (${checkinName})`
        : `${actionLabel} at ${formatNow()}`;
      setLastAction(actionText);
      await loadTodayStatus();
    } catch (e) {
      setError(e instanceof Error ? e.message : `${logType === 'IN' ? 'Check-in' : 'Check-out'} failed.`);
    } finally {
      setPendingType(null);
    }
  }

  return (
    <ThemedView style={styles.screen}>
      <ScreenHeader title="Check-in" />
      <ScrollView
        contentContainerStyle={[styles.body, { paddingBottom: insets.bottom + 28 }]}
        showsVerticalScrollIndicator={false}>
        <ThemedText style={[styles.dateLine, { color: c.textMuted }]}>{formatDate()}</ThemedText>
        <ThemedText style={styles.clock}>{time}</ThemedText>
        <ThemedText style={[styles.hint, { color: c.textMuted }]}>
          Use check-in when your shift starts and check-out when it ends. Both actions are saved to
          ERPNext Employee Checkin.
        </ThemedText>
        <View style={styles.statusRow}>
          <ThemedText style={[styles.statusLabel, { color: c.textMuted }]}>Today status</ThemedText>
          <View
            style={[
              styles.statusChip,
              {
                backgroundColor:
                  todayStatus === 'IN'
                    ? `${c.tint}22`
                    : todayStatus === 'OUT'
                      ? `${c.link}20`
                      : colorScheme === 'dark'
                        ? 'rgba(156, 168, 163, 0.16)'
                        : 'rgba(107, 122, 116, 0.14)',
              },
            ]}>
            <ThemedText
              style={styles.statusChipText}
              lightColor={todayStatus === 'OUT' ? c.link : c.tint}
              darkColor={todayStatus === 'OUT' ? c.link : c.tint}>
              {todayStatus === 'IN' ? 'Currently In' : todayStatus === 'OUT' ? 'Currently Out' : 'Not marked'}
            </ThemedText>
          </View>
        </View>
        <View style={styles.buttonRow}>
          <Pressable
            onPress={() => submitCheckin('IN')}
            disabled={pendingType !== null}
            style={({ pressed }) => [
              styles.primaryBtn,
              styles.buttonHalf,
              { backgroundColor: c.tint, opacity: pendingType !== null ? 0.7 : pressed ? 0.9 : 1 },
            ]}
            accessibilityRole="button"
            accessibilityLabel="Check in now">
            <ThemedText style={styles.primaryBtnText} lightColor="#F8FCFA" darkColor="#F8FCFA">
              {pendingType === 'IN' ? 'Checking in...' : 'Check in'}
            </ThemedText>
          </Pressable>
          <Pressable
            onPress={() => submitCheckin('OUT')}
            disabled={pendingType !== null}
            style={({ pressed }) => [
              styles.secondaryBtn,
              styles.buttonHalf,
              {
                borderColor: c.link,
                backgroundColor: colorScheme === 'dark' ? 'rgba(184, 168, 216, 0.12)' : 'rgba(125, 110, 158, 0.10)',
                opacity: pendingType !== null ? 0.7 : pressed ? 0.9 : 1,
              },
            ]}
            accessibilityRole="button"
            accessibilityLabel="Check out now">
            <ThemedText style={styles.secondaryBtnText} lightColor={c.link} darkColor={c.link}>
              {pendingType === 'OUT' ? 'Checking out...' : 'Check out'}
            </ThemedText>
          </Pressable>
        </View>
        {error ? (
          <ThemedText style={styles.errorText} lightColor={c.error} darkColor={c.error}>
            {error}
          </ThemedText>
        ) : null}
        {lastAction ? (
          <View style={[styles.note, { borderColor: c.border, backgroundColor: c.surface }]}>
            <ThemedText type="defaultSemiBold" style={styles.noteTitle}>
              Last action
            </ThemedText>
            <ThemedText style={{ color: c.textMuted }}>{lastAction}</ThemedText>
          </View>
        ) : (
          <View style={[styles.empty, { borderColor: c.border }]}>
            <ThemedText style={{ color: c.textMuted, textAlign: 'center' }}>
              No check-in recorded yet today.
            </ThemedText>
          </View>
        )}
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
    paddingTop: 34,
  },
  dateLine: {
    fontSize: 15,
  },
  clock: {
    fontSize: 44,
    fontWeight: '300',
    letterSpacing: -1,
    paddingTop: 25,
  },
  hint: {
    fontSize: 15,
    lineHeight: 22,
    marginBottom: 22,
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  statusLabel: {
    fontSize: 14,
  },
  statusChip: {
    borderRadius: 999,
    paddingVertical: 6,
    paddingHorizontal: 12,
  },
  statusChipText: {
    fontSize: 12,
    fontWeight: '600',
  },
  buttonRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 20,
  },
  buttonHalf: {
    flex: 1,
  },
  primaryBtn: {
    borderRadius: 14,
    paddingVertical: 16,
    alignItems: 'center',
  },
  secondaryBtn: {
    borderRadius: 14,
    paddingVertical: 16,
    alignItems: 'center',
    borderWidth: 1,
  },
  primaryBtnText: {
    fontSize: 16,
    fontWeight: '600',
  },
  secondaryBtnText: {
    fontSize: 16,
    fontWeight: '600',
  },
  note: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 16,
    gap: 6,
  },
  noteTitle: {
    fontSize: 14,
  },
  errorText: {
    marginBottom: 16,
    fontSize: 14,
    lineHeight: 20,
  },
  empty: {
    borderRadius: 14,
    borderWidth: StyleSheet.hairlineWidth,
    padding: 20,
  },
});
