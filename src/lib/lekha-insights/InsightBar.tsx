'use client';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { analyzeTrades } from './engine';
import type { EngineConfig, TradeInput } from './types';
import './insight-bar.css';

export interface InsightBarProps {
  trades: TradeInput[];
  config?: Partial<EngineConfig>;
  /** Auto-rotate interval in ms. 0 disables. */
  rotateMs?: number;
  /** Called with the trade ids behind the current insight (filter your table to them). */
  onViewTrades?: (tradeIds: string[]) => void;
  /** Optional URL for the mobile single-arrow inspect link. */
  inspectHref?: string;
  /** Whether the user has Pro or Premium access for full Exclusive LekhaAlert details. */
  isPro?: boolean;
  className?: string;
}

export default function InsightBar({
  trades,
  config,
  rotateMs = 9000,
  inspectHref = '/dashboard/analytics?tab=habits&section=behavioral-audit',
  isPro = true,
  className,
}: InsightBarProps) {
  const insights = useMemo(() => analyzeTrades(trades, config), [trades, config]);
  const [i, setI] = useState(0);
  const [open, setOpen] = useState(false);
  const [paused, setPaused] = useState(false);

  const visible = isPro ? insights : insights.slice(0, 1);
  const idx = visible.length ? i % visible.length : 0;
  const cur = visible[idx];

  const go = useCallback((d: number) => setI((p) => (p + d + Math.max(visible.length, 1)) % Math.max(visible.length, 1)), [visible.length]);

  useEffect(() => {
    if (!rotateMs || paused || open || visible.length < 2) return;
    if (typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    const t = setInterval(() => go(1), rotateMs);
    return () => clearInterval(t);
  }, [rotateMs, paused, open, visible.length, go]);

  if (!cur) return null;

  return (
    <section
      className={`lk-bar lk-${cur.tone} ${className ?? ''}`}
      role="status" aria-live="polite"
      onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)} onBlur={() => setPaused(false)}
    >
      <div className="lk-row">
        <span
          className={`lk-dot${cur.tone === 'danger' ? ' lk-dot-pulse' : ''}`}
          aria-hidden="true"
        />

        <div className="lk-text" key={cur.id}>
          <strong className="lk-head">{cur.headline}</strong>
          {isPro && !open && <span className="lk-sub">{cur.message}</span>}
        </div>

        <span className="lk-pill">{cur.metric}</span>

        {/* Mobile: single arrow to open LekhaAlert Audit */}
        <a
          href={inspectHref}
          aria-label="Open LekhaAlert Audit"
          title="Open LekhaAlert Audit"
          className="lk-mobile-arrow"
        >
          <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M5 12h14" />
            <path d="m12 5 7 7-7 7" />
          </svg>
        </a>

        <div className="lk-ctrl">
          {isPro && visible.length > 1 && (
            <>
              <button type="button" aria-label="Previous insight" onClick={() => go(-1)}>‹</button>
              <span className="lk-count">{idx + 1}/{visible.length}</span>
              <button type="button" aria-label="Next insight" onClick={() => go(1)}>›</button>
            </>
          )}
          {isPro && (
            <button type="button" className="lk-more" aria-expanded={open} onClick={() => setOpen((v) => !v)}>
              {open ? 'Less' : 'Details'}
            </button>
          )}
          <a
            href={inspectHref}
            aria-label={isPro ? 'Inspect full LekhaAlert Audit in Analytics' : 'Open LekhaAlert in Analytics'}
            title={isPro ? 'Inspect full LekhaAlert Audit in Analytics' : 'Open LekhaAlert in Analytics'}
            className="lk-inspect-arrow"
          >
            <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M5 12h14" />
              <path d="m12 5 7 7-7 7" />
            </svg>
          </a>
        </div>
      </div>

      {isPro && (
        <div className={`lk-detail-wrap${open ? ' lk-detail-open' : ''}`} aria-hidden={!open}>
          <div className="lk-detail-inner">
            <div className="lk-detail">
              <p>{cur.message}</p>
              {cur.action && <p className="lk-action">{cur.action}</p>}
              <div className="lk-foot">
                <span>Based on {cur.sampleSize} trades{cur.recent ? ' · includes your recent trades' : ''}</span>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
