/**
 * 屋企記賬 App — Google Apps Script 後端 (連去你嘅 Google Sheet)
 *
 * 設定步驟：
 * 1. 喺 Google Drive 開一個新嘅 Google Sheet（例如改名做「屋企記賬本」）
 * 2. 上方選單揀「擴充功能 (Extensions)」→「Apps Script」
 * 3. 清空原本入面嘅 code，貼上成段 Code.gs
 * 4. 改下面 ACCESS_PIN 做你同老婆之間嘅密碼（例如 '2026'，或者留空 '' 代表唔設密碼）
 * 5. 右上角「部署 (Deploy)」→「新增部署 (New deployment)」
 *    - 類型揀「網頁應用程式 (Web app)」
 *    - 執行身分 (Execute as)：我 (Me)
 *    - 誰可以存取 (Who has access)：任何人 (Anyone)
 * 6. 授權後複製「網頁應用程式網址 (Web app URL)」，貼返入 App 嘅「設定」即可同步！
 */

const ACCESS_PIN = ''; // 建議設一組 4-6 位數字密碼，例如 '8899'（留空 '' 則不設密碼）
const EXPENSES_SHEET = 'Expenses';
const SETTINGS_SHEET = 'Settings';
const HEADERS = ['id', 'date', 'amount', 'category', 'payer', 'note', 'createdAt', 'updatedAt'];

function doGet(e) {
  try {
    const params = (e && e.parameter) || {};
    if (!verifyPin(params.pin)) {
      return jsonResponse({ ok: false, error: 'PIN 碼不正確' });
    }

    const action = params.action || 'list';
    if (action === 'ping') {
      const ss = SpreadsheetApp.getActiveSpreadsheet();
      const sheet = ensureExpensesSheet(ss);
      return jsonResponse({
        ok: true,
        sheetName: ss.getName(),
        expenseCount: Math.max(0, sheet.getLastRow() - 1),
        serverTime: new Date().toISOString(),
      });
    }

    if (action === 'list') {
      const ss = SpreadsheetApp.getActiveSpreadsheet();
      return jsonResponse({
        ok: true,
        expenses: readExpenses(ss),
        settings: readSettings(ss),
        serverTime: new Date().toISOString(),
      });
    }

    return jsonResponse({ ok: false, error: 'Unknown action: ' + action });
  } catch (err) {
    return jsonResponse({ ok: false, error: String(err && err.message ? err.message : err) });
  }
}

function doPost(e) {
  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(15000);
    const raw = (e && e.postData && e.postData.contents) || '{}';
    const payload = JSON.parse(raw);

    if (!verifyPin(payload.pin)) {
      return jsonResponse({ ok: false, error: 'PIN 碼不正確' });
    }

    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const action = payload.action;

    if (action === 'add' && payload.expense) {
      upsertExpense(ss, payload.expense);
      return jsonResponse({ ok: true, expenses: readExpenses(ss) });
    }

    if (action === 'update' && payload.expense) {
      upsertExpense(ss, payload.expense);
      return jsonResponse({ ok: true, expenses: readExpenses(ss) });
    }

    if (action === 'delete' && payload.id) {
      deleteExpenseById(ss, payload.id);
      return jsonResponse({ ok: true, expenses: readExpenses(ss) });
    }

    if (action === 'batchSync' && Array.isArray(payload.operations)) {
      for (var i = 0; i < payload.operations.length; i++) {
        var op = payload.operations[i];
        if ((op.type === 'add' || op.type === 'update') && op.expense) {
          upsertExpense(ss, op.expense);
        } else if (op.type === 'delete' && op.id) {
          deleteExpenseById(ss, op.id);
        }
      }
      return jsonResponse({ ok: true, expenses: readExpenses(ss) });
    }

    if (action === 'importAll' && Array.isArray(payload.expenses)) {
      for (var j = 0; j < payload.expenses.length; j++) {
        upsertExpense(ss, payload.expenses[j]);
      }
      return jsonResponse({ ok: true, expenses: readExpenses(ss) });
    }

    if (action === 'saveSettings' && payload.settings) {
      writeSettings(ss, payload.settings);
      return jsonResponse({ ok: true, settings: readSettings(ss) });
    }

    return jsonResponse({ ok: false, error: 'Unsupported action: ' + action });
  } catch (err) {
    return jsonResponse({ ok: false, error: String(err && err.message ? err.message : err) });
  } finally {
    try {
      lock.releaseLock();
    } catch (_) {}
  }
}

function verifyPin(pin) {
  if (!ACCESS_PIN) return true;
  return String(pin || '') === String(ACCESS_PIN);
}

