import { Platform } from 'react-native';

export const theme = {
  colors: {
    background: '#0A0A0A',
    card: '#111111',
    cardBorder: 'rgba(255,255,255,0.06)',
    elevated: '#1A1A1A',
    primary: '#7C3AED',
    accent: '#EC4899',
    positive: '#10B981',
    negative: '#F43F5E',
    textPrimary: '#F5F5F5',
    textSecondary: '#A1A1AA',
    textMuted: '#6B7280',
    inputBg: '#1A1A1A',
    inputBorder: '#333333',
    tabBarBg: '#111111',
    gradientPrimary: ['#7C3AED', '#EC4899'] as const,
  },
  fonts: {
    heading: Platform.select({ ios: 'System', android: 'Roboto', default: 'Arial, sans-serif' }) as string,
    body: Platform.select({ ios: 'System', android: 'Roboto', default: 'Arial, sans-serif' }) as string,
  },
  spacing: {
    xs: 4,
    sm: 8,
    md: 16,
    lg: 24,
    xl: 32,
    xxl: 48,
  },
  borderRadius: {
    sm: 8,
    md: 12,
    lg: 16,
    xl: 24,
    full: 9999,
  },
};

export const MEMBER_COLORS = ['#7C3AED', '#EC4899', '#10B981', '#3B82F6', '#F59E0B', '#06B6D4', '#8B5CF6', '#F43F5E'];
