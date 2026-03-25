import { useAuth } from '@/contexts/auth-context';
import { Redirect } from 'expo-router';

export default function Index() {
  const { session, isReady } = useAuth();
  if (!isReady) {
    return null;
  }
  if (!session) {
    return <Redirect href="/login" />;
  }
  return <Redirect href="/(tabs)" />;
}
