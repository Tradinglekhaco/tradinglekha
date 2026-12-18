'use client';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { analyzeTrades } from './engine';
import type { EngineConfig, Insight, TradeInput } from './types';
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
  className?: string;
}

const ICON: Record<Insight['tone'], string> = {
  danger: 'M12 3 2 21h20L12 3Zm0 6 1 6h-2l1-6Zm0 9a1.2 1.2 0 1 1 0-2.4A1.2 1.2 0 0 1 12 18Z',
  warning: 'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20Zm1 15h-2v-2h2v2Zm0-4h-2V7h2v6Z',
  success: 'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20Zm-1.3 14.3-4-4 1.4-1.4 2.6 2.6 5.2-5.2 1.4 1.4-6.6 6.6Z',
  info: 'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20Zm1 15h-2v-6h2v6Zm0-8h-2V7h2v2Z',
};

export default function InsightBar({
  trades,
  config,
  rotateMs = 9000,
  onViewTrades,
  inspectHref = '/dashboard/analytics?tab=habits&section=behavioral-audit',
  className,
}: InsightBarProps) {
  const insights = useMemo(() => analyzeTrades(trades, config), [trades, config]);
  const [i, setI] = useState(0);
  const [open, setOpen] = useState(false);
  const [paused, setPaused] = useState(false);
  const [isCompactViewport, setIsCompactViewport] = useState(false);

  const visible = insights;
  const idx = visible.length ? i % visible.length : 0;
  const cur = visible[idx];

  const go = useCallback((d: number) => setI((p) => (p + d + Math.max(visible.length, 1)) % Math.max(visible.length, 1)), [visible.length]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const mq = window.matchMedia('(max-width: 1023px)');
    const update = () => setIsCompactViewport(mq.matches);
    update();
    mq.addEventListener?.('change', update);
    return () => mq.removeEventListener?.('change', update);
  }, []);

  useEffect(() => {
    // On desktop, rotate insights after the message marquee finishes (or interval)
    if (!rotateMs || paused || open || visible.length < 2) return;
    if (isCompactViewport) return;
    if (typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    const t = setInterval(() => go(1), rotateMs);
    return () => clearInterval(t);
  }, [isCompactViewport, rotateMs, paused, open, visible.length, go]);

  if (!cur) return null;

  const tickerText = `${cur.headline}: ${cur.message}`;
  const mobileDurationSec = Math.max(11, Math.min(28, Math.round(tickerText.length * 0.11)));
  const desktopDurationSec = Math.max(10, Math.min(24, Math.round(cur.message.length * 0.1)));

  return (
    <section
      className={`lk-bar lk-${cur.tone} ${className ?? ''}`}
      role="status" aria-live="polite"
      onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)} onBlur={() => setPaused(false)}
    >
      <div className="lk-row">
        <svg className="lk-icon" viewBox="0 0 24 24" aria-hidden="true"><path d={ICON[cur.tone]} fill="currentColor" /></svg>

        <div className="lk-text" key={cur.id}>
          {isCompactViewport ? (
            <div className="lk-marquee-viewport">
              <div
                key={`${cur.id}-${idx}`}
                className={`lk-marquee-track${paused || open ? ' lk-marquee-paused' : ''}`}
                style={{ animationDuration: `${mobileDurationSec}s` }}
                onAnimationEnd={() => {
                  if (!paused && !open && visible.length > 1) {
                    go(1);
                  }
                }}
              >
                <strong className="lk-head">{cur.headline}:</strong>{' '}
                <span className="lk-marquee-msg">{cur.message}</span>
              </div>
            </div>
          ) : (
            <>
              <strong className="lk-head">{cur.headline}</strong>
              {!open && (
                <div className="lk-marquee-viewport lk-desktop-msg-viewport">
                  <div
                    key={`${cur.id}-msg-${idx}`}
                    className={`lk-marquee-track${paused ? ' lk-marquee-paused' : ''}`}
                    style={{ animationDuration: `${desktopDurationSec}s` }}
                  >
                    <span className="lk-sub-inline">{cur.message}</span>
                  </div>
                </div>
              )}
            </>
          )}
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
          {visible.length > 1 && (
            <>
              <button type="button" aria-label="Previous insight" onClick={() => go(-1)}>‹</button>
              <span className="lk-count">{idx + 1}/{visible.length}</span>
              <button type="button" aria-label="Next insight" onClick={() => go(1)}>›</button>
            </>
          )}
          <button type="button" className="lk-more" aria-expanded={open} onClick={() => setOpen((v) => !v)}>
            {open ? 'Less' : 'Details'}
          </button>
          <a
            href={inspectHref}
            aria-label="Inspect full LekhaAlert Audit in Analytics"
            title="Inspect full LekhaAlert Audit in Analytics"
            className="lk-inspect-arrow"
          >
            <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M5 12h14" />
              <path d="m12 5 7 7-7 7" />
            </svg>
          </a>
        </div>
      </div>

      <div className={`lk-detail-wrap${open ? ' lk-detail-open' : ''}`} aria-hidden={!open}>
        <div className="lk-detail-inner">
          <div className="lk-detail">
            <p>{cur.message}</p>
            {cur.action && <p className="lk-action">{cur.action}</p>}
            <div className="lk-foot">
              <span>Based on {cur.sampleSize} trades{cur.recent ? ' · includes your recent trades' : ''}</span>
              {onViewTrades && cur.tradeIds.length > 0 && (
                <button type="button" onClick={() => onViewTrades(cur.tradeIds)}>View these {cur.tradeIds.length} trades</button>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
