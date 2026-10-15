import React, { useState, useMemo, useRef, useEffect, useLayoutEffect } from "react";
import * as d3 from "d3";

/* ============ sample data (seeded; replace useBoard with your journal data) ============ */
const RULES = ["My stop is set before I enter", "Risk stays under 1% of the account", "Two losses in a row and I step away", "No entries in the first five minutes", "Three trades a day, no more", "I write the journal note before the next trade"];
const HABITS = ["Setup quality", "Risk control", "Entry discipline", "Exit discipline", "Emotional control"];
const PLEDGE = ["Daily loss limit is written down", "Levels for today are marked", "I know the time I stop trading", "Size for the first trade is set", "News calendar checked, phone away"];
const NAV = ["Overview", "Journal", "Discipline", "Reports", "Playbooks"];
function rng(s) { return () => { s |= 0; s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const money = (v) => `${v < 0 ? "-" : v > 0 ? "+" : ""}$${Math.abs(Math.round(v)).toLocaleString("en-US")}`;
const fmtD = (d) => d.toLocaleDateString("en-US", { month: "short", day: "numeric" });

function useBoard() {
  return useMemo(() => {
    const r = rng(91), dates = [], d = new Date();
    while (dates.length < 30) { if (d.getDay() % 6) dates.unshift(new Date(d)); d.setDate(d.getDate() - 1); }
    const base = [0.93, 0.86, 0.74, 0.81, 0.69, 0.9];
    const rules = RULES.map((t, i) => { const trail = dates.map((_, k) => r() < base[i] + (k / 30) * 0.05); const breaks = trail.filter((x) => !x).length; return { t, trail, breaks, rate: 1 - breaks / 30, cost: Math.round(breaks * (140 + r() * 260)) }; });
    const days = dates.map((dt, k) => { const passed = rules.filter((x) => x.trail[k]).length; const score = Math.max(30, Math.min(100, Math.round((passed / 6) * 100 + (r() - 0.5) * 8))); return { dt, score, pnl: Math.round((score - 72) * 14 + (r() - 0.5) * 900) }; });
    const quad = { earned: { n: 0, pnl: 0 }, variance: { n: 0, pnl: 0 }, lucky: { n: 0, pnl: 0 }, deserved: { n: 0, pnl: 0 } };
    days.forEach((x) => { const k = x.score >= 75 ? (x.pnl > 0 ? "earned" : "variance") : x.pnl > 0 ? "lucky" : "deserved"; quad[k].n++; quad[k].pnl += x.pnl; });
    let streak = 0; for (let i = days.length - 1; i >= 0 && days[i].score >= 80; i--) streak++;
    const my = d3.mean(days, (x) => x.pnl), ms = d3.mean(days, (x) => x.score);
    const slope = d3.sum(days, (x) => (x.score - ms) * (x.pnl - my)) / (d3.sum(days, (x) => (x.score - ms) ** 2) || 1);
    return { dates, rules, days, quad, streak, slope, icpt: my - slope * ms, score: ms, cost: d3.sum(rules, (x) => x.cost), breaks: d3.sum(rules, (x) => x.breaks), habits: HABITS.map(() => Math.round((6 + r() * 3.1) * 10) / 10) };
  }, []);
}

/* ============ motion helpers ============ */
function useW(ref) { const [w, setW] = useState(0); useLayoutEffect(() => { const el = ref.current; if (!el) return; setW(el.clientWidth); if (!window.ResizeObserver) return; const ro = new ResizeObserver(() => setW(el.clientWidth)); ro.observe(el); return () => ro.disconnect(); }, []); return w; }
function Num({ v, f = (x) => x }) { const [n, setN] = useState(0); useEffect(() => { let r, t0; const go = (t) => { if (t0 == null) t0 = t; const p = Math.min((t - t0) / 1400, 1); setN(v * (1 - Math.pow(1 - p, 4))); if (p < 1) r = requestAnimationFrame(go); }; r = requestAnimationFrame(go); return () => cancelAnimationFrame(r); }, [v]); return <>{f(n)}</>; }
function useMounted(ms = 90) { const [on, setOn] = useState(false); useEffect(() => { const t = setTimeout(() => setOn(true), ms); return () => clearTimeout(t); }, []); return on; }
function Reveal({ children, className = "", delay = 0 }) {
  const ref = useRef(null), [on, setOn] = useState(false);
  useEffect(() => { const el = ref.current; if (!el || !window.IntersectionObserver) { setOn(true); return; } const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setOn(true); io.disconnect(); } }, { threshold: 0.1 }); io.observe(el); return () => io.disconnect(); }, []);
  return <div ref={ref} className={`rv ${on ? "in" : ""} ${className}`} style={{ transitionDelay: `${delay}ms` }}>{children}</div>;
}
function useMag(s = 0.3) {
  const ref = useRef(null);
  return { ref, onMouseMove: (e) => { const r = ref.current.getBoundingClientRect(); ref.current.style.transform = `translate(${(e.clientX - r.left - r.width / 2) * s}px,${(e.clientY - r.top - r.height / 2) * s}px)`; }, onMouseLeave: () => { ref.current.style.transform = ""; } };
}
function Cursor() {
  const el = useRef(null), lab = useRef(null);
  useEffect(() => {
    if (window.matchMedia && window.matchMedia("(pointer:coarse)").matches) return;
    let x = 0, y = 0, cx = 0, cy = 0, raf;
    const mv = (e) => { x = e.clientX; y = e.clientY; const n = el.current; if (!n) return; const t = e.target.closest && e.target.closest("[data-cursor]"); if (t) { n.classList.add("big"); lab.current.textContent = t.getAttribute("data-cursor"); } else n.classList.remove("big"); n.classList.add("vis"); };
    const lv = () => el.current && el.current.classList.remove("vis");
    const tick = () => { cx += (x - cx) * 0.17; cy += (y - cy) * 0.17; if (el.current) el.current.style.transform = `translate(${cx}px,${cy}px)`; raf = requestAnimationFrame(tick); };
    window.addEventListener("mousemove", mv); document.addEventListener("mouseleave", lv); tick();
    return () => { window.removeEventListener("mousemove", mv); document.removeEventListener("mouseleave", lv); cancelAnimationFrame(raf); };
  }, []);
  return <div className="cur" ref={el} aria-hidden="true"><div className="cc"><span ref={lab} /></div></div>;
}

