import { Colors } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { Pressable, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { IconSymbol, type IconSymbolName } from '@/components/ui/icon-symbol';

type Props = {
  title: string;
  subtitle: string;
  icon: IconSymbolName;
  onPress: () => void;
};

export function FeatureMenuRow({ title, subtitle, icon, onPress }: Props) {
  const colorScheme = useColorScheme() ?? 'light';
  const c = Colors[colorScheme];

  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.row,
        {
          backgroundColor: c.surface,
          borderColor: c.border,
          opacity: pressed ? 0.92 : 1,
        },
      ]}
      accessibilityRole="button"
      accessibilityLabel={title}>
      <View style={[styles.iconCircle, { backgroundColor: `${c.tint}18` }]}>
        <IconSymbol name={icon} size={22} color={c.tint} />
      </View>
      <View style={styles.textBlock}>
        <ThemedText type="defaultSemiBold" style={styles.rowTitle}>
          {title}
        </ThemedText>
        <ThemedText style={[styles.rowSubtitle, { color: c.textMuted }]}>{subtitle}</ThemedText>
      </View>
      <IconSymbol name="chevron.right" size={18} color={c.tabIconDefault} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 14,
    borderWidth: 1,
    paddingVertical: 14,
    paddingHorizontal: 14,
    marginBottom: 10,
    gap: 14,
  },
  iconCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  textBlock: {
    flex: 1,
    gap: 4,
  },
  rowTitle: {
    fontSize: 16,
  },
  rowSubtitle: {
    fontSize: 13,
    lineHeight: 18,
  },
});
