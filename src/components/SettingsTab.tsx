import React, { useState } from 'react';
import {
  Check,
  ChevronDown,
  ChevronUp,
  Cloud,
  CloudOff,
  Copy,
  Download,
  ExternalLink,
  Plus,
  RefreshCw,
  Trash2,
  Upload,
  Users,
  X,
} from 'lucide-react';
import { CODE_GS_TEMPLATE } from '../constants/appsScriptTemplate.ts';
import { CUSTOM_COLOR_PRESETS } from '../constants/categories.ts';
import type { AppSettings, Category, Expense, PayerId, SyncState } from '../types.ts';
import { buildCsvContent } from '../utils/format.ts';

interface SettingsTabProps {
  settings: AppSettings;
  expenses: Expense[];
  pendingCount: number;
  syncState: SyncState;
  lastSyncError: string | null;
  onUpdateSettings: (patch: Partial<AppSettings>, syncRemote?: boolean) => void;
  onTestAndConnectSheet: (url: string, pin: string) => Promise<void>;
  onPullFromSheet: () => Promise<void>;
  onPushAllToSheet: () => Promise<void>;
  onDisconnectSheet: () => void;
  onLoadDemoData: () => void;
  onClearAllData: () => void;
}

export const SettingsTab: React.FC<SettingsTabProps> = ({
  settings,
  expenses,
  pendingCount,
  syncState,
  lastSyncError,
  onUpdateSettings,
  onTestAndConnectSheet,
  onPullFromSheet,
  onPushAllToSheet,
  onDisconnectSheet,
  onLoadDemoData,
  onClearAllData,
}) => {
  const [meNameInput, setMeNameInput] = useState(settings.meName);
  const [partnerNameInput, setPartnerNameInput] = useState(settings.partnerName);
  const [urlInput, setUrlInput] = useState(settings.sheetWebAppUrl);
  const [pinInput, setPinInput] = useState(settings.sheetPin);

  const [showGuide, setShowGuide] = useState(!settings.sheetWebAppUrl);
  const [copiedCode, setCopiedCode] = useState(false);
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [confirmClear, setConfirmClear] = useState(false);

  // New custom category state
  const [newCatEmoji, setNewCatEmoji] = useState('☕');
  const [newCatName, setNewCatName] = useState('');

  // Custom note tags management state
  const [selectedTagCatId, setSelectedTagCatId] = useState(
    settings.categories[0]?.id || 'food'
  );
  const [newSettingTag, setNewSettingTag] = useState('');

  const isSheetConnected = Boolean(settings.sheetWebAppUrl.trim());

  const handleSaveNames = () => {
    const cleanMe = meNameInput.trim() || '老公';
    const cleanPartner = partnerNameInput.trim() || '老婆';
    setMeNameInput(cleanMe);
    setPartnerNameInput(cleanPartner);
    onUpdateSettings({ meName: cleanMe, partnerName: cleanPartner }, true);
  };

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(CODE_GS_TEMPLATE);
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 2500);
    } catch {
      // Fallback textarea copy
      const ta = document.createElement('textarea');
      ta.value = CODE_GS_TEMPLATE;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 2500);
    }
  };

  const handleConnect = async () => {
    setBusyAction('connect');
    try {
      await onTestAndConnectSheet(urlInput, pinInput);
    } finally {
      setBusyAction(null);
    }
  };

  const handlePull = async () => {
    setBusyAction('pull');
    try {
      await onPullFromSheet();
    } finally {
      setBusyAction(null);
    }
  };

  const handlePushAll = async () => {
    setBusyAction('push');
    try {
      await onPushAllToSheet();
    } finally {
      setBusyAction(null);
    }
  };

  const handleAddCategory = (e: React.FormEvent) => {
    e.preventDefault();
    const name = newCatName.trim();
    if (!name) return;
    const preset =
      CUSTOM_COLOR_PRESETS[settings.categories.length % CUSTOM_COLOR_PRESETS.length];
    const newCat: Category = {
      id: `custom_${Date.now().toString(36)}`,
      name,
      emoji: newCatEmoji.trim() || '🏷️',
      color: preset.color,
      bgClass: preset.bgClass,
      textClass: preset.textClass,
    };
    onUpdateSettings({ categories: [...settings.categories, newCat] }, true);
    setNewCatName('');
  };

  const toggleCategoryHidden = (catId: string) => {
    const visibleCount = settings.categories.filter((c) => !c.hidden).length;
    const target = settings.categories.find((c) => c.id === catId);
    if (target && !target.hidden && visibleCount <= 1) return;

    const updated = settings.categories.map((c) =>
      c.id === catId ? { ...c, hidden: !c.hidden } : c
    );
    onUpdateSettings({ categories: updated }, true);
  };

  const activeTagList = settings.noteTags[selectedTagCatId] || [];

  const handleAddSettingTag = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = newSettingTag.trim();
    if (!clean) return;
    const current = settings.noteTags[selectedTagCatId] || [];
    if (current.includes(clean)) {
      setNewSettingTag('');
      return;
    }
    onUpdateSettings(
      {
        noteTags: {
          ...settings.noteTags,
          [selectedTagCatId]: [...current, clean],
        },
      },
      true
    );
    setNewSettingTag('');
  };

  const handleRemoveSettingTag = (tagToRemove: string) => {
    const current = settings.noteTags[selectedTagCatId] || [];
    onUpdateSettings(
      {
        noteTags: {
          ...settings.noteTags,
          [selectedTagCatId]: current.filter((t) => t !== tagToRemove),
        },
      },
      true
    );
  };

  const handleExportAllCsv = () => {
    const csv = buildCsvContent(
      expenses,
      settings.categories,
      settings.meName,
      settings.partnerName
    );
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `屋企記賬_全部記錄.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-4 pb-24">
      {/* Device Identity & Names */}
      <section className="bg-white border border-stone-200/80 rounded-2xl p-5 shadow-2xs space-y-4">
        <div className="flex items-center gap-2">
          <Users className="w-4 h-4 text-teal-700" />
          <h2 className="text-sm font-bold text-stone-900">屋企成員設定</h2>
        </div>

        <div>
          <label className="text-xs font-medium text-stone-500 block mb-1.5">
            我喺呢部電話係邊個？（記賬時會預設揀呢位）
          </label>
          <div className="grid grid-cols-2 gap-2 p-1 bg-stone-100 rounded-xl">
            {(['me', 'partner'] as PayerId[]).map((pid) => {
              const label = pid === 'me' ? settings.meName : settings.partnerName;
              const active = settings.activeUser === pid;
              return (
                <button
                  key={pid}
                  type="button"
                  onClick={() => onUpdateSettings({ activeUser: pid }, false)}
                  className={`py-2 rounded-lg text-sm font-bold transition-all ${
                    active
                      ? pid === 'me'
                        ? 'bg-teal-700 text-white shadow-xs'
                        : 'bg-rose-500 text-white shadow-xs'
                      : 'text-stone-600'
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <div>
            <label className="text-xs font-medium text-stone-500 block mb-1">
              成員 1 名稱
            </label>
            <input
              type="text"
              value={meNameInput}
              onChange={(e) => setMeNameInput(e.target.value)}
              onBlur={handleSaveNames}
              className="w-full px-3 py-2 rounded-xl border border-stone-200 text-sm text-stone-900 focus:outline-none focus:border-teal-600"
            />
          </div>
          <div>
            <label className="text-xs font-medium text-stone-500 block mb-1">
              成員 2 名稱
            </label>
            <input
              type="text"
              value={partnerNameInput}
              onChange={(e) => setPartnerNameInput(e.target.value)}
              onBlur={handleSaveNames}
              className="w-full px-3 py-2 rounded-xl border border-stone-200 text-sm text-stone-900 focus:outline-none focus:border-teal-600"
            />
          </div>
        </div>
        {(meNameInput !== settings.meName ||
          partnerNameInput !== settings.partnerName) && (
          <button
            type="button"
            onClick={handleSaveNames}
            className="w-full py-2 rounded-xl bg-stone-900 text-white text-xs font-bold"
          >
            儲存成員名稱
          </button>
        )}
      </section>

      {/* Google Sheet Sync */}
      <section className="bg-white border border-stone-200/80 rounded-2xl p-5 shadow-2xs space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            {isSheetConnected ? (
              <Cloud className="w-4 h-4 text-teal-700" />
            ) : (
              <CloudOff className="w-4 h-4 text-stone-400" />
            )}
            <h2 className="text-sm font-bold text-stone-900">
              Google Drive / Sheet 雙人同步
            </h2>
          </div>

          <span
            className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${
              isSheetConnected
                ? syncState === 'error'
                  ? 'bg-red-50 text-red-600'
                  : 'bg-emerald-50 text-emerald-700'
                : 'bg-stone-100 text-stone-500'
            }`}
          >
            {isSheetConnected
              ? syncState === 'error'
                ? '同步有誤'
                : '已連接'
              : '未連接'}
          </span>
        </div>

        <p className="text-xs text-stone-500 leading-relaxed">
          將你同老婆嘅記賬存喺你哋共用嘅 Google Sheet，免費、私隱度高，兩部電話即時睇到大家嘅支出。
        </p>

        {lastSyncError && (
          <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700">
            {lastSyncError}
          </div>
        )}

        <div className="space-y-2.5">
          <div>
            <label className="text-xs font-medium text-stone-500 block mb-1">
              Apps Script 網頁應用程式網址 (Web App URL)
            </label>
            <input
              type="url"
              value={urlInput}
              onChange={(e) => setUrlInput(e.target.value)}
              placeholder="https://script.google.com/macros/s/.../exec"
              className="w-full px-3 py-2 rounded-xl border border-stone-200 text-xs text-stone-900 placeholder:text-stone-400 focus:outline-none focus:border-teal-600"
            />
          </div>

          <div>
            <label className="text-xs font-medium text-stone-500 block mb-1">
              密碼 PIN（如喺 Code.gs 冇設密碼可留空）
            </label>
            <input
              type="password"
              value={pinInput}
              onChange={(e) => setPinInput(e.target.value)}
              placeholder="例如：8899"
              className="w-full px-3 py-2 rounded-xl border border-stone-200 text-xs text-stone-900 placeholder:text-stone-400 focus:outline-none focus:border-teal-600"
            />
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            disabled={busyAction !== null}
            onClick={handleConnect}
            className="flex-1 py-2.5 px-3 rounded-xl bg-teal-700 hover:bg-teal-800 disabled:opacity-50 text-white text-xs font-bold flex items-center justify-center gap-1.5"
          >
            <Check className="w-4 h-4" />
            {busyAction === 'connect' ? '連線中...' : '測試並連接'}
          </button>

          {isSheetConnected && (
            <>
              <button
                type="button"
                disabled={busyAction !== null}
                onClick={handlePull}
                className="py-2.5 px-3 rounded-xl bg-stone-100 hover:bg-stone-200 text-stone-700 text-xs font-semibold flex items-center gap-1"
              >
                <RefreshCw
                  className={`w-3.5 h-3.5 ${busyAction === 'pull' ? 'animate-spin' : ''}`}
                />
                同步拉取
                {pendingCount > 0 && (
                  <span className="ml-0.5 px-1.5 py-0.2 bg-amber-500 text-white rounded-full text-[10px]">
                    {pendingCount}
                  </span>
                )}
              </button>

              <button
                type="button"
                disabled={busyAction !== null || expenses.length === 0}
                onClick={handlePushAll}
                className="py-2.5 px-3 rounded-xl bg-stone-100 hover:bg-stone-200 text-stone-700 text-xs font-semibold flex items-center gap-1"
                title="將本機現有支出補傳上 Google Sheet"
              >
                <Upload className="w-3.5 h-3.5" />
                {busyAction === 'push' ? '上傳中...' : '上傳本機記錄'}
              </button>

              <button
                type="button"
                onClick={onDisconnectSheet}
                className="py-2.5 px-3 rounded-xl text-red-600 hover:bg-red-50 text-xs font-semibold"
              >
                斷開連線
              </button>
            </>
          )}
        </div>

        {/* Setup Guide Accordion */}
        <div className="border-t border-stone-100 pt-3">
          <button
            type="button"
            onClick={() => setShowGuide((v) => !v)}
            className="w-full flex items-center justify-between text-xs font-bold text-teal-800"
          >
            <span>點樣 3 分鐘設定好自己嘅 Google Sheet？</span>
            {showGuide ? (
              <ChevronUp className="w-4 h-4" />
            ) : (
              <ChevronDown className="w-4 h-4" />
            )}
          </button>

          {showGuide && (
            <div className="mt-3 space-y-2.5 text-xs text-stone-600 bg-stone-50 rounded-xl p-3.5">
              <ol className="list-decimal list-inside space-y-1.5 leading-relaxed">
                <li>
                  去{' '}
                  <a
                    href="https://sheets.new"
                    target="_blank"
                    rel="noreferrer"
                    className="text-teal-700 font-semibold underline inline-flex items-center gap-0.5"
                  >
                    Google Sheets 開一張新表
                    <ExternalLink className="w-3 h-3" />
                  </a>
                  （可以改名做「屋企記賬本」）。
                </li>
                <li>
                  上面選單撳「<strong>擴充功能</strong>」→「<strong>Apps Script</strong>」。
                </li>
                <li>
                  刪晒入面原本啲字，撳下面按鈕複製程式碼貼上去並儲存（想設密碼可改第 1 行 <code>ACCESS_PIN</code>）。
                </li>
                <li>
                  右上角撳「<strong>部署</strong>」→「<strong>新增部署</strong>」→ 類型揀「<strong>網頁應用程式</strong>」。
                </li>
                <li>
                  「執行身分」揀 <strong>我</strong>，「誰可以存取」揀 <strong>任何人</strong>，再按部署同授權。
                </li>
                <li>
                  複製條 <code>https://script.google.com/.../exec</code> 網址貼入上面，你同老婆手機各自貼一次同一條網址就搞掂！
                </li>
              </ol>

              <button
                type="button"
                onClick={handleCopyCode}
                className="w-full py-2.5 rounded-xl bg-stone-900 hover:bg-stone-800 text-white font-bold text-xs flex items-center justify-center gap-1.5 transition-colors"
              >
                {copiedCode ? (
                  <>
                    <Check className="w-4 h-4 text-emerald-400" />
                    已複製 Code.gs 程式碼！
                  </>
                ) : (
                  <>
                    <Copy className="w-4 h-4" />
                    一鍵複製 Google Apps Script (Code.gs)
                  </>
                )}
              </button>
            </div>
          )}
        </div>
      </section>

      {/* Categories Management */}
      <section className="bg-white border border-stone-200/80 rounded-2xl p-5 shadow-2xs space-y-3">
        <h2 className="text-sm font-bold text-stone-900">支出分類管理</h2>
        <div className="flex flex-wrap gap-1.5">
          {settings.categories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => toggleCategoryHidden(cat.id)}
              className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full text-xs font-medium border transition-all ${
                cat.hidden
                  ? 'bg-stone-50 text-stone-400 border-stone-200 line-through opacity-60'
                  : 'bg-white text-stone-700 border-stone-200 hover:bg-stone-50'
              }`}
              title={cat.hidden ? '點擊重新顯示' : '點擊隱藏分類'}
            >
              <span>{cat.emoji}</span>
              <span>{cat.name}</span>
            </button>
          ))}
        </div>

        <form onSubmit={handleAddCategory} className="flex items-center gap-2 pt-1">
          <input
            type="text"
            value={newCatEmoji}
            onChange={(e) => setNewCatEmoji(e.target.value)}
            maxLength={4}
            className="w-12 text-center py-2 rounded-xl border border-stone-200 text-sm"
            aria-label="分類圖示 Emoji"
          />
          <input
            type="text"
            value={newCatName}
            onChange={(e) => setNewCatName(e.target.value)}
            placeholder="新增自訂分類（例如：毛孩、供樓）"
            className="flex-1 px-3 py-2 rounded-xl border border-stone-200 text-xs text-stone-900 focus:outline-none focus:border-teal-600"
          />
          <button
            type="submit"
            className="p-2 rounded-xl bg-teal-700 text-white hover:bg-teal-800"
            aria-label="新增分類"
          >
            <Plus className="w-4 h-4" />
          </button>
        </form>
      </section>

      {/* Custom Note Tags Management */}
      <section className="bg-white border border-stone-200/80 rounded-2xl p-5 shadow-2xs space-y-3">
        <div>
          <h2 className="text-sm font-bold text-stone-900">常用備註標籤管理</h2>
          <p className="text-[11px] text-stone-400 mt-0.5">
            揀一個分類，自訂記賬時撳一下就填入嘅常用備註標籤
          </p>
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar">
          {settings.categories
            .filter((c) => !c.hidden)
            .map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setSelectedTagCatId(cat.id)}
                className={`shrink-0 inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full text-xs font-medium border transition-colors ${
                  selectedTagCatId === cat.id
                    ? 'bg-teal-700 text-white border-teal-700'
                    : 'bg-white text-stone-600 border-stone-200 hover:bg-stone-50'
                }`}
              >
                <span>{cat.emoji}</span>
                <span>{cat.name}</span>
              </button>
            ))}
        </div>

        <div className="flex flex-wrap gap-1.5 min-h-[28px]">
          {activeTagList.length === 0 ? (
            <span className="text-xs text-stone-400">
              呢個分類暫時未有常用標籤，下面可以新增
            </span>
          ) : (
            activeTagList.map((tag) => (
              <span
                key={tag}
                className="inline-flex items-center gap-1 pl-2.5 pr-1.5 py-1 rounded-full bg-stone-100 text-xs text-stone-700"
              >
                <span>{tag}</span>
                <button
                  type="button"
                  onClick={() => handleRemoveSettingTag(tag)}
                  className="p-0.5 rounded-full text-stone-400 hover:text-red-600 hover:bg-red-50 transition-colors"
                  aria-label={`刪除 ${tag}`}
                >
                  <X className="w-3 h-3" />
                </button>
              </span>
            ))
          )}
        </div>

        <form onSubmit={handleAddSettingTag} className="flex items-center gap-2 pt-1">
          <input
            type="text"
            value={newSettingTag}
            onChange={(e) => setNewSettingTag(e.target.value)}
            placeholder="新增常用備註（例如：譚仔、Donki）"
            className="flex-1 px-3 py-2 rounded-xl border border-stone-200 text-xs text-stone-900 focus:outline-none focus:border-teal-600"
          />
          <button
            type="submit"
            className="p-2 rounded-xl bg-teal-700 text-white hover:bg-teal-800"
            aria-label="新增備註標籤"
          >
            <Plus className="w-4 h-4" />
          </button>
        </form>
      </section>

      {/* Data Tools */}
      <section className="bg-white border border-stone-200/80 rounded-2xl p-5 shadow-2xs space-y-2.5">
        <h2 className="text-sm font-bold text-stone-900">資料管理與備份</h2>

        <button
          type="button"
          onClick={handleExportAllCsv}
          disabled={expenses.length === 0}
          className="w-full py-2.5 px-4 rounded-xl bg-stone-100 hover:bg-stone-200 disabled:opacity-40 text-stone-800 text-xs font-semibold flex items-center justify-center gap-2"
        >
          <Download className="w-4 h-4 text-teal-700" />
          匯出全部支出為 CSV（共 {expenses.length} 筆）
        </button>

        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={onLoadDemoData}
            className="py-2.5 px-3 rounded-xl border border-stone-200 hover:bg-stone-50 text-stone-600 text-xs font-semibold"
          >
            載入示範數據
          </button>

          <button
            type="button"
            onClick={() => {
              if (!confirmClear) {
                setConfirmClear(true);
                setTimeout(() => setConfirmClear(false), 3500);
              } else {
                setConfirmClear(false);
                onClearAllData();
              }
            }}
            className={`py-2.5 px-3 rounded-xl border text-xs font-semibold flex items-center justify-center gap-1 transition-colors ${
              confirmClear
                ? 'bg-red-600 text-white border-red-600'
                : 'border-red-200 text-red-600 hover:bg-red-50'
            }`}
          >
            <Trash2 className="w-3.5 h-3.5" />
            {confirmClear ? '確定清空本機記錄？' : '清空本機記錄'}
          </button>
        </div>
      </section>

      <p className="text-center text-[11px] text-stone-400 px-4">
        小貼士：喺手機 Safari / Chrome 撳「加入主畫面」，就會變成全螢幕記賬 App！
      </p>
    </div>
  );
};
