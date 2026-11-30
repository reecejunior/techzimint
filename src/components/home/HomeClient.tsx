'use client';

import Link from 'next/link';
import { useMemo, useRef, useState } from 'react';
import { Play } from 'lucide-react';
import clsx from 'clsx';
import { useHomeItems } from '@/lib/homeData';
import { starterItems, type HomeItem, type HomeKind } from '@/lib/homeContent';
import { embedSrc, parseVideoUrl } from '@/lib/ranking';
import styles from './home.module.css';

/**
 * The home page shows two things for now: founder videos and founder stories.
 * Guides, opportunities, events and who's-who can still be posted from the
 * admin panel and are kept in Firestore, ready to come back (see
 * HOME_VISIBLE_KINDS).
 */

function withAutoplay(src: string): string {
  return `${src}${src.includes('?') ? '&' : '?'}autoplay=1`;
}

function external(url: string): boolean {
  return /^https?:\/\//.test(url);
}

/** Posted items of a kind if any exist, otherwise the starter items. */
function pick(posted: HomeItem[], starter: HomeItem[], kind: HomeKind): HomeItem[] {
  const own = posted.filter(i => i.kind === kind);
  return own.length > 0 ? own : starter.filter(i => i.kind === kind);
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** "2026-09-24" → "Sep 2026". */
function monthYear(date: string): string {
  const m = /^(\d{4})-(\d{2})/.exec(date);
  return m ? `${MONTHS[Number(m[2]) - 1] ?? ''} ${m[1]}`.trim() : '';
}

/** Newest first; undated items keep their place at the end. */
function byDate(a: HomeItem, b: HomeItem): number {
  return (b.date || '').localeCompare(a.date || '');
}

export default function HomeClient() {
  const { items, loading } = useHomeItems();
  const starter = useMemo(() => starterItems(), []);

  const videos = pick(items, starter, 'video');
  const stories = [...pick(items, starter, 'story')].sort(byDate);
  const [lead, ...moreVideos] = videos;

  if (loading) {
    return (
      <div className={`wrap ${styles.loading}`}>
        <div className={`skel ${styles.skelTitle}`} />
        <div className={`skel ${styles.skelLead}`} />
      </div>
    );
  }

  return (
    <div className={styles.page}>
      <section className={`wrap ${styles.top}`}>
        <h1 className={styles.title}>Building a startup in Zimbabwe</h1>
        <p className={styles.intro}>
          Zimbabwean founders on what they are building, how they found customers and what they
          learned, from Techzim and other media.
        </p>
      </section>

      {/* ── Videos ── */}
      <section id="videos" className={`wrap ${styles.section}`} aria-labelledby="videos-h">
        <div className={styles.sectionHead}>
          <h2 id="videos-h" className={styles.sectionTitle}>Videos</h2>
        </div>

        {lead && (
          <article className={styles.leadRow}>
            <LeadVideo video={lead} />
          </article>
        )}

        {moreVideos.length > 0 && (
          <ul className={styles.videos}>
            {moreVideos.slice(0, 9).map(v => (
              <li key={v.id}>
                <VideoCard video={v} />
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* ── Founder stories ── */}
      <section id="stories" className={`wrap ${styles.section}`} aria-labelledby="stories-h">
        <div className={styles.sectionHead}>
          <h2 id="stories-h" className={styles.sectionTitle}>Founder stories</h2>
          <p className={styles.sectionNote}>The startups Techzim has spoken to, and what their founders are building.</p>
        </div>

        <ol className={styles.guidesGrid}>
          {stories.slice(0, 12).map((s, i) => (
            <li key={s.id}>
              <MaybeLink href={s.url} className={styles.guide}>
                <span className={styles.guideNum}>{String(i + 1).padStart(2, '0')}</span>
                <span>
                  {s.startup && <span className={styles.storyStartup}>{s.startup}</span>}
                  <span className={styles.guideTitle}>{s.title}</span>
                  <span className={styles.meta}>
                    {[s.founder, monthYear(s.date), s.minutes ? `${s.minutes} min read` : ''].filter(Boolean).join(' · ')}
                  </span>
                </span>
              </MaybeLink>
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}

/** A link when there's somewhere to go; plain text otherwise. */
function MaybeLink({ href, className, children }: { href: string; className: string; children: React.ReactNode }) {
  if (!href) return <span className={className}>{children}</span>;
  if (external(href)) {
    return (
      <a href={href} className={className} target="_blank" rel="noopener noreferrer">
        {children}
      </a>
    );
  }
  return (
    <Link href={href} className={className}>
      {children}
    </Link>
  );
}

type FullscreenElement = HTMLElement & { webkitRequestFullscreen?: () => void };

/**
 * One video's player state. Playing swaps the thumbnail for YouTube's player
 * and asks the browser for full screen, from the same click, since browsers
 * only allow full screen in direct response to a tap or click. Phones that
 * can't make a page element full screen (iPhone) play it in place instead.
 */
function useVideoPlayer(video: HomeItem) {
  const parsed = video.url ? parseVideoUrl(video.url) : null;
  const [playing, setPlaying] = useState(false);
  const boxRef = useRef<HTMLDivElement>(null);

  function play() {
    if (!parsed) return;
    setPlaying(true);
    const el = boxRef.current as FullscreenElement | null;
    if (!el) return;
    try {
      if (el.requestFullscreen) el.requestFullscreen().catch(() => {});
      else el.webkitRequestFullscreen?.();
    } catch {
      // Full screen refused: the video still plays in place.
    }
  }

  return { parsed, playing, play, boxRef };
}

type Player = ReturnType<typeof useVideoPlayer>;

/** The video's title as a link: plays the video (full screen) when it can, opens the link otherwise. */
function VideoTitle({ video, player, className }: { video: HomeItem; player: Player; className: string }) {
  if (!video.url) return <h3 className={className}>{video.title}</h3>;
  return (
    <h3 className={className}>
      <a
        href={video.url}
        className={styles.titleLink}
        target="_blank"
        rel="noopener noreferrer"
        onClick={e => {
          if (!player.parsed) return;
          e.preventDefault();
          player.play();
        }}
      >
        {video.title}
      </a>
    </h3>
  );
}

/**
 * A video thumbnail that becomes the player when clicked, so nothing streams
 * until someone asks for it. YouTube links use YouTube's thumbnail; other
 * links open in a new tab.
 */
function VideoFrame({ video, player, large = false }: { video: HomeItem; player: Player; large?: boolean }) {
  const [thumbFailed, setThumbFailed] = useState(false);
  const { parsed, playing, play, boxRef } = player;
  const thumb =
    parsed?.provider === 'youtube' && !thumbFailed ? `https://i.ytimg.com/vi/${parsed.embedId}/hqdefault.jpg` : null;

  const face = (
    <>
      {thumb ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={thumb} alt="" loading="lazy" onError={() => setThumbFailed(true)} />
      ) : (
        <span className={styles.placeholder} />
      )}
      <span className={styles.playBtn} aria-hidden="true">
        <Play size={large ? 24 : 18} fill="currentColor" />
      </span>
      {video.duration && <span className={styles.duration}>{video.duration}</span>}
    </>
  );

  return (
    <div ref={boxRef} className={clsx(styles.frame, large && styles.frameLarge)}>
      {playing && parsed ? (
        <iframe
          src={withAutoplay(embedSrc(parsed.provider, parsed.embedId))}
          title={video.title}
          allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
          allowFullScreen
        />
      ) : parsed ? (
        <button type="button" className={styles.frameBtn} onClick={play} aria-label={`Play: ${video.title}`}>
          {face}
        </button>
      ) : video.url ? (
        <a
          className={styles.frameBtn}
          href={video.url}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`Watch: ${video.title}`}
        >
          {face}
        </a>
      ) : (
        face
      )}
    </div>
  );
}

function LeadVideo({ video: v }: { video: HomeItem }) {
  const player = useVideoPlayer(v);
  return (
    <>
      <VideoFrame video={v} player={player} large />
      <div className={styles.leadText}>
        {v.topic && <p className={styles.kicker}>{v.topic}</p>}
        <VideoTitle video={v} player={player} className={styles.leadTitle} />
        {v.duration && <p className={styles.meta}>{v.duration}</p>}
        {v.summary && <p className={styles.leadSummary}>{v.summary}</p>}
      </div>
    </>
  );
}

function VideoCard({ video: v }: { video: HomeItem }) {
  const player = useVideoPlayer(v);
  return (
    <article className={styles.video}>
      <VideoFrame video={v} player={player} />
      {v.topic && <p className={styles.kicker}>{v.topic}</p>}
      <VideoTitle video={v} player={player} className={styles.videoTitle} />
      {v.duration && <p className={styles.meta}>{v.duration}</p>}
      {v.summary && (
        <details className={styles.summary}>
          <summary>Read the summary</summary>
          <p>{v.summary}</p>
        </details>
      )}
    </article>
  );
}
