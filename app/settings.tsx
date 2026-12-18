import React, { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, Pressable, ScrollView, Alert, TextInput,
  KeyboardAvoidingView, Platform, Modal, Share,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import * as Haptics from 'expo-haptics';
import { theme } from './theme';
import { useApp } from './context/AppContext';
import { getMonthLabel } from './types';
import Avatar from './components/Avatar';
import GradientButton from './components/GradientButton';
import * as Linking from 'expo-linking';
import { startGoogleLogin, handleGoogleCallback, getGoogleUser, signOutGoogle, type GoogleUser } from './utils/googleAuth';

export default function SettingsScreen() {
  const {
    state, resetData, addMember, updateMember, removeMember,
    getMemberOutstandingBalance, closeMonth, getMonthlyArchives,
    syncCode, createSync, joinSync, leaveSync, selectMe,
    createLocalBackup, restoreLocalBackup, getLocalBackupDate, exportBackup, importBackup,
  } = useApp();
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const [addingMember, setAddingMember] = useState(false);
  const [newMemberName, setNewMemberName] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [closeMonthModal, setCloseMonthModal] = useState(false);

  const [joinCode, setJoinCode] = useState('');
  const [syncBusy, setSyncBusy] = useState(false);
  const [syncMsg, setSyncMsg] = useState('');
  const [backupDate, setBackupDate] = useState<string | null>(null);
  const [backupPaste, setBackupPaste] = useState('');
  const [backupMsg, setBackupMsg] = useState('');
  const [googleUser, setGoogleUser] = useState<GoogleUser | null>(null);
  const [googleMsg, setGoogleMsg] = useState('');

  useEffect(() => {
    getGoogleUser().then(setGoogleUser).catch(() => {});
    const handle = async (url: string | null) => {
      if (!url || !url.includes('auth/callback')) return;
      const user = await handleGoogleCallback(url).catch(() => null);
      if (user) { setGoogleUser(user); setGoogleMsg(''); }
      else setGoogleMsg('Google login did not finish. Check the Supabase Google setup.');
    };
    Linking.getInitialURL().then(handle).catch(() => {});
    const sub = Linking.addEventListener('url', e => handle(e.url));
    return () => sub.remove();
  }, []);

  useEffect(() => { getLocalBackupDate().then(setBackupDate).catch(() => {}); }, [getLocalBackupDate]);

  const handleCreateBackup = async () => {
    try {
      const date = await createLocalBackup();
      setBackupDate(date);
      setBackupMsg('Backup saved on this phone.');
    } catch { setBackupMsg('Could not save backup.'); }
  };
  const confirmRestore = (label: string, action: () => Promise<boolean>) => {
    Alert.alert(label, 'This replaces the names, numbers and expenses currently in the app with the backup. Continue?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Restore', style: 'destructive', onPress: async () => {
        const ok = await action().catch(() => false);
        setBackupMsg(ok ? 'Backup restored.' : 'No valid backup found.');
        if (ok) setBackupPaste('');
      } },
    ]);
  };
  const handleShareBackup = async () => {
    try { await Share.share({ title: 'HomeSplit backup', message: exportBackup() }); }
    catch { setBackupMsg('Could not share backup.'); }
  };

  const handleCreateSync = async () => {
    setSyncBusy(true);
    try { await createSync(); setSyncMsg(''); } catch { setSyncMsg('Could not create sync. Check your connection.'); }
    setSyncBusy(false);
  };
  const handleJoinSync = async () => {
    if (!joinCode.trim()) return;
    setSyncBusy(true);
    try {
      const ok = await joinSync(joinCode);
      setSyncMsg(ok ? 'Joined. Tap your name under Members to set who you are.' : 'Household code not found.');
      if (ok) setJoinCode('');
    } catch { setSyncMsg('Could not join. Check your connection.'); }
    setSyncBusy(false);
  };

  const archives = getMonthlyArchives();
  const activeMonthLabel = getMonthLabel(state.activeMonthKey ?? '');
  const memberCount = (state?.members ?? []).length;

  const handleAddMember = () => {
    const trimmed = newMemberName.trim();
    if (!trimmed) return;
    addMember(trimmed);
    setNewMemberName('');
    setAddingMember(false);
    if (Platform.OS !== 'web') Haptics.notificationAsync?.(Haptics.NotificationFeedbackType.Success);
  };

  const handleEditStart = (id: string, name: string) => {
    setEditingId(id);
    setEditName(name);
  };

  const handleEditSave = () => {
    if (!editingId || !editName.trim()) return;
    updateMember(editingId, editName.trim());
    setEditingId(null);
    setEditName('');
  };

  const handleRemove = (id: string, name: string) => {
    const outstanding = getMemberOutstandingBalance(id);
    const message = outstanding > 0
      ? `${name} has outstanding balances of $${outstanding.toFixed(2)}. Removing them will also remove their expenses and settlements. Continue?`
      : `Remove ${name} from the household? This will also clean up their expenses and settlements.`;

    Alert.alert('Remove Member', message, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Remove', style: 'destructive',
        onPress: () => {
          removeMember(id);
          if (Platform.OS !== 'web') Haptics.notificationAsync?.(Haptics.NotificationFeedbackType.Warning);
        },
      },
    ]);
  };

  const handleCloseMonth = () => {
    setCloseMonthModal(false);
    const result = closeMonth();
    if (result) {
      if (Platform.OS !== 'web') Haptics.notificationAsync?.(Haptics.NotificationFeedbackType.Success);
      Alert.alert('Month Closed', `${result.monthLabel} has been archived. Starting fresh!`);
    }
  };

  const handleReset = () => {
    Alert.alert(
      'Reset All Data',
      'This will clear all expenses, settlements, members, and archived months. You will need to set up again.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Reset', style: 'destructive',
          onPress: () => { resetData(); router.replace('/'); },
        },
      ],
    );
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
      <ScrollView
        style={styles.container}
        contentContainerStyle={{ paddingTop: (insets?.top ?? 0) + 12, paddingBottom: 40 }}
        keyboardShouldPersistTaps="handled"
      >
        {/* Header */}
        <View style={styles.header}>
          <Pressable onPress={() => router.back()} style={styles.backBtn} accessibilityLabel="Go back">
            <MaterialCommunityIcons name="arrow-left" size={24} color={theme.colors.textPrimary} />
          </Pressable>
          <Text style={styles.headerTitle}>Settings</Text>
          <View style={{ width: 44 }} />
        </View>

        {/* ── Manage Members ── */}
        <View style={styles.sectionRow}>
          <Text style={styles.sectionTitle}>Manage Members</Text>
          <View style={styles.countBadge}>
            <Text style={styles.countBadgeText}>{memberCount} member{memberCount !== 1 ? 's' : ''}</Text>
          </View>
        </View>

        <View style={styles.card}>
          {(state?.members ?? []).map((m, idx) => {
            const isCurrentUser = m?.id === state?.currentUserId;
            const isEditing = editingId === m?.id;
            return (
              <View key={m?.id ?? idx} style={[styles.memberRow, idx < memberCount - 1 && styles.memberBorder]}>
                <Pressable
                  onPress={() => router.push(`/member-categories?memberId=${m?.id ?? ''}`)}
                  style={styles.memberTappable}
                  accessibilityLabel={`${m?.name ?? ''} categories`}
                >
                  <Avatar name={m?.name ?? ''} size={36} index={idx} />
                  <View style={{ flex: 1 }}>
                    <Text style={styles.memberName}>{m?.name ?? ''}</Text>
                    <Text style={styles.memberSub}>Tap to manage categories</Text>
                  </View>
                </Pressable>
                {isEditing ? (
                  <View style={styles.editRow}>
                    <TextInput
                      value={editName}
                      onChangeText={setEditName}
                      style={styles.editInput}
                      autoFocus
                      maxLength={30}
                      onSubmitEditing={handleEditSave}
                    />
                    <Pressable onPress={handleEditSave} style={styles.iconBtn} accessibilityLabel="Save">
                      <MaterialCommunityIcons name="check" size={20} color={theme.colors.positive} />
                    </Pressable>
                    <Pressable onPress={() => setEditingId(null)} style={styles.iconBtn} accessibilityLabel="Cancel">
                      <MaterialCommunityIcons name="close" size={20} color={theme.colors.textMuted} />
                    </Pressable>
                  </View>
                ) : (
                  <View style={styles.memberActions}>
                    {isCurrentUser && (
                      <View style={styles.youBadge}>
                        <Text style={styles.youBadgeText}>You</Text>
                      </View>
                    )}
                    <Pressable onPress={() => handleEditStart(m?.id ?? '', m?.name ?? '')} style={styles.iconBtn} accessibilityLabel="Edit member">
                      <MaterialCommunityIcons name="pencil-outline" size={18} color={theme.colors.textMuted} />
                    </Pressable>
                    {!isCurrentUser && (
                      <Pressable onPress={() => handleRemove(m?.id ?? '', m?.name ?? '')} style={styles.iconBtn} accessibilityLabel="Remove member">
                        <MaterialCommunityIcons name="trash-can-outline" size={18} color={theme.colors.negative} />
                      </Pressable>
                    )}
                  </View>
                )}
              </View>
            );
          })}

          {/* Add member row */}
          {addingMember ? (
            <View style={[styles.memberRow, { gap: 8 }]}>
              <MaterialCommunityIcons name="account-plus" size={24} color={theme.colors.primary} />
              <TextInput
                value={newMemberName}
                onChangeText={setNewMemberName}
                placeholder="Enter name..."
                placeholderTextColor={theme.colors.textMuted}
                style={[styles.editInput, { flex: 1 }]}
                autoFocus
                maxLength={30}
                onSubmitEditing={handleAddMember}
              />
              <Pressable onPress={handleAddMember} style={styles.iconBtn} accessibilityLabel="Confirm add">
                <MaterialCommunityIcons name="check" size={20} color={theme.colors.positive} />
              </Pressable>
              <Pressable onPress={() => { setAddingMember(false); setNewMemberName(''); }} style={styles.iconBtn} accessibilityLabel="Cancel add">
                <MaterialCommunityIcons name="close" size={20} color={theme.colors.textMuted} />
              </Pressable>
            </View>
          ) : (
            <Pressable onPress={() => setAddingMember(true)} style={styles.addMemberBtn} accessibilityLabel="Add new member">
              <MaterialCommunityIcons name="plus-circle-outline" size={22} color={theme.colors.primary} />
              <Text style={styles.addMemberText}>Add Member</Text>
            </Pressable>
          )}
        </View>

        {/* ── Monthly Cycle ── */}
        <Text style={styles.sectionTitle}>Monthly Cycle</Text>
        <View style={styles.monthCard}>
          <View style={styles.monthHeader}>
            <MaterialCommunityIcons name="calendar-month" size={22} color={theme.colors.primary} />
            <Text style={styles.monthLabel}>Active: {activeMonthLabel}</Text>
          </View>
          <Text style={styles.monthSub}>
            {(state.expenses ?? []).length} expense{(state.expenses ?? []).length !== 1 ? 's' : ''} · {(state.settlements ?? []).length} settlement{(state.settlements ?? []).length !== 1 ? 's' : ''}
          </Text>
          <Pressable
            onPress={() => setCloseMonthModal(true)}
            style={({ pressed }) => [styles.closeMonthBtn, pressed && { opacity: 0.8 }]}
            accessibilityLabel="Close month"
          >
            <LinearGradient colors={theme.colors.gradientPrimary} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.closeMonthGradient}>
              <MaterialCommunityIcons name="archive-arrow-down" size={18} color="#fff" />
              <Text style={styles.closeMonthBtnText}>Close Month</Text>
            </LinearGradient>
          </Pressable>
        </View>

        {/* ── Monthly History ── */}
        <Text style={styles.sectionTitle}>Monthly History</Text>
        {archives.length > 0 ? (
          <View style={styles.card}>
            {archives.map((arch, idx) => (
              <Pressable
                key={arch.id}
                style={[styles.archiveRow, idx < archives.length - 1 && styles.memberBorder]}
                onPress={() => router.push(`/monthly-detail?id=${arch.id}`)}
                accessibilityLabel={`View ${arch.monthLabel}`}
              >
                <View style={styles.archiveIcon}>
                  <MaterialCommunityIcons name="archive" size={20} color={theme.colors.primary} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.archiveMonth}>{arch.monthLabel}</Text>
                  <Text style={styles.archiveSub}>{arch.expenses?.length ?? 0} expenses · ${(arch.totalSpent ?? 0).toFixed(2)}</Text>
                </View>
                <MaterialCommunityIcons name="chevron-right" size={20} color={theme.colors.textMuted} />
              </Pressable>
            ))}
          </View>
        ) : (
          <View style={styles.emptyArchive}>
            <MaterialCommunityIcons name="archive-off-outline" size={32} color={theme.colors.textMuted} />
            <Text style={styles.emptyArchiveText}>No archived months yet</Text>
          </View>
        )}

        {/* ── Sync ── */}
        <Text style={styles.sectionTitle}>Household Sync</Text>
        <View style={[styles.card, { padding: 14, gap: 10 }]}>
          {syncCode ? (
            <>
              <Text style={styles.aboutSub}>Share this code with your household to sync devices:</Text>
              <Text selectable style={styles.aboutText}>{syncCode}</Text>
              {!(state?.members ?? []).some(m => m.id === state.currentUserId) && (
                <>
                  <Text style={styles.aboutSub}>Who are you?</Text>
                  {(state?.members ?? []).map(m => (
                    <Pressable key={m.id} onPress={() => selectMe(m.id)} style={styles.addMemberBtn}>
                      <Text style={styles.memberName}>{m.name}</Text>
                    </Pressable>
                  ))}
                </>
              )}
              <Pressable onPress={leaveSync} style={styles.addMemberBtn}>
                <Text style={styles.memberName}>Stop syncing on this device</Text>
              </Pressable>
            </>
          ) : (
            <>
              <GradientButton title={syncBusy ? 'Working…' : 'Start syncing this household'} onPress={handleCreateSync} />
              <TextInput
                style={styles.editInput}
                value={joinCode}
                onChangeText={setJoinCode}
                placeholder="Or enter a household code"
                placeholderTextColor={theme.colors.textMuted}
                autoCapitalize="none"
                autoCorrect={false}
              />
              <GradientButton title="Join household" onPress={handleJoinSync} />
            </>
          )}
          {!!syncMsg && <Text style={styles.aboutSub}>{syncMsg}</Text>}
        </View>

        {/* ── Account ── */}
        <Text style={styles.sectionTitle}>Account</Text>
        <View style={[styles.card, { padding: 14, gap: 10 }]}>
          {googleUser ? (
            <>
              <Text style={styles.aboutSub}>Signed in with Google as {googleUser.email}</Text>
              <Pressable onPress={async () => { await signOutGoogle(); setGoogleUser(null); }} style={styles.addMemberBtn}>
                <Text style={styles.memberName}>Sign out</Text>
              </Pressable>
            </>
          ) : (
            <GradientButton title="Sign in with Google" onPress={() => startGoogleLogin().catch(() => setGoogleMsg('Could not open Google login.'))} />
          )}
          {!!googleMsg && <Text style={styles.aboutSub}>{googleMsg}</Text>}
        </View>

        {/* ── Data ── */}
        <Text style={styles.sectionTitle}>Data</Text>
        <View style={[styles.card, { padding: 14, gap: 10 }]}>
          <Text style={styles.aboutSub}>
            {backupDate ? `Last backup on this phone: ${new Date(backupDate).toLocaleString()}` : 'No backup on this phone yet.'}
          </Text>
          <GradientButton title="Create backup on this phone" onPress={handleCreateBackup} />
          <Pressable onPress={() => confirmRestore('Restore backup', restoreLocalBackup)} style={styles.addMemberBtn}>
            <Text style={styles.memberName}>Restore backup from this phone</Text>
          </Pressable>
          <Pressable onPress={handleShareBackup} style={styles.addMemberBtn}>
            <Text style={styles.memberName}>Share backup to save a copy</Text>
          </Pressable>
          <TextInput
            style={[styles.editInput, { minHeight: 70 }]}
            value={backupPaste}
            onChangeText={setBackupPaste}
            placeholder="Paste a backup here to restore it"
            placeholderTextColor={theme.colors.textMuted}
            autoCapitalize="none"
            autoCorrect={false}
            multiline
          />
          <Pressable onPress={() => backupPaste.trim() && confirmRestore('Restore pasted backup', () => importBackup(backupPaste))} style={styles.addMemberBtn}>
            <Text style={styles.memberName}>Restore pasted backup</Text>
          </Pressable>
          {!!backupMsg && <Text style={styles.aboutSub}>{backupMsg}</Text>}
        </View>
        <Pressable onPress={handleReset} style={styles.resetBtn} accessibilityLabel="Reset all data">
          <MaterialCommunityIcons name="delete-outline" size={22} color={theme.colors.negative} />
          <Text style={styles.resetText}>Reset All Data</Text>
        </Pressable>

        {/* ── About ── */}
        <Text style={styles.sectionTitle}>About</Text>
        <View style={styles.card}>
          <Text style={styles.aboutText}>HouseFlow v1.1.0</Text>
          <Text style={styles.aboutSub}>Split expenses fairly with your household</Text>
        </View>

        {/* Close Month Confirmation Modal */}
        <Modal
          visible={closeMonthModal}
          transparent
          animationType="fade"
          onRequestClose={() => setCloseMonthModal(false)}
        >
          <Pressable style={styles.modalOverlay} onPress={() => setCloseMonthModal(false)}>
            <Pressable style={styles.modalContent} onPress={() => {}}>
              <MaterialCommunityIcons name="archive-arrow-down" size={40} color={theme.colors.primary} style={{ alignSelf: 'center', marginBottom: 12 }} />
              <Text style={styles.modalTitle}>Close {activeMonthLabel}?</Text>
              <Text style={styles.modalDesc}>
                This will archive all expenses and settlements, then reset balances to start a fresh month.
              </Text>
              <View style={styles.modalActions}>
                <Pressable onPress={() => setCloseMonthModal(false)} style={styles.modalCancel}>
                  <Text style={styles.modalCancelText}>Cancel</Text>
                </Pressable>
                <GradientButton title="Close Month" onPress={handleCloseMonth} />
              </View>
            </Pressable>
          </Pressable>
        </Modal>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.colors.background, paddingHorizontal: 20 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 24 },
  backBtn: { padding: 8, minWidth: 44, minHeight: 44, justifyContent: 'center' },
  headerTitle: { color: theme.colors.textPrimary, fontSize: 22, fontWeight: '800' },
  sectionRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 24, marginBottom: 10 },
  sectionTitle: { color: theme.colors.textSecondary, fontSize: 13, fontWeight: '600', textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 10, marginTop: 24 },
  countBadge: {
    backgroundColor: theme.colors.primary + '33', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12,
  },
  countBadgeText: { color: theme.colors.primary, fontSize: 12, fontWeight: '700' },
  card: {
    backgroundColor: theme.colors.card, borderRadius: 16, padding: 4, overflow: 'hidden',
    borderWidth: 1, borderColor: theme.colors.cardBorder,
  },
  memberRow: { flexDirection: 'row', alignItems: 'center', gap: 8, padding: 14, minHeight: 56 },
  memberBorder: { borderBottomWidth: 1, borderBottomColor: theme.colors.cardBorder },
  memberTappable: { flexDirection: 'row', alignItems: 'center', gap: 12, flex: 1 },
  memberName: { color: theme.colors.textPrimary, fontSize: 16, fontWeight: '500' },
  memberSub: { color: theme.colors.textMuted, fontSize: 12, marginTop: 1 },
  memberActions: { flexDirection: 'row', alignItems: 'center', gap: 2 },
  youBadge: { backgroundColor: theme.colors.primary + '33', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12 },
  youBadgeText: { color: theme.colors.primary, fontSize: 12, fontWeight: '600' },
  iconBtn: { padding: 6, minWidth: 34, minHeight: 34, justifyContent: 'center', alignItems: 'center' },
  editRow: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 6 },
  editInput: {
    flex: 1, backgroundColor: theme.colors.inputBg, borderWidth: 1, borderColor: theme.colors.inputBorder,
    borderRadius: 10, paddingHorizontal: 12, paddingVertical: 8, fontSize: 15, color: theme.colors.textPrimary,
  },
  addMemberBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 10, padding: 14,
    borderTopWidth: 1, borderTopColor: theme.colors.cardBorder,
  },
  addMemberText: { color: theme.colors.primary, fontSize: 15, fontWeight: '600' },
  monthCard: {
    backgroundColor: theme.colors.card, borderRadius: 16, padding: 18,
    borderWidth: 1, borderColor: theme.colors.cardBorder,
  },
  monthHeader: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  monthLabel: { color: theme.colors.textPrimary, fontSize: 17, fontWeight: '700' },
  monthSub: { color: theme.colors.textSecondary, fontSize: 14, marginTop: 6, marginBottom: 14 },
  closeMonthBtn: { borderRadius: 12, overflow: 'hidden' },
  closeMonthGradient: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingVertical: 12, gap: 8, borderRadius: 12 },
  closeMonthBtnText: { color: '#fff', fontSize: 15, fontWeight: '700' },
  archiveRow: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14 },
  archiveIcon: {
    width: 40, height: 40, borderRadius: 12, backgroundColor: theme.colors.primary + '1A',
    justifyContent: 'center', alignItems: 'center',
  },
  archiveMonth: { color: theme.colors.textPrimary, fontSize: 16, fontWeight: '600' },
  archiveSub: { color: theme.colors.textSecondary, fontSize: 13, marginTop: 2 },
  emptyArchive: { alignItems: 'center', paddingVertical: 30 },
  emptyArchiveText: { color: theme.colors.textMuted, fontSize: 14, marginTop: 8 },
  resetBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: theme.colors.negative + '1A',
    borderRadius: 16, padding: 16, borderWidth: 1, borderColor: theme.colors.negative + '33',
  },
  resetText: { color: theme.colors.negative, fontSize: 16, fontWeight: '600' },
  aboutText: { color: theme.colors.textPrimary, fontSize: 16, fontWeight: '600', padding: 14 },
  aboutSub: { color: theme.colors.textSecondary, fontSize: 14, paddingHorizontal: 14, paddingBottom: 14 },
  // Modal
  modalOverlay: {
    flex: 1, backgroundColor: 'rgba(0,0,0,0.7)', justifyContent: 'center', alignItems: 'center', padding: 30,
  },
  modalContent: {
    backgroundColor: theme.colors.elevated, borderRadius: 20, padding: 24, width: '100%', maxWidth: 360,
    borderWidth: 1, borderColor: theme.colors.cardBorder,
  },
  modalTitle: { color: theme.colors.textPrimary, fontSize: 20, fontWeight: '800', textAlign: 'center', marginBottom: 8 },
  modalDesc: { color: theme.colors.textSecondary, fontSize: 15, textAlign: 'center', lineHeight: 22, marginBottom: 20 },
  modalActions: { gap: 10 },
  modalCancel: {
    padding: 14, borderRadius: 12, alignItems: 'center',
    backgroundColor: theme.colors.card, borderWidth: 1, borderColor: theme.colors.cardBorder,
  },
  modalCancelText: { color: theme.colors.textSecondary, fontSize: 16, fontWeight: '600' },
});
