import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Colors } from '@/constants/theme';
import { useAuth } from '@/contexts/auth-context';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';

export default function LoginScreen() {
  const colorScheme = useColorScheme() ?? 'light';
  const c = Colors[colorScheme];
  const { login } = useAuth();
  const router = useRouter();
  const [baseUrl, setBaseUrl] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function onSubmit() {
    setError(null);
    if (!baseUrl.trim() || !email.trim() || !password) {
      setError('Enter site URL, email, and password.');
      return;
    }
    setSubmitting(true);
    try {
      await login(baseUrl.trim(), email.trim(), password);
      router.replace('/(tabs)');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Something went wrong');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <ThemedView style={styles.screen}>
      <KeyboardAvoidingView behavior="padding" style={styles.flex}>
        <ScrollView
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={styles.scroll}
          showsVerticalScrollIndicator={false}>
          <View style={[styles.accentBar, { backgroundColor: c.link }]} />
          <ThemedText type="title" style={styles.title}>
            Sign in
          </ThemedText>
          <ThemedText style={[styles.hint, { color: c.textMuted }]}>
            ERPNext site URL, email, and password. Your site URL is stored as the API base.
          </ThemedText>

          <ThemedText style={styles.label}>Site URL</ThemedText>
          <TextInput
            value={baseUrl}
            onChangeText={setBaseUrl}
            placeholder="https://your-site.com"
            placeholderTextColor={c.textMuted}
            autoCapitalize="none"
            autoCorrect={false}
            keyboardType="url"
            editable={!submitting}
            style={[
              styles.input,
              {
                borderColor: c.border,
                backgroundColor: c.surface,
                color: c.text,
              },
            ]}
          />

          <ThemedText style={styles.label}>Email</ThemedText>
          <TextInput
            value={email}
            onChangeText={setEmail}
            placeholder="you@company.com"
            placeholderTextColor={c.textMuted}
            autoCapitalize="none"
            autoCorrect={false}
            keyboardType="email-address"
            textContentType="username"
            editable={!submitting}
            style={[
              styles.input,
              {
                borderColor: c.border,
                backgroundColor: c.surface,
                color: c.text,
              },
            ]}
          />

          <ThemedText style={styles.label}>Password</ThemedText>
          <TextInput
            value={password}
            onChangeText={setPassword}
            placeholder="Password"
            placeholderTextColor={c.textMuted}
            secureTextEntry
            textContentType="password"
            editable={!submitting}
            style={[
              styles.input,
              {
                borderColor: c.border,
                backgroundColor: c.surface,
                color: c.text,
              },
            ]}
          />

          {error ? (
            <ThemedText style={styles.error} lightColor={c.error} darkColor={c.error}>
              {error}
            </ThemedText>
          ) : null}

          <Pressable
            onPress={onSubmit}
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
                Continue
              </ThemedText>
            )}
          </Pressable>
        </ScrollView>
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
  scroll: {
    flexGrow: 1,
    paddingHorizontal: 28,
    paddingTop: 64,
    paddingBottom: 48,
    maxWidth: 420,
    width: '100%',
    alignSelf: 'center',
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
    marginBottom: 32,
    lineHeight: 22,
    fontSize: 15,
  },
  label: {
    fontSize: 13,
    fontWeight: '600',
    letterSpacing: 0.2,
    marginBottom: 8,
    opacity: 0.92,
  },
  input: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 16,
    marginBottom: 20,
  },
  error: {
    marginBottom: 16,
    fontSize: 15,
  },
  button: {
    borderRadius: 14,
    paddingVertical: 16,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 52,
    marginTop: 4,
  },
  buttonText: {
    fontSize: 17,
    fontWeight: '600',
    letterSpacing: 0.2,
  },
});
