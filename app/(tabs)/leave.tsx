import { ScreenHeader } from '@/components/screen-header';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Colors } from '@/constants/theme';
import { useAuth } from '@/contexts/auth-context';
import { useColorScheme } from '@/hooks/use-color-scheme';
import {
  getEmployee,
  getLeaveApprover,
  getLeaveDetails,
  submitLeaveApplication,
} from '@/lib/leave-application';
import DateTimePicker, {
  type DateTimePickerEvent,
} from '@react-native-community/datetimepicker';
import { useRouter } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

function startOfDay(d: Date): Date {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  return x;
}

function formatIsoDate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function parseIsoToLocalDate(s: string): Date | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s.trim());
  if (!m) return null;
  const y = Number(m[1]);
  const mo = Number(m[2]) - 1;
  const d = Number(m[3]);
  if (Number.isNaN(y) || Number.isNaN(mo) || Number.isNaN(d)) return null;
  return new Date(y, mo, d);
}

function compareIsoDates(from: string, to: string): number {
  const a = parseIsoToLocalDate(from);
  const b = parseIsoToLocalDate(to);
  if (!a || !b) return 0;
  return startOfDay(b).getTime() - startOfDay(a).getTime();
}

type PickerField = 'from' | 'to' | null;

export default function LeaveScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { session } = useAuth();
  const colorScheme = useColorScheme() ?? 'light';
  const c = Colors[colorScheme];

  const sessionKey = useMemo(
    () =>
      session?.baseUrl && session?.sid ? `${session.baseUrl}|${session.sid}|${session.email ?? ''}` : '',
    [session?.baseUrl, session?.sid, session?.email]
  );

  const [screenLoading, setScreenLoading] = useState(true);
  const [screenError, setScreenError] = useState<string | null>(null);
  const [employeeId, setEmployeeId] = useState<string | null>(null);

  const [leaveTypes, setLeaveTypes] = useState<{ name: string }[]>([]);
  const [leaveType, setLeaveType] = useState('');
  const [approver, setApprover] = useState('');

  const [fromDate, setFromDate] = useState(() => startOfDay(new Date()));
  const [toDate, setToDate] = useState(() => startOfDay(new Date()));
  const [description, setDescription] = useState('');

  const [leaveTypeModal, setLeaveTypeModal] = useState(false);
  const [pickerField, setPickerField] = useState<PickerField>(null);

  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const leaveDetailsDebounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const refreshLeaveDetails = useCallback((empId: string, dateIso: string) => {
    if (leaveDetailsDebounceRef.current) {
      clearTimeout(leaveDetailsDebounceRef.current);
    }
    leaveDetailsDebounceRef.current = setTimeout(() => {
      leaveDetailsDebounceRef.current = null;
      void (async () => {
        try {
          setSubmitError(null);
          const details = await getLeaveDetails(empId, dateIso);
          setLeaveTypes(details.leaveTypes);
          setLeaveType((prev) => {
            const names = details.leaveTypes.map((x) => x.name);
            return names.includes(prev) ? prev : '';
          });
        } catch (e) {
          setSubmitError(e instanceof Error ? e.message : 'Could not load leave types for this date.');
        }
      })();
    }, 350);
  }, []);

  useEffect(() => {
    return () => {
      if (leaveDetailsDebounceRef.current) {
        clearTimeout(leaveDetailsDebounceRef.current);
      }
    };
  }, []);

  const loadScreen = useCallback(async () => {
    setScreenError(null);
    setScreenLoading(true);
    try {
      let emp: Awaited<ReturnType<typeof getEmployee>>;
      let details: Awaited<ReturnType<typeof getLeaveDetails>>;
      let leaveApproverUser: string;
      const dateStr = formatIsoDate(startOfDay(new Date()));
      let lastErr: unknown;
      for (let attempt = 0; attempt < 3; attempt++) {
        try {
          emp = await getEmployee();
          const pair = await Promise.all([
            getLeaveDetails(emp.name, dateStr),
            getLeaveApprover(emp.name),
          ]);
          details = pair[0];
          leaveApproverUser = pair[1];
          lastErr = undefined;
          break;
        } catch (e) {
          lastErr = e;
          const msg = e instanceof Error ? e.message : '';
          if (msg === 'Not authenticated' && attempt < 2) {
            await new Promise((r) => setTimeout(r, 120 * (attempt + 1)));
            continue;
          }
          throw e;
        }
      }
      if (lastErr != null) throw lastErr;
      setEmployeeId(emp!.name);
      setLeaveTypes(details!.leaveTypes);
      setApprover(leaveApproverUser!);
    } catch (e) {
      setScreenError(e instanceof Error ? e.message : 'Failed to load leave form.');
      setEmployeeId(null);
    } finally {
      setScreenLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!sessionKey) {
      setScreenLoading(false);
      return;
    }
    void loadScreen();
  }, [sessionKey, loadScreen]);

  const fromIso = useMemo(() => formatIsoDate(fromDate), [fromDate]);
  const toIso = useMemo(() => formatIsoDate(toDate), [toDate]);

  const leaveTypeLabel = useMemo(() => {
    const t = leaveTypes.find((x) => x.name === leaveType);
    return t?.name ?? '';
  }, [leaveType, leaveTypes]);

  function resetForm() {
    const t = startOfDay(new Date());
    setFromDate(t);
    setToDate(t);
    setDescription('');
    setLeaveType('');
    setApprover('');
    setSubmitError(null);
  }

  function validate(): string | null {
    if (!leaveType.trim()) return 'Leave type is required.';
    if (!fromIso) return 'From date is required.';
    if (!toIso) return 'To date is required.';
    if (!approver.trim()) return 'Leave approver is required.';
    if (!description.trim()) return 'Description is required.';
    if (compareIsoDates(fromIso, toIso) < 0) {
      return 'To date must be on or after from date.';
    }
    return null;
  }

  async function onApplyLeave() {
    if (!employeeId || submitting) return;
    setSubmitError(null);
    const v = validate();
    if (v) {
      setSubmitError(v);
      return;
    }
    setSubmitting(true);
    try {
      await submitLeaveApplication({
        employee: employeeId,
        leave_type: leaveType.trim(),
        from_date: fromIso,
        to_date: toIso,
        description: description.trim(),
        leave_approver: approver.trim(),
      });
      Alert.alert('Submitted', 'Your leave application was created.', [
        {
          text: 'OK',
          onPress: () => {
            resetForm();
            router.back();
          },
        },
      ]);
    } catch (e) {
      setSubmitError(e instanceof Error ? e.message : 'Could not submit leave application.');
    } finally {
      setSubmitting(false);
    }
  }

  function onDateChange(event: DateTimePickerEvent, selected?: Date) {
    if (Platform.OS === 'android') {
      setPickerField(null);
      if (event.type === 'dismissed') {
        return;
      }
    }
    if (!selected) return;
    if (pickerField === 'from') {
      const day = startOfDay(selected);
      setFromDate(day);
      if (employeeId) {
        refreshLeaveDetails(employeeId, formatIsoDate(day));
      }
    } else if (pickerField === 'to') {
      setToDate(startOfDay(selected));
    }
  }

  return (
    <ThemedView style={styles.screen}>
      <ScreenHeader title="Leave" />
      {screenLoading ? (
        <View style={styles.centered}>
          <ActivityIndicator size="large" color={c.tint} />
          <ThemedText style={[styles.loadingText, { color: c.textMuted }]}>Loading form…</ThemedText>
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={[styles.body, { paddingBottom: insets.bottom + 28 }]}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}>
          {screenError ? (
            <View style={[styles.banner, { borderColor: c.error, backgroundColor: `${c.error}12` }]}>
              <ThemedText style={{ color: c.error, flex: 1 }}>{screenError}</ThemedText>
              <Pressable onPress={loadScreen} accessibilityRole="button">
                <ThemedText type="link" style={styles.retry}>
                  Retry
                </ThemedText>
              </Pressable>
            </View>
          ) : null}

          <ThemedText style={[styles.intro, { color: c.textMuted }]}>
            Apply for leave. Leave types come from HRMS leave details for the selected start date. Leave
            approver is the single user returned by HRMS get_leave_approver for your employee.
          </ThemedText>

          <ThemedText style={styles.fieldLabel}>Employee</ThemedText>
          <View style={[styles.readonly, { borderColor: c.border, backgroundColor: c.surface }]}>
            <ThemedText style={styles.readonlyText}>{employeeId ?? '—'}</ThemedText>
          </View>

          <ThemedText style={styles.fieldLabel}>Leave type</ThemedText>
          <Pressable
            onPress={() => employeeId && setLeaveTypeModal(true)}
            disabled={!employeeId}
            style={[
              styles.select,
              { borderColor: c.border, backgroundColor: c.surface, opacity: employeeId ? 1 : 0.5 },
            ]}>
            <ThemedText style={{ color: leaveTypeLabel ? c.text : c.textMuted }}>
              {leaveTypeLabel || 'Select leave type'}
            </ThemedText>
            <ThemedText style={{ color: c.textMuted }}>▾</ThemedText>
          </Pressable>

          <ThemedText style={styles.fieldLabel}>From date</ThemedText>
          <Pressable
            onPress={() => employeeId && setPickerField('from')}
            disabled={!employeeId}
            style={[
              styles.select,
              { borderColor: c.border, backgroundColor: c.surface, opacity: employeeId ? 1 : 0.5 },
            ]}>
            <ThemedText>{fromIso}</ThemedText>
          </Pressable>

          <ThemedText style={styles.fieldLabel}>To date</ThemedText>
          <Pressable
            onPress={() => employeeId && setPickerField('to')}
            disabled={!employeeId}
            style={[
              styles.select,
              { borderColor: c.border, backgroundColor: c.surface, opacity: employeeId ? 1 : 0.5 },
            ]}>
            <ThemedText>{toIso}</ThemedText>
          </Pressable>

          <ThemedText style={styles.fieldLabel}>Leave approver</ThemedText>
          <View style={[styles.readonly, { borderColor: c.border, backgroundColor: c.surface }]}>
            <ThemedText style={styles.readonlyText}>{approver.trim() || '—'}</ThemedText>
          </View>

          <ThemedText style={styles.fieldLabel}>Description</ThemedText>
          <TextInput
            value={description}
            onChangeText={setDescription}
            placeholder="Reason for leave"
            placeholderTextColor={c.textMuted}
            editable={!!employeeId}
            multiline
            style={[
              styles.inputMultiline,
              { borderColor: c.border, backgroundColor: c.surface, color: c.text },
            ]}
          />

          {submitError ? (
            <ThemedText style={[styles.submitErr, { color: c.error }]}>{submitError}</ThemedText>
          ) : null}

          <Pressable
            onPress={onApplyLeave}
            disabled={!employeeId || submitting}
            style={({ pressed }) => [
              styles.submit,
              { backgroundColor: c.tint, opacity: !employeeId || submitting ? 0.55 : pressed ? 0.9 : 1 },
            ]}
            accessibilityRole="button"
            accessibilityLabel="Apply leave">
            {submitting ? (
              <ActivityIndicator color="#F8FCFA" />
            ) : (
              <ThemedText style={styles.submitText} lightColor="#F8FCFA" darkColor="#F8FCFA">
                Apply Leave
              </ThemedText>
            )}
          </Pressable>
        </ScrollView>
      )}

      <Modal visible={leaveTypeModal} animationType="slide" transparent>
        <Pressable style={styles.modalBackdrop} onPress={() => setLeaveTypeModal(false)}>
          <Pressable style={[styles.modalSheet, { backgroundColor: c.surface }]} onPress={(e) => e.stopPropagation()}>
            <ThemedText type="defaultSemiBold" style={styles.modalTitle}>
              Leave type
            </ThemedText>
            <FlatList
              data={leaveTypes}
              keyExtractor={(item) => item.name}
              keyboardShouldPersistTaps="handled"
              renderItem={({ item }) => (
                <Pressable
                  style={styles.modalRow}
                  onPress={() => {
                    setLeaveType(item.name);
                    setLeaveTypeModal(false);
                  }}>
                  <ThemedText>{item.name}</ThemedText>
                </Pressable>
              )}
            />
            <Pressable style={styles.modalClose} onPress={() => setLeaveTypeModal(false)}>
              <ThemedText type="link">Cancel</ThemedText>
            </Pressable>
          </Pressable>
        </Pressable>
      </Modal>

      {pickerField !== null && Platform.OS === 'android' ? (
        <DateTimePicker
          value={pickerField === 'from' ? fromDate : toDate}
          mode="date"
          display="default"
          onChange={onDateChange}
        />
      ) : null}
      {pickerField !== null && Platform.OS === 'ios' ? (
        <Modal visible transparent animationType="fade">
          <View style={styles.dateModalWrap}>
            <Pressable style={styles.dateModalFlex} onPress={() => setPickerField(null)} />
            <View style={[styles.dateSheet, { backgroundColor: c.surface }]}>
              <DateTimePicker
                value={pickerField === 'from' ? fromDate : toDate}
                mode="date"
                display="spinner"
                onChange={onDateChange}
                themeVariant={colorScheme === 'dark' ? 'dark' : 'light'}
              />
              <Pressable
                style={[styles.dateDone, { borderTopColor: c.border }]}
                onPress={() => setPickerField(null)}>
                <ThemedText type="defaultSemiBold" style={{ color: c.tint }}>
                  Done
                </ThemedText>
              </Pressable>
            </View>
          </View>
        </Modal>
      ) : null}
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
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    paddingHorizontal: 24,
  },
  loadingText: {
    fontSize: 15,
  },
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderWidth: 1,
    borderRadius: 12,
    padding: 12,
    marginBottom: 16,
  },
  retry: {
    fontSize: 15,
  },
  intro: {
    fontSize: 14,
    lineHeight: 20,
    marginBottom: 18,
  },
  fieldLabel: {
    fontSize: 13,
    fontWeight: '600',
    marginBottom: 8,
    opacity: 0.92,
  },
  readonly: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 14,
    marginBottom: 16,
  },
  readonlyText: {
    fontSize: 16,
    opacity: 0.85,
  },
  select: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
    gap: 8,
  },
  inputMultiline: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 14,
    fontSize: 16,
    minHeight: 120,
    textAlignVertical: 'top',
    marginBottom: 12,
  },
  submitErr: {
    fontSize: 14,
    marginBottom: 12,
    lineHeight: 20,
  },
  submit: {
    borderRadius: 14,
    paddingVertical: 16,
    alignItems: 'center',
    marginTop: 8,
    minHeight: 52,
    justifyContent: 'center',
  },
  submitText: {
    fontSize: 17,
    fontWeight: '600',
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'flex-end',
  },
  modalSheet: {
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 28,
    maxHeight: '70%',
  },
  modalTitle: {
    marginBottom: 12,
    fontSize: 17,
  },
  modalRow: {
    paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: 'rgba(120,120,120,0.2)',
  },
  modalClose: {
    paddingVertical: 16,
    alignItems: 'center',
  },
  dateModalWrap: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(0,0,0,0.4)',
  },
  dateModalFlex: {
    flex: 1,
  },
  dateSheet: {
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    paddingBottom: 8,
  },
  dateDone: {
    paddingVertical: 14,
    alignItems: 'center',
    borderTopWidth: StyleSheet.hairlineWidth,
  },
});
