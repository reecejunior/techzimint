'use client';

import Link from 'next/link';
import { useId, useMemo, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { Heart, MapPin, MessageCircle, Search, Star } from 'lucide-react';
import clsx from 'clsx';
import { useStartups } from '@/lib/hooks';
import { categories, regions, type Startup } from '@/lib/types';
import PageHeader from '@/components/PageHeader';
import Logo from '@/components/ui/Logo';
import { EmptyState, ErrorState } from '@/components/ui/DataState';
import Pager from '@/components/ui/Pager';
import styles from './StartupDirectory.module.css';

const SORTS = [
  { key: 'name', label: 'Name (A–Z)' },
  { key: 'newest', label: 'Newest' },
  { key: 'likes', label: 'Most liked' },
  { key: 'reviews', label: 'Most reviewed' },
  { key: 'rating', label: 'Top rated' },
] as const;
type SortKey = (typeof SORTS)[number]['key'];

const PER_PAGE = 12;

/** A startup with no reviews has no rating to speak of, so it sorts behind
    anything that does rather than tying with a genuine 0-star average. */
function avgRating(s: Startup): number {
  return s.reviewCount > 0 ? (s.avgUX + s.avgUsefulness + s.avgWouldPay) / 3 : -1;
}

function sortStartups(list: Startup[], sort: SortKey): Startup[] {
  const sorted = [...list];
  switch (sort) {
    case 'newest':
      return sorted.sort((a, b) => b.submittedAt.localeCompare(a.submittedAt));
    case 'likes':
      return sorted.sort((a, b) => b.likeCount - a.likeCount || a.name.localeCompare(b.name));
    case 'reviews':
      return sorted.sort((a, b) => b.reviewCount - a.reviewCount || a.name.localeCompare(b.name));
    case 'rating':
      return sorted.sort((a, b) => avgRating(b) - avgRating(a) || a.name.localeCompare(b.name));
    default:
      return sorted.sort((a, b) => a.name.localeCompare(b.name));
  }
}

/**
 * Search, filter and sort the whole approved set of startups — the directory
 * view shared by the home feed and `/startups`, which show the same set with
 * different page copy.
 */
export default function StartupDirectory({
  title,
  description,
  sortSelectId,
}: {
  title: string;
  description: ReactNode;
  sortSelectId: string;
}) {
  const { data: startups, loading, error } = useStartups();
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('all');
  const [region, setRegion] = useState('all');
  const [sort, setSort] = useState<SortKey>('name');
  const [page, setPage] = useState(1);
  const regionSelectId = useId();
  const topRef = useRef<HTMLParagraphElement>(null);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    const filtered = startups
      .filter(s => category === 'all' || s.category === category)
      .filter(s => region === 'all' || s.region === region)
      .filter(
        s =>
          !q ||
          s.name.toLowerCase().includes(q) ||
          s.tagline.toLowerCase().includes(q) ||
          s.description.toLowerCase().includes(q),
      );
    return sortStartups(filtered, sort);
  }, [startups, category, region, query, sort]);

  /** A few real logos for the header, so the page opens on the startups themselves. */
  const faces = useMemo(
    () => [...startups].filter(s => s.logoUrl).sort((a, b) => b.likeCount - a.likeCount).slice(0, 5),
    [startups],
  );

  const pages = Math.max(1, Math.ceil(visible.length / PER_PAGE));
  const current = Math.min(page, pages);
  const from = (current - 1) * PER_PAGE;
  const onPage = visible.slice(from, from + PER_PAGE);

  /** Any change to what's shown starts again from page 1. */
  function refilter(fn: () => void) {
    fn();
    setPage(1);
  }

  function goTo(n: number) {
    setPage(n);
    topRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  return (
    <div className={styles.page}>
      <PageHeader
        eyebrow="Directory"
        title={title}
        aside={
          !loading &&
          startups.length > 0 && (
            <div className={styles.crowd}>
              {faces.length > 0 && (
                <span className={styles.faces} aria-hidden="true">
                  {faces.map(s => (
                    <Logo key={s.id} name={s.name} url={s.logoUrl} initials={s.logoInitials} size="sm" className={styles.face} />
                  ))}
                </span>
              )}
              <span className={styles.count}>
                <strong className="tnum">{startups.length}</strong> startups
              </span>
            </div>
          )
        }
      >
        {description}
      </PageHeader>

      <div className={`wrap ${styles.body}`}>
        <div className={styles.controls}>
          <label className={styles.search}>
            <Search size={16} aria-hidden="true" />
            <input
              type="search"
              placeholder="Search by name or what it does"
              value={query}
              onChange={e => refilter(() => setQuery(e.target.value))}
              aria-label="Search startups"
            />
          </label>

          <label htmlFor={regionSelectId} className="sr-only">
            Filter by region
          </label>
          <select
            id={regionSelectId}
            className={styles.select}
            value={region}
            onChange={e => refilter(() => setRegion(e.target.value))}
          >
            <option value="all">All regions</option>
            {regions.map(r => (
              <option key={r} value={r}>
                {r}
              </option>
            ))}
          </select>

          <label htmlFor={sortSelectId} className="sr-only">
            Sort by
          </label>
          <select
            id={sortSelectId}
            className={styles.select}
            value={sort}
            onChange={e => refilter(() => setSort(e.target.value as SortKey))}
          >
            {SORTS.map(s => (
              <option key={s.key} value={s.key}>
                {s.label}
              </option>
            ))}
          </select>
        </div>

        <div className={styles.chips} role="group" aria-label="Filter by category">
          {['all', ...categories].map(c => (
            <button
              key={c}
              type="button"
              className={clsx(styles.chip, category === c && styles.chipOn)}
              aria-pressed={category === c}
              onClick={() => refilter(() => setCategory(category === c && c !== 'all' ? 'all' : c))}
            >
              {c === 'all' ? 'All categories' : c}
            </button>
          ))}
        </div>

        {error ? (
          <ErrorState message={error} />
        ) : loading ? (
          <div className={styles.grid}>
            {Array.from({ length: 6 }, (_, i) => (
              <div key={i} className={`skel ${styles.skelCard}`} />
            ))}
          </div>
        ) : visible.length === 0 ? (
          <EmptyState title="Nothing matches that">
            Try a different search or category, or <Link href="/submit">submit a startup</Link>.
          </EmptyState>
        ) : (
          <>
            <p className={styles.meta} ref={topRef} aria-live="polite">
              {pages > 1
                ? `${from + 1}–${from + onPage.length} of ${visible.length} startups`
                : `${visible.length} startup${visible.length === 1 ? '' : 's'}`}
            </p>
            <div className={styles.grid}>
              {onPage.map(s => (
                <Card key={s.id} startup={s} />
              ))}
            </div>
            <Pager current={current} total={pages} onChange={goTo} />
          </>
        )}
      </div>
    </div>
  );
}

