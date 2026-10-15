/**
 * NotFound.tsx — 404 page for Trading Lekha (soft-glass SaaS look).
 * Only dependency: React 17+.  (Next.js app router: add "use client" on line 1,
 * then render <NotFound /> from app/not-found.tsx.)
 *
 * Match your site by passing your own tokens through `palette`:
 *   <NotFound palette={{ dark: { accent: "#…", accent2: "#…", bg: "#…" } }} />
 */

import React from "react";

export interface Palette {
  /** page background */
  bg: string;
  /** glass card fill (use an rgba value) */
  surface: string;
  border: string;
  text: string;
  muted: string;
  /** gradient start (buttons, curve) */
  accent: string;
  /** gradient end */
  accent2: string;
  /** soft background glows */
  glowA: string;
  glowB: string;
  /** text colour on top of the accent gradient */
  onAccent: string;
}

export interface NotFoundProps {
  brand?: string;
  /** Replace the default logo mark. */
  logo?: React.ReactNode;
  homeHref?: string;
  homeLabel?: string;
  headline?: string;
  description?: string;
  /** Quick-link chips inside the card. Pass [] to hide. */
  links?: { label: string; href: string }[];
  /** "system" follows the OS; force with "light" or "dark". */
  theme?: "system" | "light" | "dark";
  palette?: { light?: Partial<Palette>; dark?: Partial<Palette> };
  /** Shown in the request line. Defaults to window.location.pathname. */
  pathname?: string;
  onNavigate?: (href: string) => void;
}

const DARK: Palette = {
  bg: "#07080C",
  surface: "rgba(255,255,255,0.045)",
  border: "rgba(255,255,255,0.10)",
  text: "#F2F3F8",
  muted: "#8D93A6",
  accent: "#8B7CFF",
  accent2: "#4DA3FF",
  glowA: "rgba(124,108,255,0.38)",
  glowB: "rgba(45,212,160,0.20)",
  onAccent: "#0A0B10",
};

const LIGHT: Palette = {
  bg: "#F3F4FA",
  surface: "rgba(255,255,255,0.62)",
  border: "rgba(20,24,50,0.09)",
  text: "#12142A",
  muted: "#6B7088",
  accent: "#5B4BFF",
  accent2: "#2F7BFF",
  glowA: "rgba(124,108,255,0.28)",
  glowB: "rgba(45,212,160,0.22)",
  onAccent: "#FFFFFF",
};

const toVars = (p: Palette) =>
  `--bg:${p.bg};--surface:${p.surface};--border:${p.border};--text:${p.text};--muted:${p.muted};` +
  `--accent:${p.accent};--accent2:${p.accent2};--glow-a:${p.glowA};--glow-b:${p.glowB};--on-accent:${p.onAccent};`;

