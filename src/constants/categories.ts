import type { Category } from '../types.ts';

export const DEFAULT_CATEGORIES: Category[] = [
  {
    id: 'food',
    name: '飲食外食',
    emoji: '🍜',
    color: '#f97316',
    bgClass: 'bg-orange-100',
    textClass: 'text-orange-700',
  },
  {
    id: 'groceries',
    name: '買餸超市',
    emoji: '🥬',
    color: '#10b981',
    bgClass: 'bg-emerald-100',
    textClass: 'text-emerald-700',
  },
  {
    id: 'transport',
    name: '交通出入',
    emoji: '🚇',
    color: '#3b82f6',
    bgClass: 'bg-blue-100',
    textClass: 'text-blue-700',
  },
  {
    id: 'home',
    name: '屋企雜費',
    emoji: '🏠',
    color: '#0f766e',
    bgClass: 'bg-teal-100',
    textClass: 'text-teal-700',
  },
  {
    id: 'shopping',
    name: '購物日用',
    emoji: '🛍️',
    color: '#ec4899',
    bgClass: 'bg-pink-100',
    textClass: 'text-pink-700',
  },
  {
    id: 'leisure',
    name: '拍拖娛樂',
    emoji: '🎬',
    color: '#8b5cf6',
    bgClass: 'bg-violet-100',
    textClass: 'text-violet-700',
  },
  {
    id: 'health',
    name: '醫療健康',
    emoji: '💊',
    color: '#ef4444',
    bgClass: 'bg-red-100',
    textClass: 'text-red-700',
  },
  {
    id: 'other',
    name: '其他支出',
    emoji: '📦',
    color: '#78716c',
    bgClass: 'bg-stone-200',
    textClass: 'text-stone-700',
  },
];

export const CUSTOM_COLOR_PRESETS = [
  { color: '#0ea5e9', bgClass: 'bg-sky-100', textClass: 'text-sky-700' },
  { color: '#eab308', bgClass: 'bg-yellow-100', textClass: 'text-yellow-700' },
  { color: '#6366f1', bgClass: 'bg-indigo-100', textClass: 'text-indigo-700' },
  { color: '#14b8a6', bgClass: 'bg-teal-100', textClass: 'text-teal-700' },
  { color: '#f43f5e', bgClass: 'bg-rose-100', textClass: 'text-rose-700' },
];

export const QUICK_NOTE_SUGGESTIONS: Record<string, string[]> = {
  food: ['早餐', '午餐', '晚餐', '外賣', '買咖啡', '茶餐廳'],
  groceries: ['惠康', '百佳', '街市買餸', '759阿信屋', 'AEON'],
  transport: ['八達通增值', '搭的士', '泊車', '入油'],
  home: ['電費', '水費', '煤氣費', '上網費', '管理費', '交租'],
  shopping: ['淘寶/網購', '個人用品', '屋企用品', '買衫'],
  leisure: ['睇戲', '甜品', '週末拍拖', '旅遊'],
  health: ['睇醫生', '買藥', '保健品', '牙醫'],
  other: ['雜項', '禮物', '紅白二事'],
};
