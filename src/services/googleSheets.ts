import type { Category, Expense, PendingOperation } from '../types.ts';

interface SheetResponse {
  ok: boolean;
  error?: string;
  expenses?: Expense[];
  settings?: {
    meName?: string;
    partnerName?: string;
    categories?: Category[];
    noteTags?: Record<string, string[]>;
  };
  sheetName?: string;
  expenseCount?: number;
  serverTime?: string;
}

export function validateSheetUrl(rawUrl: string): string {
  const trimmed = rawUrl.trim();
  if (!trimmed) {
    throw new Error('請先輸入 Google Apps Script 網頁應用程式網址');
  }
  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    throw new Error('網址格式唔正確，請貼上完整嘅 https://script.google.com/... 網址');
  }
  if (parsed.protocol !== 'https:') {
    throw new Error('網址必須係 https:// 開頭');
  }
  return trimmed;
}

async function getRequest(url: string, params: Record<string, string>): Promise<SheetResponse> {
  const validUrl = validateSheetUrl(url);
  const target = new URL(validUrl);
  for (const [k, v] of Object.entries(params)) {
    target.searchParams.set(k, v);
  }

  const res = await fetch(target.toString(), {
    method: 'GET',
    redirect: 'follow',
  });
  if (!res.ok) {
    throw new Error(`連線失敗 (HTTP ${res.status})`);
  }
  const data = (await res.json()) as SheetResponse;
  if (!data.ok) {
    throw new Error(data.error || 'Google Sheet 回傳錯誤');
  }
  return data;
}

async function postRequest(
  url: string,
  payload: Record<string, unknown>
): Promise<SheetResponse> {
  const validUrl = validateSheetUrl(url);
  // Use text/plain so browsers skip CORS preflight (OPTIONS) which Apps Script does not support
  const res = await fetch(validUrl, {
    method: 'POST',
    headers: {
      'Content-Type': 'text/plain;charset=utf-8',
    },
    body: JSON.stringify(payload),
    redirect: 'follow',
  });
  if (!res.ok) {
    throw new Error(`同步失敗 (HTTP ${res.status})`);
  }
  const data = (await res.json()) as SheetResponse;
  if (!data.ok) {
    throw new Error(data.error || 'Google Sheet 寫入失敗');
  }
  return data;
}

export async function pingGoogleSheet(url: string, pin: string) {
  return getRequest(url, { action: 'ping', pin });
}

export async function fetchFromGoogleSheet(url: string, pin: string) {
  return getRequest(url, { action: 'list', pin });
}

export async function pushExpenseToSheet(
  url: string,
  pin: string,
  action: 'add' | 'update',
  expense: Expense
) {
  return postRequest(url, { action, pin, expense });
}

export async function deleteExpenseFromSheet(url: string, pin: string, id: string) {
  return postRequest(url, { action: 'delete', pin, id });
}

export async function batchSyncToSheet(
  url: string,
  pin: string,
  operations: PendingOperation[]
) {
  return postRequest(url, {
    action: 'batchSync',
    pin,
    operations: operations.map((op) => ({
      type: op.type,
      expense: op.expense,
      id: op.expenseId,
    })),
  });
}

export async function importAllToSheet(url: string, pin: string, expenses: Expense[]) {
  return postRequest(url, { action: 'importAll', pin, expenses });
}

export async function saveSettingsToSheet(
  url: string,
  pin: string,
  settings: {
    meName: string;
    partnerName: string;
    categories: Category[];
    noteTags: Record<string, string[]>;
  }
) {
  return postRequest(url, { action: 'saveSettings', pin, settings });
}
