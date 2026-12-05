import { useCallback, useEffect, useRef, useState } from 'react';
import {
  BarChart3,
  Cloud,
  CloudOff,
  ListOrdered,
  Plus,
  RefreshCw,
  Settings,
} from 'lucide-react';
import { ExpensesTab } from './components/ExpensesTab.tsx';
import { QuickAddModal } from './components/QuickAddModal.tsx';
import { ReviewTab } from './components/ReviewTab.tsx';
import { SettingsTab } from './components/SettingsTab.tsx';
import {
  batchSyncToSheet,
  deleteExpenseFromSheet,
  fetchFromGoogleSheet,
  importAllToSheet,
  pingGoogleSheet,
  pushExpenseToSheet,
  saveSettingsToSheet,
} from './services/googleSheets.ts';
import {
  loadInitialData,
  saveExpenses,
  savePendingOps,
  saveSettings,
} from './services/storage.ts';
import type {
  AppSettings,
  Expense,
  PayerId,
  PendingOperation,
  SyncState,
} from './types.ts';
import { generateDemoExpenses } from './utils/demoData.ts';
import { generateExpenseId, getCurrentMonthKey } from './utils/format.ts';

type TabId = 'expenses' | 'review' | 'settings';

export function App() {
  const initialRef = useRef<ReturnType<typeof loadInitialData> | null>(null);
  if (!initialRef.current) {
    initialRef.current = loadInitialData();
  }

  const [expenses, setExpenses] = useState<Expense[]>(initialRef.current.expenses);
  const [settings, setSettings] = useState<AppSettings>(initialRef.current.settings);
  const [pendingOps, setPendingOps] = useState<PendingOperation[]>(
    initialRef.current.pendingOps
  );

  const [activeTab, setActiveTab] = useState<TabId>('expenses');
  const [selectedMonth, setSelectedMonth] = useState<string>(getCurrentMonthKey());
  const [modalOpen, setModalOpen] = useState(false);
  const [editingExpense, setEditingExpense] = useState<Expense | null>(null);

  const [syncState, setSyncState] = useState<SyncState>(
    initialRef.current.settings.sheetWebAppUrl ? 'idle' : 'offline'
  );
  const [lastSyncError, setLastSyncError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const toastTimerRef = useRef<number | null>(null);
  const showToast = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 2600);
  }, []);

  // Persist local state
  useEffect(() => {
    saveExpenses(expenses);
  }, [expenses]);

  useEffect(() => {
    saveSettings(settings);
  }, [settings]);

  useEffect(() => {
    savePendingOps(pendingOps);
  }, [pendingOps]);

  const syncWithSheet = useCallback(
    async (overrideUrl?: string, overridePin?: string) => {
      const url = (overrideUrl ?? settings.sheetWebAppUrl).trim();
      const pin = overridePin ?? settings.sheetPin;
      if (!url) return;

      setSyncState('syncing');
      setLastSyncError(null);
      try {
        if (pendingOps.length > 0) {
          const batchRes = await batchSyncToSheet(url, pin, pendingOps);
          setPendingOps([]);
          if (batchRes.expenses) {
            setExpenses(batchRes.expenses);
          }
        }
        const data = await fetchFromGoogleSheet(url, pin);
        if (data.expenses) {
          setExpenses(data.expenses);
        }
        if (data.settings) {
          setSettings((prev) => ({
            ...prev,
            meName: data.settings?.meName || prev.meName,
            partnerName: data.settings?.partnerName || prev.partnerName,
            categories:
              Array.isArray(data.settings?.categories) &&
              data.settings.categories.length > 0
                ? data.settings.categories
                : prev.categories,
            noteTags:
              data.settings?.noteTags && typeof data.settings.noteTags === 'object'
                ? { ...prev.noteTags, ...data.settings.noteTags }
                : prev.noteTags,
          }));
        }
        setSyncState('synced');
      } catch (err) {
        const msg = err instanceof Error ? err.message : '同步失敗';
        setSyncState('error');
        setLastSyncError(msg);
      }
    },
    [settings.sheetWebAppUrl, settings.sheetPin, pendingOps]
  );

  // Initial remote sync & online listener
  useEffect(() => {
    if (settings.sheetWebAppUrl) {
      syncWithSheet();
    }
    const handleOnline = () => {
      if (settings.sheetWebAppUrl) {
        syncWithSheet();
      }
    };
    window.addEventListener('online', handleOnline);
    return () => window.removeEventListener('online', handleOnline);
  }, []); // run once on mount; syncWithSheet reads initial configured URL

  const queuePendingOp = (op: PendingOperation) => {
    setPendingOps((prev) => [...prev, op]);
  };

  const handleSaveExpense = async (data: {
    id?: string;
    amount: number;
    category: string;
    payer: PayerId;
    date: string;
    note: string;
  }) => {
    const nowIso = new Date().toISOString();
    const isEdit = Boolean(data.id);

    let targetExpense: Expense;
    if (isEdit && data.id) {
      const existing = expenses.find((e) => e.id === data.id);
      targetExpense = {
        id: data.id,
        date: data.date,
        amount: data.amount,
        category: data.category,
        payer: data.payer,
        note: data.note,
        createdAt: existing?.createdAt || nowIso,
        updatedAt: nowIso,
      };
      setExpenses((prev) =>
        prev.map((e) => (e.id === data.id ? targetExpense : e))
      );
    } else {
      targetExpense = {
        id: generateExpenseId(),
        date: data.date,
        amount: data.amount,
        category: data.category,
        payer: data.payer,
        note: data.note,
        createdAt: nowIso,
        updatedAt: nowIso,
      };
      setExpenses((prev) => [targetExpense, ...prev]);
    }

    setSelectedMonth(targetExpense.date.slice(0, 7));
    setModalOpen(false);
    setEditingExpense(null);
    showToast(isEdit ? '已更新支出記錄' : '已記低支出！');

    const url = settings.sheetWebAppUrl.trim();
    if (url) {
      setSyncState('syncing');
      try {
        await pushExpenseToSheet(
          url,
          settings.sheetPin,
          isEdit ? 'update' : 'add',
          targetExpense
        );
        setSyncState('synced');
        setLastSyncError(null);
      } catch (err) {
        queuePendingOp({
          id: generateExpenseId(),
          type: isEdit ? 'update' : 'add',
          expense: targetExpense,
          timestamp: nowIso,
        });
        setSyncState('error');
        setLastSyncError(err instanceof Error ? err.message : '離線暫存，稍後會同步');
      }
    }
  };

  const handleDeleteExpense = async (id: string) => {
    setExpenses((prev) => prev.filter((e) => e.id !== id));
    setModalOpen(false);
    setEditingExpense(null);
    showToast('已刪除支出');

    const url = settings.sheetWebAppUrl.trim();
    if (url) {
      setSyncState('syncing');
      try {
        await deleteExpenseFromSheet(url, settings.sheetPin, id);
        setSyncState('synced');
        setLastSyncError(null);
      } catch (err) {
        queuePendingOp({
          id: generateExpenseId(),
          type: 'delete',
          expenseId: id,
          timestamp: new Date().toISOString(),
        });
        setSyncState('error');
        setLastSyncError(err instanceof Error ? err.message : '離線暫存刪除');
      }
    }
  };

  const handleUpdateSettings = async (
    patch: Partial<AppSettings>,
    syncRemote = false
  ) => {
    const next = { ...settings, ...patch };
    setSettings(next);

    if (syncRemote && next.sheetWebAppUrl.trim()) {
      try {
        await saveSettingsToSheet(next.sheetWebAppUrl, next.sheetPin, {
          meName: next.meName,
          partnerName: next.partnerName,
          categories: next.categories,
          noteTags: next.noteTags,
        });
        showToast('設定已同步到 Google Sheet');
      } catch {
        showToast('本機設定已儲存（Google Sheet 同步失敗）');
      }
    } else if (syncRemote) {
      showToast('設定已儲存');
    }
  };

  const handleAddNoteTag = (categoryId: string, tag: string) => {
    const clean = tag.trim();
    if (!clean) return;
    const current = settings.noteTags[categoryId] || [];
    if (current.includes(clean)) return;
    const nextTags = {
      ...settings.noteTags,
      [categoryId]: [...current, clean],
    };
    handleUpdateSettings({ noteTags: nextTags }, true);
    showToast(`已新增標籤「${clean}」`);
  };

  const handleRemoveNoteTag = (categoryId: string, tag: string) => {
    const current = settings.noteTags[categoryId] || [];
    const nextTags = {
      ...settings.noteTags,
      [categoryId]: current.filter((t) => t !== tag),
    };
    handleUpdateSettings({ noteTags: nextTags }, true);
  };

  const handleTestAndConnectSheet = async (url: string, pin: string) => {
    setLastSyncError(null);
    try {
      const ping = await pingGoogleSheet(url, pin);
      const nextSettings: AppSettings = {
        ...settings,
        sheetWebAppUrl: url.trim(),
        sheetPin: pin,
      };
      setSettings(nextSettings);

      const remote = await fetchFromGoogleSheet(url.trim(), pin);
      const remoteExpenses = remote.expenses || [];

      if (remoteExpenses.length === 0 && expenses.length > 0 && !settings.demoLoaded) {
        await importAllToSheet(url.trim(), pin, expenses);
        showToast(`已連接「${ping.sheetName}」並上傳現有記錄！`);
      } else if (remoteExpenses.length > 0) {
        setExpenses(remoteExpenses);
        if (remote.settings) {
          setSettings((prev) => ({
            ...prev,
            sheetWebAppUrl: url.trim(),
            sheetPin: pin,
            meName: remote.settings?.meName || prev.meName,
            partnerName: remote.settings?.partnerName || prev.partnerName,
            categories:
              Array.isArray(remote.settings?.categories) &&
              remote.settings.categories.length > 0
                ? remote.settings.categories
                : prev.categories,
            noteTags:
              remote.settings?.noteTags && typeof remote.settings.noteTags === 'object'
                ? { ...prev.noteTags, ...remote.settings.noteTags }
                : prev.noteTags,
          }));
        }
        showToast(`已連接「${ping.sheetName}」，讀取 ${remoteExpenses.length} 筆記錄！`);
      } else {
        // Fresh empty sheet and only demo data locally: clear demo data so sheet starts clean
        if (settings.demoLoaded) {
          setExpenses([]);
          setSettings((prev) => ({ ...prev, demoLoaded: false }));
        }
        await saveSettingsToSheet(url.trim(), pin, {
          meName: nextSettings.meName,
          partnerName: nextSettings.partnerName,
          categories: nextSettings.categories,
          noteTags: nextSettings.noteTags,
        });
        showToast(`已成功連接「${ping.sheetName}」！`);
      }

      setPendingOps([]);
      setSyncState('synced');
    } catch (err) {
      const msg = err instanceof Error ? err.message : '連線失敗';
      setLastSyncError(msg);
      setSyncState('error');
      showToast(msg);
    }
  };

  const handlePullFromSheet = async () => {
    await syncWithSheet();
    showToast('已從 Google Sheet 更新最新記錄');
  };

  const handlePushAllToSheet = async () => {
    if (!settings.sheetWebAppUrl.trim()) return;
    setSyncState('syncing');
    try {
      const res = await importAllToSheet(
        settings.sheetWebAppUrl,
        settings.sheetPin,
        expenses
      );
      if (res.expenses) setExpenses(res.expenses);
      setPendingOps([]);
      setSyncState('synced');
      setLastSyncError(null);
      showToast('已將本機記錄同步至 Google Sheet');
    } catch (err) {
      const msg = err instanceof Error ? err.message : '上傳失敗';
      setSyncState('error');
      setLastSyncError(msg);
      showToast(msg);
    }
  };

  const handleDisconnectSheet = () => {
    setSettings((prev) => ({ ...prev, sheetWebAppUrl: '', sheetPin: '' }));
    setPendingOps([]);
    setSyncState('offline');
    setLastSyncError(null);
    showToast('已斷開 Google Sheet 連線');
  };

  const handleLoadDemoData = () => {
    const demo = generateDemoExpenses();
    setExpenses(demo);
    setSettings((prev) => ({ ...prev, demoLoaded: true }));
    setSelectedMonth(getCurrentMonthKey());
    showToast('已載入示範數據');
  };

  const handleClearAllData = () => {
    setExpenses([]);
    setPendingOps([]);
    setSettings((prev) => ({ ...prev, demoLoaded: false }));
    showToast('已清空本機所有支出記錄');
  };

  const activeUserLabel =
    settings.activeUser === 'me' ? settings.meName : settings.partnerName;

  return (
    <div className="min-h-dvh bg-stone-50 text-stone-900 flex flex-col">
      {/* Top App Header */}
      <header className="sticky top-0 z-30 bg-stone-50/90 backdrop-blur-md border-b border-stone-200/70 pt-[env(safe-area-inset-top)]">
        <div className="max-w-md mx-auto px-4 h-14 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="w-8 h-8 rounded-xl bg-teal-700 text-white flex items-center justify-center text-base shadow-2xs">
              🏠
            </span>
            <div>
              <h1 className="text-base font-extrabold tracking-tight text-stone-900 leading-tight">
                屋企記賬
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Active user quick switch */}
            <button
              type="button"
              onClick={() => {
                const nextUser: PayerId =
                  settings.activeUser === 'me' ? 'partner' : 'me';
                handleUpdateSettings({ activeUser: nextUser }, false);
                showToast(
                  `已切換為「${nextUser === 'me' ? settings.meName : settings.partnerName}」`
                );
              }}
              className={`px-2.5 py-1 rounded-full text-xs font-bold border transition-colors ${
                settings.activeUser === 'me'
                  ? 'bg-teal-50 text-teal-800 border-teal-200'
                  : 'bg-rose-50 text-rose-700 border-rose-200'
              }`}
              title="點擊切換目前使用者"
            >
              我係 {activeUserLabel}
            </button>

            {/* Sync Status Pill */}
            {settings.sheetWebAppUrl ? (
              <button
                type="button"
                onClick={() => syncWithSheet()}
                className={`p-2 rounded-full border transition-colors ${
                  syncState === 'error'
                    ? 'bg-red-50 text-red-600 border-red-200'
                    : 'bg-white text-teal-700 border-stone-200 hover:bg-stone-50'
                }`}
                aria-label="同步 Google Sheet"
                title="點擊立即同步 Google Sheet"
              >
                {syncState === 'syncing' ? (
                  <RefreshCw className="w-4 h-4 animate-spin" />
                ) : (
                  <Cloud className="w-4 h-4" />
                )}
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setActiveTab('settings')}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-stone-200/70 text-stone-600 text-[11px] font-semibold hover:bg-stone-200"
                title="前往設定連接 Google Sheet"
              >
                <CloudOff className="w-3.5 h-3.5" />
                本機
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 w-full max-w-md mx-auto px-4 pt-4">
        {activeTab === 'expenses' && (
          <ExpensesTab
            expenses={expenses}
            categories={settings.categories}
            monthKey={selectedMonth}
            meName={settings.meName}
            partnerName={settings.partnerName}
            onChangeMonth={setSelectedMonth}
            onEditExpense={(exp) => {
              setEditingExpense(exp);
              setModalOpen(true);
            }}
            onOpenAdd={() => {
              setEditingExpense(null);
              setModalOpen(true);
            }}
            onGoToReview={() => setActiveTab('review')}
          />
        )}

        {activeTab === 'review' && (
          <ReviewTab
            expenses={expenses}
            categories={settings.categories}
            monthKey={selectedMonth}
            meName={settings.meName}
            partnerName={settings.partnerName}
            onChangeMonth={setSelectedMonth}
            onEditExpense={(exp) => {
              setEditingExpense(exp);
              setModalOpen(true);
            }}
          />
        )}

        {activeTab === 'settings' && (
          <SettingsTab
            settings={settings}
            expenses={expenses}
            pendingCount={pendingOps.length}
            syncState={syncState}
            lastSyncError={lastSyncError}
            onUpdateSettings={handleUpdateSettings}
            onTestAndConnectSheet={handleTestAndConnectSheet}
            onPullFromSheet={handlePullFromSheet}
            onPushAllToSheet={handlePushAllToSheet}
            onDisconnectSheet={handleDisconnectSheet}
            onLoadDemoData={handleLoadDemoData}
            onClearAllData={handleClearAllData}
          />
        )}
      </main>

      {/* Floating Quick-Add Button */}
      {activeTab !== 'settings' && (
        <div className="fixed bottom-[calc(4.75rem+env(safe-area-inset-bottom))] inset-x-0 z-30 pointer-events-none">
          <div className="max-w-md mx-auto px-4 flex justify-end">
            <button
              type="button"
              onClick={() => {
                setEditingExpense(null);
                setModalOpen(true);
              }}
              className="pointer-events-auto inline-flex items-center gap-1.5 px-5 py-3.5 rounded-full bg-teal-700 hover:bg-teal-800 active:scale-95 text-white font-bold text-sm shadow-lg shadow-teal-900/25 transition-all"
            >
              <Plus className="w-5 h-5 stroke-[2.5]" />
              記一筆
            </button>
          </div>
        </div>
      )}

      {/* Toast Notification */}
      {toast && (
        <div className="fixed top-16 inset-x-0 z-50 flex justify-center px-4 pointer-events-none">
          <div className="px-4 py-2 rounded-full bg-stone-900/90 text-white text-xs font-semibold shadow-lg backdrop-blur-xs">
            {toast}
          </div>
        </div>
      )}

      {/* Bottom Tab Bar */}
      <nav className="fixed bottom-0 inset-x-0 z-30 bg-white/95 backdrop-blur-md border-t border-stone-200 pb-[env(safe-area-inset-bottom)]">
        <div className="max-w-md mx-auto grid grid-cols-3 h-16">
          {(
            [
              { id: 'expenses', label: '支出明細', icon: ListOrdered },
              { id: 'review', label: '每月 Review', icon: BarChart3 },
              { id: 'settings', label: '設定', icon: Settings },
            ] as const
          ).map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`flex flex-col items-center justify-center gap-1 text-[11px] font-semibold transition-colors ${
                  active ? 'text-teal-700' : 'text-stone-400 hover:text-stone-600'
                }`}
              >
                <Icon className={`w-5 h-5 ${active ? 'stroke-[2.4]' : 'stroke-[1.8]'}`} />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Quick Add / Edit Modal */}
      <QuickAddModal
        isOpen={modalOpen}
        editingExpense={editingExpense}
        categories={settings.categories}
        noteTags={settings.noteTags}
        meName={settings.meName}
        partnerName={settings.partnerName}
        defaultPayer={settings.activeUser}
        onClose={() => {
          setModalOpen(false);
          setEditingExpense(null);
        }}
        onSave={handleSaveExpense}
        onDelete={handleDeleteExpense}
        onAddNoteTag={handleAddNoteTag}
        onRemoveNoteTag={handleRemoveNoteTag}
      />
    </div>
  );
}

export default App;
