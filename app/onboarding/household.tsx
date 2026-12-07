import React, { useState } from 'react';
import { View, Text, TextInput, StyleSheet, Pressable, FlatList, Alert, KeyboardAvoidingView, Platform } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import GradientButton from '../components/GradientButton';
import { theme } from '../theme';
import { useApp } from '../context/AppContext';
import { type Member } from '../types';

export default function HouseholdScreen() {
  const { userName = '' } = useLocalSearchParams<{ userName: string }>();
  const [memberName, setMemberName] = useState('');
  const [members, setMembers] = useState<string[]>([]);
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { completeOnboarding } = useApp();

  const addMember = () => {
    const trimmed = memberName?.trim?.() ?? '';
    if (trimmed.length < 1) return;
    if (members?.some(m => m?.toLowerCase?.() === trimmed?.toLowerCase?.())) {
      Alert.alert('Duplicate', 'This member is already added.');
      return;
    }
    if (trimmed?.toLowerCase?.() === (userName as string)?.toLowerCase?.()) {
      Alert.alert('Duplicate', "That's your name!");
      return;
    }
    setMembers(prev => [...(prev ?? []), trimmed]);
    setMemberName('');
  };

  const removeMember = (index: number) => {
    setMembers(prev => (prev ?? []).filter((_, i) => i !== index));
  };

  const handleDone = () => {
    const name = (userName as string) ?? '';
    const allMembers: Member[] = [
      { id: `m_${Date.now()}`, name },
      ...members.map((n, i) => ({ id: `m_${Date.now() + i + 1}`, name: n })),
    ];
    completeOnboarding(name, allMembers, []);
    router.replace('/tabs/home');
  };

  const totalMembers = (members?.length ?? 0) + 1;

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
      <View style={[styles.container, { paddingTop: (insets?.top ?? 0) + 12, paddingBottom: (insets?.bottom ?? 0) + 20 }]}>
        <Pressable onPress={() => router.back()} style={styles.back} accessibilityLabel="Go back">
          <MaterialCommunityIcons name="arrow-left" size={24} color={theme.colors.textPrimary} />
        </Pressable>
        <Text style={styles.heading}>Add Household Members</Text>
        <Text style={styles.sub}>You're already in! Add others below.</Text>

        {/* Current user chip */}
        <View style={[styles.chip, { backgroundColor: theme.colors.primary + '33' }]}>
          <MaterialCommunityIcons name="check-circle" size={18} color={theme.colors.primary} />
          <Text style={styles.chipText}>{userName as string} (You)</Text>
        </View>

        {/* Add member input */}
        <View style={styles.inputRow}>
          <TextInput
            value={memberName}
            onChangeText={setMemberName}
            placeholder="Member name"
            placeholderTextColor={theme.colors.textMuted}
            style={styles.input}
            maxLength={30}
            onSubmitEditing={addMember}
            returnKeyType="done"
          />
          <Pressable
            onPress={addMember}
            style={[styles.addBtn, (memberName?.trim?.()?.length ?? 0) < 1 && { opacity: 0.4 }]}
            accessibilityLabel="Add member"
          >
            <MaterialCommunityIcons name="plus" size={24} color="#fff" />
          </Pressable>
        </View>

        {/* Members list */}
        <FlatList
          data={members ?? []}
          keyExtractor={(item, i) => `${item}-${i}`}
          renderItem={({ item, index }) => (
            <View style={styles.memberRow}>
              <Text style={styles.memberName}>{item}</Text>
              <Pressable onPress={() => removeMember(index)} style={styles.removeBtn} accessibilityLabel={`Remove ${item}`}>
                <MaterialCommunityIcons name="close-circle" size={22} color={theme.colors.negative} />
              </Pressable>
            </View>
          )}
          style={{ flex: 1, marginTop: 12 }}
          ListEmptyComponent={
            <Text style={styles.emptyText}>Add at least one household member to continue</Text>
          }
        />

        <GradientButton
          title={`Done (${totalMembers} members)`}
          disabled={totalMembers < 2}
          onPress={handleDone}
        />
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.colors.background, paddingHorizontal: 20 },
  back: { padding: 8, alignSelf: 'flex-start', minWidth: 44, minHeight: 44, justifyContent: 'center' },
  heading: { color: theme.colors.textPrimary, fontSize: 24, fontWeight: '800', marginTop: 12 },
  sub: { color: theme.colors.textSecondary, fontSize: 15, marginTop: 6, marginBottom: 20 },
  chip: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 14, paddingVertical: 10, borderRadius: 20, alignSelf: 'flex-start', gap: 6 },
  chipText: { color: theme.colors.textPrimary, fontSize: 15, fontWeight: '600' },
  inputRow: { flexDirection: 'row', marginTop: 16, gap: 10 },
  input: {
    flex: 1, backgroundColor: theme.colors.inputBg, borderWidth: 1, borderColor: theme.colors.inputBorder,
    borderRadius: 14, padding: 14, fontSize: 16, color: theme.colors.textPrimary,
  },
  addBtn: { backgroundColor: theme.colors.primary, width: 50, height: 50, borderRadius: 14, justifyContent: 'center', alignItems: 'center' },
  memberRow: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    backgroundColor: theme.colors.card, borderRadius: 12, padding: 14, marginBottom: 8,
    borderWidth: 1, borderColor: theme.colors.cardBorder,
  },
  memberName: { color: theme.colors.textPrimary, fontSize: 16, fontWeight: '500' },
  removeBtn: { padding: 4, minWidth: 44, minHeight: 44, justifyContent: 'center', alignItems: 'center' },
  emptyText: { color: theme.colors.textMuted, fontSize: 14, textAlign: 'center', marginTop: 32 },
});