function ensureExpensesSheet(ss) {
  let sheet = ss.getSheetByName(EXPENSES_SHEET);
  if (!sheet) {
    sheet = ss.insertSheet(EXPENSES_SHEET);
    sheet.getRange(1, 1, 1, HEADERS.length).setValues([HEADERS]);
    sheet.setFrozenRows(1);
    sheet.getRange('A:B').setNumberFormat('@');
    sheet.getRange('C:C').setNumberFormat('#,##0.00');
  } else if (sheet.getLastRow() === 0) {
    sheet.getRange(1, 1, 1, HEADERS.length).setValues([HEADERS]);
    sheet.setFrozenRows(1);
  }
  return sheet;
}

function ensureSettingsSheet(ss) {
  let sheet = ss.getSheetByName(SETTINGS_SHEET);
  if (!sheet) {
    sheet = ss.insertSheet(SETTINGS_SHEET);
    sheet.getRange(1, 1, 1, 2).setValues([['key', 'value']]);
    sheet.setFrozenRows(1);
  }
  return sheet;
}

function formatDateCell(val, tz) {
  if (val instanceof Date) {
    return Utilities.formatDate(val, tz, 'yyyy-MM-dd');
  }
  return String(val || '').slice(0, 10);
}

function readExpenses(ss) {
  const sheet = ensureExpensesSheet(ss);
  const lastRow = sheet.getLastRow();
  if (lastRow <= 1) return [];

  const tz = ss.getSpreadsheetTimeZone() || Session.getScriptTimeZone();
  const rows = sheet.getRange(2, 1, lastRow - 1, HEADERS.length).getValues();
  const result = [];

  for (var i = 0; i < rows.length; i++) {
    var row = rows[i];
    if (!row[0]) continue;
    result.push({
      id: String(row[0]),
      date: formatDateCell(row[1], tz),
      amount: Number(row[2]) || 0,
      category: String(row[3] || 'other'),
      payer: row[4] === 'partner' ? 'partner' : 'me',
      note: String(row[5] || ''),
      createdAt: String(row[6] || ''),
      updatedAt: String(row[7] || ''),
    });
  }

  return result;
}

function upsertExpense(ss, expense) {
  const sheet = ensureExpensesSheet(ss);
  const lastRow = sheet.getLastRow();
  const id = String(expense.id);
  const rowValues = [
    id,
    String(expense.date || '').slice(0, 10),
    Number(expense.amount) || 0,
    String(expense.category || 'other'),
    expense.payer === 'partner' ? 'partner' : 'me',
    String(expense.note || ''),
    String(expense.createdAt || new Date().toISOString()),
    String(expense.updatedAt || new Date().toISOString()),
  ];

  if (lastRow > 1) {
    const ids = sheet.getRange(2, 1, lastRow - 1, 1).getValues();
    for (var i = 0; i < ids.length; i++) {
      if (String(ids[i][0]) === id) {
        var targetRange = sheet.getRange(i + 2, 1, 1, HEADERS.length);
        sheet.getRange(i + 2, 2).setNumberFormat('@');
        targetRange.setValues([rowValues]);
        return;
      }
    }
  }

  const nextRow = lastRow + 1;
  sheet.getRange(nextRow, 1, 1, 2).setNumberFormat('@');
  sheet.getRange(nextRow, 1, 1, HEADERS.length).setValues([rowValues]);
}

function deleteExpenseById(ss, id) {
  const sheet = ensureExpensesSheet(ss);
  const lastRow = sheet.getLastRow();
  if (lastRow <= 1) return;
  const ids = sheet.getRange(2, 1, lastRow - 1, 1).getValues();
  for (var i = ids.length - 1; i >= 0; i--) {
    if (String(ids[i][0]) === String(id)) {
      sheet.deleteRow(i + 2);
    }
  }
}

function readSettings(ss) {
  const sheet = ensureSettingsSheet(ss);
  const lastRow = sheet.getLastRow();
  if (lastRow <= 1) return {};
  const rows = sheet.getRange(2, 1, lastRow - 1, 2).getValues();
  const obj = {};
  for (var i = 0; i < rows.length; i++) {
    var k = String(rows[i][0] || '');
    var v = rows[i][1];
    if (!k) continue;
    try {
      obj[k] = JSON.parse(String(v));
    } catch (_) {
      obj[k] = String(v);
    }
  }
  return obj;
}

function writeSettings(ss, settings) {
  const sheet = ensureSettingsSheet(ss);
  const entries = Object.keys(settings).map(function (k) {
    return [k, JSON.stringify(settings[k])];
  });
  if (sheet.getLastRow() > 1) {
    sheet.getRange(2, 1, sheet.getLastRow() - 1, 2).clearContent();
  }
  if (entries.length > 0) {
    sheet.getRange(2, 1, entries.length, 2).setValues(entries);
  }
}

function jsonResponse(data) {
  return ContentService.createTextOutput(JSON.stringify(data)).setMimeType(
    ContentService.MimeType.JSON
  );
}
