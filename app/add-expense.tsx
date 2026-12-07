import React, { useState, useMemo } from 'react';
import { View, Text, StyleSheet, TextInput, Pressable, ScrollView, KeyboardAvoidingView, Platform } from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { theme } from './theme';
import { useApp } from './context/AppContext';
import { CATEGORY_CONFIG, type CategoryType, type Expense } from './types';
import GradientButton from './components/GradientButton';
import Toast from './components/Toast';

export default function AddExpenseScreen() {
  const { state, addExpense, getActiveCategories } = useApp();
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const activeCategories = getActiveCategories(state?.currentUserId ?? '');

  const [amount, setAmount] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<CategoryType>(activeCategories[0] ?? 'Other/Miscellaneous');
  const [paidBy, setPaidBy] = useState(state?.currentUserId ?? '');
  const [splitAmong, setSplitAmong] = useState<string[]>((state?.members ?? []).map(m => m?.id ?? ''));
  const [showPayerPicker, setShowPayerPicker] = useState(false);
  const [toast, setToast] = useState(false);

  const parsedAmount = parseFloat(amount) || 0;
  const perPerson = (splitAmong?.length ?? 0) > 0 ? parsedAmount / (splitAmong?.length ?? 1) : 0;
  const canSubmit = parsedAmount > 0 && (description?.trim?.()?.length ?? 0) > 0 && (splitAmong?.length ?? 0) >= 2;

  const toggleMember = (id: string) => {
    setSplitAmong(prev => {
      const current = prev ?? [];
      if (current.includes(id)) {
        return current.filter(m => m !== id);
      }
      return [...current, id];
    });
  };

  const handleSubmit = () => {
    const expense: Expense = {
      id: `e_${Date.now()}`,
      amount: parsedAmount,
      description: description?.trim?.() ?? '',
      category,
      paidBy,
      splitAmong,
      date: new Date().toISOString(),
    };
    addExpense(expense);
    if (Platform.OS !== 'web') {
      Haptics.notificationAsync?.(Haptics.NotificationFeedbackType.Success);
    }
    setToast(true);
    setTimeout(() => router.back(), 800);
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
      <View style={[styles.container, { paddingTop: (insets?.top ?? 0) + 12, paddingBottom: (insets?.bottom ?? 0) + 20 }]}>
        <Toast message="Expense added!" visible={toast} onDismiss={() => setToast(false)} />
        
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Add Expense</Text>
          <Pressable onPress={() => router.back()} style={styles.closeBtn} accessibilityLabel="Close">
            <MaterialCommunityIcons name="close" size={24} color={theme.colors.textPrimary} />
          </Pressable>
        </View>

        <ScrollView style={{ flex: 1 }} showsVerticalScrollIndicator={false}>
          {/* Amount */}
          <View style={styles.amountWrap}>
            <Text style={styles.dollar}>$</Text>
            <TextInput
              value={amount}
              onChangeText={setAmount}
              placeholder="0.00"
              placeholderTextColor={theme.colors.textMuted}
              style={styles.amountInput}
              keyboardType="decimal-pad"
              maxLength={10}
            />
          </View>

          {/* Description */}
          <TextInput
            value={description}
            onChangeText={setDescription}
            placeholder="What was it for?"
            placeholderTextColor={theme.colors.textMuted}
            style={styles.descInput}
            maxLength={100}
          />

          {/* Category */}
          <Text style={styles.sectionLabel}>Category</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingBottom: 4 }}>
            {activeCategories.map(cat => {
              const cfg = CATEGORY_CONFIG[cat];
              const isActive = category === cat;
              return (
                <Pressable
                  key={cat}
                  onPress={() => setCategory(cat)}
                  style={[styles.catPill, isActive && { backgroundColor: theme.colors.primary }]}
                >
                  <MaterialCommunityIcons
                    name={(cfg?.icon ?? 'dots-horizontal-circle') as keyof typeof MaterialCommunityIcons.glyphMap}
                    size={18}
                    color={isActive ? '#fff' : cfg?.color ?? '#6B7280'}
                  />
                  <Text style={[styles.catPillText, isActive && { color: '#fff' }]}>{cat}</Text>
                </Pressable>
              );
            })}
          </ScrollView>

          {/* Paid by */}
          <Text style={styles.sectionLabel}>Paid by</Text>
          <Pressable onPress={() => setShowPayerPicker(!showPayerPicker)} style={styles.pickerBtn}>
            <Text style={styles.pickerText}>
              {(state?.members ?? []).find(m => m?.id === paidBy)?.name ?? 'Select'}
            </Text>
            <MaterialCommunityIcons name={showPayerPicker ? 'chevron-up' : 'chevron-down'} size={20} color={theme.colors.textSecondary} />
          </Pressable>
          {showPayerPicker && (
            <View style={styles.pickerList}>
              {(state?.members ?? []).map(m => (
                <Pressable
                  key={m?.id}
                  onPress={() => { setPaidBy(m?.id ?? ''); setShowPayerPicker(false); }}
                  style={[styles.pickerItem, paidBy === m?.id && { backgroundColor: theme.colors.primary + '33' }]}
                >
                  <Text style={styles.pickerItemText}>{m?.name ?? ''}</Text>
                  {paidBy === m?.id && <MaterialCommunityIcons name="check" size={18} color={theme.colors.primary} />}
                </Pressable>
              ))}
            </View>
          )}

          {/* Split among */}
          <Text style={styles.sectionLabel}>Split equally among</Text>
          {(state?.members ?? []).map(m => {
            const checked = (splitAmong ?? []).includes(m?.id ?? '');
            return (
              <Pressable key={m?.id} onPress={() => toggleMember(m?.id ?? '')} style={styles.checkRow}>
                <MaterialCommunityIcons
                  name={checked ? 'checkbox-marked' : 'checkbox-blank-outline'}
                  size={24}
                  color={checked ? theme.colors.primary : theme.colors.textMuted}
                />
                <Text style={styles.checkLabel}>{m?.name ?? ''}</Text>
              </Pressable>
            );
          })}

          {/* Split preview */}
          {parsedAmount > 0 && (splitAmong?.length ?? 0) >= 2 && (
            <View style={styles.previewCard}>
              <Text style={styles.previewTitle}>Each person pays</Text>
              <Text style={styles.previewAmount}>${perPerson.toFixed(2)}</Text>
              <Text style={styles.previewSub}>
                Split {splitAmong?.length ?? 0} ways
              </Text>
            </View>
          )}
        </ScrollView>

        <GradientButton title="Add Expense" onPress={handleSubmit} disabled={!canSubmit} />
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.colors.background, paddingHorizontal: 20 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
  headerTitle: { color: theme.colors.textPrimary, fontSize: 22, fontWeight: '800' },
  closeBtn: { padding: 8, minWidth: 44, minHeight: 44, justifyContent: 'center', alignItems: 'center' },
  amountWrap: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', marginBottom: 20 },
  dollar: { color: theme.colors.textMuted, fontSize: 40, fontWeight: '300', marginRight: 4 },
  amountInput: { color: theme.colors.textPrimary, fontSize: 48, fontWeight: '800', minWidth: 120, textAlign: 'center' },
  descInput: {
    backgroundColor: theme.colors.inputBg, borderWidth: 1, borderColor: theme.colors.inputBorder,
    borderRadius: 14, padding: 16, fontSize: 16, color: theme.colors.textPrimary, marginBottom: 20,
  },
  sectionLabel: { color: theme.colors.textSecondary, fontSize: 14, fontWeight: '600', marginBottom: 10, marginTop: 16 },
  catPill: {
    flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: theme.colors.elevated,
    paddingHorizontal: 14, paddingVertical: 10, borderRadius: 20,
  },
  catPillText: { color: theme.colors.textSecondary, fontSize: 13, fontWeight: '600' },
  pickerBtn: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    backgroundColor: theme.colors.inputBg, borderWidth: 1, borderColor: theme.colors.inputBorder,
    borderRadius: 14, padding: 14,
  },
  pickerText: { color: theme.colors.textPrimary, fontSize: 16 },
  pickerList: {
    backgroundColor: theme.colors.elevated, borderRadius: 12, marginTop: 8, overflow: 'hidden',
    borderWidth: 1, borderColor: theme.colors.cardBorder,
  },
  pickerItem: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 14 },
  pickerItemText: { color: theme.colors.textPrimary, fontSize: 15 },
  checkRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10 },
  checkLabel: { color: theme.colors.textPrimary, fontSize: 16 },
  previewCard: {
    backgroundColor: theme.colors.primary + '1A', borderRadius: 16, padding: 20, alignItems: 'center',
    marginTop: 20, borderWidth: 1, borderColor: theme.colors.primary + '33',
  },
  previewTitle: { color: theme.colors.textSecondary, fontSize: 14 },
  previewAmount: { color: theme.colors.primary, fontSize: 32, fontWeight: '800', marginTop: 4 },
  previewSub: { color: theme.colors.textMuted, fontSize: 13, marginTop: 4 },
});
