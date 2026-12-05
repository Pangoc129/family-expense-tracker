import {
  DEFAULT_CATEGORIES,
  QUICK_NOTE_SUGGESTIONS,
} from '../constants/categories.ts';
import type { AppSettings, Expense, PendingOperation } from '../types.ts';
import { generateDemoExpenses } from '../utils/demoData.ts';

const EXPENSES_KEY = 'family_expense_items_v1';
const SETTINGS_KEY = 'family_expense_settings_v1';
const PENDING_OPS_KEY = 'family_expense_pending_ops_v1';

export function cloneDefaultNoteTags(): Record<string, string[]> {
  const result: Record<string, string[]> = {};
  for (const [k, list] of Object.entries(QUICK_NOTE_SUGGESTIONS)) {
    result[k] = [...list];
  }
  return result;
}

export function getDefaultSettings(): AppSettings {
  return {
    meName: '老公',
    partnerName: '老婆',
    activeUser: 'me',
    sheetWebAppUrl: '',
    sheetPin: '',
    categories: DEFAULT_CATEGORIES,
    noteTags: cloneDefaultNoteTags(),
    demoLoaded: true,
  };
}

export function loadInitialData(): {
  expenses: Expense[];
  settings: AppSettings;
  pendingOps: PendingOperation[];
} {
  try {
    const rawSettings = localStorage.getItem(SETTINGS_KEY);
    const rawExpenses = localStorage.getItem(EXPENSES_KEY);
    const rawPending = localStorage.getItem(PENDING_OPS_KEY);

    if (!rawSettings && !rawExpenses) {
      const settings = getDefaultSettings();
      const expenses = generateDemoExpenses();
      saveSettings(settings);
      saveExpenses(expenses);
      return { expenses, settings, pendingOps: [] };
    }

    const parsedSettings = rawSettings ? JSON.parse(rawSettings) : {};
    const defaultTags = cloneDefaultNoteTags();
    const mergedTags =
      parsedSettings?.noteTags && typeof parsedSettings.noteTags === 'object'
        ? { ...defaultTags, ...parsedSettings.noteTags }
        : defaultTags;

    const settings: AppSettings = {
      ...getDefaultSettings(),
      ...parsedSettings,
      categories:
        Array.isArray(parsedSettings?.categories) && parsedSettings.categories.length > 0
          ? parsedSettings.categories
          : DEFAULT_CATEGORIES,
      noteTags: mergedTags,
    };

    const expenses: Expense[] = rawExpenses ? JSON.parse(rawExpenses) : [];
    const pendingOps: PendingOperation[] = rawPending ? JSON.parse(rawPending) : [];
    return {
      expenses: Array.isArray(expenses) ? expenses : [],
      settings,
      pendingOps: Array.isArray(pendingOps) ? pendingOps : [],
    };
  } catch {
    return {
      expenses: [],
      settings: getDefaultSettings(),
      pendingOps: [],
    };
  }
}

export function saveExpenses(expenses: Expense[]): void {
  try {
    localStorage.setItem(EXPENSES_KEY, JSON.stringify(expenses));
  } catch {
    // Ignore quota errors in restricted browsing modes
  }
}

export function saveSettings(settings: AppSettings): void {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // Ignore
  }
}

export function savePendingOps(ops: PendingOperation[]): void {
  try {
    localStorage.setItem(PENDING_OPS_KEY, JSON.stringify(ops));
  } catch {
    // Ignore
  }
}
