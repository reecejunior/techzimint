'use client';

import { ChevronLeft, ChevronRight } from 'lucide-react';
import clsx from 'clsx';
import styles from './Pager.module.css';

/**
 * Page numbers to show: always the first and last, the current page and its
 * neighbours, with null where a run is skipped.
 */
function pageList(current: number, total: number): (number | null)[] {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);
  const keep = new Set([1, total, current - 1, current, current + 1]);
  if (current <= 3) [2, 3, 4].forEach(n => keep.add(n));
  if (current >= total - 2) [total - 3, total - 2, total - 1].forEach(n => keep.add(n));
  const nums = [...keep].filter(n => n >= 1 && n <= total).sort((a, b) => a - b);
  const out: (number | null)[] = [];
  nums.forEach((n, i) => {
    if (i > 0 && n - nums[i - 1] > 1) out.push(null);
    out.push(n);
  });
  return out;
}

/** Numbered pages with previous and next buttons. Renders nothing for a single page. */
export default function Pager({ current, total, onChange }: { current: number; total: number; onChange: (n: number) => void }) {
  if (total <= 1) return null;
  return (
    <nav className={styles.pager} aria-label="Pages">
      <button
        type="button"
        className={styles.pageStep}
        onClick={() => onChange(current - 1)}
        disabled={current === 1}
        aria-label="Previous page"
      >
        <ChevronLeft size={16} aria-hidden="true" />
      </button>
      <ol className={styles.pageNums}>
        {pageList(current, total).map((n, i) =>
          n === null ? (
            <li key={`gap-${i}`} className={styles.pageGap} aria-hidden="true">…</li>
          ) : (
            <li key={n}>
              <button
                type="button"
                className={clsx(styles.pageNum, n === current && styles.pageOn)}
                onClick={() => onChange(n)}
                aria-label={`Page ${n}`}
                aria-current={n === current ? 'page' : undefined}
              >
                {n}
              </button>
            </li>
          ),
        )}
      </ol>
      <button
        type="button"
        className={styles.pageStep}
        onClick={() => onChange(current + 1)}
        disabled={current === total}
        aria-label="Next page"
      >
        <ChevronRight size={16} aria-hidden="true" />
      </button>
    </nav>
  );
}
