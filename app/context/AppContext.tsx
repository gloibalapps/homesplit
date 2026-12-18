import React, { createContext, useContext, useState, useEffect, useCallback, useRef, type ReactNode } from 'react';
import { AppState as RNAppState } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createHousehold, pushHousehold, pullHousehold } from '../utils/sync';
import {
  type AppState, type Member, type Expense, type Settlement, type MonthlyArchive,
  type CategoryType, CATEGORIES, FALLBACK_CATEGORY,
  getCurrentMonthKey, getMonthLabel,
} from '../types';

const STORAGE_KEY = 'homesplit_data';
const SYNC_KEY = 'houseflow_sync_code';
const BACKUP_KEY = 'homesplit_local_backup';

interface AppContextType {
  state: AppState;
  loading: boolean;
  setCurrentUser: (name: string) => void;
  setMembers: (members: Member[]) => void;
  addMember: (name: string) => Member;
  updateMember: (id: string, name: string) => void;
  removeMember: (id: string) => void;
  addExpense: (expense: Expense) => void;
  deleteExpense: (id: string) => void;
  addSettlement: (settlement: Settlement) => void;
  completeOnboarding: (userName: string, members: Member[], expenses: Expense[]) => void;
  resetData: () => void;
  getBalances: () => Record<string, number>;
  getNetBalance: (memberId: string) => number;
  getMemberName: (memberId: string) => string;
  getMemberOutstandingBalance: (memberId: string) => number;
  closeMonth: () => MonthlyArchive | null;
  getMonthlyArchives: () => MonthlyArchive[];
  shouldPromptNewMonth: boolean;
  dismissNewMonthPrompt: () => void;
  getDisabledCategories: (memberId: string) => string[];
  setDisabledCategories: (memberId: string, disabled: string[]) => void;
  getActiveCategories: (memberId: string) => CategoryType[];
  syncCode: string | null;
  createSync: () => Promise<string>;
  joinSync: (code: string) => Promise<boolean>;
  leaveSync: () => Promise<void>;
  selectMe: (memberId: string) => void;
  createLocalBackup: () => Promise<string>;
  restoreLocalBackup: () => Promise<boolean>;
  getLocalBackupDate: () => Promise<string | null>;
  exportBackup: () => string;
  importBackup: (raw: string) => Promise<boolean>;
}

const defaultState: AppState = {
  currentUserId: '',
  members: [],
  expenses: [],
  settlements: [],
  onboardingComplete: false,
  monthlyArchives: [],
  activeMonthKey: getCurrentMonthKey(),
  memberCategoryPrefs: {},
};

const AppContext = createContext<AppContextType | undefined>(undefined);

