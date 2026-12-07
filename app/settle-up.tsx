import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TextInput, Pressable, ScrollView, Alert, KeyboardAvoidingView, Platform } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { theme } from './theme';
import { useApp } from './context/AppContext';
import { type Settlement } from './types';
import GradientButton from './components/GradientButton';
import Toast from './components/Toast';

export default function SettleUpScreen() {
  const { withMemberId = '' } = useLocalSearchParams<{ withMemberId: string }>();
  const { state, addSettlement, getNetBalance, getMemberName } = useApp();
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const currentUserId = state?.currentUserId ?? '';
  const otherMembers = (state?.members ?? []).filter(m => m?.id !== currentUserId);

  const [fromId, setFromId] = useState(currentUserId);
  const [toId, setToId] = useState((withMemberId as string) || (otherMembers?.[0]?.id ?? ''));
  const [amount, setAmount] = useState('');
  const [note, setNote] = useState('');
  const [toast, setToast] = useState(false);
  const [showFromPicker, setShowFromPicker] = useState(false);
  const [showToPicker, setShowToPicker] = useState(false);

  // Pre-fill amount based on balance
  useEffect(() => {
    if (toId && toId !== fromId) {
      const bal = getNetBalance(toId);
      // If current user owes toId (bal < 0), suggest |bal|
      if (bal < 0 && fromId === currentUserId) {
        setAmount(Math.abs(bal).toFixed(2));
      } else if (bal > 0 && toId === currentUserId) {
        setAmount(Math.abs(bal).toFixed(2));
      }
    }
  }, [toId, fromId]);

  const parsedAmount = parseFloat(amount) || 0;
  const canSubmit = parsedAmount > 0 && fromId !== toId && fromId?.length > 0 && toId?.length > 0;

  const handleSubmit = () => {
    const settlement: Settlement = {
      id: `s_${Date.now()}`,
      fromMemberId: fromId,
      toMemberId: toId,
      amount: parsedAmount,
      note: note?.trim?.() || undefined,
      date: new Date().toISOString(),
    };
    addSettlement(settlement);
    if (Platform.OS !== 'web') {
      Haptics.notificationAsync?.(Haptics.NotificationFeedbackType.Success);
    }
    setToast(true);
    setTimeout(() => router.back(), 800);
  };

  const allMembers = state?.members ?? [];

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
      <View style={[styles.container, { paddingTop: (insets?.top ?? 0) + 12, paddingBottom: (insets?.bottom ?? 0) + 20 }]}>
        <Toast message="Settled up!" visible={toast} onDismiss={() => setToast(false)} />

        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Settle Up</Text>
          <Pressable onPress={() => router.back()} style={styles.closeBtn} accessibilityLabel="Close">
            <MaterialCommunityIcons name="close" size={24} color={theme.colors.textPrimary} />
          </Pressable>
        </View>

        <ScrollView style={{ flex: 1 }} showsVerticalScrollIndicator={false}>
          {/* From */}
          <Text style={styles.sectionLabel}>Who is paying?</Text>
          <Pressable onPress={() => { setShowFromPicker(!showFromPicker); setShowToPicker(false); }} style={styles.pickerBtn}>
            <Text style={styles.pickerText}>{getMemberName(fromId)}</Text>
            <MaterialCommunityIcons name={showFromPicker ? 'chevron-up' : 'chevron-down'} size={20} color={theme.colors.textSecondary} />
          </Pressable>
          {showFromPicker && (
            <View style={styles.pickerList}>
              {allMembers.map(m => (
                <Pressable key={m?.id} onPress={() => { setFromId(m?.id ?? ''); setShowFromPicker(false); }}
                  style={[styles.pickerItem, fromId === m?.id && { backgroundColor: theme.colors.primary + '33' }]}>
                  <Text style={styles.pickerItemText}>{m?.name ?? ''}</Text>
                </Pressable>
              ))}
            </View>
          )}

          {/* To */}
          <Text style={styles.sectionLabel}>Paying to?</Text>
          <Pressable onPress={() => { setShowToPicker(!showToPicker); setShowFromPicker(false); }} style={styles.pickerBtn}>
            <Text style={styles.pickerText}>{getMemberName(toId)}</Text>
            <MaterialCommunityIcons name={showToPicker ? 'chevron-up' : 'chevron-down'} size={20} color={theme.colors.textSecondary} />
          </Pressable>
          {showToPicker && (
            <View style={styles.pickerList}>
              {allMembers.filter(m => m?.id !== fromId).map(m => (
                <Pressable key={m?.id} onPress={() => { setToId(m?.id ?? ''); setShowToPicker(false); }}
                  style={[styles.pickerItem, toId === m?.id && { backgroundColor: theme.colors.primary + '33' }]}>
                  <Text style={styles.pickerItemText}>{m?.name ?? ''}</Text>
                </Pressable>
              ))}
            </View>
          )}

          {/* Amount */}
          <Text style={styles.sectionLabel}>Amount</Text>
          <View style={styles.amountRow}>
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

          {/* Note */}
          <Text style={styles.sectionLabel}>Note (optional)</Text>
          <TextInput
            value={note}
            onChangeText={setNote}
            placeholder="Add a note..."
            placeholderTextColor={theme.colors.textMuted}
            style={styles.noteInput}
            maxLength={100}
          />

          {/* Summary */}
          {canSubmit && (
            <View style={styles.summaryCard}>
              <MaterialCommunityIcons name="handshake" size={28} color={theme.colors.primary} />
              <Text style={styles.summaryText}>
                {getMemberName(fromId)} pays {getMemberName(toId)}
              </Text>
              <Text style={styles.summaryAmount}>${parsedAmount.toFixed(2)}</Text>
            </View>
          )}
        </ScrollView>

        <GradientButton title="Mark as Settled" onPress={handleSubmit} disabled={!canSubmit} />
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.colors.background, paddingHorizontal: 20 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
  headerTitle: { color: theme.colors.textPrimary, fontSize: 22, fontWeight: '800' },
  closeBtn: { padding: 8, minWidth: 44, minHeight: 44, justifyContent: 'center', alignItems: 'center' },
  sectionLabel: { color: theme.colors.textSecondary, fontSize: 14, fontWeight: '600', marginBottom: 10, marginTop: 20 },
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
  pickerItem: { padding: 14 },
  pickerItemText: { color: theme.colors.textPrimary, fontSize: 15 },
  amountRow: { flexDirection: 'row', alignItems: 'center' },
  dollar: { color: theme.colors.textMuted, fontSize: 28, marginRight: 4 },
  amountInput: {
    flex: 1, backgroundColor: theme.colors.inputBg, borderWidth: 1, borderColor: theme.colors.inputBorder,
    borderRadius: 14, padding: 14, fontSize: 24, fontWeight: '700', color: theme.colors.textPrimary,
  },
  noteInput: {
    backgroundColor: theme.colors.inputBg, borderWidth: 1, borderColor: theme.colors.inputBorder,
    borderRadius: 14, padding: 14, fontSize: 16, color: theme.colors.textPrimary,
  },
  summaryCard: {
    backgroundColor: theme.colors.primary + '1A', borderRadius: 16, padding: 20, alignItems: 'center',
    marginTop: 24, borderWidth: 1, borderColor: theme.colors.primary + '33',
  },
  summaryText: { color: theme.colors.textPrimary, fontSize: 16, fontWeight: '600', marginTop: 8 },
  summaryAmount: { color: theme.colors.primary, fontSize: 28, fontWeight: '800', marginTop: 4 },
});
