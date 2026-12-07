import React from 'react';
import { View, Text, StyleSheet, FlatList, Pressable } from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { theme } from '../theme';
import { useApp } from '../context/AppContext';
import { formatRelativeDate } from '../utils/dateHelpers';
import GradientButton from '../components/GradientButton';

export default function SettleTab() {
  const { state, getMemberName } = useApp();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const settlements = state?.settlements ?? [];

  return (
    <View style={[styles.container, { paddingTop: (insets?.top ?? 0) + 12 }]}>
      <Text style={styles.heading}>Settlements</Text>

      <GradientButton
        title="+ Settle Up"
        onPress={() => router.push('/settle-up')}
        style={{ marginHorizontal: 20, marginBottom: 20 }}
      />

      <FlatList
        data={settlements}
        keyExtractor={item => item?.id ?? Math.random().toString()}
        renderItem={({ item }) => (
          <View style={styles.settlementCard}>
            <View style={styles.settlementIcon}>
              <MaterialCommunityIcons name="check-circle" size={24} color={theme.colors.positive} />
            </View>
            <View style={styles.settlementInfo}>
              <Text style={styles.settlementText}>
                {getMemberName(item?.fromMemberId ?? '')} paid {getMemberName(item?.toMemberId ?? '')}
              </Text>
              <Text style={styles.settlementMeta}>
                ${(item?.amount ?? 0).toFixed(2)} · {formatRelativeDate(item?.date ?? '')}
              </Text>
              {(item?.note?.length ?? 0) > 0 && <Text style={styles.settlementNote}>"{item?.note}"</Text>}
            </View>
          </View>
        )}
        contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 30 }}
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <MaterialCommunityIcons name="handshake" size={48} color={theme.colors.textMuted} />
            <Text style={styles.emptyText}>No settlements yet</Text>
            <Text style={styles.emptySubtext}>Settle up with housemates when you’re ready</Text>
          </View>
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.colors.background },
  heading: { color: theme.colors.textPrimary, fontSize: 24, fontWeight: '800', paddingHorizontal: 20, marginBottom: 16 },
  settlementCard: {
    flexDirection: 'row', alignItems: 'center', backgroundColor: theme.colors.card, borderRadius: 12,
    padding: 14, marginBottom: 10, borderWidth: 1, borderColor: theme.colors.cardBorder, gap: 12,
  },
  settlementIcon: { width: 42, height: 42, borderRadius: 21, backgroundColor: theme.colors.positive + '22', justifyContent: 'center', alignItems: 'center' },
  settlementInfo: { flex: 1 },
  settlementText: { color: theme.colors.textPrimary, fontSize: 15, fontWeight: '600' },
  settlementMeta: { color: theme.colors.textSecondary, fontSize: 13, marginTop: 2 },
  settlementNote: { color: theme.colors.textMuted, fontSize: 12, marginTop: 4, fontStyle: 'italic' },
  emptyState: { alignItems: 'center', paddingVertical: 60 },
  emptyText: { color: theme.colors.textMuted, fontSize: 16, marginTop: 12 },
  emptySubtext: { color: theme.colors.textMuted, fontSize: 13, marginTop: 4 },
});
