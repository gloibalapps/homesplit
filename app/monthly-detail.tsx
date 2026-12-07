import React, { useMemo } from 'react';
import { View, Text, StyleSheet, ScrollView, Pressable } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { theme, MEMBER_COLORS } from './theme';
import { useApp } from './context/AppContext';
import { getCategoryInfo, type MonthlyArchive } from './types';
import Avatar from './components/Avatar';

export default function MonthlyDetailScreen() {
  const { state, getMonthlyArchives } = useApp();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { id = '' } = useLocalSearchParams<{ id: string }>();

  const archive: MonthlyArchive | undefined = useMemo(() => {
    return getMonthlyArchives().find(a => a.id === id);
  }, [id, getMonthlyArchives]);

  if (!archive) {
    return (
      <View style={[styles.container, { paddingTop: (insets?.top ?? 0) + 12 }]}>
        <View style={styles.header}>
          <Pressable onPress={() => router.back()} style={styles.backBtn} accessibilityLabel="Go back">
            <MaterialCommunityIcons name="arrow-left" size={24} color={theme.colors.textPrimary} />
          </Pressable>
          <Text style={styles.headerTitle}>Not Found</Text>
          <View style={{ width: 44 }} />
        </View>
        <View style={styles.emptyState}>
          <MaterialCommunityIcons name="archive-off-outline" size={48} color={theme.colors.textMuted} />
          <Text style={styles.emptyText}>Archive not found</Text>
        </View>
      </View>
    );
  }

  const topPayer = [...(archive.memberBreakdown ?? [])].sort((a, b) => b.totalPaid - a.totalPaid)[0];

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={{ paddingTop: (insets?.top ?? 0) + 12, paddingBottom: 40 }}
    >
      {/* Header */}
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} style={styles.backBtn} accessibilityLabel="Go back">
          <MaterialCommunityIcons name="arrow-left" size={24} color={theme.colors.textPrimary} />
        </Pressable>
        <Text style={styles.headerTitle}>{archive.monthLabel}</Text>
        <View style={{ width: 44 }} />
      </View>

      {/* Read-only badge */}
      <View style={styles.readOnlyBadge}>
        <MaterialCommunityIcons name="lock" size={14} color={theme.colors.textMuted} />
        <Text style={styles.readOnlyText}>Read-only archive</Text>
      </View>

      {/* Summary Card */}
      <View style={styles.summaryCard}>
        <Text style={styles.summaryLabel}>Total Spent</Text>
        <Text style={styles.summaryAmount}>${(archive.totalSpent ?? 0).toFixed(2)}</Text>
        <View style={styles.summaryRow}>
          <View style={styles.summaryChip}>
            <MaterialCommunityIcons name="receipt" size={16} color={theme.colors.primary} />
            <Text style={styles.summaryChipText}>{archive.expenses?.length ?? 0} expenses</Text>
          </View>
          <View style={styles.summaryChip}>
            <MaterialCommunityIcons name="handshake" size={16} color={theme.colors.positive} />
            <Text style={styles.summaryChipText}>{archive.settlements?.length ?? 0} settlements</Text>
          </View>
        </View>
        {topPayer && (
          <View style={styles.topPayer}>
            <MaterialCommunityIcons name="trophy" size={16} color="#F59E0B" />
            <Text style={styles.topPayerText}>{topPayer.name} paid the most: ${topPayer.totalPaid.toFixed(2)}</Text>
          </View>
        )}
      </View>

      {/* Per-person breakdown */}
      <Text style={styles.sectionTitle}>Per-Person Breakdown</Text>
      <View style={styles.card}>
        {(archive.memberBreakdown ?? []).map((mb, idx) => {
          const memberIdx = (archive.members ?? []).findIndex(m => m.id === mb.memberId);
          return (
            <View key={mb.memberId} style={[styles.breakdownRow, idx < (archive.memberBreakdown?.length ?? 0) - 1 && styles.rowBorder]}>
              <Avatar name={mb.name} size={36} index={memberIdx >= 0 ? memberIdx : idx} />
              <View style={{ flex: 1 }}>
                <Text style={styles.breakdownName}>{mb.name}</Text>
                <Text style={styles.breakdownSub}>Paid ${mb.totalPaid.toFixed(2)} · Owed ${mb.totalOwed.toFixed(2)}</Text>
              </View>
              <Text style={[
                styles.breakdownNet,
                { color: mb.totalPaid >= mb.totalOwed ? theme.colors.positive : theme.colors.negative },
              ]}>
                {mb.totalPaid >= mb.totalOwed ? '+' : '-'}${Math.abs(mb.totalPaid - mb.totalOwed).toFixed(2)}
              </Text>
            </View>
          );
        })}
      </View>

      {/* Expenses list */}
      <Text style={styles.sectionTitle}>Expenses</Text>
      <View style={styles.card}>
        {(archive.expenses ?? []).length === 0 ? (
          <Text style={styles.emptyInCard}>No expenses recorded</Text>
        ) : (
          (archive.expenses ?? []).map((exp, idx) => {
            const cfg = getCategoryInfo(exp.category);
            const payerName = (archive.members ?? []).find(m => m.id === exp.paidBy)?.name ?? 'Unknown';
            return (
              <View key={exp.id} style={[styles.expenseRow, idx < (archive.expenses?.length ?? 0) - 1 && styles.rowBorder]}>
                <View style={[styles.catIcon, { backgroundColor: (cfg?.color ?? '#6B7280') + '1A' }]}>
                  <MaterialCommunityIcons
                    name={(cfg?.icon ?? 'dots-horizontal-circle') as keyof typeof MaterialCommunityIcons.glyphMap}
                    size={20}
                    color={cfg?.color ?? '#6B7280'}
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.expenseTitle}>{exp.description}</Text>
                  <Text style={styles.expenseSub}>Paid by {payerName} · Split {exp.splitAmong?.length ?? 0} ways</Text>
                </View>
                <Text style={styles.expenseAmount}>${(exp.amount ?? 0).toFixed(2)}</Text>
              </View>
            );
          })
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.colors.background, paddingHorizontal: 20 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 },
  backBtn: { padding: 8, minWidth: 44, minHeight: 44, justifyContent: 'center' },
  headerTitle: { color: theme.colors.textPrimary, fontSize: 22, fontWeight: '800' },
  readOnlyBadge: {
    flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'center',
    backgroundColor: theme.colors.elevated, paddingHorizontal: 12, paddingVertical: 6, borderRadius: 20,
    marginBottom: 16, borderWidth: 1, borderColor: theme.colors.cardBorder,
  },
  readOnlyText: { color: theme.colors.textMuted, fontSize: 12, fontWeight: '600' },
  summaryCard: {
    backgroundColor: theme.colors.card, borderRadius: 20, padding: 24, alignItems: 'center',
    borderWidth: 1, borderColor: theme.colors.primary + '33',
  },
  summaryLabel: { color: theme.colors.textSecondary, fontSize: 14 },
  summaryAmount: { color: theme.colors.textPrimary, fontSize: 36, fontWeight: '800', marginTop: 4 },
  summaryRow: { flexDirection: 'row', gap: 12, marginTop: 14 },
  summaryChip: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    backgroundColor: theme.colors.elevated, paddingHorizontal: 12, paddingVertical: 6, borderRadius: 12,
  },
  summaryChipText: { color: theme.colors.textSecondary, fontSize: 13, fontWeight: '500' },
  topPayer: {
    flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 14,
    backgroundColor: '#F59E0B' + '1A', paddingHorizontal: 14, paddingVertical: 8, borderRadius: 12,
  },
  topPayerText: { color: '#F59E0B', fontSize: 13, fontWeight: '600' },
  sectionTitle: {
    color: theme.colors.textSecondary, fontSize: 13, fontWeight: '600',
    textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 10, marginTop: 24,
  },
  card: {
    backgroundColor: theme.colors.card, borderRadius: 16, padding: 4, overflow: 'hidden',
    borderWidth: 1, borderColor: theme.colors.cardBorder,
  },
  breakdownRow: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14 },
  rowBorder: { borderBottomWidth: 1, borderBottomColor: theme.colors.cardBorder },
  breakdownName: { color: theme.colors.textPrimary, fontSize: 16, fontWeight: '600' },
  breakdownSub: { color: theme.colors.textSecondary, fontSize: 13, marginTop: 2 },
  breakdownNet: { fontSize: 16, fontWeight: '700' },
  expenseRow: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14 },
  catIcon: { width: 40, height: 40, borderRadius: 12, justifyContent: 'center', alignItems: 'center' },
  expenseTitle: { color: theme.colors.textPrimary, fontSize: 15, fontWeight: '600' },
  expenseSub: { color: theme.colors.textSecondary, fontSize: 13, marginTop: 2 },
  expenseAmount: { color: theme.colors.textPrimary, fontSize: 16, fontWeight: '700' },
  emptyInCard: { color: theme.colors.textMuted, fontSize: 14, padding: 20, textAlign: 'center' },
  emptyState: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingTop: 80 },
  emptyText: { color: theme.colors.textMuted, fontSize: 16, marginTop: 12 },
});
