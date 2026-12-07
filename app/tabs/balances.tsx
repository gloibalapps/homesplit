import React from 'react';
import { View, Text, StyleSheet, ScrollView, Pressable } from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { theme } from '../theme';
import { useApp } from '../context/AppContext';
import Avatar from '../components/Avatar';

export default function BalancesScreen() {
  const { state, getBalances, getMemberName } = useApp();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const balances = getBalances();

  const netTotal = Object.values(balances ?? {}).reduce((sum, v) => sum + (v ?? 0), 0);
  const otherMembers = (state?.members ?? []).filter(m => m?.id !== state?.currentUserId);

  // Sort by absolute balance descending
  const sorted = [...otherMembers].sort((a, b) => Math.abs(balances[b?.id ?? ''] ?? 0) - Math.abs(balances[a?.id ?? ''] ?? 0));

  const maxAbs = Math.max(...Object.values(balances ?? {}).map(v => Math.abs(v ?? 0)), 1);

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ paddingBottom: 30, paddingTop: (insets?.top ?? 0) + 12 }}>
      <Text style={styles.heading}>Balances</Text>

      {/* Net balance card */}
      <View style={styles.netCard}>
        <Text style={styles.netLabel}>Your net balance</Text>
        <Text style={[styles.netAmount, { color: netTotal >= 0 ? theme.colors.positive : theme.colors.negative }]}>
          {netTotal >= 0 ? '+' : '-'}${Math.abs(netTotal).toFixed(2)}
        </Text>
        <Text style={styles.netSub}>{netTotal >= 0 ? "You're owed overall" : 'You owe overall'}</Text>
      </View>

      {/* Per-person cards */}
      {sorted.map((member) => {
        const bal = balances[member?.id ?? ''] ?? 0;
        const isPositive = bal >= 0;
        const memberIdx = (state?.members ?? []).findIndex(m => m?.id === member?.id);
        const barWidth = maxAbs > 0 ? (Math.abs(bal) / maxAbs) * 100 : 0;

        return (
          <Pressable
            key={member?.id}
            style={({ pressed }) => [styles.personCard, pressed && { opacity: 0.8 }]}
            onPress={() => router.push({ pathname: '/settle-up', params: { withMemberId: member?.id ?? '' } })}
            accessibilityLabel={`Balance with ${member?.name ?? ''}`}
          >
            <View style={styles.personHeader}>
              <Avatar name={member?.name ?? ''} size={40} index={memberIdx >= 0 ? memberIdx : 0} />
              <View style={styles.personInfo}>
                <Text style={styles.personName}>{member?.name ?? ''}</Text>
                <Text style={[styles.personBalance, { color: isPositive ? theme.colors.positive : theme.colors.negative }]}>
                  {isPositive
                    ? `${member?.name ?? ''} owes you $${Math.abs(bal).toFixed(2)}`
                    : bal === 0
                    ? 'Settled up'
                    : `You owe ${member?.name ?? ''} $${Math.abs(bal).toFixed(2)}`}
                </Text>
              </View>
            </View>
            {/* Progress bar */}
            <View style={styles.barBg}>
              <View style={[
                styles.bar,
                {
                  width: `${Math.min(barWidth, 100)}%`,
                  backgroundColor: isPositive ? theme.colors.positive : theme.colors.negative,
                },
              ]} />
            </View>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.colors.background },
  heading: { color: theme.colors.textPrimary, fontSize: 24, fontWeight: '800', paddingHorizontal: 20, marginBottom: 20 },
  netCard: {
    backgroundColor: theme.colors.card, borderRadius: 16, padding: 20, marginHorizontal: 20, marginBottom: 20,
    borderWidth: 1, borderColor: theme.colors.cardBorder, alignItems: 'center',
  },
  netLabel: { color: theme.colors.textSecondary, fontSize: 14 },
  netAmount: { fontSize: 32, fontWeight: '800', marginTop: 8 },
  netSub: { color: theme.colors.textMuted, fontSize: 13, marginTop: 4 },
  personCard: {
    backgroundColor: theme.colors.card, borderRadius: 16, padding: 16, marginHorizontal: 20, marginBottom: 12,
    borderWidth: 1, borderColor: theme.colors.cardBorder,
  },
  personHeader: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 12 },
  personInfo: { flex: 1 },
  personName: { color: theme.colors.textPrimary, fontSize: 16, fontWeight: '600' },
  personBalance: { fontSize: 13, marginTop: 2 },
  barBg: { height: 4, backgroundColor: theme.colors.elevated, borderRadius: 2, overflow: 'hidden' },
  bar: { height: 4, borderRadius: 2 },
});
