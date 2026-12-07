import React from 'react';
import { View, Text, StyleSheet, ScrollView, Pressable } from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { theme } from '../theme';
import { useApp } from '../context/AppContext';
import { getMonthLabel } from '../types';
import Avatar from '../components/Avatar';
import ExpenseListItem from '../components/ExpenseListItem';

export default function HomeScreen() {
  const { state, getBalances, getMemberName, shouldPromptNewMonth, dismissNewMonthPrompt, closeMonth } = useApp();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const balances = getBalances();

  const totalOwed = Object.values(balances ?? {}).reduce((sum, v) => sum + Math.max(0, v ?? 0), 0);
  const totalOwe = Object.values(balances ?? {}).reduce((sum, v) => sum + Math.max(0, -(v ?? 0)), 0);

  const recentExpenses = (state?.expenses ?? []).slice(0, 5);
  const currentUserName = getMemberName(state?.currentUserId ?? '');
  const memberIndex = (state?.members ?? []).findIndex(m => m?.id === state?.currentUserId);

  const otherMembers = (state?.members ?? []).filter(m => m?.id !== state?.currentUserId);
  const activeMonthLabel = getMonthLabel(state.activeMonthKey ?? '');
  const oldMonthLabel = state.activeMonthKey ? getMonthLabel(state.activeMonthKey) : '';

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ paddingBottom: 30, paddingTop: (insets?.top ?? 0) + 12 }}>
      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.appTitle}>HouseFlow</Text>
          <Text style={styles.monthTag}>{activeMonthLabel}</Text>
        </View>
        <Pressable onPress={() => router.push('/settings')} style={styles.headerRight} accessibilityLabel="Settings">
          <Avatar name={currentUserName} size={36} index={memberIndex >= 0 ? memberIndex : 0} />
        </Pressable>
      </View>

      {/* New month banner */}
      {shouldPromptNewMonth && (
        <View style={styles.newMonthBanner}>
          <View style={styles.bannerContent}>
            <MaterialCommunityIcons name="calendar-star" size={22} color="#F59E0B" />
            <View style={{ flex: 1 }}>
              <Text style={styles.bannerTitle}>It's a new month!</Text>
              <Text style={styles.bannerSub}>Ready to close {oldMonthLabel}?</Text>
            </View>
          </View>
          <View style={styles.bannerActions}>
            <Pressable onPress={dismissNewMonthPrompt} style={styles.bannerDismiss}>
              <Text style={styles.bannerDismissText}>Later</Text>
            </Pressable>
            <Pressable onPress={() => router.push('/settings')} style={styles.bannerAction}>
              <LinearGradient colors={theme.colors.gradientPrimary} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.bannerActionGradient}>
                <Text style={styles.bannerActionText}>Close Month</Text>
              </LinearGradient>
            </Pressable>
          </View>
        </View>
      )}

      <Text style={styles.greeting}>Hello, {currentUserName} 👋</Text>

      {/* Balance summary */}
      <View style={styles.balanceRow}>
        <View style={[styles.balanceCard, { borderColor: theme.colors.negative + '33' }]}>
          <MaterialCommunityIcons name="arrow-top-right" size={20} color={theme.colors.negative} />
          <Text style={styles.balanceLabel}>You Owe</Text>
          <Text style={[styles.balanceAmount, { color: theme.colors.negative }]}>${totalOwe.toFixed(2)}</Text>
        </View>
        <View style={[styles.balanceCard, { borderColor: theme.colors.positive + '33' }]}>
          <MaterialCommunityIcons name="arrow-bottom-left" size={20} color={theme.colors.positive} />
          <Text style={styles.balanceLabel}>You're Owed</Text>
          <Text style={[styles.balanceAmount, { color: theme.colors.positive }]}>${totalOwed.toFixed(2)}</Text>
        </View>
      </View>

      {/* Member balance chips */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chipsScroll} contentContainerStyle={{ paddingHorizontal: 20, gap: 10 }}>
        {otherMembers.map((member, idx) => {
          const bal = balances[member?.id ?? ''] ?? 0;
          const isPositive = bal >= 0;
          return (
            <Pressable key={member?.id ?? idx} style={styles.memberChip} onPress={() => router.push('/tabs/balances')}>
              <Avatar name={member?.name ?? ''} size={28} index={(state?.members ?? []).indexOf(member)} />
              <Text style={[styles.chipBalance, { color: isPositive ? theme.colors.positive : theme.colors.negative }]}>
                {isPositive ? '+' : ''}{bal >= 0 ? '' : '-'}${Math.abs(bal).toFixed(0)}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>

      {/* Add Expense button */}
      <Pressable
        onPress={() => router.push('/add-expense')}
        style={({ pressed }) => [styles.addExpenseBtn, pressed && { transform: [{ scale: 0.97 }] }]}
        accessibilityLabel="Add Expense"
      >
        <LinearGradient colors={theme.colors.gradientPrimary} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.addExpenseGradient}>
          <MaterialCommunityIcons name="plus" size={22} color="#fff" />
          <Text style={styles.addExpenseText}>Add Expense</Text>
        </LinearGradient>
      </Pressable>

      {/* Recent activity */}
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>Recent Activity</Text>
        <Pressable onPress={() => router.push('/tabs/expenses')} accessibilityLabel="See all expenses">
          <Text style={styles.seeAll}>See All</Text>
        </Pressable>
      </View>

      {(recentExpenses?.length ?? 0) > 0 ? (
        recentExpenses.map(exp => (
          <ExpenseListItem
            key={exp?.id ?? Math.random().toString()}
            expense={exp}
            onPress={() => router.push(`/expense/${exp?.id ?? ''}`)}
          />
        ))
      ) : (
        <View style={styles.emptyState}>
          <MaterialCommunityIcons name="receipt" size={40} color={theme.colors.textMuted} />
          <Text style={styles.emptyText}>No expenses yet</Text>
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.colors.background },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 20, marginBottom: 4 },
  appTitle: { color: theme.colors.textPrimary, fontSize: 22, fontWeight: '800' },
  monthTag: { color: theme.colors.primary, fontSize: 13, fontWeight: '600', marginTop: 2 },
  headerRight: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  // New month banner
  newMonthBanner: {
    marginHorizontal: 20, marginBottom: 12, marginTop: 4,
    backgroundColor: '#F59E0B' + '15', borderRadius: 16, padding: 16,
    borderWidth: 1, borderColor: '#F59E0B' + '33',
  },
  bannerContent: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 12 },
  bannerTitle: { color: '#F59E0B', fontSize: 16, fontWeight: '700' },
  bannerSub: { color: theme.colors.textSecondary, fontSize: 14, marginTop: 2 },
  bannerActions: { flexDirection: 'row', gap: 10 },
  bannerDismiss: { flex: 1, padding: 10, borderRadius: 10, alignItems: 'center', backgroundColor: theme.colors.elevated },
  bannerDismissText: { color: theme.colors.textSecondary, fontSize: 14, fontWeight: '600' },
  bannerAction: { flex: 1, borderRadius: 10, overflow: 'hidden' },
  bannerActionGradient: { padding: 10, borderRadius: 10, alignItems: 'center' },
  bannerActionText: { color: '#fff', fontSize: 14, fontWeight: '700' },
  greeting: { color: theme.colors.textSecondary, fontSize: 16, paddingHorizontal: 20, marginBottom: 20 },
  balanceRow: { flexDirection: 'row', paddingHorizontal: 20, gap: 12, marginBottom: 16 },
  balanceCard: {
    flex: 1, backgroundColor: theme.colors.card, borderRadius: 16, padding: 16,
    borderWidth: 1, borderColor: theme.colors.cardBorder,
  },
  balanceLabel: { color: theme.colors.textSecondary, fontSize: 13, marginTop: 8 },
  balanceAmount: { fontSize: 24, fontWeight: '800', marginTop: 4 },
  chipsScroll: { marginBottom: 20 },
  memberChip: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    backgroundColor: theme.colors.card, borderRadius: 20, paddingHorizontal: 14, paddingVertical: 8,
    borderWidth: 1, borderColor: theme.colors.cardBorder,
  },
  chipBalance: { fontSize: 15, fontWeight: '700' },
  addExpenseBtn: { marginHorizontal: 20, marginBottom: 24, borderRadius: 14, overflow: 'hidden' },
  addExpenseGradient: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', height: 50, gap: 8, borderRadius: 14 },
  addExpenseText: { color: '#fff', fontSize: 17, fontWeight: '700' },
  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 20, marginBottom: 12 },
  sectionTitle: { color: theme.colors.textPrimary, fontSize: 18, fontWeight: '700' },
  seeAll: { color: theme.colors.primary, fontSize: 14, fontWeight: '600' },
  emptyState: { alignItems: 'center', paddingVertical: 40 },
  emptyText: { color: theme.colors.textMuted, fontSize: 15, marginTop: 8 },
});