export default function NotFound({
  brand = "Trading Lekha",
  logo,
  homeHref = "/dashboard",
  homeLabel = "Back to dashboard",
  headline = "This page isn’t in your journal.",
  description = "The link may be broken or the page has moved. Your trades, notes and stats are exactly where you left them.",
  links = [
    { label: "Trades", href: "/trades" },
    { label: "Analytics", href: "/analytics" },
    { label: "Calendar", href: "/calendar" },
    { label: "Settings", href: "/settings" },
  ],
  theme = "system",
  palette,
  pathname,
  onNavigate,
}: NotFoundProps) {
  const [path, setPath] = React.useState(pathname ?? "");
  const cardRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    if (!pathname) setPath(window.location.pathname);
  }, [pathname]);

  const light: Palette = { ...LIGHT, ...palette?.light };
  const dark: Palette = { ...DARK, ...palette?.dark };

  const nav = (href: string) => (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (!onNavigate || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    onNavigate(href);
  };

  // soft spotlight that follows the cursor across the glass card
  const onMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const el = cardRef.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    el.style.setProperty("--mx", `${e.clientX - r.left}px`);
    el.style.setProperty("--my", `${e.clientY - r.top}px`);
  };

  const css = `
.nf{${toVars(light)}}
.nf[data-theme="dark"]{${toVars(dark)}}
@media (prefers-color-scheme: dark){ .nf[data-theme="system"]{${toVars(dark)}} }
${BASE_CSS}`;

  return (
    <div className="nf" data-theme={theme}>
      <style>{css}</style>

      {/* ambient background */}
      <div className="nf-bg" aria-hidden="true">
        <span className="nf-orb nf-orb-a" />
        <span className="nf-orb nf-orb-b" />
        <span className="nf-grid" />
        <svg className="nf-curve" viewBox="0 0 1440 640" preserveAspectRatio="xMidYMax slice">
          <defs>
            <linearGradient id="nf-stroke" x1="0" x2="1" y1="0" y2="0">
              <stop offset="0" stopColor="var(--accent)" stopOpacity="0" />
              <stop offset="0.35" stopColor="var(--accent)" />
              <stop offset="1" stopColor="var(--accent2)" />
            </linearGradient>
          </defs>
          <path
            className="nf-curve-solid"
            pathLength={1}
            d="M0 560 C110 548 170 520 250 506 S380 540 470 486 S600 420 690 438 S800 360 890 330 S1010 296 1090 236"
            fill="none"
            stroke="url(#nf-stroke)"
            strokeWidth="2"
            strokeLinecap="round"
          />
          <path
            className="nf-curve-dash"
            d="M1090 236 C1150 192 1210 176 1290 150 S1390 110 1440 96"
            fill="none"
            stroke="var(--accent2)"
            strokeWidth="2"
            strokeLinecap="round"
            strokeDasharray="2 9"
          />
          <circle className="nf-curve-dot" cx="1090" cy="236" r="5" fill="var(--accent2)" />
          <circle className="nf-curve-ring" cx="1090" cy="236" r="5" fill="none" stroke="var(--accent2)" />
        </svg>
      </div>

      <header className="nf-top">
        <a href={homeHref} onClick={nav(homeHref)} className="nf-brand">
          {logo ?? <span className="nf-mark" aria-hidden="true" />}
          <span>{brand}</span>
        </a>
      </header>

      <main className="nf-main">
        <div className="nf-card" ref={cardRef} onPointerMove={onMove}>
          <span className="nf-badge">
            <span className="nf-badge-dot" aria-hidden="true" />
            Error 404 · Page not found
          </span>

          <h1 className="nf-num" aria-label="404">
            <span aria-hidden="true">404</span>
          </h1>

          <h2 className="nf-head">{headline}</h2>
          <p className="nf-desc">{description}</p>

          <p className="nf-req" title={path}>
            <span>GET</span> {path || "/"} <span className="nf-req-status">404</span>
          </p>

          <div className="nf-actions">
            <a href={homeHref} onClick={nav(homeHref)} className="nf-btn nf-btn-primary">
              {homeLabel}
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                <path d="M3 8h10m0 0L9 4m4 4-4 4" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </a>
            <button type="button" className="nf-btn nf-btn-glass" onClick={() => window.history.back()}>
              Go back
            </button>
          </div>

          {links.length > 0 && (
            <nav aria-label="Helpful links" className="nf-chips">
              {links.map((l) => (
                <a key={l.href} href={l.href} onClick={nav(l.href)} className="nf-chip">
                  {l.label}
                </a>
              ))}
            </nav>
          )}
        </div>
      </main>
    </div>
  );
}

