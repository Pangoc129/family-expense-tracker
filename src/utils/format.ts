import type { Category, Expense } from '../types.ts';

const WEEKDAYS_ZH = ['日', '一', '二', '三', '四', '五', '六'];

export function toLocalDateStr(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getCurrentMonthKey(date: Date = new Date()): string {
  return toLocalDateStr(date).slice(0, 7);
}

export function shiftMonthKey(monthKey: string, deltaMonths: number): string {
  const [yStr, mStr] = monthKey.split('-');
  const year = Number(yStr);
  const monthIndex = Number(mStr) - 1;
  const d = new Date(year, monthIndex + deltaMonths, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

export function formatMonthLabel(monthKey: string): string {
  const [y, m] = monthKey.split('-');
  return `${y}年${Number(m)}月`;
}

export function formatShortMonthLabel(monthKey: string): string {
  const [, m] = monthKey.split('-');
  return `${Number(m)}月`;
}

export function formatDayHeading(dateStr: string, todayStr: string = toLocalDateStr()): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dateObj = new Date(y, m - 1, d);
  const weekday = WEEKDAYS_ZH[dateObj.getDay()];

  const todayDate = new Date(todayStr + 'T00:00:00');
  const yesterdayDate = new Date(todayDate);
  yesterdayDate.setDate(yesterdayDate.getDate() - 1);
  const yesterdayStr = toLocalDateStr(yesterdayDate);

  const base = `${m}月${d}日 (${weekday})`;
  if (dateStr === todayStr) return `今日 · ${base}`;
  if (dateStr === yesterdayStr) return `尋日 · ${base}`;
  return base;
}

export function formatHKD(amount: number, showDecimals = false): string {
  const rounded = Math.round(amount * 100) / 100;
  const hasDecimals = showDecimals || Math.abs(rounded - Math.round(rounded)) > 0.001;
  return (
    'HK$ ' +
    rounded.toLocaleString('en-HK', {
      minimumFractionDigits: hasDecimals ? 2 : 0,
      maximumFractionDigits: hasDecimals ? 2 : 0,
    })
  );
}

export function evaluateAmountExpression(expr: string): number | null {
  const cleaned = expr.replace(/\s+/g, '');
  if (!cleaned) return null;
  if (!/^[0-9.+]+$/.test(cleaned)) return null;

  const parts = cleaned.split('+').filter((p) => p.length > 0);
  if (parts.length === 0) return null;

  let sum = 0;
  for (const part of parts) {
    if ((part.match(/\./g) || []).length > 1) return null;
    const n = Number(part);
    if (!Number.isFinite(n) || n < 0) return null;
    sum += n;
  }

  const rounded = Math.round(sum * 100) / 100;
  return rounded > 0 ? rounded : null;
}

export function generateExpenseId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `exp_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

export function buildCsvContent(
  expenses: Expense[],
  categories: Category[],
  meName: string,
  partnerName: string
): string {
  const catMap = new Map(categories.map((c) => [c.id, c.name]));
  const escape = (v: string) => `"${v.replace(/"/g, '""')}"`;

  const header = ['日期', '分類', '俾錢人', '金額(HKD)', '備註'].map(escape).join(',');
  const sorted = [...expenses].sort((a, b) => b.date.localeCompare(a.date));
  const rows = sorted.map((e) =>
    [
      e.date,
      catMap.get(e.category) || e.category,
      e.payer === 'me' ? meName : partnerName,
      e.amount.toFixed(2),
      e.note || '',
    ]
      .map(escape)
      .join(',')
  );

  // UTF-8 BOM ensures Excel opens Traditional Chinese cleanly
  return '\uFEFF' + [header, ...rows].join('\r\n');
}
