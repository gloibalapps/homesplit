import React from 'react';
import { View, Text, StyleSheet, Pressable, Alert, ScrollView } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { theme } from '../../theme';
import { useApp } from '../../context/AppContext';
import { getCategoryInfo } from '../../types';
import { formatDate } from '../../utils/dateHelpers';
import Avatar from '../../components/Avatar';

export default function ExpenseDetailScreen() {
  const { id = '' } = useLocalSearchParams<{ id: string }>();
  const { state, deleteExpense, getMemberName } = useApp();
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const expense = (state?.expenses ?? []).find(e => e?.id === id);

  if (!expense) {
    return (
      <View style={[styles.container, { paddingTop: (insets?.top ?? 0) + 12 }]}>
        <Pressable onPress={() => router.back()} style={styles.backBtn} accessibilityLabel="Go back">
          <MaterialCommunityIcons name="arrow-left" size={24} color={theme.colors.textPrimary} />
        </Pressable>
        <View style={styles.emptyState}>
          <Text style={styles.emptyText}>Expense not found</Text>
        </View>
      </View>
    );
  }

  const cat = getCategoryInfo(expense?.category ?? 'Other/Miscellaneous');
  const splitCount = expense?.splitAmong?.length ?? 1;
  const perPerson = (expense?.amount ?? 0) / splitCount;
  const payerName = getMemberName(expense?.paidBy ?? '');
  const payerIdx = (state?.members ?? []).findIndex(m => m?.id === expense?.paidBy);

  const handleDelete = () => {
    Alert.alert('Delete Expense', `Delete "${expense?.description ?? ''}"?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete', style: 'destructive',
        onPress: () => { deleteExpense(id); router.back(); },
      },
    ]);
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ paddingTop: (insets?.top ?? 0) + 12, paddingBottom: 40 }}>
      {/* Header */}
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} style={styles.backBtn} accessibilityLabel="Go back">
          <MaterialCommunityIcons name="arrow-left" size={24} color={theme.colors.textPrimary} />
        </Pressable>
        <Pressable onPress={handleDelete} accessibilityLabel="Delete expense">
          <Text style={styles.deleteText}>Delete</Text>
        </Pressable>
      </View>

      {/* Category icon */}
      <View style={styles.catCenter}>
        <View style={[styles.catCircle, { backgroundColor: (cat?.color ?? '#6B7280') + '22' }]}>
          <MaterialCommunityIcons
            name={(cat?.icon ?? 'dots-horizontal-circle') as keyof typeof MaterialCommunityIcons.glyphMap}
            size={36}
            color={cat?.color ?? '#6B7280'}
          />
        </View>
      </View>

      <Text style={styles.description}>{expense?.description ?? ''}</Text>
      <Text style={styles.amount}>${(expense?.amount ?? 0).toFixed(2)}</Text>
      <Text style={styles.date}>{formatDate(expense?.date ?? '')}</Text>
      <Text style={styles.categoryLabel}>{expense?.category ?? ''}</Text>

      {/* Paid by */}
      <View style={styles.card}>
        <Text style={styles.cardLabel}>Paid by</Text>
        <View style={styles.payerRow}>
          <Avatar name={payerName} size={32} index={payerIdx >= 0 ? payerIdx : 0} />
          <Text style={styles.payerName}>{payerName}</Text>
        </View>
      </View>

      {/* Split */}
      <View style={styles.card}>
        <Text style={styles.cardLabel}>Split between ({splitCount} people)</Text>
        {(expense?.splitAmong ?? []).map(mId => {
          const name = getMemberName(mId);
          const idx = (state?.members ?? []).findIndex(m => m?.id === mId);
          return (
            <View key={mId} style={styles.splitRow}>
              <Avatar name={name} size={28} index={idx >= 0 ? idx : 0} />
              <Text style={styles.splitName}>{name}</Text>
              <Text style={styles.splitAmount}>${perPerson.toFixed(2)}</Text>
            </View>
          );
        })}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.colors.background, paddingHorizontal: 20 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
  backBtn: { padding: 8, minWidth: 44, minHeight: 44, justifyContent: 'center' },
  deleteText: { color: theme.colors.negative, fontSize: 16, fontWeight: '600' },
  catCenter: { alignItems: 'center', marginBottom: 16 },
  catCircle: { width: 72, height: 72, borderRadius: 36, justifyContent: 'center', alignItems: 'center' },
  description: { color: theme.colors.textPrimary, fontSize: 24, fontWeight: '700', textAlign: 'center' },
  amount: { color: theme.colors.textPrimary, fontSize: 36, fontWeight: '800', textAlign: 'center', marginTop: 8 },
  date: { color: theme.colors.textSecondary, fontSize: 14, textAlign: 'center', marginTop: 8 },
  categoryLabel: { color: theme.colors.textMuted, fontSize: 13, textAlign: 'center', marginTop: 4, marginBottom: 24 },
  card: {
    backgroundColor: theme.colors.card, borderRadius: 16, padding: 16, marginBottom: 16,
    borderWidth: 1, borderColor: theme.colors.cardBorder,
  },
  cardLabel: { color: theme.colors.textSecondary, fontSize: 13, fontWeight: '600', marginBottom: 12 },
  payerRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  payerName: { color: theme.colors.textPrimary, fontSize: 16, fontWeight: '600' },
  splitRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 8 },
  splitName: { color: theme.colors.textPrimary, fontSize: 15, flex: 1 },
  splitAmount: { color: theme.colors.textSecondary, fontSize: 15, fontWeight: '600' },
  emptyState: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  emptyText: { color: theme.colors.textMuted, fontSize: 16 },
});
