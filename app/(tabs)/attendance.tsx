import { ScreenHeader } from '@/components/screen-header';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Colors } from '@/constants/theme';
import { useAuth } from '@/contexts/auth-context';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { sessionIdentityKey } from '@/lib/session';
import { getEmployee } from '@/lib/leave-application';
import {
  ATTENDANCE_PAGE_SIZE,
  type AttendanceMonthOverview,
  type AttendanceDoc,
  fetchCurrentMonthOverview,
  fetchAttendancePage,
} from '@/lib/attendance';
import { formatGregorianMonthYear, formatGregorianShortWeekdayDate } from '@/lib/display-datetime';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

type RowModel = AttendanceDoc & {
  monthKey: string;
  showMonthHeader: boolean;
  monthHeaderTitle: string;
  displayDate: string;
  detailLine: string;
};

function monthKeyFromDate(iso: string): string {
  const m = /^(\d{4})-(\d{2})/.exec(iso.trim());
  return m ? `${m[1]}-${m[2]}` : iso;
}

function monthTitleFromKey(key: string): string {
  const parts = key.split('-');
  const y = Number(parts[0]);
  const mo = Number(parts[1]);
  if (Number.isNaN(y) || Number.isNaN(mo)) return key;
  const d = new Date(y, mo - 1, 1);
  return formatGregorianMonthYear(d);
}

function formatDisplayDate(iso: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso.trim());
  if (!m) return iso;
  const y = Number(m[1]);
  const mo = Number(m[2]) - 1;
  const day = Number(m[3]);
  const d = new Date(y, mo, day);
  if (Number.isNaN(d.getTime())) return iso;
  return formatGregorianShortWeekdayDate(d);
}

function shortTime(v: string | null | undefined): string | null {
  if (v == null || typeof v !== 'string' || !v.trim()) return null;
  const part = v.includes(' ') ? v.split(/\s+/)[1] : v;
  return part && part.length >= 5 ? part.slice(0, 5) : part;
}

function buildDetailLine(row: AttendanceDoc): string {
  const inT = shortTime(row.in_time ?? undefined);
  const outT = shortTime(row.out_time ?? undefined);
  const parts: string[] = [];
  if (inT && outT) {
    parts.push(`${inT} – ${outT}`);
  } else if (inT) {
    parts.push(`In ${inT}`);
  } else if (outT) {
    parts.push(`Out ${outT}`);
  }
  if (typeof row.working_hours === 'number' && row.working_hours > 0) {
    parts.push(`${row.working_hours}h`);
  }
  return parts.length ? parts.join(' · ') : '';
}

function toRowModels(rows: AttendanceDoc[]): RowModel[] {
  return rows.map((r, index) => {
    const monthKey = monthKeyFromDate(r.attendance_date);
    const prevKey = index > 0 ? monthKeyFromDate(rows[index - 1].attendance_date) : '';
    const showMonthHeader = index === 0 || monthKey !== prevKey;
    return {
      ...r,
      monthKey,
      showMonthHeader,
      monthHeaderTitle: monthTitleFromKey(monthKey),
      displayDate: formatDisplayDate(r.attendance_date),
      detailLine: buildDetailLine(r),
    };
  });
}

function statusAccent(
  status: string,
  c: (typeof Colors)['light']
): { bg: string; fg: string } {
  const s = status.toLowerCase();
  if (s.includes('present') || s.includes('work from home')) {
    return { bg: `${c.tint}24`, fg: c.tint };
  }
  if (s.includes('half')) {
    return { bg: `${c.link}22`, fg: c.link };
  }
  if (s.includes('absent') || s.includes('on leave')) {
    return { bg: `${c.error}20`, fg: c.error };
  }
  return { bg: `${c.icon}18`, fg: c.icon };
}

