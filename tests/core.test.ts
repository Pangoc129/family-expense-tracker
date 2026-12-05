import assert from 'node:assert/strict';
import test from 'node:test';
import { DEFAULT_CATEGORIES } from '../src/constants/categories.ts';
import type { Expense } from '../src/types.ts';
import {
  computeMonthlySummary,
  computeMonthlyTrend,
  groupExpensesByDay,
} from '../src/utils/analytics.ts';
import {
  buildCsvContent,
  evaluateAmountExpression,
  formatHKD,
  shiftMonthKey,
} from '../src/utils/format.ts';

test('evaluateAmountExpression handles single numbers and addition expressions', () => {
  assert.equal(evaluateAmountExpression('128'), 128);
  assert.equal(evaluateAmountExpression('45+38.5'), 83.5);
  assert.equal(evaluateAmountExpression('0.5+0.25'), 0.75);
  assert.equal(evaluateAmountExpression('0'), null);
  assert.equal(evaluateAmountExpression(''), null);
  assert.equal(evaluateAmountExpression('12..3'), null);
});

test('shiftMonthKey shifts across year boundaries accurately', () => {
  assert.equal(shiftMonthKey('2026-01', -1), '2025-12');
  assert.equal(shiftMonthKey('2026-12', 1), '2027-01');
  assert.equal(shiftMonthKey('2026-12', -5), '2026-07');
});

test('formatHKD formats integers and decimals cleanly', () => {
  assert.equal(formatHKD(1280), 'HK$ 1,280');
  assert.equal(formatHKD(1280.5), 'HK$ 1,280.50');
});

test('computeMonthlySummary aggregates totals, payer splits, MoM delta, and categories', () => {
  const expenses: Expense[] = [
    {
      id: '1',
      date: '2026-12-05',
      amount: 300,
      category: 'food',
      payer: 'me',
      note: '晚餐',
      createdAt: '2026-12-05T12:00:00Z',
      updatedAt: '2026-12-05T12:00:00Z',
    },
    {
      id: '2',
      date: '2026-12-05',
      amount: 200,
      category: 'groceries',
      payer: 'partner',
      note: '惠康',
      createdAt: '2026-12-05T14:00:00Z',
      updatedAt: '2026-12-05T14:00:00Z',
    },
    {
      id: '3',
      date: '2026-11-20',
      amount: 400,
      category: 'food',
      payer: 'me',
      note: '上月食飯',
      createdAt: '2026-11-20T12:00:00Z',
      updatedAt: '2026-11-20T12:00:00Z',
    },
  ];

  const summary = computeMonthlySummary(
    expenses,
    DEFAULT_CATEGORIES,
    '2026-12',
    new Date('2026-12-05T10:00:00+08:00')
  );

  assert.equal(summary.total, 500);
  assert.equal(summary.count, 2);
  assert.equal(summary.meTotal, 300);
  assert.equal(summary.partnerTotal, 200);
  assert.equal(summary.prevMonthTotal, 400);
  assert.equal(summary.deltaAmount, 100);
  assert.equal(summary.deltaPercent, 25);
  assert.equal(summary.dailyAverage, 100);
  assert.equal(summary.biggestExpense?.id, '1');
  assert.equal(summary.categoryStats[0].category.id, 'food');
  assert.equal(summary.categoryStats[0].delta, -100);

  const grouped = groupExpensesByDay(expenses.slice(0, 2));
  assert.equal(grouped.length, 1);
  assert.equal(grouped[0].total, 500);
  assert.equal(grouped[0].expenses[0].id, '2'); // later createdAt first

  const trend = computeMonthlyTrend(expenses, '2026-12', 3);
  assert.equal(trend.length, 3);
  assert.equal(trend[1].monthKey, '2026-11');
  assert.equal(trend[1].total, 400);
  assert.equal(trend[2].monthKey, '2026-12');
  assert.equal(trend[2].total, 500);
});

test('buildCsvContent includes UTF-8 BOM and escaped values', () => {
  const csv = buildCsvContent(
    [
      {
        id: '1',
        date: '2026-12-05',
        amount: 99.5,
        category: 'food',
        payer: 'partner',
        note: '茶餐廳 "下午茶"',
        createdAt: '',
        updatedAt: '',
      },
    ],
    DEFAULT_CATEGORIES,
    '老公',
    '老婆'
  );
  assert.ok(csv.startsWith('\uFEFF'));
  assert.ok(csv.includes('"老婆"'));
  assert.ok(csv.includes('"飲食外食"'));
  assert.ok(csv.includes('"茶餐廳 ""下午茶"""'));
});
