import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Redirect } from 'expo-router';
import { useRouter } from 'expo-router';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import GradientButton from './components/GradientButton';
import { theme } from './theme';
import { useApp } from './context/AppContext';

export default function WelcomeScreen() {
  const { state, loading } = useApp();
  const router = useRouter();
  const insets = useSafeAreaInsets();

  if (loading) {
    return <View style={[styles.container, { paddingTop: insets?.top ?? 0 }]} />;
  }

  if (state?.onboardingComplete) {
    return <Redirect href="/tabs/home" />;
  }

  return (
    <View style={[styles.container, { paddingTop: (insets?.top ?? 0) + 40, paddingBottom: (insets?.bottom ?? 0) + 20 }]}>
      <View style={styles.content}>
        <View style={styles.iconWrap}>
          <LinearGradient
            colors={theme.colors.gradientPrimary}
            style={styles.iconGradient}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
          >
            <MaterialCommunityIcons name="home-group" size={56} color="#fff" />
          </LinearGradient>
        </View>
        <Text style={styles.title}>HouseFlow</Text>
        <Text style={styles.tagline}>Split expenses. Stay fair.</Text>
      </View>
      <View style={styles.bottom}>
        <GradientButton title="Get Started" onPress={() => router.push('/onboarding/name')} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.colors.background, paddingHorizontal: 20 },
  content: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  iconWrap: { marginBottom: 24 },
  iconGradient: { width: 100, height: 100, borderRadius: 28, justifyContent: 'center', alignItems: 'center' },
  title: { color: theme.colors.textPrimary, fontSize: 36, fontWeight: '800', marginBottom: 8 },
  tagline: { color: theme.colors.textSecondary, fontSize: 16 },
  bottom: { paddingBottom: 20 },
});
