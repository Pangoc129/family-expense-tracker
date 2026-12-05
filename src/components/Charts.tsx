import React from 'react';
import type { CategoryStat, MonthlyTrendPoint } from '../types.ts';
import { formatHKD } from '../utils/format.ts';

interface DonutProps {
  stats: CategoryStat[];
  total: number;
  selectedCategoryId: string | null;
  onSelectCategory: (catId: string | null) => void;
}

export const CategoryDonutChart: React.FC<DonutProps> = ({
  stats,
  total,
  selectedCategoryId,
  onSelectCategory,
}) => {
  const size = 200;
  const strokeWidth = 30;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;

  const selected = stats.find((s) => s.category.id === selectedCategoryId) || null;

  let cumulativePercent = 0;
  const segments = stats.map((stat) => {
    const pct = total > 0 ? stat.total / total : 0;
    const dashLength = Math.max(0, pct * circumference);
    const gap = Math.max(0, circumference - dashLength);
    const offset = -cumulativePercent * circumference;
    cumulativePercent += pct;
    return {
      stat,
      dashArray: `${dashLength} ${gap}`,
      dashOffset: offset,
    };
  });

  return (
    <div className="relative flex items-center justify-center py-2">
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        className="overflow-visible select-none"
      >
        <g transform={`rotate(-90 ${size / 2} ${size / 2})`}>
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke="#f5f5f4"
            strokeWidth={strokeWidth}
          />
          {segments.map(({ stat, dashArray, dashOffset }) => {
            const isSelected = selectedCategoryId === stat.category.id;
            const isDimmed = selectedCategoryId !== null && !isSelected;
            return (
              <circle
                key={stat.category.id}
                cx={size / 2}
                cy={size / 2}
                r={radius}
                fill="none"
                stroke={stat.category.color}
                strokeWidth={isSelected ? strokeWidth + 6 : strokeWidth}
                strokeDasharray={dashArray}
                strokeDashoffset={dashOffset}
                strokeLinecap="butt"
                opacity={isDimmed ? 0.35 : 1}
                className="cursor-pointer transition-all duration-200"
                onClick={() =>
                  onSelectCategory(isSelected ? null : stat.category.id)
                }
              />
            );
          })}
        </g>
      </svg>

      <div
        className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center px-6"
      >
        {selected ? (
          <>
            <span className="text-xl leading-none mb-1">{selected.category.emoji}</span>
            <span className="text-xs font-medium text-stone-500 truncate max-w-[110px]">
              {selected.category.name}
            </span>
            <span className="text-sm font-bold text-stone-900 tabular-nums mt-0.5">
              {formatHKD(selected.total)}
            </span>
            <span className="text-[11px] font-semibold text-teal-700 tabular-nums">
              {selected.percentage.toFixed(1)}%
            </span>
          </>
        ) : (
          <>
            <span className="text-[11px] font-medium text-stone-400">今月總支出</span>
            <span className="text-base font-bold text-stone-900 tabular-nums mt-0.5">
              {formatHKD(total)}
            </span>
            <span className="text-[11px] text-stone-400 mt-0.5">點圖表睇分類</span>
          </>
        )}
      </div>
    </div>
  );
};

interface TrendChartProps {
  points: MonthlyTrendPoint[];
  selectedMonthKey: string;
  meName: string;
  partnerName: string;
  onSelectMonth: (monthKey: string) => void;
}

export const MonthlyTrendChart: React.FC<TrendChartProps> = ({
  points,
  selectedMonthKey,
  meName,
  partnerName,
  onSelectMonth,
}) => {
  const maxVal = Math.max(100, ...points.map((p) => p.total));
  const chartHeight = 136;

  return (
    <div>
      <div className="flex items-center justify-end gap-4 mb-3 text-xs text-stone-500">
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-sm bg-teal-600 inline-block" />
          {meName}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-sm bg-rose-400 inline-block" />
          {partnerName}
        </span>
      </div>

      <div className="grid grid-cols-6 gap-2 items-end pt-5">
        {points.map((p) => {
          const isCurrent = p.monthKey === selectedMonthKey;
          const totalHeight = Math.round((p.total / maxVal) * chartHeight);
          const meHeight =
            p.total > 0 ? Math.round((p.meTotal / p.total) * totalHeight) : 0;
          const partnerHeight = Math.max(0, totalHeight - meHeight);

          const compactAmount =
            p.total >= 10000
              ? `${(p.total / 1000).toFixed(1)}k`
              : p.total > 0
                ? `${Math.round(p.total)}`
                : '0';

          return (
            <button
              key={p.monthKey}
              type="button"
              onClick={() => onSelectMonth(p.monthKey)}
              className="group flex flex-col items-center focus:outline-none"
            >
              <span
                className={`text-[10px] tabular-nums mb-1 transition-colors ${
                  isCurrent
                    ? 'font-bold text-teal-800'
                    : 'text-stone-400 group-hover:text-stone-700'
                }`}
              >
                {compactAmount}
              </span>

              <div
                className="w-full max-w-[34px] flex flex-col justify-end rounded-lg overflow-hidden bg-stone-100 transition-transform group-active:scale-95"
                style={{ height: `${chartHeight}px` }}
              >
                {p.total > 0 ? (
                  <div
                    className={`w-full flex flex-col justify-end rounded-t-md overflow-hidden transition-all duration-300 ${
                      isCurrent ? 'ring-2 ring-teal-700/40' : 'opacity-80 group-hover:opacity-100'
                    }`}
                    style={{ height: `${Math.max(4, totalHeight)}px` }}
                  >
                    {partnerHeight > 0 && (
                      <div
                        className="w-full bg-rose-400"
                        style={{ height: `${partnerHeight}px` }}
                      />
                    )}
                    {meHeight > 0 && (
                      <div
                        className="w-full bg-teal-600"
                        style={{ height: `${meHeight}px` }}
                      />
                    )}
                  </div>
                ) : (
                  <div className="w-full h-1 bg-stone-200" />
                )}
              </div>

              <span
                className={`mt-1.5 text-xs px-1.5 py-0.5 rounded-full transition-colors ${
                  isCurrent
                    ? 'bg-teal-700 text-white font-semibold'
                    : 'text-stone-500 group-hover:text-stone-800'
                }`}
              >
                {p.label}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
};