const BASE_CSS = `
.nf{
  position:relative; isolation:isolate; overflow:hidden;
  min-height:100vh; min-height:100dvh; display:flex; flex-direction:column;
  background:var(--bg); color:var(--text);
  font-family:"Inter","SF Pro Display",ui-sans-serif,system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;
  -webkit-font-smoothing:antialiased; text-rendering:optimizeLegibility;
}
.nf *{ box-sizing:border-box; }
.nf a{ color:inherit; text-decoration:none; }

/* ambient background */
.nf-bg{ position:absolute; inset:0; z-index:-1; pointer-events:none; }
.nf-orb{ position:absolute; border-radius:50%; filter:blur(90px); }
.nf-orb-a{ width:min(60vw,720px); aspect-ratio:1; top:-18%; left:-12%; background:radial-gradient(circle,var(--glow-a),transparent 68%); animation:nf-drift 18s ease-in-out infinite alternate; }
.nf-orb-b{ width:min(50vw,620px); aspect-ratio:1; bottom:-22%; right:-10%; background:radial-gradient(circle,var(--glow-b),transparent 68%); animation:nf-drift 22s ease-in-out infinite alternate-reverse; }
.nf-grid{
  position:absolute; inset:0;
  background-image:linear-gradient(var(--border) 1px,transparent 1px),linear-gradient(90deg,var(--border) 1px,transparent 1px);
  background-size:72px 72px; opacity:.55;
  -webkit-mask-image:radial-gradient(ellipse 70% 60% at 50% 45%,#000 20%,transparent 75%);
  mask-image:radial-gradient(ellipse 70% 60% at 50% 45%,#000 20%,transparent 75%);
}
.nf-curve{ position:absolute; inset:0; width:100%; height:100%; opacity:.9;
  -webkit-mask-image:linear-gradient(180deg,transparent 0%,#000 35%,#000 100%); mask-image:linear-gradient(180deg,transparent 0%,#000 35%,#000 100%); }
.nf-curve-solid{ stroke-dasharray:1; stroke-dashoffset:1; animation:nf-draw 2.4s .5s cubic-bezier(.4,.1,.2,1) forwards; }
.nf-curve-dash{ opacity:0; animation:nf-fade 1s 2.6s ease forwards; }
.nf-curve-dot{ opacity:0; animation:nf-fade .4s 2.8s ease forwards; }
.nf-curve-ring{ opacity:0; transform-box:fill-box; transform-origin:center; animation:nf-ring 2.4s 3s ease-out infinite; }
@keyframes nf-draw{ to{ stroke-dashoffset:0; } }
@keyframes nf-fade{ to{ opacity:1; } }
@keyframes nf-ring{ 0%{ opacity:.7; transform:scale(1); } 100%{ opacity:0; transform:scale(4.5); } }
@keyframes nf-drift{ to{ transform:translate3d(4%,6%,0) scale(1.08); } }

/* header */
.nf-top{ display:flex; align-items:center; padding:clamp(18px,3vw,32px) clamp(20px,4vw,56px); }
.nf-brand{ display:inline-flex; align-items:center; gap:11px; font-weight:600; font-size:16px; letter-spacing:-.01em; }
.nf-mark{ width:26px; height:26px; border-radius:8px; background:linear-gradient(135deg,var(--accent),var(--accent2)); box-shadow:0 6px 18px -6px var(--accent), inset 0 1px 0 rgba(255,255,255,.35); }

/* card */
.nf-main{ flex:1; display:grid; place-items:center; padding:12px clamp(16px,4vw,56px) clamp(40px,8vh,96px); }
.nf-card{
  --mx:50%; --my:0%;
  position:relative; overflow:hidden; width:min(100%,680px); text-align:center;
  padding:clamp(32px,5vw,56px) clamp(22px,5vw,64px) clamp(28px,4vw,44px);
  background:var(--surface); border:1px solid var(--border); border-radius:28px;
  -webkit-backdrop-filter:blur(26px) saturate(150%); backdrop-filter:blur(26px) saturate(150%);
  box-shadow:0 1px 0 rgba(255,255,255,.08) inset, 0 40px 90px -40px rgba(0,0,0,.55);
  animation:nf-rise .9s cubic-bezier(.2,.7,.2,1) both;
}
.nf-card::before{
  content:""; position:absolute; inset:0; pointer-events:none; opacity:0; transition:opacity .3s;
  background:radial-gradient(420px circle at var(--mx) var(--my),color-mix(in srgb,var(--accent) 16%,transparent),transparent 60%);
}
.nf-card:hover::before{ opacity:1; }
.nf-card > *{ position:relative; }

.nf-badge{ display:inline-flex; align-items:center; gap:9px; padding:7px 14px; border-radius:999px; font-size:12px; font-weight:500; letter-spacing:.02em; color:var(--muted); border:1px solid var(--border); background:color-mix(in srgb,var(--surface) 70%,transparent); }
.nf-badge-dot{ width:6px; height:6px; border-radius:50%; background:var(--accent2); box-shadow:0 0 10px var(--accent2); }

.nf-num{
  margin:18px 0 0; font-weight:600; line-height:.95; letter-spacing:-.07em;
  font-size:clamp(96px,19vw,196px); font-variant-numeric:tabular-nums;
  background:linear-gradient(180deg,var(--text) 10%,color-mix(in srgb,var(--text) 18%,transparent) 100%);
  -webkit-background-clip:text; background-clip:text; color:transparent; user-select:none;
}
.nf-head{ margin:6px 0 0; font-size:clamp(21px,2.6vw,28px); font-weight:600; letter-spacing:-.02em; line-height:1.2; }
.nf-desc{ margin:12px auto 0; max-width:44ch; color:var(--muted); font-size:15.5px; line-height:1.65; }

.nf-req{ display:inline-flex; align-items:center; gap:8px; max-width:100%; margin:20px 0 0; padding:6px 12px; border-radius:10px; border:1px solid var(--border); font:12px ui-monospace,SFMono-Regular,Menlo,monospace; color:var(--muted); overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
.nf-req span{ color:var(--text); opacity:.75; }
.nf-req .nf-req-status{ color:var(--accent2); opacity:1; font-weight:600; }

.nf-actions{ display:flex; justify-content:center; flex-wrap:wrap; gap:12px; margin-top:26px; }
.nf-btn{ display:inline-flex; align-items:center; gap:10px; height:46px; padding:0 22px; border-radius:999px; font:500 14px/1 inherit; cursor:pointer; transition:transform .25s cubic-bezier(.2,.7,.2,1), box-shadow .25s, background .2s, border-color .2s; }
.nf-btn svg{ transition:transform .25s cubic-bezier(.2,.7,.2,1); }
.nf-btn-primary{ border:0; color:var(--on-accent); background:linear-gradient(135deg,var(--accent),var(--accent2)); box-shadow:0 12px 30px -12px var(--accent), inset 0 1px 0 rgba(255,255,255,.35); }
.nf-btn-primary:hover{ transform:translateY(-1px); box-shadow:0 16px 36px -12px var(--accent), inset 0 1px 0 rgba(255,255,255,.35); }
.nf-btn-primary:hover svg{ transform:translateX(3px); }
.nf-btn-glass{ color:var(--text); border:1px solid var(--border); background:color-mix(in srgb,var(--surface) 80%,transparent); }
.nf-btn-glass:hover{ border-color:color-mix(in srgb,var(--text) 28%,transparent); transform:translateY(-1px); }

.nf-chips{ display:flex; justify-content:center; flex-wrap:wrap; gap:8px; margin-top:28px; padding-top:24px; border-top:1px solid var(--border); }
.nf-chip{ padding:8px 14px; border-radius:999px; font-size:13px; color:var(--muted); border:1px solid transparent; transition:color .2s, border-color .2s, background .2s; }
.nf-chip:hover{ color:var(--text); border-color:var(--border); background:color-mix(in srgb,var(--surface) 80%,transparent); }

.nf :focus-visible{ outline:2px solid var(--accent2); outline-offset:3px; }

@keyframes nf-rise{ from{ opacity:0; transform:translateY(16px) scale(.985); } to{ opacity:1; transform:none; } }
@media (prefers-reduced-motion: reduce){
  .nf *, .nf *::before{ animation:none !important; transition:none !important; }
  .nf-curve-solid{ stroke-dashoffset:0; }
  .nf-curve-dash, .nf-curve-dot{ opacity:1; }
  .nf-curve-ring{ display:none; }
}
`;
