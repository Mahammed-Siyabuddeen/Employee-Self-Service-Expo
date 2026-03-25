import { DarkTheme, DefaultTheme, type Theme } from '@react-navigation/native';
import { Platform } from 'react-native';

export const Colors = {
  light: {
    text: '#2A3531',
    textMuted: '#6B7A74',
    background: '#F2F8F5',
    surface: '#FFFFFF',
    border: 'rgba(88, 140, 118, 0.22)',
    tint: '#4F9178',
    link: '#7D6E9E',
    icon: '#6E8880',
    tabIconDefault: '#A8BDB6',
    tabIconSelected: '#4F9178',
    error: '#B07878',
    headerTint: '#D4EDE4',
    headerTintDark: '#2A3531',
  },
  dark: {
    text: '#E6F0EC',
    textMuted: '#9CA8A3',
    background: '#141A18',
    surface: '#1C2320',
    border: 'rgba(130, 180, 160, 0.24)',
    tint: '#6BC9A0',
    link: '#B8A8D8',
    icon: '#8FA59A',
    tabIconDefault: '#5A6860',
    tabIconSelected: '#8BD4B8',
    error: '#D4A0A0',
    headerTint: '#1E2E28',
    headerTintDark: '#E6F0EC',
  },
};

export const NavigationThemeLight: Theme = {
  ...DefaultTheme,
  colors: {
    ...DefaultTheme.colors,
    primary: Colors.light.tint,
    background: Colors.light.background,
    card: Colors.light.surface,
    text: Colors.light.text,
    border: Colors.light.border,
    notification: Colors.light.link,
  },
};

export const NavigationThemeDark: Theme = {
  ...DarkTheme,
  colors: {
    ...DarkTheme.colors,
    primary: Colors.dark.tint,
    background: Colors.dark.background,
    card: Colors.dark.surface,
    text: Colors.dark.text,
    border: Colors.dark.border,
    notification: Colors.dark.link,
  },
};

export const Fonts = Platform.select({
  ios: {
    sans: 'system-ui',
    serif: 'ui-serif',
    rounded: 'ui-rounded',
    mono: 'ui-monospace',
  },
  default: {
    sans: 'normal',
    serif: 'serif',
    rounded: 'normal',
    mono: 'monospace',
  },
  web: {
    sans: "system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif",
    serif: "Georgia, 'Times New Roman', serif",
    rounded: "'SF Pro Rounded', 'Hiragino Maru Gothic ProN', Meiryo, 'MS PGothic', sans-serif",
    mono: "SFMono-Regular, Menlo, Monaco, Consolas, 'Liberation Mono', 'Courier New', monospace",
  },
});
