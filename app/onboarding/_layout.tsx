import { Stack } from 'expo-router';
import { theme } from '../theme';

export default function OnboardingLayout() {
  return (
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: theme.colors.background }, animation: 'slide_from_right' }}>
      <Stack.Screen name="name" />
      <Stack.Screen name="household" />
    </Stack>
  );
}
