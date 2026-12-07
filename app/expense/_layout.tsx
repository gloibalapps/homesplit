import { Stack } from 'expo-router';
import { theme } from '../theme';

export default function ExpenseLayout() {
  return (
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: theme.colors.background } }}>
      <Stack.Screen name="[id]/index" />
    </Stack>
  );
}