export function AppProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AppState>(defaultState);
  const [loading, setLoading] = useState(true);
  const [newMonthDismissed, setNewMonthDismissed] = useState(false);

  const [syncCode, setSyncCode] = useState<string | null>(null);
  const syncRef = useRef<string | null>(null);
  const pushTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const stateRef = useRef<AppState>(defaultState);

  const normalise = (parsed: AppState): AppState => ({
    ...parsed,
    monthlyArchives: parsed.monthlyArchives ?? [],
    activeMonthKey: parsed.activeMonthKey ?? getCurrentMonthKey(),
    memberCategoryPrefs: parsed.memberCategoryPrefs ?? {},
  });

  const pullRemote = useCallback(async () => {
    const code = syncRef.current;
    if (!code) return;
    try {
      const remote = await pullHousehold(code);
      if (remote && Object.keys(remote).length > 0) {
        const next = normalise({ ...(remote as AppState), currentUserId: stateRef.current.currentUserId });
        stateRef.current = next;
        setState(next);
        await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      }
    } catch (e) {
      console.warn('Sync pull failed', e);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, []);

  useEffect(() => {
    const sub = RNAppState.addEventListener('change', st => {
      if (st === 'active') pullRemote();
    });
    return () => sub.remove();
  }, [pullRemote]);

  const loadData = async () => {
    try {
      const raw = await AsyncStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as AppState;
        // Ensure arrays exist
        if (!parsed.monthlyArchives) parsed.monthlyArchives = [];
        if (!parsed.activeMonthKey) parsed.activeMonthKey = getCurrentMonthKey();
        if (!parsed.memberCategoryPrefs) parsed.memberCategoryPrefs = {};
        stateRef.current = parsed;
        setState(parsed);
      }
      const code = await AsyncStorage.getItem(SYNC_KEY);
      if (code) {
        syncRef.current = code;
        setSyncCode(code);
        await pullRemote();
      }
    } catch (e) {
      console.warn('Failed to load data', e);
    } finally {
      setLoading(false);
    }
  };

  const persist = async (newState: AppState) => {
    stateRef.current = newState;
    if (syncRef.current) {
      if (pushTimer.current) clearTimeout(pushTimer.current);
      pushTimer.current = setTimeout(() => {
        const code = syncRef.current;
        if (code) pushHousehold(code, stateRef.current).catch(e => console.warn('Sync push failed', e));
      }, 600);
    }
    try {
      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(newState));
    } catch (e) {
      console.warn('Failed to persist data', e);
    }
  };

  const shouldPromptNewMonth = !loading && state.onboardingComplete && !newMonthDismissed &&
    !!state.activeMonthKey && state.activeMonthKey !== getCurrentMonthKey() &&
    ((state.expenses ?? []).length > 0 || (state.settlements ?? []).length > 0);

  const dismissNewMonthPrompt = useCallback(() => {
    setNewMonthDismissed(true);
  }, []);

  const setCurrentUser = useCallback((name: string) => {
    setState(prev => {
      const updated = { ...prev, currentUserId: name };
      persist(updated);
      return updated;
    });
  }, []);

  const setMembers = useCallback((members: Member[]) => {
    setState(prev => {
      const updated = { ...prev, members };
      persist(updated);
      return updated;
    });
  }, []);

  const addMember = useCallback((name: string): Member => {
    const newMember: Member = { id: `m_${Date.now()}`, name };
    setState(prev => {
      const updated = { ...prev, members: [...(prev.members ?? []), newMember] };
      persist(updated);
      return updated;
    });
    return newMember;
  }, []);

  const updateMember = useCallback((id: string, name: string) => {
    setState(prev => {
      const updated = {
        ...prev,
        members: (prev.members ?? []).map(m => m.id === id ? { ...m, name } : m),
      };
      persist(updated);
      return updated;
    });
  }, []);

  const removeMember = useCallback((id: string) => {
    setState(prev => {
      const updated = {
        ...prev,
        members: (prev.members ?? []).filter(m => m.id !== id),
        // Remove member from splitAmong in expenses, remove expenses where they were the payer
        expenses: (prev.expenses ?? []).filter(e => e.paidBy !== id).map(e => ({
          ...e,
          splitAmong: (e.splitAmong ?? []).filter(s => s !== id),
        })).filter(e => (e.splitAmong?.length ?? 0) >= 2),
        // Remove settlements involving the member
        settlements: (prev.settlements ?? []).filter(s => s.fromMemberId !== id && s.toMemberId !== id),
      };
      persist(updated);
      return updated;
    });
  }, []);

  const addExpense = useCallback((expense: Expense) => {
    setState(prev => {
      const updated = { ...prev, expenses: [expense, ...(prev?.expenses ?? [])] };
      persist(updated);
      return updated;
    });
  }, []);

  const deleteExpense = useCallback((id: string) => {
    setState(prev => {
      const updated = { ...prev, expenses: (prev?.expenses ?? []).filter(e => e?.id !== id) };
      persist(updated);
      return updated;
    });
  }, []);

  const addSettlement = useCallback((settlement: Settlement) => {
    setState(prev => {
      const updated = { ...prev, settlements: [settlement, ...(prev?.settlements ?? [])] };
      persist(updated);
      return updated;
    });
  }, []);

  const completeOnboarding = useCallback((userName: string, members: Member[], expenses: Expense[]) => {
    const currentUser = members?.find(m => m?.name === userName);
    const newState: AppState = {
      currentUserId: currentUser?.id ?? '',
      members,
      expenses,
      settlements: [],
      onboardingComplete: true,
      monthlyArchives: [],
      activeMonthKey: getCurrentMonthKey(),
      memberCategoryPrefs: {},
    };
    setState(newState);
    persist(newState);
  }, []);

  const resetData = useCallback(async () => {
    try {
      await AsyncStorage.removeItem(STORAGE_KEY);
      setState(defaultState);
    } catch (e) {
      console.warn('Failed to reset', e);
    }
  }, []);

  const getBalances = useCallback((): Record<string, number> => {
    const balances: Record<string, number> = {};
    const currentUserId = state?.currentUserId ?? '';

    for (const m of (state?.members ?? [])) {
      if (m?.id !== currentUserId) {
        balances[m?.id ?? ''] = 0;
      }
    }

    for (const exp of (state?.expenses ?? [])) {
      const splitCount = exp?.splitAmong?.length ?? 1;
      const perPerson = (exp?.amount ?? 0) / splitCount;

      if (exp?.paidBy === currentUserId) {
        for (const memberId of (exp?.splitAmong ?? [])) {
          if (memberId !== currentUserId && balances[memberId] !== undefined) {
            balances[memberId] += perPerson;
          }
        }
      } else if ((exp?.splitAmong ?? []).includes(currentUserId)) {
        const payerId = exp?.paidBy ?? '';
        if (balances[payerId] !== undefined) {
          balances[payerId] -= perPerson;
        }
      }
    }

    for (const s of (state?.settlements ?? [])) {
      if (s?.fromMemberId === currentUserId && balances[s?.toMemberId ?? ''] !== undefined) {
        balances[s?.toMemberId ?? ''] += (s?.amount ?? 0);
      } else if (s?.toMemberId === currentUserId && balances[s?.fromMemberId ?? ''] !== undefined) {
        balances[s?.fromMemberId ?? ''] -= (s?.amount ?? 0);
      }
    }

    return balances;
  }, [state]);

  const getNetBalance = useCallback((memberId: string): number => {
    const balances = getBalances();
    return balances[memberId] ?? 0;
  }, [getBalances]);

  const getMemberName = useCallback((memberId: string): string => {
    return (state?.members ?? []).find(m => m?.id === memberId)?.name ?? 'Unknown';
  }, [state?.members]);

  const getMemberOutstandingBalance = useCallback((memberId: string): number => {
    // Compute absolute outstanding balance for a member across all relationships
    let total = 0;
    const members = state?.members ?? [];
    const expenses = state?.expenses ?? [];
    const settlements = state?.settlements ?? [];

    for (const other of members) {
      if (other.id === memberId) continue;
      let bal = 0;
      for (const exp of expenses) {
        const splitCount = exp?.splitAmong?.length ?? 1;
        const perPerson = (exp?.amount ?? 0) / splitCount;
        if (exp.paidBy === memberId && (exp.splitAmong ?? []).includes(other.id)) {
          bal += perPerson;
        } else if (exp.paidBy === other.id && (exp.splitAmong ?? []).includes(memberId)) {
          bal -= perPerson;
        }
      }
      for (const s of settlements) {
        if (s.fromMemberId === memberId && s.toMemberId === other.id) bal += s.amount;
        else if (s.fromMemberId === other.id && s.toMemberId === memberId) bal -= s.amount;
      }
      total += Math.abs(bal);
    }
    return total;
  }, [state]);

  const closeMonth = useCallback((): MonthlyArchive | null => {
    const monthKey = state.activeMonthKey ?? getCurrentMonthKey();
    const expenses = state.expenses ?? [];
    const settlements = state.settlements ?? [];
    const members = state.members ?? [];

    if (expenses.length === 0 && settlements.length === 0) return null;

    const totalSpent = expenses.reduce((s, e) => s + (e.amount ?? 0), 0);

    const memberBreakdown = members.map(m => {
      const totalPaid = expenses.filter(e => e.paidBy === m.id).reduce((s, e) => s + (e.amount ?? 0), 0);
      const totalOwed = expenses.filter(e => (e.splitAmong ?? []).includes(m.id))
        .reduce((s, e) => s + ((e.amount ?? 0) / (e.splitAmong?.length ?? 1)), 0);
      return { memberId: m.id, name: m.name, totalPaid, totalOwed };
    });

    const archive: MonthlyArchive = {
      id: `arch_${Date.now()}`,
      monthKey,
      monthLabel: getMonthLabel(monthKey),
      expenses: [...expenses],
      settlements: [...settlements],
      members: [...members],
      totalSpent,
      memberBreakdown,
      closedAt: new Date().toISOString(),
    };

    const newMonthKey = getCurrentMonthKey();
    setState(prev => {
      const updated: AppState = {
        ...prev,
        expenses: [],
        settlements: [],
        monthlyArchives: [...(prev.monthlyArchives ?? []), archive],
        activeMonthKey: newMonthKey,
      };
      persist(updated);
      return updated;
    });
    setNewMonthDismissed(true);
    return archive;
  }, [state]);

  const getMonthlyArchives = useCallback((): MonthlyArchive[] => {
    return [...(state.monthlyArchives ?? [])].sort((a, b) => b.monthKey.localeCompare(a.monthKey));
  }, [state.monthlyArchives]);

  const getDisabledCategories = useCallback((memberId: string): string[] => {
    return (state.memberCategoryPrefs ?? {})[memberId] ?? [];
  }, [state.memberCategoryPrefs]);

  const setDisabledCategories = useCallback((memberId: string, disabled: string[]) => {
    setState(prev => {
      const updated = {
        ...prev,
        memberCategoryPrefs: { ...(prev.memberCategoryPrefs ?? {}), [memberId]: disabled },
      };
      persist(updated);
      return updated;
    });
  }, []);

  const getActiveCategories = useCallback((memberId: string): CategoryType[] => {
    const disabled = new Set((state.memberCategoryPrefs ?? {})[memberId] ?? []);
    const active = CATEGORIES.filter(c => !disabled.has(c));
    // Always ensure at least the fallback category
    if (active.length === 0) return [FALLBACK_CATEGORY];
    return active;
  }, [state.memberCategoryPrefs]);

  const createSync = useCallback(async (): Promise<string> => {
    const code = await createHousehold(stateRef.current);
    await AsyncStorage.setItem(SYNC_KEY, code);
    syncRef.current = code;
    setSyncCode(code);
    return code;
  }, []);

  const joinSync = useCallback(async (raw: string): Promise<boolean> => {
    const code = raw.trim();
    const remote = await pullHousehold(code);
    if (!remote || Object.keys(remote).length === 0) return false;
    await AsyncStorage.setItem(SYNC_KEY, code);
    syncRef.current = code;
    setSyncCode(code);
    const next = normalise({ ...(remote as AppState), currentUserId: '' });
    stateRef.current = next;
    setState(next);
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    return true;
  }, []);

  const leaveSync = useCallback(async () => {
    await AsyncStorage.removeItem(SYNC_KEY);
    syncRef.current = null;
    setSyncCode(null);
  }, []);

  const selectMe = useCallback((memberId: string) => {
    setState(prev => {
      const updated = { ...prev, currentUserId: memberId };
      stateRef.current = updated;
      AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(updated)).catch(() => {});
      return updated;
    });
  }, []);

  const makeBackup = useCallback(() => JSON.stringify({
    app: 'homesplit', version: 1, createdAt: new Date().toISOString(), data: stateRef.current,
  }), []);

  const parseBackup = (raw: string): AppState | null => {
    try {
      const parsed = JSON.parse(raw);
      const data = parsed?.app === 'homesplit' ? parsed.data : parsed;
      if (!data || !Array.isArray(data.members) || !Array.isArray(data.expenses)) return null;
      return normalise(data as AppState);
    } catch { return null; }
  };

  const createLocalBackup = useCallback(async (): Promise<string> => {
    const backup = makeBackup();
    await AsyncStorage.setItem(BACKUP_KEY, backup);
    return JSON.parse(backup).createdAt as string;
  }, [makeBackup]);

  const getLocalBackupDate = useCallback(async (): Promise<string | null> => {
    try {
      const raw = await AsyncStorage.getItem(BACKUP_KEY);
      return raw ? (JSON.parse(raw).createdAt ?? null) : null;
    } catch { return null; }
  }, []);

  const restoreLocalBackup = useCallback(async (): Promise<boolean> => {
    const raw = await AsyncStorage.getItem(BACKUP_KEY);
    const data = raw ? parseBackup(raw) : null;
    if (!data) return false;
    stateRef.current = data;
    setState(data);
    await persist(data);
    return true;
  }, []);

  const exportBackup = useCallback((): string => makeBackup(), [makeBackup]);

  const importBackup = useCallback(async (raw: string): Promise<boolean> => {
    const data = parseBackup(raw.trim());
    if (!data) return false;
    stateRef.current = data;
    setState(data);
    await persist(data);
    return true;
  }, []);

  return (
    <AppContext.Provider value={{
      state, loading, setCurrentUser, setMembers, addMember, updateMember, removeMember,
      addExpense, deleteExpense, addSettlement, completeOnboarding, resetData,
      getBalances, getNetBalance, getMemberName, getMemberOutstandingBalance,
      closeMonth, getMonthlyArchives, shouldPromptNewMonth, dismissNewMonthPrompt,
      getDisabledCategories, setDisabledCategories, getActiveCategories,
      syncCode, createSync, joinSync, leaveSync, selectMe,
      createLocalBackup, restoreLocalBackup, getLocalBackupDate, exportBackup, importBackup,
    }}>
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be inside AppProvider');
  return ctx;
}
