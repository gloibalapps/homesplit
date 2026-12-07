import React from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { type Expense, getCategoryInfo } from '../types';
import { theme } from '../theme';
import { formatRelativeDate } from '../utils/dateHelpers';
import { useApp } from '../context/AppContext';

interface Props {
  expense: Expense;
  onPress?: () => void;
}

export default function ExpenseListItem({ expense, onPress }: Props) {
  const { getMemberName } = useApp();
  const cat = getCategoryInfo(expense?.category ?? 'Other/Miscellaneous');

  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.container, pressed && { opacity: 0.8, transform: [{ scale: 0.98 }] }]}
      accessibilityRole="button"
      accessibilityLabel={`${expense?.description ?? ''}, ${expense?.amount ?? 0} dollars`}
    >
      <View style={[styles.iconCircle, { backgroundColor: cat?.color + '22' }]}>
        <MaterialCommunityIcons name={(cat?.icon ?? 'dots-horizontal-circle') as keyof typeof MaterialCommunityIcons.glyphMap} size={22} color={cat?.color ?? '#6B7280'} />
      </View>
      <View style={styles.info}>
        <Text style={styles.description} numberOfLines={1}>{expense?.description ?? ''}</Text>
        <Text style={styles.meta}>Paid by {getMemberName(expense?.paidBy ?? '')} · {formatRelativeDate(expense?.date ?? '')}</Text>
      </View>
      <Text style={styles.amount}>${(expense?.amount ?? 0).toFixed(2)}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row', alignItems: 'center', paddingVertical: 12, paddingHorizontal: 16,
    backgroundColor: theme.colors.card, borderRadius: 12, marginBottom: 8,
    borderWidth: 1, borderColor: theme.colors.cardBorder,
  },
  iconCircle: { width: 42, height: 42, borderRadius: 21, justifyContent: 'center', alignItems: 'center' },
  info: { flex: 1, marginLeft: 12 },
  description: { color: theme.colors.textPrimary, fontSize: 15, fontWeight: '600' },
  meta: { color: theme.colors.textSecondary, fontSize: 13, marginTop: 2 },
  amount: { color: theme.colors.textPrimary, fontSize: 16, fontWeight: '700' },
});