/* ============ pre-session ticket ============ */
function Ticket() {
  const [done, setDone] = useState([false, true, false, false, false]), ref = useRef(null);
  const k = done.filter(Boolean).length, ready = k === PLEDGE.length;
  const tilt = (e) => { const r = ref.current.getBoundingClientRect(); ref.current.style.transform = `perspective(900px) rotateX(${-((e.clientY - r.top) / r.height - 0.5) * 5}deg) rotateY(${((e.clientX - r.left) / r.width - 0.5) * 6}deg)`; };
  return (
    <div className={`ticket${ready ? " ready" : ""}`} ref={ref} onMouseMove={tilt} onMouseLeave={() => (ref.current.style.transform = "")}>
      <div className="tk-h"><h3>Before the open</h3><span className="tk-c"><b>{k}</b>/{PLEDGE.length}</span></div>
      <ul>{PLEDGE.map((t, i) => (
        <li key={t}><button data-cursor="Tick" className={done[i] ? "on" : ""} aria-pressed={done[i]} onClick={() => setDone(done.map((x, j) => (j === i ? !x : x)))}>
          <span className="bx"><svg viewBox="0 0 16 16"><path d="M3.5 8.5l3 3 6-7" /></svg></span><span className="tx">{t}</span></button></li>))}
      </ul>
      <div className="tk-f"><span className="bar"><i style={{ width: `${(k / PLEDGE.length) * 100}%` }} /></span><b>{ready ? "Cleared to trade" : `${PLEDGE.length - k} to go`}</b></div>
    </div>
  );
}

/* ============ section shell: sticky rail + content ============ */
const Sec = ({ title, text, note, children }) => (
  <section className="sec">
    <aside className="rail"><Reveal><h2>{title}</h2><p>{text}</p><p className="note">{note}</p></Reveal></aside>
    <div className="sc">{children}</div>
  </section>
);

function Pin({ on, onClick }) {
  const m = useMag(0.25);
  return <button className={`pin${on ? " on" : ""}`} {...m} data-cursor="Pin" onClick={onClick}>{on ? "This is my focus" : "Make this my focus"}</button>;
}

/* ============ rules: big list with wipe hover ============ */
function Rules({ B, focus, setFocus, setNote }) {
  const [open, setOpen] = useState(null);
  return (
    <div className="rules">
      {B.rules.map((r, i) => {
        return (
          <Reveal key={r.t} delay={i * 50}>
            <div className={`rr${open === i ? " open" : ""}`} onMouseEnter={() => setNote(r.breaks ? `${r.breaks} breaks in 30 days, about ${money(-r.cost)}.` : "No breaks this month.")} onMouseLeave={() => setNote("")}>
              <span className="wipe" />
              <button className="rrh" data-cursor={open === i ? "Close" : "Open"} onClick={() => setOpen(open === i ? null : i)} aria-expanded={open === i}>
                <span className="rtx">{r.t}{focus === i && <em>Focus</em>}</span>
                <span className="rpc"><Num v={r.rate * 100} f={(x) => Math.round(x)} /><sup>%</sup></span>
              </button>
              <div className="rx"><div>
                <div className="trail">{r.trail.map((p, k) => <i key={k} className={p ? "p" : "b"} title={`${fmtD(B.dates[k])}: ${p ? "followed" : "broken"}`} style={{ transitionDelay: `${k * 14}ms` }} />)}</div>
                <div className="rf"><span>{r.breaks === 0 ? "Never broken this month." : <>Broken <b>{r.breaks}</b> {r.breaks === 1 ? "time" : "times"}, costing about <b>{money(-r.cost)}</b>.</>}</span>
                  <Pin on={focus === i} onClick={() => setFocus(focus === i ? null : i)} /></div>
              </div></div>
            </div>
          </Reveal>
        );
      })}
    </div>
  );
}

