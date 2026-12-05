export type PayerId = 'me' | 'partner';

export interface Category {
  id: string;
  name: string;
  emoji: string;
  color: string;
  bgClass: string;
  textClass: string;
  hidden?: boolean;
}

export interface Expense {
  id: string;
  date: string; // YYYY-MM-DD
  amount: number;
  category: string; // Category.id
  payer: PayerId;
  note: string;
  createdAt: string;
  updatedAt: string;
}

export interface AppSettings {
  meName: string;
  partnerName: string;
  activeUser: PayerId;
  sheetWebAppUrl: string;
  sheetPin: string;
  categories: Category[];
  noteTags: Record<string, string[]>;
  demoLoaded?: boolean;
}

export type SyncMode = 'local' | 'google-sheet';

export type SyncState = 'idle' | 'syncing' | 'synced' | 'offline' | 'error';

export interface PendingOperation {
  id: string;
  type: 'add' | 'update' | 'delete';
  expense?: Expense;
  expenseId?: string;
  timestamp: string;
}

export interface CategoryStat {
  category: Category;
  total: number;
  count: number;
  percentage: number;
  prevTotal: number;
  delta: number;
}

export interface MonthlySummary {
  monthKey: string; // YYYY-MM
  total: number;
  count: number;
  meTotal: number;
  meCount: number;
  partnerTotal: number;
  partnerCount: number;
  prevMonthTotal: number;
  deltaAmount: number;
  deltaPercent: number | null;
  categoryStats: CategoryStat[];
  biggestExpense: Expense | null;
  dailyAverage: number;
  daysElapsed: number;
}

export interface MonthlyTrendPoint {
  monthKey: string;
  label: string;
  meTotal: number;
  partnerTotal: number;
  total: number;
}