export default function AttendanceScreen() {
  const insets = useSafeAreaInsets();
  const colorScheme = useColorScheme() ?? 'light';
  const c = Colors[colorScheme];
  const { session } = useAuth();
  const sessionKey = sessionIdentityKey(session);

  const [employeeId, setEmployeeId] = useState<string | null>(null);
  const [rows, setRows] = useState<AttendanceDoc[]>([]);
  const [initialLoading, setInitialLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [monthOverview, setMonthOverview] = useState<AttendanceMonthOverview | null>(null);
  const [overviewLoading, setOverviewLoading] = useState(false);

  const loadingMoreRef = useRef(false);
  const hasMoreRef = useRef(true);

  const listData = useMemo(() => toRowModels(rows), [rows]);

  const loadFirstPage = useCallback(async (emp: string) => {
    const page = await fetchAttendancePage(emp, 0);
    setRows(page);
    hasMoreRef.current = page.length >= ATTENDANCE_PAGE_SIZE;
  }, []);

  const loadOverview = useCallback(async (emp: string) => {
    setOverviewLoading(true);
    try {
      const summary = await fetchCurrentMonthOverview(emp);
      setMonthOverview(summary);
    } finally {
      setOverviewLoading(false);
    }
  }, []);

  const initialize = useCallback(async () => {
    setError(null);
    setInitialLoading(true);
    try {
      const emp = await getEmployee();
      setEmployeeId(emp.name);
      await Promise.all([loadFirstPage(emp.name), loadOverview(emp.name)]);
    } catch (e) {
      setEmployeeId(null);
      setRows([]);
      setMonthOverview(null);
      setError(e instanceof Error ? e.message : 'Could not load attendance.');
      hasMoreRef.current = false;
    } finally {
      setInitialLoading(false);
    }
  }, [loadFirstPage, loadOverview]);

  useEffect(() => {
    if (!sessionKey) {
      setEmployeeId(null);
      setRows([]);
      setMonthOverview(null);
      setError(null);
      setInitialLoading(false);
      hasMoreRef.current = false;
      return;
    }
    hasMoreRef.current = true;
    void initialize();
  }, [sessionKey, initialize]);

  const onRefresh = useCallback(async () => {
    if (!employeeId) {
      await initialize();
      return;
    }
    setRefreshing(true);
    setError(null);
    try {
      await Promise.all([loadFirstPage(employeeId), loadOverview(employeeId)]);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Refresh failed.');
    } finally {
      setRefreshing(false);
    }
  }, [employeeId, initialize, loadFirstPage, loadOverview]);

  const loadMore = useCallback(async () => {
    if (!employeeId || loadingMoreRef.current || !hasMoreRef.current) return;
    loadingMoreRef.current = true;
    setLoadingMore(true);
    try {
      const page = await fetchAttendancePage(employeeId, rows.length);
      if (page.length < ATTENDANCE_PAGE_SIZE) {
        hasMoreRef.current = false;
      }
      if (page.length > 0) {
        setRows((prev) => [...prev, ...page]);
      } else {
        hasMoreRef.current = false;
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not load more.');
    } finally {
      loadingMoreRef.current = false;
      setLoadingMore(false);
    }
  }, [employeeId, rows.length]);

  return (
    <ThemedView style={styles.screen}>
      <ScreenHeader title="Attendance" />
      {initialLoading ? (
        <View style={styles.centered}>
          <ActivityIndicator size="large" color={c.tint} />
          <ThemedText style={[styles.loadingHint, { color: c.textMuted }]}>Loading records…</ThemedText>
        </View>
      ) : (
        <FlatList
          data={listData}
          keyExtractor={(item) => item.name}
          contentContainerStyle={[
            styles.listContent,
            { paddingBottom: insets.bottom + 28 },
            listData.length === 0 && styles.listEmptyGrow,
          ]}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={c.tint} />
          }
          onEndReached={() => {
            void loadMore();
          }}
          onEndReachedThreshold={0.35}
          showsVerticalScrollIndicator={false}
          ListHeaderComponent={
            <View style={styles.headerWrap}>
              <View style={[styles.overviewCard, { borderColor: c.border, backgroundColor: c.surface }]}>
                <View style={styles.overviewTop}>
                  <ThemedText type="defaultSemiBold" style={styles.overviewTitle}>
                    {monthOverview?.monthLabel ?? 'Current Month'}
                  </ThemedText>
                  {overviewLoading ? <ActivityIndicator size="small" color={c.tint} /> : null}
                </View>
                <View style={styles.metricsRow}>
                  <View style={[styles.metricBox, { backgroundColor: `${c.tint}12` }]}>
                    <ThemedText style={[styles.metricLabel, { color: c.textMuted }]}>Attendance</ThemedText>
                    <ThemedText style={[styles.metricValue, { color: c.tint }]}>
                      {monthOverview?.presentCount ?? 0}
                    </ThemedText>
                  </View>
                  <View style={[styles.metricBox, { backgroundColor: `${c.error}10` }]}>
                    <ThemedText style={[styles.metricLabel, { color: c.textMuted }]}>Absent</ThemedText>
                    <ThemedText style={[styles.metricValue, { color: c.error }]}>
                      {monthOverview?.absentCount ?? 0}
                    </ThemedText>
                  </View>
                </View>
                <ThemedText style={[styles.overviewSubtext, { color: c.textMuted }]}>
                  Total marked days: {monthOverview?.totalCount ?? 0}
                </ThemedText>
              </View>
              {error ? (
                <View style={[styles.banner, { borderColor: c.error, backgroundColor: `${c.error}10` }]}>
                  <ThemedText style={{ color: c.error, flex: 1 }}>{error}</ThemedText>
                  <Pressable onPress={initialize} accessibilityRole="button">
                    <ThemedText type="link">Retry</ThemedText>
                  </Pressable>
                </View>
              ) : (
                <ThemedText style={[styles.intro, { color: c.textMuted }]}>
                  Newest days first. Pull to refresh. Scroll for more.
                </ThemedText>
              )}
            </View>
          }
          ListFooterComponent={
            loadingMore ? (
              <View style={styles.footer}>
                <ActivityIndicator color={c.tint} />
              </View>
            ) : null
          }
          ListEmptyComponent={
            !error ? (
              <ThemedText style={[styles.empty, { color: c.textMuted }]}>
                No Attendance documents for your employee yet.
              </ThemedText>
            ) : null
          }
          renderItem={({ item }) => {
            const accent = statusAccent(item.status, c);
            return (
              <View>
                {item.showMonthHeader ? (
                  <ThemedText type="defaultSemiBold" style={[styles.sectionTitle, { color: c.textMuted }]}>
                    {item.monthHeaderTitle}
                  </ThemedText>
                ) : null}
                <View style={[styles.card, { borderColor: c.border, backgroundColor: c.surface }]}>
                  <View style={styles.cardTop}>
                    <View style={styles.dateBlock}>
                      <ThemedText type="defaultSemiBold" style={styles.datePrimary}>
                        {item.displayDate}
                      </ThemedText>
                      {item.employee_name ? (
                        <ThemedText style={[styles.subName, { color: c.textMuted }]} numberOfLines={1}>
                          {item.employee_name}
                        </ThemedText>
                      ) : null}
                    </View>
                    <View style={[styles.badge, { backgroundColor: accent.bg }]}>
                      <ThemedText style={[styles.badgeText, { color: accent.fg }]} numberOfLines={1}>
                        {item.status || '—'}
                      </ThemedText>
                    </View>
                  </View>
                  {item.detailLine ? (
                    <ThemedText style={[styles.detail, { color: c.textMuted }]}>{item.detailLine}</ThemedText>
                  ) : null}
                </View>
              </View>
            );
          }}
        />
      )}
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },
  loadingHint: {
    fontSize: 15,
  },
  listContent: {
    paddingHorizontal: 20,
    paddingTop: 8,
    gap: 10,
  },
  listEmptyGrow: {
    flexGrow: 1,
  },
  headerWrap: {
    gap: 10,
    marginBottom: 2,
  },
  overviewCard: {
    borderWidth: 1,
    borderRadius: 16,
    padding: 14,
    gap: 10,
  },
  overviewTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    minHeight: 22,
  },
  overviewTitle: {
    fontSize: 15,
  },
  metricsRow: {
    flexDirection: 'row',
    gap: 10,
  },
  metricBox: {
    flex: 1,
    borderRadius: 12,
    paddingVertical: 12,
    paddingHorizontal: 10,
  },
  metricLabel: {
    fontSize: 12,
    marginBottom: 4,
  },
  metricValue: {
    fontSize: 24,
    fontWeight: '700',
    lineHeight: 28,
  },
  overviewSubtext: {
    fontSize: 12,
    lineHeight: 16,
  },
  intro: {
    fontSize: 13,
    lineHeight: 18,
    marginBottom: 8,
  },
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderWidth: 1,
    borderRadius: 12,
    padding: 12,
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 13,
    letterSpacing: 0.3,
    marginTop: 6,
    marginBottom: 6,
    textTransform: 'uppercase',
  },
  card: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 16,
  },
  cardTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 12,
  },
  dateBlock: {
    flex: 1,
    minWidth: 0,
  },
  datePrimary: {
    fontSize: 15,
  },
  subName: {
    fontSize: 12,
    marginTop: 4,
  },
  badge: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
    maxWidth: '42%',
  },
  badgeText: {
    fontSize: 11,
    fontWeight: '600',
  },
  detail: {
    fontSize: 13,
    marginTop: 10,
  },
  empty: {
    textAlign: 'center',
    paddingVertical: 40,
    paddingHorizontal: 16,
    fontSize: 15,
  },
  footer: {
    paddingVertical: 20,
    alignItems: 'center',
  },
});