/* ============ process against result: accordion quadrant ============ */
const Q = [
  ["lucky", "Got lucky", "You broke the plan and still won. Don't count this one.", "q-l"],
  ["earned", "Earned it", "You followed the plan and it paid. This is the pattern to repeat.", "q-e"],
  ["deserved", "Paid for it", "You broke the plan and lost. These are the days to review first.", "q-d"],
  ["variance", "Fair loss", "You followed the plan and the market disagreed. Nothing to fix.", "q-v"],
];
function Quad({ B, setNote }) {
  const [h, setH] = useState(null);
  const c = h == null ? null : h % 2, r = h == null ? null : Math.floor(h / 2), t = (on) => (c == null ? "1fr" : on ? "1.5fr" : ".5fr");
  return (
    <div className="qw">
      <span className="ql t">Off plan</span><span className="ql t r">On plan</span><span className="ql s a">Won</span><span className="ql s b">Lost</span>
      <div className="quad" style={{ gridTemplateColumns: `${t(c === 0)} ${t(c === 1)}`, gridTemplateRows: `${t(r === 0)} ${t(r === 1)}` }} onMouseLeave={() => { setH(null); setNote(""); }}>
        {Q.map(([k, name, desc, cls], i) => (
          <div key={k} className={`q ${cls}${h === i ? " hot" : ""}`} onMouseEnter={() => { setH(i); setNote(desc); }}>
            <span className="qn">{name}</span>
            <b><Num v={B.quad[k].n} f={(x) => Math.round(x)} /></b>
            <span className="qm">{B.quad[k].n === 1 ? "day" : "days"}, {money(B.quad[k].pnl)}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ============ the inverted band: does discipline pay ============ */
function Pay({ B }) {
  const box = useRef(null), w = useW(box), [hi, setHi] = useState(null), H = 340, m = { l: 52, r: 14, t: 16, b: 38 };
  const x = d3.scaleLinear().domain([40, 100]).range([m.l, Math.max(w - m.r, m.l + 1)]);
  const ext = d3.extent(B.days, (d) => d.pnl), y = d3.scaleLinear().domain([Math.min(ext[0], -200), Math.max(ext[1], 200)]).nice().range([H - m.b, m.t]);
  const move = (e) => { const b = e.currentTarget.getBoundingClientRect(), px = e.clientX - b.left, py = e.clientY - b.top; let best = null, bd = 30; B.days.forEach((d, i) => { const dd = Math.hypot(x(d.score) - px, y(d.pnl) - py); if (dd < bd) { bd = dd; best = i; } }); setHi(best); };
  const hd = hi != null ? B.days[hi] : null;
  return (
    <section className="band">
      <Reveal className="bh">
        <p className="bk">Does discipline pay?</p>
        <h2><span className="bn">{money(B.slope * 10)}</span> a day for every 10 points of plan score.</h2>
        <p className="bs">{hd ? <><b>{fmtD(hd.dt)}</b>, plan score {hd.score}, <b className={hd.pnl >= 0 ? "w" : "l"}>{money(hd.pnl)}</b></> : "Each dot is one trading day. Move over the chart to read it."}</p>
      </Reveal>
      <div ref={box} className="bchart">{w > 0 && (
        <svg width={w} height={H} onMouseMove={move} onMouseLeave={() => setHi(null)} data-cursor="Read">
          <rect x={x(75)} y={m.t} width={x(100) - x(75)} height={H - m.b - m.t} className="zone" />
          {y.ticks(5).map((t) => <g key={t}><line x1={m.l} x2={w - m.r} y1={y(t)} y2={y(t)} className={t === 0 ? "zero" : "gl"} /><text x={m.l - 12} y={y(t) + 4} textAnchor="end" className="tk">{t === 0 ? "$0" : `${t < 0 ? "-" : ""}$${Math.abs(t) >= 1000 ? Math.abs(t) / 1000 + "K" : Math.abs(t)}`}</text></g>)}
          {[40, 55, 70, 85, 100].map((t) => <text key={t} x={x(t)} y={H - 12} textAnchor="middle" className="tk">{t}</text>)}
          <text x={x(75) + 12} y={m.t + 18} className="tk">On plan</text><text x={x(75) - 12} y={m.t + 18} textAnchor="end" className="tk">Off plan</text>
          <line x1={x(40)} y1={y(B.slope * 40 + B.icpt)} x2={x(100)} y2={y(B.slope * 100 + B.icpt)} className="fit" pathLength="1" />
          {hd && <><line x1={x(hd.score)} x2={x(hd.score)} y1={m.t} y2={H - m.b} className="cross" /><line x1={m.l} x2={w - m.r} y1={y(hd.pnl)} y2={y(hd.pnl)} className="cross" /></>}
          {B.days.map((d, i) => <circle key={i} cx={x(d.score)} cy={y(d.pnl)} r={hi === i ? 11 : 7} className={`pt ${d.pnl >= 0 ? "w" : "l"}`} style={{ animationDelay: `${i * 22}ms` }} />)}
        </svg>)}
      </div>
    </section>
  );
}

/* ============ focus + habit faders ============ */
function Focus({ B, focus }) {
  const on = useMounted(300), r = focus != null ? B.rules[focus] : null;
  return (
    <div className="focus">
      <Reveal>
        <p className="cap">Your focus this week</p>
        {r ? <><p className="fr">{r.t}</p><div className="wk">{r.trail.slice(-7).map((p, i) => <i key={i} className={p ? "p" : "b"} title={fmtD(B.dates[B.dates.length - 7 + i])} />)}<span>Last 7 days</span></div></>
          : <p className="fr mute">Open a rule above and pin the one that costs you most.</p>}
      </Reveal>
      <Reveal delay={120}>
        <p className="cap">Five habits, scored out of 10</p>
        <div className="fd">{HABITS.map((h, i) => (
          <div className="fc" key={h}><b>{B.habits[i].toFixed(1)}</b><div className="ft"><i style={{ height: on ? `${B.habits[i] * 10}%` : 0, transitionDelay: `${i * 90}ms` }} /></div><span>{h}</span></div>
        ))}</div>
      </Reveal>
    </div>
  );
}

/* ============ page ============ */
export default function DisciplineBoard() {
  const B = useBoard(), [dark, setDark] = useState(false), [focus, setFocus] = useState(() => B.rules.reduce((a, r, i, arr) => (r.rate < arr[a].rate ? i : a), 0));
  const [nr, setNr] = useState(""), [nq, setNq] = useState(""), on = useMounted(120);
  const tm = useMag(0.4), up = useMag(0.35);
  const words = ["You", "kept", "to", "the", "plan", "on", "#", "of", "your", "trading", "days."];
  return (
    <div className="db" data-theme={dark ? "dark" : "light"}>
      <style>{css}</style>
      <Cursor />
      <header className="nav">
        <div className="logo"><svg width="24" height="24" viewBox="0 0 26 26"><path d="M2 17c4 0 4-8 8-8s4 10 8 10 4-6 6-6" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" /></svg>Tidemark</div>
        <nav>{NAV.map((n) => <a key={n} href="#" onClick={(e) => e.preventDefault()} className={n === "Discipline" ? "on" : ""} data-cursor={n === "Discipline" ? "" : "Go"}>{n}</a>)}</nav>
        <button className="tgl" {...tm} data-cursor={dark ? "Light" : "Dark"} onClick={() => setDark(!dark)} aria-label="Toggle theme" aria-pressed={dark}>
          <i><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="4.2" /><path d="M12 2.5v2.4M12 19.1v2.4M2.5 12h2.4M19.1 12h2.4M5.3 5.3 7 7M17 17l1.7 1.7M5.3 18.7 7 17M17 7l1.7-1.7" /></svg><svg viewBox="0 0 24 24"><path d="M20 14.5A8 8 0 0 1 9.5 4 8 8 0 1 0 20 14.5Z" /></svg></i>
        </button>
      </header>

      <section className="hero">
        <h1 aria-label={`You kept to the plan on ${Math.round(B.score)}% of your trading days.`}>
          {words.map((w, i) => (
            <span className="wd" key={i}><span className={`wi${on ? " in" : ""}`} style={{ transitionDelay: `${i * 70}ms` }}>
              {w === "#" ? <span className={`mk${on ? " in" : ""}`}><Num v={B.score} f={(x) => Math.round(x)} />%</span> : w}
            </span>&nbsp;</span>
          ))}
        </h1>
        <div className="hb">
          <Reveal className="hl">
            <p className="lede">Your plan score only asks one thing: did you do what you wrote down? It ignores whether the trade made money.</p>
            <dl className="facts">
              <div><dt>Clean day streak</dt><dd><Num v={B.streak} f={(x) => Math.round(x)} /></dd></div>
              <div><dt>Rule breaks</dt><dd><Num v={B.breaks} f={(x) => Math.round(x)} /></dd></div>
              <div><dt>What they cost</dt><dd className="l"><Num v={B.cost} f={(x) => money(-Math.round(x))} /></dd></div>
            </dl>
          </Reveal>
          <Reveal delay={150}><Ticket /></Reveal>
        </div>
      </section>

      <div className="mq" aria-hidden="true"><div className="mt">{[0, 1].map((k) => <div className="mg" key={k}>{RULES.map((t, i) => <span key={t + k} className={i % 2 ? "out" : ""}>{t}<svg viewBox="0 0 20 20"><path d="M10 1l9 9-9 9-9-9z" /></svg></span>)}</div>)}</div></div>

      <Sec title="Your rules" text="Six rules, scored over your last 30 trading days. Open one to see the exact days it broke." note={nr}>
        <Rules B={B} focus={focus} setFocus={setFocus} setNote={setNr} />
      </Sec>
      <Sec title="Process against result" text="Every day sorted by whether you followed the plan, then by whether you made money." note={nq}>
        <Reveal><Quad B={B} setNote={setNq} /></Reveal>
      </Sec>
      <Pay B={B} />
      <Sec title="Where to work next" text="Pick one rule and hold it for a week. Your weakest habits are the quickest place to gain.">
        <Focus B={B} focus={focus} />
      </Sec>

      <footer className="foot">
        <Reveal><p>Pin one rule.<br />Keep it for a week.</p></Reveal>
        <button className="top" {...up} data-cursor="Top" onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })} aria-label="Back to top"><svg viewBox="0 0 24 24"><path d="M12 19V5M5 12l7-7 7 7" /></svg></button>
      </footer>
    </div>
  );
}

const css = `
@import url('https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,300..800&display=swap');
.db{--pad:clamp(20px,4vw,64px);--bg:#eef1ec;--ink:#0c1f1a;--mut:#5f6f69;--line:#cbd3cd;--acc:#2d3bff;--hi:#d9f55b;--win:#0b9a6a;--loss:#e4472b;--band:#0c1f1a;--bandfg:#eef1ec;--bandline:#2b4039;--tkt:#fbfcfa;
  --qe:#c9eedb;--ql:#eef4c2;--qd:#facfc5;--qv:#d9dff3;
  min-height:100vh;background:var(--bg);color:var(--ink);font-family:'Bricolage Grotesque',ui-sans-serif,system-ui,sans-serif;padding:0 var(--pad);overflow-x:clip;font-variant-numeric:tabular-nums;transition:background .5s,color .5s}
.db[data-theme=dark]{--bg:#0a1512;--ink:#eaf0ea;--mut:#8da39b;--line:#22352f;--acc:#8a95ff;--win:#3fe0a5;--loss:#ff7a5c;--band:#eef1ec;--bandfg:#0c1f1a;--bandline:#c3ccc5;--tkt:#10211c;--qe:#12463d;--ql:#3a4417;--qd:#4a2a26;--qv:#1f2e45}
.db *{box-sizing:border-box}.db button{font:inherit;color:inherit;cursor:pointer}.db a{color:inherit;text-decoration:none}
.cur{position:fixed;left:0;top:0;z-index:100;pointer-events:none;opacity:0;transition:opacity .3s}.cur.vis{opacity:1}
.cc{position:absolute;left:0;top:0;width:34px;height:34px;margin:-17px 0 0 -17px;border-radius:99px;border:1.5px solid var(--ink);display:grid;place-items:center;transition:width .4s cubic-bezier(.2,.9,.25,1),height .4s cubic-bezier(.2,.9,.25,1),margin .4s cubic-bezier(.2,.9,.25,1),background .3s,border-color .3s}
.cc span{font-size:13px;font-weight:600;color:#fff;opacity:0;transition:opacity .25s}.cur.big .cc{width:84px;height:84px;margin:-42px 0 0 -42px;background:var(--acc);border-color:var(--acc)}.cur.big .cc span{opacity:1}
.nav{display:flex;align-items:center;justify-content:space-between;gap:20px;padding:22px 0;flex-wrap:wrap}
.logo{display:flex;align-items:center;gap:9px;font-size:21px;font-weight:600;letter-spacing:-.03em}.nav nav{display:flex;gap:clamp(14px,2.4vw,38px)}
.nav a{position:relative;font-size:15px;padding:6px 0;color:var(--mut);transition:color .25s}.nav a:hover,.nav a.on{color:var(--ink)}
.nav a:after{content:"";position:absolute;left:0;right:0;bottom:0;height:2px;background:var(--ink);transform:scaleX(0);transform-origin:right;transition:transform .45s cubic-bezier(.2,.9,.25,1)}.nav a:hover:after,.nav a.on:after{transform:scaleX(1);transform-origin:left}
.tgl{width:62px;height:34px;border-radius:99px;border:1.5px solid var(--ink);background:none;padding:3px;transition:transform .3s cubic-bezier(.2,.9,.3,1)}
.tgl i{display:flex;width:50%;height:100%;border-radius:99px;background:var(--ink);color:var(--bg);align-items:center;justify-content:center;transition:transform .5s cubic-bezier(.3,1.4,.5,1);transform:translateX(0)}.tgl[aria-pressed=true] i{transform:translateX(100%)}
.tgl svg{width:16px;height:16px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round}.tgl i svg:last-child{display:none;fill:currentColor}.tgl[aria-pressed=true] i svg:first-child{display:none}.tgl[aria-pressed=true] i svg:last-child{display:block}
.hero{padding:clamp(40px,7vw,110px) 0 clamp(40px,6vw,80px)}
.hero h1{margin:0;font-size:clamp(46px,9.2vw,168px);font-weight:500;letter-spacing:-.058em;line-height:.93;font-variation-settings:'opsz' 96;max-width:14ch}
.wd{display:inline-block;overflow:hidden;vertical-align:top;padding-bottom:.08em}.wi{display:inline-block;transform:translateY(110%);transition:transform 1s cubic-bezier(.2,.9,.2,1)}.wi.in{transform:none}
.mk{position:relative;display:inline-block;padding:0 .08em;z-index:0}.mk:before{content:"";position:absolute;inset:.06em 0 .02em;background:var(--hi);z-index:-1;transform:scaleX(0);transform-origin:left;transition:transform .9s .9s cubic-bezier(.2,.9,.2,1)}.mk.in:before{transform:none}.mk{color:#0c1f1a}
.hb{display:grid;grid-template-columns:minmax(0,1fr) minmax(300px,440px);gap:clamp(28px,6vw,100px);align-items:end;margin-top:clamp(36px,5vw,72px)}
.lede{margin:0;font-size:clamp(18px,1.6vw,23px);line-height:1.45;max-width:36ch;color:var(--mut)}.facts{display:flex;flex-wrap:wrap;gap:0;margin:34px 0 0}.facts div{padding:0 clamp(18px,3vw,48px);border-left:1px solid var(--line)}.facts div:first-child{padding-left:0;border:0}.facts dt{font-size:14px;color:var(--mut)}.facts dd{margin:6px 0 0;font-size:clamp(34px,4vw,60px);font-weight:400;letter-spacing:-.045em;line-height:1}.facts dd.l{color:var(--loss)}
.ticket{background:var(--tkt);border:1.5px solid var(--ink);border-radius:26px;padding:24px 26px;transition:transform .4s cubic-bezier(.2,.9,.3,1),background .5s;will-change:transform}.ticket.ready{background:var(--hi);color:#0c1f1a;border-color:#0c1f1a}
.tk-h{display:flex;justify-content:space-between;align-items:baseline;margin-bottom:10px}.tk-h h3{margin:0;font-size:20px;font-weight:600;letter-spacing:-.02em}.tk-c{font-size:15px;opacity:.6}.tk-c b{font-size:22px;opacity:1;color:inherit}
.ticket ul{list-style:none;margin:0;padding:0}.ticket li button{display:flex;align-items:center;gap:14px;width:100%;text-align:left;border:0;background:none;padding:11px 0;border-top:1px dashed color-mix(in srgb,currentColor 28%,transparent);transition:padding-left .35s cubic-bezier(.2,.9,.3,1)}.ticket li:first-child button{border-top:0}.ticket li button:hover{padding-left:8px}
.bx{flex:none;width:24px;height:24px;border-radius:99px;border:1.5px solid currentColor;display:grid;place-items:center;transition:background .25s,transform .4s cubic-bezier(.3,1.8,.5,1)}.bx svg{width:14px;height:14px;fill:none;stroke:var(--bg);stroke-width:2.5;stroke-linecap:round;stroke-linejoin:round;stroke-dasharray:14;stroke-dashoffset:14;transition:stroke-dashoffset .35s .05s}
.ticket li button.on .bx{background:var(--ink);transform:scale(1.1)}.ticket li button.on .bx svg{stroke-dashoffset:0}.ticket li button:active .bx{transform:scale(.85)}.ticket.ready .bx svg{stroke:var(--hi)}
.tx{font-size:15.5px;transition:opacity .3s}.ticket li button.on .tx{opacity:.5;text-decoration:line-through}
.tk-f{display:flex;align-items:center;gap:16px;margin-top:16px;padding-top:16px;border-top:1.5px solid currentColor}.tk-f b{font-size:16px;white-space:nowrap}.bar{flex:1;height:6px;border-radius:9px;background:color-mix(in srgb,currentColor 18%,transparent);overflow:hidden}.bar i{display:block;height:100%;background:currentColor;border-radius:9px;transition:width .6s cubic-bezier(.2,.9,.25,1)}
.mq{margin:0 calc(-1*var(--pad));border-block:1px solid var(--line);overflow:hidden;padding:clamp(16px,2vw,26px) 0}.mt{display:flex;width:max-content;animation:mq 46s linear infinite}.mq:hover .mt{animation-play-state:paused}.mg{display:flex;flex:none}
.mg span{display:flex;align-items:center;gap:clamp(18px,2vw,32px);padding-right:clamp(18px,2vw,32px);font-size:clamp(30px,4.4vw,64px);font-weight:500;letter-spacing:-.045em;white-space:nowrap}.mg span.out{color:transparent;-webkit-text-stroke:1.4px var(--ink)}.mg svg{width:.42em;height:.42em;fill:var(--acc);flex:none}
@keyframes mq{to{transform:translateX(-50%)}}
.sec{display:grid;grid-template-columns:minmax(220px,4fr) minmax(0,8fr);gap:clamp(28px,6vw,100px);padding:clamp(60px,8vw,130px) 0;border-bottom:1px solid var(--line)}
.rail{position:sticky;top:28px;align-self:start}.rail h2{margin:0;font-size:clamp(34px,4.4vw,68px);font-weight:500;letter-spacing:-.05em;line-height:.98}.rail p{margin:18px 0 0;font-size:16.5px;line-height:1.5;color:var(--mut);max-width:30ch}.rail .note{min-height:3.2em;color:var(--ink);font-weight:500;transition:opacity .3s}
.rv{opacity:0;transform:translateY(34px);transition:opacity .9s cubic-bezier(.2,.8,.2,1),transform .9s cubic-bezier(.2,.8,.2,1)}.rv.in{opacity:1;transform:none}
.rr{position:relative;border-top:1px solid var(--line);isolation:isolate}.rules>div:last-child .rr{border-bottom:1px solid var(--line)}
.wipe{position:absolute;inset:0 calc(-1*clamp(10px,1.4vw,20px));background:var(--ink);transform:scaleY(0);transform-origin:bottom;transition:transform .5s cubic-bezier(.2,.9,.25,1);z-index:-1}.rr:hover .wipe{transform:scaleY(1);transform-origin:top}
.rr{transition:color .35s}.rr:hover{color:var(--bg)}
.rrh{display:flex;align-items:center;justify-content:space-between;gap:20px;width:100%;border:0;background:none;text-align:left;padding:clamp(18px,2.2vw,30px) 0;color:inherit}
.rtx{font-size:clamp(22px,2.7vw,40px);font-weight:500;letter-spacing:-.035em;line-height:1.1}.rtx em{font-style:normal;margin-left:14px;font-size:13px;font-weight:600;letter-spacing:0;color:#fff;background:var(--acc);padding:3px 11px;border-radius:99px;vertical-align:middle}
.rpc{font-size:clamp(30px,4vw,60px);font-weight:300;letter-spacing:-.05em;line-height:1}.rpc sup{font-size:.4em;margin-left:2px;opacity:.55}
.rx{display:grid;grid-template-rows:0fr;transition:grid-template-rows .55s cubic-bezier(.2,.9,.25,1)}.rx>div{overflow:hidden}.rr.open .rx{grid-template-rows:1fr}
.trail{display:grid;grid-template-columns:repeat(30,1fr);gap:5px;padding:2px 0 18px}.trail i{aspect-ratio:1/1.7;border-radius:6px;transform:scaleY(0);transform-origin:bottom;transition:transform .45s cubic-bezier(.3,1.5,.5,1)}.rr.open .trail i{transform:none}.trail i.p{background:var(--win)}.trail i.b{background:var(--loss)}.trail i:hover{transform:scaleY(1.2)!important}
.rf{display:flex;justify-content:space-between;align-items:center;gap:16px;flex-wrap:wrap;padding-bottom:24px;font-size:16px;opacity:.85}.rf b{font-weight:700}
.pin{border:1.5px solid currentColor;background:none;border-radius:99px;padding:10px 20px;font-size:14.5px;font-weight:500;transition:background .3s,color .3s,transform .35s cubic-bezier(.2,.9,.3,1)}.pin:hover{background:var(--acc);border-color:var(--acc);color:#fff}.pin.on{background:var(--hi);border-color:var(--hi);color:#0c1f1a;font-weight:600}
.qw{position:relative;padding:34px 0 0 38px}.ql{position:absolute;font-size:14px;color:var(--mut)}.ql.t{top:0;left:38px;width:calc(50% - 19px);text-align:left}.ql.t.r{left:auto;right:0;text-align:right}.ql.s{left:0;writing-mode:vertical-rl;transform:rotate(180deg)}.ql.a{top:34px}.ql.b{bottom:0}
.quad{display:grid;gap:10px;height:clamp(420px,52vw,600px);transition:grid-template-columns .6s cubic-bezier(.2,.9,.25,1),grid-template-rows .6s cubic-bezier(.2,.9,.25,1)}
.q{border-radius:28px;padding:clamp(16px,2vw,28px);display:flex;flex-direction:column;overflow:hidden;color:#0c1f1a;background:var(--c);transition:filter .3s}.db[data-theme=dark] .q{color:var(--ink)}
.q-e{--c:var(--qe)}.q-l{--c:var(--ql)}.q-d{--c:var(--qd)}.q-v{--c:var(--qv)}
.qn{font-size:clamp(15px,1.4vw,19px);font-weight:600;white-space:nowrap}.q b{margin-top:auto;font-size:clamp(70px,11vw,190px);font-weight:300;letter-spacing:-.07em;line-height:.85;transition:transform .6s cubic-bezier(.2,.9,.25,1);transform-origin:left bottom}.q.hot b{transform:scale(1.08)}.qm{font-size:15px;margin-top:10px;white-space:nowrap}
.band{margin:0 calc(-1*var(--pad));background:var(--band);color:var(--bandfg);padding:clamp(60px,8vw,130px) var(--pad);transition:background .5s,color .5s}
.bk{margin:0;font-size:16px;opacity:.65}.bh h2{margin:14px 0 0;max-width:15ch;font-size:clamp(44px,7.6vw,128px);font-weight:500;letter-spacing:-.055em;line-height:.95;font-variation-settings:'opsz' 96}.bn{display:inline-block;background:var(--hi);color:#0c1f1a;padding:0 .1em;border-radius:.12em}
.bs{margin:22px 0 0;font-size:18px;min-height:1.6em;opacity:.9}.bs b.w{color:var(--win)}.bs b.l{color:var(--loss)}.db[data-theme=dark] .bs b.w,.db[data-theme=light] .bs b.w{filter:brightness(1.35)}
.bchart{margin-top:clamp(28px,4vw,56px)}.bchart svg{display:block;overflow:visible}
.zone{fill:var(--bandfg);opacity:.06}.gl{stroke:var(--bandline);stroke-dasharray:2 7;opacity:.7}.zero{stroke:var(--bandfg);opacity:.5}.tk{fill:var(--bandfg);opacity:.6;font-size:13px;font-family:inherit}
.fit{stroke:var(--hi);stroke-width:3;stroke-dasharray:1;stroke-dashoffset:1;animation:dr 1.4s .3s cubic-bezier(.4,0,.2,1) forwards}.db[data-theme=dark] .fit{stroke:#2d3bff}@keyframes dr{to{stroke-dashoffset:0}}
.cross{stroke:var(--bandfg);stroke-dasharray:3 6;opacity:.5}.pt{stroke:var(--band);stroke-width:2.5;animation:pin .55s cubic-bezier(.3,1.7,.5,1) backwards;transition:r .25s cubic-bezier(.3,1.6,.5,1)}.pt.w{fill:#3fe0a5}.pt.l{fill:#ff7a5c}@keyframes pin{from{r:0}}
.focus{display:grid;gap:clamp(40px,5vw,72px)}.cap{margin:0 0 14px;font-size:15px;color:var(--mut)}.fr{margin:0;font-size:clamp(32px,4.4vw,68px);font-weight:500;letter-spacing:-.05em;line-height:1;max-width:16ch}.fr.mute{font-size:clamp(22px,2.4vw,32px);color:var(--mut);letter-spacing:-.03em}
.wk{display:flex;align-items:center;gap:8px;margin-top:26px}.wk i{width:clamp(30px,4vw,48px);height:clamp(30px,4vw,48px);border-radius:14px;transition:transform .35s cubic-bezier(.3,1.7,.5,1)}.wk i:hover{transform:translateY(-6px)}.wk i.p{background:var(--win)}.wk i.b{background:var(--loss)}.wk span{margin-left:10px;font-size:14px;color:var(--mut)}
.fd{display:grid;grid-template-columns:repeat(5,1fr);gap:clamp(10px,2vw,28px);align-items:end}.fc{display:flex;flex-direction:column;gap:12px;align-items:stretch;text-align:center}.fc b{font-size:clamp(22px,2.6vw,38px);font-weight:400;letter-spacing:-.04em}.fc span{font-size:14px;color:var(--mut);min-height:2.6em}
.ft{height:240px;border-radius:99px;background:var(--line);display:flex;align-items:flex-end;overflow:hidden;transition:transform .4s cubic-bezier(.2,.9,.3,1.2)}.ft i{display:block;width:100%;background:var(--ink);border-radius:99px;transition:height 1.2s cubic-bezier(.2,.9,.2,1),background .3s}.fc:hover .ft{transform:scaleX(1.12)}.fc:hover .ft i{background:var(--acc)}
.foot{display:flex;justify-content:space-between;align-items:flex-end;gap:24px;padding:clamp(70px,9vw,150px) 0 clamp(40px,5vw,70px)}.foot p{margin:0;font-size:clamp(46px,9vw,150px);font-weight:500;letter-spacing:-.06em;line-height:.9;font-variation-settings:'opsz' 96}
.top{flex:none;width:clamp(72px,8vw,112px);height:clamp(72px,8vw,112px);border-radius:99px;border:1.5px solid var(--ink);background:none;display:grid;place-items:center;transition:background .35s,color .35s,transform .35s cubic-bezier(.2,.9,.3,1)}.top:hover{background:var(--ink);color:var(--bg)}.top svg{width:34%;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round;transition:transform .4s cubic-bezier(.3,1.5,.5,1)}.top:hover svg{transform:translateY(-4px)}
@media (max-width:1000px){.hb,.sec{grid-template-columns:1fr}.rail{position:static}.rail p{max-width:48ch}}
@media (max-width:640px){.trail{grid-template-columns:repeat(15,1fr)}.fd{grid-template-columns:repeat(5,1fr)}.ft{height:170px}.qw{padding-left:30px}.cur{display:none}.nav nav{display:none}}
@media (hover:none){.cur{display:none}}
@media (prefers-reduced-motion:reduce){.db *{animation:none!important;transition-duration:.01s!important}.wi{transform:none}.rv{opacity:1;transform:none}}
`;
