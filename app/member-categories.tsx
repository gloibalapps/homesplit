import React, { useState, useMemo, useCallback } from 'react';
import { View, Text, StyleSheet, ScrollView, Pressable, Switch, Platform, Alert } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { theme } from './theme';
import { useApp } from './context/AppContext';
import {
  CATEGORIES, CATEGORY_CONFIG, CATEGORY_SECTIONS,
  type CategoryType,
} from './types';
import Avatar from './components/Avatar';

export default function MemberCategoriesScreen() {
  const { state, getDisabledCategories, setDisabledCategories } = useApp();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { memberId = '' } = useLocalSearchParams<{ memberId: string }>();

  const member = (state?.members ?? []).find(m => m.id === memberId);
  const memberIdx = (state?.members ?? []).findIndex(m => m.id === memberId);

  const disabledFromStore = getDisabledCategories(memberId);
  const [localDisabled, setLocalDisabled] = useState<Set<string>>(new Set(disabledFromStore));

  const activeCount = CATEGORIES.length - localDisabled.size;
  const totalCount = CATEGORIES.length;

  const toggleCategory = useCallback((cat: CategoryType) => {
    setLocalDisabled(prev => {
      const next = new Set(prev);
      if (next.has(cat)) {
        next.delete(cat);
      } else {
        next.add(cat);
      }
      // Persist immediately
      setDisabledCategories(memberId, Array.from(next));
      if (Platform.OS !== 'web') Haptics.impactAsync?.(Haptics.ImpactFeedbackStyle.Light);
      return next;
    });
  }, [memberId, setDisabledCategories]);

  const handleResetDefaults = () => {
    Alert.alert('Reset Categories', 'Turn all categories back on?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Reset',
        onPress: () => {
          setLocalDisabled(new Set());
          setDisabledCategories(memberId, []);
          if (Platform.OS !== 'web') Haptics.notificationAsync?.(Haptics.NotificationFeedbackType.Success);
        },
      },
    ]);
  };

  if (!member) {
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
          <Text style={styles.emptyText}>Member not found</Text>
        </View>
      </View>
    );
  }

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
        <Text style={styles.headerTitle}>Categories</Text>
        <View style={{ width: 44 }} />
      </View>

      {/* Member profile card */}
      <View style={styles.profileCard}>
        <Avatar name={member.name} size={48} index={memberIdx >= 0 ? memberIdx : 0} />
        <View style={{ flex: 1 }}>
          <Text style={styles.profileName}>{member.name}</Text>
          <Text style={styles.profileSub}>
            {member.id === state.currentUserId ? 'Your categories' : `${member.name}'s categories`}
          </Text>
        </View>
      </View>

      {/* Active count badge */}
      <View style={styles.countRow}>
        <View style={styles.countBadge}>
          <MaterialCommunityIcons name="check-circle" size={16} color={theme.colors.positive} />
          <Text style={styles.countText}>{activeCount} of {totalCount} active</Text>
        </View>
        <Pressable onPress={handleResetDefaults} style={styles.resetBtn} accessibilityLabel="Reset to defaults">
          <MaterialCommunityIcons name="restore" size={16} color={theme.colors.primary} />
          <Text style={styles.resetText}>Reset to Defaults</Text>
        </Pressable>
      </View>

      {/* Category sections */}
      {CATEGORY_SECTIONS.map(section => (
        <View key={section.title}>
          <Text style={styles.sectionTitle}>{section.title}</Text>
          <View style={styles.card}>
            {section.categories.map((cat, idx) => {
              const cfg = CATEGORY_CONFIG[cat];
              const isEnabled = !localDisabled.has(cat);
              return (
                <View
                  key={cat}
                  style={[
                    styles.catRow,
                    idx < section.categories.length - 1 && styles.catRowBorder,
                  ]}
                >
                  <View style={[styles.catIcon, { backgroundColor: (cfg?.color ?? '#6B7280') + '1A' }]}>
                    <MaterialCommunityIcons
                      name={(cfg?.icon ?? 'dots-horizontal-circle') as keyof typeof MaterialCommunityIcons.glyphMap}
                      size={20}
                      color={isEnabled ? (cfg?.color ?? '#6B7280') : theme.colors.textMuted}
                    />
                  </View>
                  <Text style={[styles.catName, !isEnabled && styles.catNameDisabled]}>
                    {cat}
                  </Text>
                  <Switch
                    value={isEnabled}
                    onValueChange={() => toggleCategory(cat)}
                    trackColor={{ false: theme.colors.elevated, true: theme.colors.primary + '66' }}
                    thumbColor={isEnabled ? theme.colors.primary : theme.colors.textMuted}
                    ios_backgroundColor={theme.colors.elevated}
                  />
                </View>
              );
            })}
          </View>
        </View>
      ))}

      {/* Info note */}
      <View style={styles.infoNote}>
        <MaterialCommunityIcons name="information-outline" size={16} color={theme.colors.textMuted} />
        <Text style={styles.infoText}>
          Hidden categories only affect the expense picker. Existing expenses with hidden categories still display correctly.
        </Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.colors.background, paddingHorizontal: 20 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 },
  backBtn: { padding: 8, minWidth: 44, minHeight: 44, justifyContent: 'center' },
  headerTitle: { color: theme.colors.textPrimary, fontSize: 22, fontWeight: '800' },
  profileCard: {
    flexDirection: 'row', alignItems: 'center', gap: 14,
    backgroundColor: theme.colors.card, borderRadius: 16, padding: 18,
    borderWidth: 1, borderColor: theme.colors.cardBorder, marginBottom: 16,
  },
  profileName: { color: theme.colors.textPrimary, fontSize: 18, fontWeight: '700' },
  profileSub: { color: theme.colors.textSecondary, fontSize: 14, marginTop: 2 },
  countRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 },
  countBadge: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    backgroundColor: theme.colors.positive + '1A', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 12,
  },
  countText: { color: theme.colors.positive, fontSize: 13, fontWeight: '700' },
  resetBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    paddingHorizontal: 12, paddingVertical: 6, borderRadius: 12,
    backgroundColor: theme.colors.primary + '1A',
  },
  resetText: { color: theme.colors.primary, fontSize: 13, fontWeight: '600' },
  sectionTitle: {
    color: theme.colors.textSecondary, fontSize: 13, fontWeight: '600',
    textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 10, marginTop: 20,
  },
  card: {
    backgroundColor: theme.colors.card, borderRadius: 16, padding: 4, overflow: 'hidden',
    borderWidth: 1, borderColor: theme.colors.cardBorder,
  },
  catRow: {
    flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12, paddingHorizontal: 14,
  },
  catRowBorder: { borderBottomWidth: 1, borderBottomColor: theme.colors.cardBorder },
  catIcon: { width: 36, height: 36, borderRadius: 10, justifyContent: 'center', alignItems: 'center' },
  catName: { color: theme.colors.textPrimary, fontSize: 15, fontWeight: '500', flex: 1 },
  catNameDisabled: { color: theme.colors.textMuted },
  infoNote: {
    flexDirection: 'row', alignItems: 'flex-start', gap: 8, marginTop: 24,
    backgroundColor: theme.colors.elevated, borderRadius: 12, padding: 14,
    borderWidth: 1, borderColor: theme.colors.cardBorder,
  },
  infoText: { color: theme.colors.textMuted, fontSize: 13, lineHeight: 18, flex: 1 },
  emptyState: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingTop: 80 },
  emptyText: { color: theme.colors.textMuted, fontSize: 16 },
});