function Card({ startup }: { startup: Startup }) {
  return (
    <article className={styles.card}>
      <div className={styles.cardTop}>
        <Logo name={startup.name} url={startup.logoUrl} initials={startup.logoInitials} size="lg" />
        <div className={styles.cardHead}>
          <h2 className={styles.cardName}>
            <Link href={`/startups/${startup.slug}`} className={`${styles.cardLink} stretch-link`}>
              {startup.name}
            </Link>
          </h2>
          <p className={styles.cardMeta}>
            <span className={styles.cardCategory}>{startup.category}</span>
            <span className={styles.place}>
              <MapPin size={12} aria-hidden="true" />
              {startup.region}
            </span>
          </p>
        </div>
      </div>

      <p className={styles.cardTagline}>{startup.tagline}</p>

      <dl className={styles.stats}>
        <div className={styles.stat}>
          <dt><Heart size={13} aria-hidden="true" /><span className="sr-only">Likes</span></dt>
          <dd className="tnum">{startup.likeCount}</dd>
        </div>
        <div className={styles.stat}>
          <dt><MessageCircle size={13} aria-hidden="true" /><span className="sr-only">Comments</span></dt>
          <dd className="tnum">{startup.commentCount}</dd>
        </div>
        <div className={styles.stat}>
          <dt><Star size={13} aria-hidden="true" /><span className="sr-only">Reviews</span></dt>
          <dd className="tnum">{startup.reviewCount}</dd>
        </div>
        {startup.postCount > 0 && (
          <span className={styles.posts}>
            {startup.postCount} update{startup.postCount === 1 ? '' : 's'}
          </span>
        )}
      </dl>
    </article>
  );
}
