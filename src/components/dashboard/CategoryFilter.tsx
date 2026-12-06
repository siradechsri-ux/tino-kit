'use client';

import type { ToolCategory } from '@/types/tool';
import { CATEGORY_COLORS, getCategoryLabel } from '@/data/toolsRegistry';
import { useLanguage } from '@/hooks/useLanguage';

export type CategoryFilterValue = 'All' | ToolCategory;

interface CategoryFilterProps {
  categories: ToolCategory[];
  selected: CategoryFilterValue;
  onSelect: (category: CategoryFilterValue) => void;
  counts: Record<string, number>;
}

export function CategoryFilter({
  categories,
  selected,
  onSelect,
  counts,
}: CategoryFilterProps) {
  const { lang } = useLanguage();
  const items: CategoryFilterValue[] = ['All', ...categories];

  return (
    <div
      className="flex flex-wrap items-center gap-2"
      role="group"
      aria-label="Filter tools by category"
    >
      {items.map((category) => {
        const isActive = selected === category;
        const count = counts[category] ?? 0;
        const dotColor =
          category === 'All' ? undefined : CATEGORY_COLORS[category];

        return (
          <button
            key={category}
            type="button"
            onClick={() => onSelect(category)}
            style={
              isActive
                ? {
                    backgroundColor: 'var(--cat)',
                    color: 'var(--on-cat)',
                    borderColor: 'var(--cat)',
                  }
                : undefined
            }
            className={`inline-flex items-center gap-2 rounded-[10px] border px-3 py-1.5 text-xs font-semibold transition-all ${
              isActive
                ? 'shadow-2xs'
                : 'border-[var(--edge)] bg-[var(--surface)] text-[var(--ink-2)] hover:border-[var(--edge-strong)] hover:text-[var(--ink)]'
            }`}
          >
            {dotColor && (
              <span
                style={{
                  backgroundColor: isActive ? 'var(--on-cat)' : dotColor,
                }}
                className="h-1.5 w-1.5 rounded-full"
              />
            )}
            <span>{getCategoryLabel(category, lang)}</span>
            <span
              className={`rounded-md px-1.5 py-0.2 font-mono text-[10px] ${
                isActive
                  ? 'bg-black/15 text-[var(--on-cat)]'
                  : 'bg-[var(--surface-2)] text-[var(--ink-3)]'
              }`}
            >
              {count}
            </span>
          </button>
        );
      })}
    </div>
  );
}
