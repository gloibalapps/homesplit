// ── All 20 categories ──
export type CategoryType =
  | 'Rent/Mortgage'
  | 'Electricity'
  | 'Gas'
  | 'Water'
  | 'Internet & Phone'
  | 'Groceries'
  | 'Dining Out & Takeaway'
  | 'Home Maintenance'
  | 'Insurance'
  | 'Subscriptions & Streaming'
  | 'Transport & Fuel'
  | 'Cleaning & Household Supplies'
  | 'Medical & Pharmacy'
  | 'Clothing'
  | 'Pet Care'
  | 'Education'
  | 'Entertainment & Leisure'
  | 'Travel & Holidays'
  | 'Savings'
  | 'Other/Miscellaneous';

// Legacy category names for backward compatibility with old expenses
export type LegacyCategoryType = 'Food & Dining' | 'Utilities' | 'Rent' | 'Entertainment' | 'Transportation' | 'Other';
export type AnyCategoryType = CategoryType | LegacyCategoryType;

export interface CategoryInfo {
  icon: string;
  color: string;
  section: string;
}

export const CATEGORY_CONFIG: Record<string, CategoryInfo> = {
  // ── Home ──
  'Rent/Mortgage':                { icon: 'home-city',               color: '#8B5CF6', section: 'Home' },
  'Electricity':                  { icon: 'lightning-bolt',          color: '#F59E0B', section: 'Home' },
  'Gas':                          { icon: 'fire',                    color: '#EF4444', section: 'Home' },
  'Water':                        { icon: 'water',                   color: '#06B6D4', section: 'Home' },
  'Internet & Phone':             { icon: 'wifi',                    color: '#3B82F6', section: 'Home' },
  'Home Maintenance':             { icon: 'hammer-wrench',           color: '#78716C', section: 'Home' },
  'Cleaning & Household Supplies':{ icon: 'spray-bottle',            color: '#14B8A6', section: 'Home' },
  // ── Food ──
  'Groceries':                    { icon: 'cart',                    color: '#10B981', section: 'Food' },
  'Dining Out & Takeaway':        { icon: 'silverware-fork-knife',   color: '#F97316', section: 'Food' },
  // ── Lifestyle ──
  'Subscriptions & Streaming':    { icon: 'television-play',         color: '#EC4899', section: 'Lifestyle' },
  'Transport & Fuel':             { icon: 'car',                     color: '#6366F1', section: 'Lifestyle' },
  'Entertainment & Leisure':      { icon: 'movie-open',              color: '#D946EF', section: 'Lifestyle' },
  'Clothing':                     { icon: 'tshirt-crew',             color: '#F43F5E', section: 'Lifestyle' },
  'Pet Care':                     { icon: 'paw',                     color: '#A3E635', section: 'Lifestyle' },
  'Education':                    { icon: 'school',                  color: '#0EA5E9', section: 'Lifestyle' },
  'Travel & Holidays':            { icon: 'airplane',                color: '#2DD4BF', section: 'Lifestyle' },
  'Medical & Pharmacy':           { icon: 'hospital-box',            color: '#FB7185', section: 'Lifestyle' },
  // ── Finance ──
  'Insurance':                    { icon: 'shield-check',            color: '#22C55E', section: 'Finance' },
  'Savings':                      { icon: 'piggy-bank',              color: '#FBBF24', section: 'Finance' },
  'Other/Miscellaneous':          { icon: 'dots-horizontal-circle',  color: '#6B7280', section: 'Finance' },
  // ── Legacy mappings (for old expenses) ──
  'Food & Dining':                { icon: 'silverware-fork-knife',   color: '#F97316', section: 'Food' },
  'Utilities':                    { icon: 'lightning-bolt',          color: '#3B82F6', section: 'Home' },
  'Rent':                         { icon: 'home-city',               color: '#8B5CF6', section: 'Home' },
  'Entertainment':                { icon: 'movie-open',              color: '#D946EF', section: 'Lifestyle' },
  'Transportation':               { icon: 'car',                     color: '#6366F1', section: 'Lifestyle' },
  'Other':                        { icon: 'dots-horizontal-circle',  color: '#6B7280', section: 'Finance' },
};

// The canonical 20 categories list (order matches sections)
export const CATEGORIES: CategoryType[] = [
  'Rent/Mortgage', 'Electricity', 'Gas', 'Water', 'Internet & Phone', 'Home Maintenance', 'Cleaning & Household Supplies',
  'Groceries', 'Dining Out & Takeaway',
  'Subscriptions & Streaming', 'Transport & Fuel', 'Entertainment & Leisure', 'Clothing', 'Pet Care', 'Education', 'Travel & Holidays', 'Medical & Pharmacy',
  'Insurance', 'Savings', 'Other/Miscellaneous',
];

// Sections with their categories for grouped UI
export const CATEGORY_SECTIONS: { title: string; categories: CategoryType[] }[] = [
  { title: 'Home', categories: ['Rent/Mortgage', 'Electricity', 'Gas', 'Water', 'Internet & Phone', 'Home Maintenance', 'Cleaning & Household Supplies'] },
  { title: 'Food', categories: ['Groceries', 'Dining Out & Takeaway'] },
  { title: 'Lifestyle', categories: ['Subscriptions & Streaming', 'Transport & Fuel', 'Entertainment & Leisure', 'Clothing', 'Pet Care', 'Education', 'Travel & Holidays', 'Medical & Pharmacy'] },
  { title: 'Finance', categories: ['Insurance', 'Savings', 'Other/Miscellaneous'] },
];

export const FALLBACK_CATEGORY: CategoryType = 'Other/Miscellaneous';

export interface Member {
  id: string;
  name: string;
}

// Per-member category preferences: memberId → Set of disabled category names
export type MemberCategoryPrefs = Record<string, string[]>; // memberId → disabled categories

export interface Expense {
  id: string;
  amount: number;
  description: string;
  category: string; // CategoryType or legacy
  paidBy: string;
  splitAmong: string[];
  date: string;
}

export interface Settlement {
  id: string;
  fromMemberId: string;
  toMemberId: string;
  amount: number;
  note?: string;
  date: string;
}

export interface MonthlySummaryMember {
  memberId: string;
  name: string;
  totalPaid: number;
  totalOwed: number;
}

export interface MonthlyArchive {
  id: string;
  monthKey: string;
  monthLabel: string;
  expenses: Expense[];
  settlements: Settlement[];
  members: Member[];
  totalSpent: number;
  memberBreakdown: MonthlySummaryMember[];
  closedAt: string;
}

export interface AppState {
  currentUserId: string;
  members: Member[];
  expenses: Expense[];
  settlements: Settlement[];
  onboardingComplete: boolean;
  monthlyArchives?: MonthlyArchive[];
  activeMonthKey?: string;
  memberCategoryPrefs?: MemberCategoryPrefs;
}

export function getCurrentMonthKey(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
}

export function getMonthLabel(monthKey: string): string {
  const [year, month] = monthKey.split('-');
  const months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  return `${months[parseInt(month, 10) - 1] ?? 'Unknown'} ${year}`;
}

/** Get the CategoryInfo for any category string, with a safe fallback */
export function getCategoryInfo(category: string): CategoryInfo {
  return CATEGORY_CONFIG[category] ?? CATEGORY_CONFIG['Other/Miscellaneous'];
}
