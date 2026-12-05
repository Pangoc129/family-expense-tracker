import type { Expense, PayerId } from '../types.ts';
import { getCurrentMonthKey, shiftMonthKey, toLocalDateStr } from './format.ts';

export function generateDemoExpenses(now: Date = new Date()): Expense[] {
  const todayStr = toLocalDateStr(now);
  const currentMonth = getCurrentMonthKey(now);
  const todayDay = Number(todayStr.slice(8, 10));

  const items: Array<{
    monthOffset: number;
    day: number;
    amount: number;
    category: string;
    payer: PayerId;
    note: string;
  }> = [
    // Current month (capped at todayDay so no future dates)
    { monthOffset: 0, day: Math.max(1, todayDay), amount: 68, category: 'food', payer: 'me', note: '茶餐廳早餐' },
    { monthOffset: 0, day: Math.max(1, todayDay), amount: 245, category: 'groceries', payer: 'partner', note: '惠康買餸' },
    { monthOffset: 0, day: Math.max(1, todayDay - 1), amount: 185, category: 'food', payer: 'me', note: '譚仔三哥晚餐' },
    { monthOffset: 0, day: Math.max(1, todayDay - 1), amount: 200, category: 'transport', payer: 'partner', note: '八達通增值' },
    { monthOffset: 0, day: Math.max(1, todayDay - 2), amount: 680, category: 'home', payer: 'me', note: '電費' },
    { monthOffset: 0, day: Math.max(1, todayDay - 2), amount: 340, category: 'leisure', payer: 'me', note: '週末睇戲 + 爆谷' },
    { monthOffset: 0, day: Math.max(1, todayDay - 3), amount: 520, category: 'groceries', payer: 'partner', note: 'AEON 屋企日用品' },
    { monthOffset: 0, day: Math.max(1, todayDay - 4), amount: 480, category: 'food', payer: 'partner', note: '日本菜拍拖食飯' },
    { monthOffset: 0, day: 1, amount: 1280, category: 'home', payer: 'me', note: '管理費 + 上網費' },

    // Last month (-1)
    { monthOffset: -1, day: 28, amount: 460, category: 'food', payer: 'me', note: '同屋企人飲茶' },
    { monthOffset: -1, day: 24, amount: 620, category: 'shopping', payer: 'partner', note: '淘寶買收納用品' },
    { monthOffset: -1, day: 20, amount: 390, category: 'groceries', payer: 'partner', note: '百佳買餸' },
    { monthOffset: -1, day: 16, amount: 350, category: 'health', payer: 'me', note: '睇普通科醫生' },
    { monthOffset: -1, day: 12, amount: 540, category: 'food', payer: 'partner', note: '火鍋晚餐' },
    { monthOffset: -1, day: 8, amount: 400, category: 'transport', payer: 'me', note: '八達通 + 搭的士' },
    { monthOffset: -1, day: 3, amount: 1450, category: 'home', payer: 'me', note: '管理費 + 水煤費' },

    // 2 months ago (-2)
    { monthOffset: -2, day: 26, amount: 780, category: 'leisure', payer: 'me', note: '週末 Staycation 晚餐' },
    { monthOffset: -2, day: 19, amount: 480, category: 'groceries', payer: 'partner', note: '街市 + 超市' },
    { monthOffset: -2, day: 14, amount: 320, category: 'shopping', payer: 'partner', note: '護膚品補貨' },
    { monthOffset: -2, day: 10, amount: 410, category: 'food', payer: 'me', note: '外賣 + 午餐' },
    { monthOffset: -2, day: 2, amount: 1320, category: 'home', payer: 'me', note: '電費 + 管理費' },

    // 3 months ago (-3)
    { monthOffset: -3, day: 25, amount: 510, category: 'food', payer: 'partner', note: '西餐紀念日' },
    { monthOffset: -3, day: 17, amount: 440, category: 'groceries', payer: 'partner', note: '超市補給' },
    { monthOffset: -3, day: 11, amount: 290, category: 'transport', payer: 'me', note: '交通費' },
    { monthOffset: -3, day: 4, amount: 1290, category: 'home', payer: 'me', note: '屋企雜費' },
  ];

  return items.map((item, idx) => {
    const mk = shiftMonthKey(currentMonth, item.monthOffset);
    const dayStr = String(item.day).padStart(2, '0');
    const date = `${mk}-${dayStr}`;
    const ts = new Date(now.getTime() - idx * 60000).toISOString();
    return {
      id: `demo_${mk}_${idx}`,
      date,
      amount: item.amount,
      category: item.category,
      payer: item.payer,
      note: item.note,
      createdAt: ts,
      updatedAt: ts,
    };
  });
}
