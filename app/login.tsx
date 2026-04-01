import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Colors } from '@/constants/theme';
import { useAuth } from '@/contexts/auth-context';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { useRouter } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Pressable,
  StyleSheet,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export default function LoginScreen() {
  const insets = useSafeAreaInsets();
  const colorScheme = useColorScheme() ?? 'light';
  const c = Colors[colorScheme];
  const { loginWithQrPayload } = useAuth();
  const router = useRouter();
  const [mode, setMode] = useState<'form' | 'scan'>('form');
  const [pasteJson, setPasteJson] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [permission, requestPermission] = useCameraPermissions();
  const scannedRef = useRef(false);

  const finishQr = useCallback(
    async (raw: string) => {
      setError(null);
      setSubmitting(true);
      try {
        await loginWithQrPayload(raw);
        router.replace('/(tabs)');
      } catch (e) {
        setError(e instanceof Error ? e.message : 'Something went wrong');
        scannedRef.current = false;
      } finally {
        setSubmitting(false);
      }
    },
    [loginWithQrPayload, router]
  );

  async function onPasteSubmit() {
    setError(null);
    if (!pasteJson.trim()) {
      setError('Paste the QR JSON payload.');
      return;
    }
    await finishQr(pasteJson.trim());
  }

  const onBarcodeScanned = useCallback(
    ({ data }: { data: string }) => {
      if (scannedRef.current || submitting) return;
      scannedRef.current = true;
      void finishQr(data);
    },
    [finishQr, submitting]
  );

  async function openScanner() {
    setError(null);
    if (!permission?.granted) {
      const r = await requestPermission();
      if (!r.granted) {
        setError('Camera permission is required to scan a QR code.');
        return;
      }
    }
    scannedRef.current = false;
    setMode('scan');
  }

  if (mode === 'scan') {
    return (
      <ThemedView style={styles.scanRoot}>
        <CameraView
          style={StyleSheet.absoluteFill}
          facing="back"
          barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
          onBarcodeScanned={onBarcodeScanned}
        />
        <View style={[styles.scanOverlay, { paddingTop: 48 }]}>
          <Pressable
            onPress={() => {
              scannedRef.current = false;
              setMode('form');
            }}
            style={({ pressed }) => [
              styles.scanBack,
              { backgroundColor: c.surface, opacity: pressed ? 0.85 : 1 },
            ]}>
            <ThemedText type="defaultSemiBold" style={{ color: c.text }}>
              Back
            </ThemedText>
          </Pressable>
          {submitting ? (
            <View style={[styles.scanBusy, { backgroundColor: `${c.surface}E6` }]}>
              <ActivityIndicator color={c.tint} size="large" />
              <ThemedText style={[styles.scanBusyText, { color: c.text }]}>Signing in…</ThemedText>
            </View>
          ) : null}
          {error ? (
            <View style={[styles.scanErrorWrap, { backgroundColor: c.error + '22' }]}>
              <ThemedText style={{ color: c.error }}>{error}</ThemedText>
            </View>
          ) : null}
        </View>
      </ThemedView>
    );
  }

  return (
    <ThemedView style={styles.screen}>
      <KeyboardAvoidingView behavior="padding" style={styles.flex}>
        <View style={styles.formRoot}>
          <View style={[styles.headerBlock, { paddingTop: insets.top + 24 }]}>
            <View style={[styles.accentBar, { backgroundColor: c.link }]} />
            <ThemedText type="title" style={styles.title}>
              Sign in
            </ThemedText>
            <ThemedText style={[styles.hint, { color: c.textMuted }]}>
              Scan the QR code from your ERPNext site with API credentials, or paste the same JSON.
            </ThemedText>
          </View>
          <View style={styles.buttonCenter}>
            <Pressable
              onPress={openScanner}
              disabled={submitting}
              style={({ pressed }) => [
                styles.button,
                {
                  backgroundColor: c.tint,
                  opacity: submitting ? 0.65 : pressed ? 0.88 : 1,
                },
              ]}>
              {submitting ? (
                <ActivityIndicator color="#F8FCFA" />
              ) : (
                <ThemedText style={styles.buttonText} lightColor="#F8FCFA" darkColor="#F8FCFA">
                  Scan QR code
                </ThemedText>
              )}
            </Pressable>
          </View>
          <View style={[styles.errorFooter, { paddingBottom: insets.bottom + 24 }]}>
            {error ? (
              <ThemedText style={styles.error} lightColor={c.error} darkColor={c.error}>
                {error}
              </ThemedText>
            ) : null}
          </View>
        </View>
      </KeyboardAvoidingView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  flex: {
    flex: 1,
  },
  formRoot: {
    flex: 1,
  },
  headerBlock: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    paddingHorizontal: 28,
    zIndex: 1,
  },
  buttonCenter: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: 28,
    maxWidth: 420,
    width: '100%',
    alignSelf: 'center',
  },
  errorFooter: {
    position: 'absolute',
    left: 28,
    right: 28,
    bottom: 0,
  },
  accentBar: {
    width: 36,
    height: 3,
    borderRadius: 2,
    marginBottom: 20,
    opacity: 0.85,
  },
  title: {
    marginBottom: 10,
  },
  hint: {
    marginBottom: 0,
    lineHeight: 22,
    fontSize: 15,
  },
  error: {
    fontSize: 15,
    textAlign: 'center',
  },
  button: {
    borderRadius: 14,
    paddingVertical: 16,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 52,
  },
  buttonText: {
    fontSize: 17,
    fontWeight: '600',
    letterSpacing: 0.2,
  },
  buttonSecondary: {
    borderRadius: 14,
    paddingVertical: 16,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 52,
    borderWidth: 1,
  },
  pasteHint: {
    marginTop: 28,
    marginBottom: 8,
    fontSize: 14,
    lineHeight: 20,
  },
  pasteInput: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 14,
    minHeight: 100,
    textAlignVertical: 'top',
    marginBottom: 12,
  },
  scanRoot: {
    flex: 1,
  },
  scanOverlay: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'flex-start',
    paddingHorizontal: 16,
  },
  scanBack: {
    alignSelf: 'flex-start',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 12,
  },
  scanBusy: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  scanBusyText: {
    marginTop: 12,
    fontSize: 16,
  },
  scanErrorWrap: {
    position: 'absolute',
    bottom: 48,
    left: 16,
    right: 16,
    padding: 14,
    borderRadius: 12,
  },
});
