import React, { useState, useMemo } from 'react';
import { View, Text, StyleSheet, SectionList, Pressable, ScrollView } from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { theme } from '../theme';
import { useApp } from '../context/AppContext';
import { CATEGORIES, CATEGORY_CONFIG, type CategoryType } from '../types';
import { getDateGroup } from '../utils/dateHelpers';
import ExpenseListItem from '../components/ExpenseListItem';

export default function ExpensesScreen() {
  const { state } = useApp();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [filter, setFilter] = useState<string>('All');

  // Only show filter chips for categories that have at least one expense
  const usedCategories = useMemo(() => {
    const cats = new Set<string>();
    for (const e of (state?.expenses ?? [])) {
      if (e?.category) cats.add(e.category);
    }
    return Array.from(cats);
  }, [state?.expenses]);

  const filteredExpenses = useMemo(() => {
    const exps = state?.expenses ?? [];
    if (filter === 'All') return exps;
    return exps.filter(e => e?.category === filter);
  }, [state?.expenses, filter]);

  const sections = useMemo(() => {
    const groups: Record<string, typeof filteredExpenses> = {};
    const order = ['Today', 'Yesterday', 'This Week', 'Earlier'];
    for (const exp of filteredExpenses) {
      const group = getDateGroup(exp?.date ?? '');
      if (!groups[group]) groups[group] = [];
      groups[group].push(exp);
    }
    return order.filter(g => (groups[g]?.length ?? 0) > 0).map(g => ({ title: g, data: groups[g] ?? [] }));
  }, [filteredExpenses]);

  return (
    <View style={[styles.container, { paddingTop: (insets?.top ?? 0) + 12 }]}>
      <Text style={styles.heading}>Expenses</Text>

      {/* Filter chips */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.filterScroll} contentContainerStyle={{ paddingHorizontal: 20, gap: 8 }}>
        <Pressable onPress={() => setFilter('All')} style={[styles.filterChip, filter === 'All' && styles.filterActive]}>
          <Text style={[styles.filterText, filter === 'All' && styles.filterTextActive]}>All</Text>
        </Pressable>
        {usedCategories.map(cat => (
          <Pressable key={cat} onPress={() => setFilter(cat)} style={[styles.filterChip, filter === cat && styles.filterActive]}>
            <Text style={[styles.filterText, filter === cat && styles.filterTextActive]}>{cat}</Text>
          </Pressable>
        ))}
      </ScrollView>

      <SectionList
        sections={sections}
        keyExtractor={item => item?.id ?? Math.random().toString()}
        renderSectionHeader={({ section }) => (
          <Text style={styles.sectionHeader}>{section?.title ?? ''}</Text>
        )}
        renderItem={({ item }) => (
          <View style={{ paddingHorizontal: 20 }}>
            <ExpenseListItem expense={item} onPress={() => router.push(`/expense/${item?.id ?? ''}`)} />
          </View>
        )}
        contentContainerStyle={{ paddingBottom: 30 }}
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <MaterialCommunityIcons name="receipt" size={48} color={theme.colors.textMuted} />
            <Text style={styles.emptyText}>No expenses yet</Text>
            <Pressable onPress={() => router.push('/add-expense')} style={styles.emptyBtn}>
              <Text style={styles.emptyBtnText}>Add one</Text>
            </Pressable>
          </View>
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.colors.background },
  heading: { color: theme.colors.textPrimary, fontSize: 24, fontWeight: '800', paddingHorizontal: 20, marginBottom: 16 },
  filterScroll: { marginBottom: 16 },
  filterChip: { backgroundColor: theme.colors.elevated, paddingHorizontal: 16, paddingVertical: 8, borderRadius: 20 },
  filterActive: { backgroundColor: theme.colors.primary },
  filterText: { color: theme.colors.textSecondary, fontSize: 13, fontWeight: '600' },
  filterTextActive: { color: '#fff' },
  sectionHeader: { color: theme.colors.textSecondary, fontSize: 13, fontWeight: '600', paddingHorizontal: 20, paddingVertical: 8, textTransform: 'uppercase', letterSpacing: 0.5 },
  emptyState: { alignItems: 'center', paddingVertical: 60 },
  emptyText: { color: theme.colors.textMuted, fontSize: 16, marginTop: 12 },
  emptyBtn: { backgroundColor: theme.colors.primary, paddingHorizontal: 24, paddingVertical: 10, borderRadius: 12, marginTop: 16 },
  emptyBtnText: { color: '#fff', fontSize: 15, fontWeight: '600' },
});
