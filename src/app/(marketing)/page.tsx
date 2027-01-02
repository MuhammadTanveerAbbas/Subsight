"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import {
  LayoutDashboard, Sparkles, ToggleLeft, Download, Search, Shield, Menu, X, HelpCircle,
  ArrowRight, Check, ChevronDown, ChevronUp, ChevronRight,
  TrendingUp, Zap, Sun, Moon, Bell, CreditCard,
  BarChart3, ArrowUpRight, Lock, Globe, RefreshCw, GitBranch, Wallet, Target, ListTree, UserPlus,
  FileJson, FileSpreadsheet, FileText,
} from "lucide-react";
import Link from "next/link";
import Image from "next/image";
import type { Theme, ThemeKey } from "./marketing-constants";
import { DARK, LIGHT } from "./marketing-constants";
import LetterGlitch from "@/components/LetterGlitch";
import { Safari } from "@/components/ui/safari";
import { SiFigma, SiNotion, SiNetflix, SiSpotify } from "react-icons/si";
import { FaAws } from "react-icons/fa6";

// Shared renewal demo data, used by the calendar section.
const CAL_RENEWALS = [
  { day: 6,  name: "AWS",     cat: "Cloud",        amt: "$43.20", Icon: FaAws,     brand: "#FF9900" },
  { day: 11, name: "Spotify", cat: "Music",        amt: "$10.99", Icon: SiSpotify, brand: "#1DB954" },
  { day: 14, name: "Figma",   cat: "Design",       amt: "$15.00", Icon: SiFigma,   brand: "#F24E1E" },
  { day: 21, name: "Notion",  cat: "Productivity", amt: "$16.00", Icon: SiNotion,  brand: "" },
  { day: 28, name: "Netflix", cat: "Streaming",    amt: "$15.99", Icon: SiNetflix, brand: "#E50914" },
];

// Monthly total for the renewal demo data, kept honest by deriving it from the rows.
const CAL_TOTAL = CAL_RENEWALS.reduce((sum, e) => sum + parseFloat(e.amt.replace("$", "")), 0).toFixed(2);

// Adds an alpha suffix to a 6 digit hex color so brand tints work in both themes.
const withAlpha = (hex: string, alpha: string) => (/^#[0-9a-fA-F]{6}$/.test(hex) ? `${hex}${alpha}` : hex);

// ─── Scroll reveal ────────────────────────────────────────────────────────────
function Reveal({ children, delay: _delay = 0, y: _y = 0 }: { children: React.ReactNode; delay?: number; y?: number }) {
  return <div>{children}</div>;
}

// ─── Section label ────────────────────────────────────────────────────────────
function Label({ text, t }: { text:string; t:Theme }) {
  return <span style={{ fontSize: 12, color: t.text3, fontFamily:"var(--font-display)", display:"block", marginBottom:12 }}>{text}</span>;
}

// ─── Mini bar chart (Dashboard Preview) ──────────────────────────────────────
function MiniBars({ t }: { t:Theme }) {
  const months = ["J","F","M","A","M","J","J","A","S","O","N","D"];
  const full   = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
  const vals   = [29,31,27,34,42,38,31,46,39,35,43,38];
  const max    = Math.max(...vals);
  const [hover, setHover] = useState<number | null>(null);
  const [pinned, setPinned] = useState<number | null>(null);
  const shown = pinned ?? hover;
  const shownVal = shown === null ? null : vals[shown] ?? null;
  return (
    <div style={{ flex:1, padding:"14px 16px 8px", borderRight:`1px solid ${t.border}`, minWidth:0, display:"flex", flexDirection:"column" }}>
      <div style={{ display:"flex", alignItems:"center", gap:8, marginBottom:8, minHeight:16 }}>
        <BarChart3 size={16} strokeWidth={1.5} color={t.text2} aria-hidden="true" />
        <span style={{ fontSize: 12, color:t.text2, fontFamily:"var(--font-display)" }}>Monthly spending</span>
        {shown !== null && shownVal !== null && (
          <span style={{ marginLeft:"auto", fontSize:11, color:t.text, fontFamily:"var(--font-mono)", fontVariantNumeric:"tabular-nums" }}>
            {full[shown]} · ${shownVal}
          </span>
        )}
      </div>
      <div style={{ display:"flex", alignItems:"stretch", gap:4, flex:1, minHeight:0 }}>
        {vals.map((v,i) => (
          <button key={i} type="button" aria-label={`${full[i]}: $${v}`} aria-pressed={pinned === i}
            onMouseEnter={()=>setHover(i)} onMouseLeave={()=>setHover(null)}
            onClick={()=>setPinned(p => p === i ? null : i)}
            style={{ flex:1, display:"flex", flexDirection:"column", alignItems:"center", gap:2, minWidth:0, padding:0, border:"none", background:"none", cursor:"pointer" }}>
            <div style={{ width:"100%", background: shown === i ? t.greenDim : t.surface2, borderRadius:2, flex:1, minHeight:0, display:"flex", alignItems:"flex-end", transition:"background-color 0.15s ease" }}>
              <div style={{ width:"100%", borderRadius:"2px 2px 0 0", background: i === 11 || shown === i ? t.green : t.border2, height:`${(v/max)*100}%`, transformOrigin:"bottom", animation:`dashpv-bar 0.6s ${0.04*i}s cubic-bezier(.22,1,.36,1) both`, transition:"background-color 0.15s ease" }} />
            </div>
            <span style={{ fontSize:11, color: shown === i ? t.text2 : t.text3, fontFamily:"var(--font-mono)", transition:"color 0.15s ease" }}>{months[i]}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

// ─── Mini donut (Dashboard Preview) ──────────────────────────────────────────
function MiniDonut({ t, monthly }: { t:Theme; monthly:number }) {
  const segs = [
    { label:"Dev tools", p:33, color:t.green },
    { label:"Design",    p:28, color:t.amber },
    { label:"Cloud",     p:22, color:t.blue },
    { label:"Other",     p:17, color:t.text3 },
  ];
  const [hover, setHover] = useState<number | null>(null);
  const [focus, setFocus] = useState<number | null>(null);
  const shown = focus ?? hover;
  const shownSeg = shown === null ? null : segs[shown] ?? null;
  const r=32, cx=42, cy=42, circ=2*Math.PI*r, gap=5;
  let cum=0;
  return (
    <div style={{ padding:"14px 16px", display:"flex", flexDirection:"column", justifyContent:"center", gap:12, flexShrink:0, minWidth:0 }}>
      <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", gap:16 }}>
        <span style={{ fontSize:12, color:t.text2, fontFamily:"var(--font-display)" }}>By category</span>
        <span style={{ fontSize:10, color:t.text3, fontFamily:"var(--font-mono)" }}>NOV</span>
      </div>
      <div style={{ display:"flex", alignItems:"center", gap:16 }}>
        <svg width="84" height="84" viewBox="0 0 84 84" role="img" aria-label={`Spending by category, $${Math.round(monthly)} per month`} style={{ flexShrink:0, overflow:"visible", animation:"dashpv-in 0.6s 0.25s cubic-bezier(.22,1,.36,1) both" }}>
          <circle cx={cx} cy={cy} r={r} fill="none" stroke={t.surface2} strokeWidth="10" />
          {segs.map((seg,i) => {
            const dash=(seg.p/100)*circ, off=-((cum/100)*circ);
            cum+=seg.p;
            const dim = shown !== null && shown !== i;
            return <circle key={i} cx={cx} cy={cy} r={r} fill="none" stroke={seg.color}
              strokeWidth={shown === i ? 12 : 10}
              opacity={dim ? 0.3 : 1}
              strokeDasharray={`${Math.max(dash-gap, 0.5)} ${circ-dash+gap}`} strokeDashoffset={off}
              onMouseEnter={()=>setHover(i)} onMouseLeave={()=>setHover(null)}
              onClick={()=>setFocus(f => f === i ? null : i)}
              style={{ transform:"rotate(-90deg)", transformOrigin:`${cx}px ${cy}px`, transition:"stroke-width 0.15s ease, opacity 0.15s ease", cursor:"pointer" }} />;
          })}
          <text x={cx} y={cy-2} textAnchor="middle" fill={t.text} fontSize="13" fontFamily="var(--font-display)" fontWeight="500">
            {shownSeg ? `$${Math.round(monthly*shownSeg.p/100)}` : `$${Math.round(monthly)}`}
          </text>
          <text x={cx} y={cy+12} textAnchor="middle" fill={t.text3} fontSize="9" fontFamily="var(--font-display)">
            {shownSeg ? shownSeg.label : "per month"}
          </text>
        </svg>
        <div style={{ display:"flex", flexDirection:"column", gap:8, minWidth:118 }}>
          {segs.map((seg,i) => (
            <button key={seg.label} type="button" aria-pressed={focus === i} aria-label={`${seg.label}, ${seg.p} percent`}
              onMouseEnter={()=>setHover(i)} onMouseLeave={()=>setHover(null)}
              onClick={()=>setFocus(f => f === i ? null : i)}
              style={{ display:"flex", alignItems:"center", gap:7, padding:"2px 4px", margin:"-2px -4px", borderRadius:6, border:"none", background: shown === i ? t.surface2 : "transparent", cursor:"pointer", textAlign:"left", transition:"background-color 0.15s ease" }}>
              <span style={{ width:7, height:7, borderRadius:2, background:seg.color, flexShrink:0 }} />
              <span style={{ fontSize:11.5, color:t.text2, fontFamily:"var(--font-display)" }}>{seg.label}</span>
              <span style={{ fontSize:11, color:t.text, fontFamily:"var(--font-mono)", marginLeft:"auto", fontVariantNumeric:"tabular-nums" }}>{seg.p}%</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

// ─── Forecast chart with hover details ───────────────────────────────────────
function ForecastChart({ t }: { t:Theme }) {
  const [active, setActive] = useState<number | null>(null);
  const points = [
    { m:"Dec", v:"$182", x:0,   y:104 },
    { m:"Jan", v:"$196", x:80,  y:84 },
    { m:"Feb", v:"$214", x:160, y:64 },
    { m:"Mar", v:"$239", x:240, y:36 },
  ];
  const activePoint = active === null ? null : points[active] ?? null;
  const line = "M0 104 C 40 94, 60 90, 80 84 S 140 72, 160 64 S 220 48, 240 36 L320 20";
  return (
    <div style={{ position:"relative", marginTop:16 }}>
      <svg viewBox="0 0 320 140" width="100%" height="140" role="img" aria-label="Monthly forecast" style={{ display:"block", overflow:"visible" }}>
        {[28, 64, 100, 136].map((y) => <line key={y} x1="0" y1={y} x2="320" y2={y} stroke={t.grid} strokeWidth="1" />)}
        <path d={`${line} L320 140 L0 140 Z`} fill={t.greenDim} />
        <path d={line} fill="none" stroke={t.green} strokeWidth="2" strokeLinecap="round" />
        {points.map((p, i) => (
          <g key={p.m} onMouseEnter={() => setActive(i)} onMouseLeave={() => setActive(null)} style={{ cursor:"pointer" }}>
            <circle cx={p.x} cy={p.y} r={active === i ? 6 : 4} fill={t.green} stroke={t.bg} strokeWidth={active === i ? 3 : 2} style={{ transition:"r 0.15s ease" }} />
            <circle cx={p.x} cy={p.y} r={16} fill="transparent" />
          </g>
        ))}
      </svg>
      {activePoint && (
        <div style={{ position:"absolute", left:`${(activePoint.x / 320) * 100}%`, top:`${(activePoint.y / 140) * 100}%`, transform:"translate(-50%,-140%)", background:t.surface, border:`1px solid ${t.greenBorder}`, borderRadius:8, padding:"6px 10px", whiteSpace:"nowrap", pointerEvents:"none", zIndex:2, boxShadow:"0 4px 14px rgba(0,0,0,0.12)" }}>
          <div style={{ fontSize:11, color:t.text3, fontFamily:"var(--font-mono)" }}>{activePoint.m}</div>
          <div style={{ fontSize:14, color:t.text, fontFamily:"var(--font-display)", fontWeight:500 }}>{activePoint.v}</div>
        </div>
      )}
      <div style={{ display:"flex", justifyContent:"space-between", fontSize:11, color:t.text3, fontFamily:"var(--font-mono)" }}>
        {points.map(p => <span key={p.m}>{p.m}</span>)}
      </div>
    </div>
  );
}

// ─── Scaled dashboard preview (keeps the mockup proportional at any width) ───
function ScaledDashPreview({ t }: { t:Theme }) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);
  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const update = () => setScale(el.clientWidth / 1200);
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return (
    <div ref={wrapRef} style={{ width:"100%", height:"100%", overflow:"hidden" }}>
      <div style={{ width:1200, height:700, transform:`scale(${scale})`, transformOrigin:"top left" }}>
        <DashPreview t={t} />
      </div>
    </div>
  );
}

// ─── Compact dashboard preview for small screens ─────────────────────────────
function MobileDashPreview({ t }: { t:Theme }) {
  const kpis = [
    { l:"Monthly spend", v:"$388.18", h:"78% of budget" },
    { l:"Active subs",   v:"14",      h:"2 renewing soon" },
    { l:"Annual total",  v:"$4,658",  h:"projected" },
    { l:"Due soon",      v:"AWS",     h:"in 1 day" },
  ];
  const bars = [29,31,27,34,42,38,31,46,39,35,43,38];
  const max = Math.max(...bars);
  const rows = [
    { n:"AWS",     c:"Cloud",     dot:"#38bdf8", a:"$43.20", due:"in 1d" },
    { n:"Netflix", c:"Streaming", dot:"#f87171", a:"$15.99", due:"in 3d" },
    { n:"Notion",  c:"Workspace", dot:"#a78bfa", a:"$16.00", due:"in 8d" },
  ];
  return (
    <div style={{ width:"100%", maxWidth:440, margin:"24px auto 0", display:"flex", flexDirection:"column", gap:10 }}>
      <div style={{ background:t.surface, border:`1px solid ${t.border}`, borderRadius:12, padding:"10px 14px", display:"flex", alignItems:"center", gap:8 }}>
        <span style={{ width:7, height:7, borderRadius:"50%", background:t.green, flexShrink:0 }} />
        <span style={{ fontSize:12.5, fontWeight:500, color:t.text, fontFamily:"var(--font-display)" }}>Dashboard</span>
        <span style={{ marginLeft:"auto", fontSize:10, color:t.greenInk, background:t.greenDim, border:`1px solid ${t.greenBorder}`, borderRadius:999, padding:"2px 8px", fontFamily:"var(--font-mono)" }}>Live</span>
      </div>
      <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:8 }}>
        {kpis.map(k => (
          <div key={k.l} style={{ background:t.surface, border:`1px solid ${t.border}`, borderRadius:12, padding:"12px 13px", minWidth:0 }}>
            <div style={{ fontSize:11, color:t.text3, fontFamily:"var(--font-display)" }}>{k.l}</div>
            <div style={{ fontSize:19, fontWeight:500, color:t.text, fontFamily:"var(--font-display)", marginTop:5, fontVariantNumeric:"tabular-nums", overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap" }}>{k.v}</div>
            <div style={{ fontSize:10, color:t.text3, fontFamily:"var(--font-mono)", marginTop:4 }}>{k.h}</div>
          </div>
        ))}
      </div>
      <div style={{ background:t.surface, border:`1px solid ${t.border}`, borderRadius:12, padding:13 }}>
        <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:8 }}>
          <span style={{ fontSize:11.5, color:t.text2, fontFamily:"var(--font-display)" }}>Monthly budget</span>
          <span style={{ fontSize:10.5, color:t.text3, fontFamily:"var(--font-mono)" }}>$388 / $500</span>
        </div>
        <div style={{ height:6, borderRadius:999, background:t.surface2, overflow:"hidden", marginBottom:12 }}>
          <div style={{ width:"77.6%", height:"100%", borderRadius:999, background:t.green }} />
        </div>
        <div style={{ display:"flex", alignItems:"flex-end", gap:3, height:58 }}>
          {bars.map((v,i) => <div key={i} style={{ flex:1, height:`${(v/max)*100}%`, background:i===bars.length-1?t.green:t.border2, borderRadius:"2px 2px 0 0" }} />)}
        </div>
      </div>
      <div style={{ background:t.surface, border:`1px solid ${t.border}`, borderRadius:12, overflow:"hidden" }}>
        {rows.map((r,i) => (
          <div key={r.n} style={{ display:"flex", alignItems:"center", gap:10, padding:"10px 13px", borderTop:i?`1px solid ${t.border}`:"none" }}>
            <span style={{ width:7, height:7, borderRadius:"50%", background:r.dot, flexShrink:0 }} />
            <div style={{ flex:1, minWidth:0 }}>
              <div style={{ fontSize:12.5, color:t.text, fontFamily:"var(--font-display)" }}>{r.n}</div>
              <div style={{ fontSize:10, color:t.text3, fontFamily:"var(--font-mono)" }}>{r.c}</div>
            </div>
            <span style={{ fontSize:10.5, color:r.due==="in 1d"||r.due==="in 3d"?t.amber:t.greenInk, fontFamily:"var(--font-mono)" }}>{r.due}</span>
            <span style={{ fontSize:12, color:t.text, fontFamily:"var(--font-mono)", fontVariantNumeric:"tabular-nums" }}>{r.a}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── Dashboard Preview ────────────────────────────────────────────────────────
function DashPreview({ t }: { t:Theme }) {
  const SUBS = [
    { id:"aws",     name:"AWS",     cat:"Cloud",        dot:"#38bdf8", cycle:"mo", amt:43.20, due:1 },
    { id:"netflix", name:"Netflix", cat:"Streaming",    dot:"#f87171", cycle:"mo", amt:15.99, due:3 },
    { id:"figma",   name:"Figma",   cat:"Design",       dot:"#f59e0b", cycle:"mo", amt:15.00, due:5 },
    { id:"notion",  name:"Notion",  cat:"Productivity", dot:"#a78bfa", cycle:"mo", amt:16.00, due:8 },
    { id:"spotify", name:"Spotify", cat:"Music",        dot:"#22c55e", cycle:"mo", amt:10.99, due:11 },
    { id:"github",  name:"GitHub",  cat:"Dev tools",    dot:"#94a3b8", cycle:"yr", amt:4.00,  due:17 },
  ];
  const NAV = [
    { label:"Overview",      I:LayoutDashboard, active:true },
    { label:"Subscriptions", I:CreditCard,      active:false },
    { label:"Vault",         I:Wallet,          active:false },
    { label:"Catalog",       I:ListTree,        active:false },
    { label:"Analytics",     I:BarChart3,       active:false },
  ];
  // Base figures describe the whole account. The six rows above are the part shown.
  const BASE_MONTHLY = 388.18;
  const BUDGET = 500;
  const BASE_ACTIVE = 14;
  const [paused, setPaused] = useState<string[]>([]);
  const [sort, setSort] = useState<{ key:"due"|"amount"|"name"; dir:1|-1 }>({ key:"due", dir:1 });
  const isPaused = (id:string) => paused.includes(id);
  const toggle = (id:string) => setPaused(p => p.includes(id) ? p.filter(x => x !== id) : [...p, id]);
  const saved = SUBS.filter(s => isPaused(s.id)).reduce((n,s) => n + s.amt, 0);
  const monthly = BASE_MONTHLY - saved;
  const budgetPct = Math.min(100, (monthly / BUDGET) * 100);
  const active = BASE_ACTIVE - paused.length;
  const enabled = SUBS.filter(s => !isPaused(s.id));
  const next = enabled.length ? enabled.reduce((a,b) => a.due <= b.due ? a : b) : null;
  const val = (s:typeof SUBS[number]) => sort.key === "amount" ? s.amt : sort.key === "name" ? s.name : s.due;
  const sorted = [...SUBS].sort((a,b) => {
    const va = val(a), vb = val(b);
    const c = typeof va === "number" && typeof vb === "number" ? va - vb : String(va).localeCompare(String(vb));
    return c * sort.dir;
  });
  const setSortKey = (key:"due"|"amount"|"name") => setSort(s => s.key === key ? { key, dir: s.dir === 1 ? -1 : 1 } : { key, dir: 1 });
  const kpis = [
    { l:"Monthly Spend", v:`$${monthly.toFixed(2)}`, I:CreditCard, hint: paused.length ? `saving $${saved.toFixed(2)}/mo` : `${budgetPct.toFixed(0)}% of $${BUDGET} budget`, tone:t.text },
    { l:"Active Subs",   v:String(active),           I:Zap,        hint:"running",   tone:t.text },
    { l:"Annual Total",  v:`$${Math.round(monthly*12).toLocaleString("en-US")}`, I:TrendingUp, hint:"projected", tone:t.text },
    { l:"Due Soon",      v: next ? next.name : "None", I:Bell,     hint: next ? `in ${next.due} ${next.due === 1 ? "day" : "days"}` : "all paused", tone: next && next.due <= 3 ? t.amber : t.text },
  ];
  const sortHead = (key:"due"|"amount"|"name", label:string) => (
    <button type="button" onClick={()=>setSortKey(key)} aria-label={`Sort by ${label}`}
      style={{ display:"inline-flex", alignItems:"center", gap:3, padding:0, border:"none", background:"none", cursor:"pointer", fontSize:11, color: sort.key === key ? t.text : t.text3, fontFamily:"var(--font-mono)", transition:"color 0.15s ease" }}>
      {label}
      <span style={{ display:"inline-flex", opacity: sort.key === key ? 1 : 0.4 }}>
        {sort.key === key && sort.dir === -1 ? <ChevronDown size={10} aria-hidden="true" /> : <ChevronUp size={10} aria-hidden="true" />}
      </span>
    </button>
  );
  return (
    <div className="dashpv" style={{ "--dash-focus": t.green, background:t.surface, overflow:"hidden", width:"100%", height:"100%", minWidth:0, display:"flex" } as React.CSSProperties}>
      <style>{`
        .dashpv button{font:inherit;color:inherit;background:none;border:none;padding:0}
        .dashpv :focus-visible{outline:2px solid var(--dash-focus);outline-offset:2px;border-radius:6px}
        .dashpv-scroll{scrollbar-width:none;-ms-overflow-style:none;overscroll-behavior:contain}
        .dashpv-scroll::-webkit-scrollbar{width:0;height:0;display:none}
        @keyframes dashpv-in{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:none}}
        @keyframes dashpv-pop{from{opacity:.35;transform:translateY(3px)}}
        @keyframes dashpv-bar{from{transform:scaleY(0)}}
      `}</style>
      {/* Sidebar */}
      <aside style={{ width:188, flexShrink:0, background:t.surface2, borderRight:`1px solid ${t.border}`, display:"flex", flexDirection:"column", padding:"14px 12px", gap:4 }}>
        <div style={{ display:"flex", alignItems:"center", gap:8, padding:"4px 8px 14px" }}>
          <span style={{ width:8, height:8, borderRadius:"50%", background:t.green, flexShrink:0 }} />
          <span style={{ fontSize:13, fontWeight:500, color:t.text, fontFamily:"var(--font-display)" }}>Subsight</span>
          <span style={{ marginLeft:"auto", fontSize:9.5, color:t.greenInk, background:t.greenDim, border:`1px solid ${t.greenBorder}`, borderRadius:999, padding:"1px 6px", fontFamily:"var(--font-mono)" }}>Pro</span>
        </div>
        {NAV.map(({ label, I, active:isActive }) => (
          <div key={label} style={{ display:"flex", alignItems:"center", gap:9, padding:"8px 10px", borderRadius:8, background: isActive ? t.surface : "transparent", border: isActive ? `1px solid ${t.border}` : "1px solid transparent", color: isActive ? t.text : t.text3, fontSize:12, fontFamily:"var(--font-display)", fontWeight: isActive ? 500 : 400 }}>
            <I size={14} strokeWidth={1.5} color={isActive ? t.greenInk : t.text3} aria-hidden="true" />
            <span>{label}</span>
          </div>
        ))}
        <div style={{ marginTop:"auto", padding:"11px 10px", borderRadius:10, background:t.surface, border:`1px solid ${t.border}` }}>
          <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:6 }}>
            <span style={{ fontSize:10.5, color:t.text2, fontFamily:"var(--font-display)" }}>Monthly budget</span>
            <span style={{ fontSize:10, color:t.text3, fontFamily:"var(--font-mono)" }}>{budgetPct.toFixed(0)}%</span>
          </div>
          <div style={{ height:5, borderRadius:999, background:t.surface2, overflow:"hidden" }}>
            <div style={{ width:`${budgetPct}%`, height:"100%", borderRadius:999, background:t.green, transition:"width 0.25s ease" }} />
          </div>
          <div style={{ fontSize:10, color:t.text3, fontFamily:"var(--font-mono)", marginTop:6 }}>${monthly.toFixed(0)} of ${BUDGET}</div>
        </div>
      </aside>
      {/* Main panel */}
      <div style={{ flex:1, minWidth:0, display:"flex", flexDirection:"column", overflow:"hidden" }}>
        {/* Chrome bar */}
        <div style={{ background:t.surface2, borderBottom:`1px solid ${t.border}`, padding:"10px 18px", display:"flex", alignItems:"center", gap:12, animation:"dashpv-in 0.5s cubic-bezier(.22,1,.36,1) both" }}>
          <span style={{ fontSize:13, fontWeight:500, color:t.text, fontFamily:"var(--font-display)" }}>Overview</span>
          <div style={{ marginLeft:"auto", display:"flex", alignItems:"center", gap:8 }}>
            <div style={{ display:"flex", alignItems:"center", gap:6, padding:"4px 10px", borderRadius:7, border:`1px solid ${t.border}`, background:t.surface, color:t.text3, fontSize:11, fontFamily:"var(--font-mono)", minWidth:140 }}>
              <Search size={11} aria-hidden="true" />
              <span>Search subs...</span>
            </div>
            <div style={{ display:"inline-flex", alignItems:"center", gap:5, padding:"5px 10px", borderRadius:7, background:t.green, color:"#000", fontSize:11, fontWeight:500, fontFamily:"var(--font-display)" }}>
              + Add sub
            </div>
          </div>
        </div>
        {/* KPI row */}
        <div className="dash-preview-kpi" style={{ display:"grid", gridTemplateColumns:"repeat(4,1fr)", borderBottom:`1px solid ${t.border}`, flexShrink:0 }}>
          {kpis.map(({ l,v,I,hint,tone },i) => (
            <div key={i} style={{ padding:"13px 16px", borderRight:i<3?`1px solid ${t.border}`:"none", display:"flex", flexDirection:"column", gap:7, minWidth:0, transition:"background-color 0.15s ease", animation:`dashpv-in 0.55s ${0.06 + i*0.06}s cubic-bezier(.22,1,.36,1) both` }}
              onMouseEnter={e=>{ (e.currentTarget as HTMLElement).style.background=t.surface2; }}
              onMouseLeave={e=>{ (e.currentTarget as HTMLElement).style.background="transparent"; }}>
              <div style={{ display:"flex", alignItems:"center", gap:8 }}>
                <span style={{ width:24, height:24, borderRadius:6, background:t.surface2, display:"flex", alignItems:"center", justifyContent:"center", flexShrink:0 }}>
                  <I size={13} strokeWidth={1.5} color={t.text3} aria-hidden="true" />
                </span>
                <span style={{ fontSize:11, color:t.text3, fontFamily:"var(--font-display)" }}>{l}</span>
              </div>
              <div key={v} style={{ fontFamily:"var(--font-display)", fontSize:20, fontWeight:500, color:tone, lineHeight:1, fontVariantNumeric:"tabular-nums", whiteSpace:"nowrap", overflow:"hidden", textOverflow:"ellipsis", animation:"dashpv-pop 0.3s ease" }}>{v}</div>
              <span style={{ fontSize:10, color:t.text3, fontFamily:"var(--font-mono)" }}>{hint}</span>
            </div>
          ))}
        </div>
        {/* Charts */}
        <div className="dash-chart-row" style={{ display:"grid", gridTemplateColumns:"3fr 1fr", borderBottom:`1px solid ${t.border}`, height:210, flexShrink:0, overflow:"hidden" }}>
          <MiniBars t={t} />
          <MiniDonut t={t} monthly={monthly} />
        </div>
        {/* Table */}
        <div style={{ flex:1, minHeight:0, display:"flex", flexDirection:"column" }}>
          <div style={{ display:"grid", gridTemplateColumns:"1.6fr 1.4fr 0.7fr 0.9fr 0.9fr", alignItems:"center", padding:"8px 18px", borderBottom:`1px solid ${t.border}`, flexShrink:0 }}>
            {sortHead("name", "Service")}
            <span style={{ fontSize:11, color:t.text3, fontFamily:"var(--font-mono)" }}>Category</span>
            <span style={{ fontSize:11, color:t.text3, fontFamily:"var(--font-mono)" }}>Cycle</span>
            {sortHead("amount", "Amount")}
            {sortHead("due", "Renews")}
          </div>
          <div className="dashpv-scroll" style={{ flex:1, minHeight:0, overflowY:"auto" }}>
            {sorted.map((row,i) => {
              const off = isPaused(row.id);
              return (
                <button key={row.id} type="button" aria-pressed={!off} title={off ? "Resume subscription" : "Pause subscription"}
                  aria-label={`${row.name}, $${row.amt.toFixed(2)}, ${off ? "paused" : `renews in ${row.due} days`}. ${off ? "Resume" : "Pause"} subscription.`}
                  onClick={()=>toggle(row.id)}
                  onMouseEnter={e=>{ (e.currentTarget as HTMLElement).style.background=t.surface2; }}
                  onMouseLeave={e=>{ (e.currentTarget as HTMLElement).style.background="transparent"; }}
                  style={{ display:"grid", gridTemplateColumns:"1.6fr 1.4fr 0.7fr 0.9fr 0.9fr", alignItems:"center", width:"100%", padding:"8px 18px", border:"none", borderBottom:i<sorted.length-1?`1px solid ${t.border}`:"none", background:"transparent", cursor:"pointer", textAlign:"left", opacity: off ? 0.55 : 1, transition:"background-color 0.15s ease, opacity 0.2s ease", animation:`dashpv-in 0.45s ${0.35 + i*0.03}s cubic-bezier(.22,1,.36,1) both` }}>
                  <span style={{ fontSize:12.5, color:t.text, fontFamily:"var(--font-display)", textDecoration: off ? "line-through" : "none", whiteSpace:"nowrap", overflow:"hidden", textOverflow:"ellipsis" }}>{row.name}</span>
                  <span style={{ display:"inline-flex", alignItems:"center", gap:7, fontSize:12, color:t.text2, fontFamily:"var(--font-display)", whiteSpace:"nowrap", overflow:"hidden", textOverflow:"ellipsis" }}>
                    <span style={{ width:6, height:6, borderRadius:"50%", background:row.dot, flexShrink:0 }} />
                    {row.cat}
                  </span>
                  <span style={{ fontSize:10.5, color:t.text3, fontFamily:"var(--font-mono)" }}>/{row.cycle}</span>
                  <span style={{ fontSize:12.5, color:t.text, fontFamily:"var(--font-mono)", fontVariantNumeric:"tabular-nums" }}>${row.amt.toFixed(2)}</span>
                  <span style={{ fontSize:11.5, fontFamily:"var(--font-mono)", color: off ? t.text3 : row.due <= 3 ? t.amber : t.greenInk }}>
                    {off ? "paused" : `in ${row.due}d`}
                  </span>
                </button>
              );
            })}
          </div>
          <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", gap:12, padding:"8px 18px", borderTop:`1px solid ${t.border}`, minHeight:36, flexShrink:0, animation:"dashpv-in 0.5s 0.6s cubic-bezier(.22,1,.36,1) both" }}>
            <span style={{ fontSize:10.5, color:t.text3, fontFamily:"var(--font-mono)" }}>
              {paused.length ? `${paused.length} paused · saving $${saved.toFixed(2)}/mo · click a row to resume` : "Click any row to simulate pausing a subscription"}
            </span>
            {paused.length > 0 && (
              <button type="button" onClick={()=>setPaused([])}
                style={{ fontSize:10.5, color:t.greenInk, fontFamily:"var(--font-mono)", border:`1px solid ${t.greenBorder}`, background:t.greenDim, borderRadius:999, padding:"2px 9px", cursor:"pointer" }}>
                Reset
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── Vault preview ────────────────────────────────────────────────────────────
function VaultPreview({ t }: { t:Theme }) {
  const rows = [
    { name:"Groceries", category:"Food", amount:"$64.20", color:"#f59e0b" },
    { name:"Coffee beans", category:"Food", amount:"$18.00", color:"#f59e0b" },
    { name:"Laptop stand", category:"Shopping", amount:"$42.50", color:"#a78bfa" },
  ];
  return (
    <div style={{ background:t.surface, border:`1px solid ${t.border}`, borderRadius:16, padding:24, width:"100%", maxWidth:480 }}>
      <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", marginBottom:6 }}>
        <div style={{ display:"flex", alignItems:"center", gap:9 }}>
          <Wallet size={17} color={t.greenInk} />
          <span style={{ fontFamily:"var(--font-display)", fontSize:15, fontWeight: 500, color:t.text }}>Vault</span>
        </div>
        <span style={{ fontSize: 12, color:t.text3, fontFamily:"var(--font-mono)" }}>Private to your account</span>
      </div>
      <div style={{ marginTop:24 }}>
        <div style={{ display:"flex", justifyContent:"space-between", fontSize: 12, color:t.text3, fontFamily:"var(--font-mono)", marginBottom:8 }}>
          <span>Monthly budget used</span><span style={{ color: t.greenInk }}>62%</span>
        </div>
        <div style={{ height:6, borderRadius:3, background:t.surface3, overflow:"hidden" }}>
          <div style={{ width:"62%", height:"100%", background:t.green, borderRadius:3 }} />
        </div>
      </div>
      <div style={{ marginTop:24, borderTop:`1px solid ${t.border}` }}>
        {rows.map((row) => (
          <div key={row.name} style={{ display:"flex", alignItems:"center", gap:10, padding:"13px 0", borderBottom:`1px solid ${t.border}` }}>
            <span style={{ width:8, height:8, borderRadius:2, background:row.color, flexShrink:0 }} />
            <span style={{ flex:1, fontSize:12.5, color:t.text, fontFamily:"var(--font-display)", overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap" }}>{row.name}</span>
            <span style={{ fontSize:11, color:t.text3, fontFamily:"var(--font-mono)" }}>{row.category}</span>
            <span style={{ fontSize:12.5, color:t.text, fontFamily:"var(--font-mono)", whiteSpace:"nowrap" }}>{row.amount}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── Feature card ─────────────────────────────────────────────────────────────
function FeatCard({ Icon, title, desc, tag, color, t }: { Icon:React.ElementType; title:string; desc:string; tag?:string; color:string; t:Theme }) {
  return (
    <div style={{ background:t.bg, padding:"28px 24px", position:"relative", transition:"background-color 0.15s ease" }}
      onMouseEnter={e=>{ (e.currentTarget as HTMLElement).style.background=t.surface2; }}
      onMouseLeave={e=>{ (e.currentTarget as HTMLElement).style.background=t.bg; }}>
      {tag && <span style={{ position:"absolute", top:24, right:24, fontSize:12, color: t.text3, fontFamily:"var(--font-display)" }}>{tag}</span>}
      <span style={{ display:"flex", width:20, height:20, alignItems:"center", justifyContent:"center", marginBottom:20 }}>
        <Icon size={16} strokeWidth={1.5} className={color} />
      </span>
      <h3 style={{ fontFamily:"var(--font-display)", fontSize:16, fontWeight:500, color:t.text, marginBottom:8 }}>{title}</h3>
      <p style={{ fontSize:13, color:t.text2, lineHeight:1.6, fontFamily:"var(--font-display)" }}>{desc}</p>
    </div>
  );
}

// ─── Why Subsight cards ───────────────────────────────────────────────────────
const WHY_ITEMS = [
  { icon: Lock,       color: "text-icon-teal", title: "You own your data",         desc: "Your Supabase, no vendor lock-in, no data harvesting, full control." },
  { icon: Sparkles,   color: "text-icon-amber", title: "AI auto-fill",              desc: "Auto-fill adds price, category and billing cycle from a name." },
  { icon: ToggleLeft, color: "text-icon-sky", title: "Simulate before you cut",   desc: "Toggle subscriptions off to see exact budget impact before cancelling." },
  { icon: Shield,     color: "text-icon-green", title: "Open source & auditable",   desc: "MIT licensed, public code, no black boxes, tracking, or surprises." },
  { icon: Bell,       color: "text-icon-orange", title: "Renewal reminders",         desc: "Get email reminders days before every charge, on your schedule." },
  { icon: Globe,      color: "text-icon-blue", title: "Self-host anywhere",        desc: "Deploy anywhere with one command: Vercel, Railway, fly.io or VPS." },
] as const;
function WhyCard({ icon: Icon, color, title, desc, t }: { icon: React.ElementType; color: string; title: string; desc: string; t: Theme }) {
  return (
    <div style={{ height:"100%", display:"flex", flexDirection:"column", background:t.bg, border:`1px solid ${t.border}`, borderRadius:16, padding:"26px 24px", transition:"background-color 0.15s ease, border-color 0.15s ease, transform 0.15s ease" }}
      onMouseEnter={e=>{ const el=e.currentTarget as HTMLElement; el.style.background=t.surface2; el.style.borderColor=t.border2; el.style.transform="translateY(-2px)"; }}
      onMouseLeave={e=>{ const el=e.currentTarget as HTMLElement; el.style.background=t.bg; el.style.borderColor=t.border; el.style.transform="translateY(0)"; }}>
      <span style={{ width:38, height:38, borderRadius:10, background:t.surface, border:`1px solid ${t.border}`, display:"flex", alignItems:"center", justifyContent:"center", marginBottom:18, flexShrink:0 }}>
        <Icon size={17} strokeWidth={1.5} className={color} />
      </span>
      <h3 style={{ fontFamily:"var(--font-display)", fontSize:15.5, fontWeight:500, color:t.text, marginBottom:8 }}>{title}</h3>
      <p style={{ fontSize:13, color:t.text2, lineHeight:1.65, fontFamily:"var(--font-display)", margin:0 }}>{desc}</p>
    </div>
  );
}

// ─── FAQ item ─────────────────────────────────────────────────────────────────
function FAQItem({ q, a, t, idx }: { q:string; a:string; t:Theme; idx:number }) {
  const [open, setOpen] = useState(false);
  return (
    <div onClick={()=>setOpen(!open)}
      style={{ border:`1px solid ${open ? t.greenBorder : t.border}`, borderRadius:12, overflow:"hidden", cursor:"pointer", background:open ? t.surface2 : t.surface, transition:"border-color 0.25s, background 0.25s" }}>
      <div style={{ display:"flex", alignItems:"flex-start", gap:14, padding:"20px 22px" }}>
        <span style={{ fontSize: 12, color: t.greenInk, fontFamily:"var(--font-mono)", fontWeight: 500, letterSpacing: 0, flexShrink:0, marginTop:3, opacity:0.7 }}>{String(idx+1).padStart(2,"0")}</span>
        <span style={{ fontSize:14, fontWeight: 500, color:t.text, fontFamily:"var(--font-display)", lineHeight:1.45, flex:1 }}>{q}</span>
        <span style={{ width:24, height:24, borderRadius:6, background: open ? t.greenDim : t.surface3, border:`1px solid ${open ? t.greenBorder : t.border}`, display:"flex", alignItems:"center", justifyContent:"center", flexShrink:0, transition: "background-color 0.15s ease, color 0.15s ease, border-color 0.15s ease", marginTop:1 }}>
          {open ? <ChevronUp size={12} color={t.greenInk} /> : <ChevronDown size={12} color={t.text3} />}
        </span>
      </div>
      <div style={{ maxHeight:open ? 400 : 0, overflow:"hidden", transition:"max-height 0.35s cubic-bezier(0.4,0,0.2,1)" }}>
        <div style={{ padding:"0 22px 20px 50px", fontSize:13.5, color:t.text2, lineHeight:1.8, fontFamily:"var(--font-mono)" }}>{a}</div>
      </div>
    </div>
  );
}

// ─── MAIN ─────────────────────────────────────────────────────────────────────
function useReducedMotion() {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReduced(mq.matches);
    const onChange = (e: MediaQueryListEvent) => setReduced(e.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);
  return reduced;
}

export default function LandingPage() {
  const [themeKey, setThemeKey] = useState<ThemeKey>("light");
  const [scrolled, setScrolled] = useState(false);
  const [pastHero, setPastHero] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [themeReady, setThemeReady] = useState(false);
  const t = themeKey === "dark" ? DARK : LIGHT;
  const reducedMotion = useReducedMotion();

  useEffect(() => {
    const stored = localStorage.getItem("subsight-theme");
    const initial: ThemeKey = stored === "dark" ? "dark" : "light";
    setThemeKey(initial);
    document.documentElement.setAttribute("data-theme", initial);
    document.documentElement.classList.toggle("dark", initial === "dark");
    setThemeReady(true);
  }, []);

  useEffect(() => {
    if (!themeReady) return;
    localStorage.setItem("subsight-theme", themeKey);
    document.documentElement.setAttribute("data-theme", themeKey);
    document.documentElement.classList.toggle("dark", themeKey === "dark");
  }, [themeKey, themeReady]);

  useEffect(() => {
    const h = () => { setScrolled(window.scrollY > 40); setPastHero(window.scrollY > window.innerHeight * 0.7); };
    window.addEventListener("scroll", h, { passive:true });
    return () => window.removeEventListener("scroll", h);
  }, []);

  const toggle = useCallback(() => setThemeKey(p => p==="dark" ? "light" : "dark"), []);

  const btnPrimary: React.CSSProperties = { background:t.green, color:"#0a0a0a", border:"none", borderRadius:8, padding:"12px 24px", fontSize:14, fontWeight: 500, fontFamily:"var(--font-display)", cursor:"pointer", textDecoration:"none", display:"inline-flex", alignItems:"center", gap:8, transition:"background-color 0.15s ease" };
  const btnGhost:   React.CSSProperties = { background:t.surface, color:t.text, border:`1px solid ${t.border2}`, borderRadius:8, padding:"12px 24px", fontSize:14, fontFamily:"var(--font-display)", fontWeight: 500, cursor:"pointer", textDecoration:"none", display:"inline-flex", alignItems:"center", gap:8, transition:"border-color 0.15s ease, color 0.15s ease" };

  return (
    <div style={{ background:t.bg, color:t.text, fontFamily:"var(--font-display)", minHeight:"100vh", overflowX:"hidden", transition:"background 0.4s, color 0.4s" }}>
      <style>{`
        *,*::before,*::after{box-sizing:border-box;margin:0;padding:0}
        body{overflow-x:hidden}
        :root{--font-display:var(--font-inter),system-ui,sans-serif;--font-mono:var(--font-jetbrains-mono),'Courier New',monospace}
        a{color:inherit;text-decoration:none}
        .nav-wrap .brand-mark{filter:none!important}

        .nav-menu-btn{display:none}
        .hero-preview-mobile{display:none}
        @media(max-width:900px){.feat-grid{grid-template-columns:repeat(3,1fr)!important}.hero-grid{grid-template-columns:1fr!important;gap:32px!important}.story-grid{grid-template-columns:1fr!important;gap:32px!important}.story-reverse{flex-direction:column!important}}
         @media(max-width:820px){.steps-grid{grid-template-columns:1fr!important}.vault-spotlight{grid-template-columns:1fr!important;gap:32px!important}}
        @media(max-width:768px){
          .nav-menu-btn{display:flex!important}
          .nav-cta{display:none!important}
          .feat-grid{grid-template-columns:repeat(2,1fr)!important}
          .nav-wrap{padding:0 16px!important}
          .stats-grid{grid-template-columns:repeat(2,1fr)!important}
                    .cta-inner{flex-direction:column!important;align-items:stretch!important;text-align:center!important}
          .cta-btns{justify-content:center!important}
          .footer-main{padding:56px 20px 0!important}
          .footer-grid{grid-template-columns:1fr 1fr!important;gap:28px 20px!important;margin-bottom:32px!important}
          .footer-col{border-top:1px solid var(--border);padding-top:16px}
          .section-pad{padding:80px 20px!important}
          .hero-section{padding:100px 20px 72px!important;min-height:unset!important}
          .dash-chart-row{flex-direction:column!important}
          .cta-box{padding:48px 24px!important}
          .dash-preview-kpi{flex-wrap:wrap!important;gap:16px!important}
                    .footer-brand{grid-column:1/-1!important}
          .ana-2col{grid-template-columns:1fr!important}
          .add-grid{grid-template-columns:1fr!important}
          .chart-2col{grid-template-columns:1fr!important}
        }
        @media(max-width:540px){
          .feat-grid{grid-template-columns:1fr!important}
          .export-grid{grid-template-columns:1fr!important}
          .nav-wrap{padding:0 12px!important}
          .hero-preview-desktop{display:none!important}
          .hero-preview-mobile{display:block!important}
          .footer-grid{grid-template-columns:1fr 1fr!important;gap:24px 16px!important}
          .footer-brand p{max-width:none!important}
          .footer-bottom{flex-direction:column!important;text-align:center!important;gap:14px!important}
          .footer-bottom-links{display:grid!important;grid-template-columns:1fr 1fr!important;justify-items:center!important;gap:10px!important}
          .hero-section{padding:88px 16px 56px!important}
          .cta-btns{flex-direction:column!important;align-items:stretch!important}
          .cta-btns a,.cta-btns button{justify-content:center!important}
          .add-inner-grid{grid-template-columns:1fr!important}
        }
        @media(max-width:400px){
          .cal-row{padding:10px 12px!important;gap:10px!important}
          .cal-amt-sub{display:none!important}
          .footer-grid{gap:20px 12px!important}
          .footer-col a{font-size:12px!important}
        }
        @media (prefers-reduced-motion: reduce){
          *,*::before,*::after{animation-duration:0.01ms!important;animation-iteration-count:1!important;transition-duration:0.01ms!important;scroll-behavior:auto!important}
        }
      `}</style>

      {/* ═══ NAV ════════════════════════════════════════════════════════════════ */}
      <nav className="nav-wrap" style={{ position:"fixed", top:0, left:0, right:0, zIndex:100, display:"flex", justifyContent:"space-between", alignItems:"center", padding:"0 40px", height:68, background: pastHero ? (themeKey==="dark" ? "rgba(10,10,10,0.72)" : "rgba(255,255,255,0.74)") : (themeKey==="dark" ? "rgba(10,10,10,0.20)" : "rgba(255,255,255,0.12)"), backdropFilter: pastHero ? "blur(12px) saturate(130%)" : "blur(6px) saturate(140%)", WebkitBackdropFilter: pastHero ? "blur(12px) saturate(130%)" : "blur(6px) saturate(140%)", borderBottom: pastHero ? `1px solid ${t.border}` : (themeKey==="dark" ? "1px solid rgba(255,255,255,0.10)" : "1px solid rgba(0,0,0,0.08)"), boxShadow: !pastHero && themeKey==="dark" ? "inset 0 -1px 0 rgba(255,255,255,0.04)" : "none", transition: "background-color 0.25s ease, border-color 0.25s ease, backdrop-filter 0.25s ease, box-shadow 0.25s ease" }}>

        {/* Logo */}
        <Link href="/" style={{ display:"flex", alignItems:"center", gap:10, textDecoration:"none", flexShrink:0 }}>
          <Image src="/images/logo.png" className="brand-mark" alt="Subsight" width={32} height={32} style={{ borderRadius:9, flexShrink:0, display:"block" }} />
          <span style={{ fontFamily:"var(--font-display)", fontSize:18, fontWeight: 500, color:t.text, letterSpacing: 0 }}>Subsight</span>
        </Link>

        {/* Right actions */}
        <div style={{ display:"flex", alignItems:"center", gap:8, flexShrink:0, justifyContent:"flex-end" }}>
          <button onClick={toggle} aria-label="Toggle theme"
            style={{ width:38, height:38, border:`1px solid ${t.border}`, borderRadius:10, background:t.surface, display:"flex", alignItems:"center", justifyContent:"center", cursor:"pointer", transition: "background-color 0.15s ease, border-color 0.15s ease", flexShrink:0 }}
            onMouseEnter={e=>{ (e.currentTarget as HTMLElement).style.background=t.surface3; }}
            onMouseLeave={e=>{ (e.currentTarget as HTMLElement).style.background=t.surface2; }}>
            {themeKey==="dark" ? <Sun size={16} strokeWidth={1.5} color={t.text2} /> : <Moon size={16} strokeWidth={1.5} color={t.text2} />}
          </button>
          <button className="nav-menu-btn" onClick={()=>setMenuOpen(o=>!o)} aria-label="Toggle navigation menu" aria-expanded={menuOpen}
            style={{ width:38, height:38, border:`1px solid ${t.border}`, borderRadius:10, background:t.surface, display:"none", alignItems:"center", justifyContent:"center", cursor:"pointer", transition: "background-color 0.15s ease, border-color 0.15s ease", flexShrink:0 }}>
            {menuOpen ? <X size={16} strokeWidth={1.5} color={t.text2} /> : <Menu size={16} strokeWidth={1.5} color={t.text2} />}
          </button>
          <Link href="/sign-up" className="nav-cta"
            style={{ background:t.green, color:"#000", borderRadius:8, padding:"8px 16px", fontSize:13, fontWeight: 500, fontFamily:"var(--font-display)", display:"flex", alignItems:"center", gap:8, textDecoration:"none", transition: "background-color 0.15s ease", whiteSpace:"nowrap" }}
            onMouseEnter={e=>{ (e.currentTarget as HTMLElement).style.background=t.green2; }}
            onMouseLeave={e=>{ (e.currentTarget as HTMLElement).style.background=t.green; }}>
            Get started <ArrowRight size={16} strokeWidth={1.5} />
          </Link>

        </div>
        {menuOpen && (
          <div className="nav-mini-menu" style={{ position:"absolute", top:"calc(100% + 8px)", right:12, width:"min(232px, calc(100vw - 24px))", border:`1px solid ${t.border}`, borderRadius:12, background:t.bg, padding:8, display:"flex", flexDirection:"column", gap:2, boxShadow:"0 1px 2px rgba(0,0,0,0.08)" }}>
            {[
              { id:"features", label:"Features", Icon:LayoutDashboard },
              { id:"compare", label:"Compare", Icon:BarChart3 },
              { id:"faq", label:"FAQ", Icon:HelpCircle },
            ].map(({ id, label, Icon }) => (
              <a key={id} href={`#${id}`} onClick={()=>setMenuOpen(false)}
                style={{ display:"flex", alignItems:"center", gap:10, fontSize:13, color:t.text, fontFamily:"var(--font-display)", fontWeight:500, padding:"9px 11px", borderRadius:8, background:"transparent" }}
                onMouseEnter={e=>{ (e.currentTarget as HTMLElement).style.background=t.surface2; }}
                onMouseLeave={e=>{ (e.currentTarget as HTMLElement).style.background="transparent"; }}>
                <Icon size={15} strokeWidth={1.5} color={t.text3} aria-hidden="true" />
                <span style={{ flex:1 }}>{label}</span>
                <ChevronRight size={14} strokeWidth={1.5} color={t.text3} aria-hidden="true" />
              </a>
            ))}
            <div style={{ height:1, background:t.border, margin:"6px 4px" }} />
            <Link href="/sign-up" onClick={()=>setMenuOpen(false)}
              style={{ background:t.green, color:"#000", borderRadius:8, padding:"10px 12px", fontSize:12.5, fontWeight:500, fontFamily:"var(--font-display)", display:"flex", alignItems:"center", justifyContent:"space-between", textDecoration:"none" }}>
              Get started <ArrowRight size={15} strokeWidth={1.5} />
            </Link>
          </div>
        )}
      </nav>



      {/* ═══ HERO ═══════════════════════════════════════════════════════════════ */}
      <section className="section-pad hero-section" style={{ minHeight:"100vh", display:"flex", alignItems:"center", padding:"120px 24px 80px", background:"transparent", overflow:"hidden", position:"relative" }}>
        {!reducedMotion && (
        <LetterGlitch
          glitchColors={undefined}
          baseColor={undefined}
          backgroundColor={undefined}
          dpr={undefined}
          lightMode={themeKey === "light"}
          baseOpacity={0.14}
          glitchAmount={0.45}
          flow={0.35}
          interactive={true}
          style={{ position:"absolute", inset:0, zIndex:0 }}
        />
        )}
        <div style={{ maxWidth:1200, margin:"0 auto", width:"100%", position:"relative", zIndex:1 }}>
          <div className="hero-grid" style={{ display:"grid", gridTemplateColumns:"1fr", gap:48, alignItems:"center" }}>
            <div style={{ minWidth:0, textAlign:"center" }}>
              <div style={{ display:"inline-flex", alignItems:"center", gap:8, border:`1px solid ${t.border}`, background:t.surface, borderRadius:999, padding:"4px 12px 4px 5px", marginBottom:22 }}>
                <span style={{ fontSize:10, fontWeight:500, letterSpacing:"0.04em", color:t.greenInk, background:t.greenDim, border:`1px solid ${t.greenBorder}`, borderRadius:999, padding:"3px 8px", fontFamily:"var(--font-mono)" }}>OPEN SOURCE</span>
                <span style={{ fontSize:12, color:t.text2, fontFamily:"var(--font-display)" }}>MIT licensed, self-hostable</span>
              </div>
              <h1 style={{ fontFamily:"var(--font-display)", fontSize:"clamp(34px,5vw,56px)", fontWeight:500, lineHeight:1.06, letterSpacing:"-0.02em", color:t.text, maxWidth:640, margin:"0 auto" }}>
                Every recurring charge, in <span style={{ color:t.greenInk }}>one clear view</span>
              </h1>
              <p style={{ marginTop:20, fontSize:16, color:t.text2, maxWidth:480, lineHeight:1.65, fontFamily:"var(--font-display)", marginLeft:"auto", marginRight:"auto" }}>
                Track subscriptions and renewals, keep personal spending in a private vault, and compare software before you subscribe.
              </p>
              <div className="cta-btns" style={{ display:"flex", gap:12, marginTop:30, flexWrap:"wrap", justifyContent:"center" }}>
                <Link href="/sign-up" style={btnPrimary}
                  onMouseEnter={e=>{ const el=e.currentTarget as HTMLElement; el.style.background=t.green2; el.style.transform="translateY(-1px)"; }}
                  onMouseLeave={e=>{ const el=e.currentTarget as HTMLElement; el.style.background=t.green; el.style.transform="translateY(0)"; }}>
                  <ArrowRight size={16} strokeWidth={1.5} /> Create free account
                </Link>
                <a href="#features" style={btnGhost}
                  onMouseEnter={e=>{ const el=e.currentTarget as HTMLElement; el.style.borderColor=t.green; el.style.color=t.greenInk; }}
                  onMouseLeave={e=>{ const el=e.currentTarget as HTMLElement; el.style.borderColor=t.border2; el.style.color=t.text; }}>
                  <LayoutDashboard size={16} strokeWidth={1.5} /> See how it works
                </a>
              </div>
              <div style={{ display:"flex", gap:18, marginTop:22, color:t.text3, fontSize:11.5, fontFamily:"var(--font-mono)", flexWrap:"wrap", justifyContent:"center", alignItems:"center" }}>
                {[
                  { Icon: Check,    label: "No card required" },
                  { Icon: GitBranch,label: "Open source" },
                  { Icon: Lock,     label: "Private by design" },
                ].map(({ Icon, label }) => (
                  <span key={label} style={{ display:"inline-flex", alignItems:"center", gap:7 }}>
                    <Icon size={13} strokeWidth={1.5} color={t.greenInk} aria-hidden="true" /> {label}
                  </span>
                ))}
              </div>
            </div>
            <div className="hero-preview-desktop" style={{ width:"100%", maxWidth:960, margin:"24px auto 0", position:"relative" }}>
              <Safari
                url="app.subsight.dev/dashboard"
                frameColor={themeKey === "dark" ? "#2a2a2a" : "#e5e5e5"}
                innerColor={themeKey === "dark" ? "#141414" : "#ffffff"}
                toolbarColor={themeKey === "dark" ? "#8a8a8a" : "#a3a3a3"}
                style={{ width:"100%" }}
              />
              <div style={{ position:"absolute", left:"0.083%", top:"6.9%", width:"99.75%", height:"92.96%", overflow:"hidden", zIndex:20, borderRadius:"0 0 11px 11px", background:t.surface }}>
                <ScaledDashPreview t={t} />
              </div>
            </div>
            <div className="hero-preview-mobile"><MobileDashPreview t={t} /></div>
          </div>

        </div>
      </section>


      {/* ═══ FEATURES ══════════════════════════════════════════════════════════ */}
      <section id="features" className="section-pad" style={{ padding:"100px 24px" }}>
        <div style={{ maxWidth:1080, margin:"0 auto" }}>
          <Reveal><Label text="Features" t={t} />
            <h2 style={{ fontFamily:"var(--font-display)", fontSize:"clamp(28px,4vw,44px)", color:t.text, lineHeight:1.1, maxWidth:560 }}>Track every recurring charge in one place</h2>
            <p style={{ fontSize:14, color:t.text2, maxWidth:420, marginTop:12, lineHeight:1.6, fontFamily:"var(--font-display)" }}>Subscriptions, personal expenses, budgets and renewal reminders, kept together.</p>
          </Reveal>
          <div className="feat-grid" style={{ display:"grid", gridTemplateColumns:"repeat(3,1fr)", gap:"1px", background:t.border, border:`1px solid ${t.border}`, borderRadius:14, overflow:"hidden", marginTop:52 }}>
            {[
              { Icon:LayoutDashboard, title:"Live dashboard",         desc:"Monthly spend, active subscriptions and category breakdowns on one screen.",           tag:"Core", color:"text-icon-blue" },
              { Icon:Sparkles,        title:"AI auto-fill",            desc:"Type a service name. The app fills in price, billing cycle and category.",                tag:"AI", color:"text-icon-amber" },
              { Icon:ToggleLeft,      title:"Simulation mode",         desc:"Toggle subscriptions on or off to see the effect on your monthly budget.", color:"text-icon-teal" },
              { Icon:Download,        title:"Export",                  desc:"Export the full list to JSON, CSV, PDF or ICS in one step.", color:"text-icon-green" },
              { Icon:Search,          title:"Search and filter",       desc:"Find a subscription by name, category, status or renewal date.", color:"text-icon-sky" },
              { Icon:Shield,          title:"Your data",               desc:"Runs on your own Supabase instance. Export or delete everything at any time.", color:"text-icon-orange" },
              { Icon:Wallet,          title:"Private expense vault",   desc:"Record personal purchases in a space separate from your subscriptions.", color:"text-icon-pink" },
              { Icon:Target,          title:"Vault budget",            desc:"Set a monthly budget, then see category breakdowns and six-month trends.", color:"text-icon-amber" },
              { Icon:ListTree,        title:"Software catalog",       desc:"Search tools imported from open sources, compare them side by side, and add one to your subscriptions.", color:"text-icon-teal" },
            ].map(f => <FeatCard key={f.title} t={t} {...f} />)}
          </div>
          <Reveal delay={100}>
            <div style={{ display:"flex", alignItems:"center", justifyContent:"center", gap:28, marginTop:40, flexWrap:"wrap" }}>
              {[{ icon:Lock,label:"Encrypted in transit",color:"text-icon-teal" },{ icon:Globe,label:"Self-hostable",color:"text-icon-blue" },{ icon:Sparkles,label:"AI spending insights",color:"text-icon-amber" },{ icon:RefreshCw,label:"Open source, MIT",color:"text-icon-green" },{ icon:ArrowUpRight,label:"Hosted on Vercel",color:"text-icon-sky" }].map(({ icon:Icon,label,color }) => (
                <div key={label} style={{ display:"flex", alignItems:"center", gap:8, color:t.text2 }}>
                  <Icon size={16} strokeWidth={1.5} className={color} />
                  <span style={{ fontSize:12, fontFamily:"var(--font-display)" }}>{label}</span>
                </div>
              ))}
            </div>
          </Reveal>
        </div>
      </section>


      {/* ═══ ONE LEDGER ═════════════════════════════════════════════════════════ */}
      {/* ═══ SOFTWARE CATALOG ═════════════════════════════════════════════════ */}
      <section id="compare" className="section-pad" style={{ padding:"100px 24px", background:t.surface }}>
        <div style={{ maxWidth:1080, margin:"0 auto" }}>
          <div className="story-grid" style={{ display:"grid", gridTemplateColumns:"minmax(0,1fr) minmax(0,1fr)", gap:56, alignItems:"center" }}>
            <div style={{ minWidth:0 }}>
              <Label text="Software catalog" t={t} />
              <h2 style={{ fontFamily:"var(--font-display)", fontSize:"clamp(28px,4vw,44px)", color:t.text, lineHeight:1.1 }}>
                Compare software before you subscribe
              </h2>
              <p style={{ fontSize:14, color:t.text2, marginTop:14, lineHeight:1.78, fontFamily:"var(--font-display)" }}>
                Search a catalog built from open sources. See a price only when it is verified, plus real user ratings,
                GitHub stars and plan options. Each row names its winner and the rule behind it.
              </p>
              <div style={{ display:"flex", flexDirection:"column", gap:10, marginTop:22 }}>
                {["Official links, never look-alikes", "No verified price means no price shown", "Add a tool straight to your subscriptions"].map((line) => (
                  <div key={line} style={{ display:"flex", alignItems:"center", gap:9 }}>
                    <span style={{ width:18, height:18, borderRadius:"50%", background:t.greenDim, border:`1px solid ${t.greenBorder}`, display:"flex", alignItems:"center", justifyContent:"center", flexShrink:0 }}>
                      <Check size={10} color={t.greenInk} />
                    </span>
                    <span style={{ fontSize:12.5, color:t.text2, fontFamily:"var(--font-display)" }}>{line}</span>
                  </div>
                ))}
              </div>
              <Link href="/sign-up" style={{ ...btnPrimary, marginTop:26 }}>
                Open the catalog <ArrowRight size={15} strokeWidth={1.5} />
              </Link>
            </div>

            <div style={{ minWidth:0, border:`1px solid ${t.border}`, background:t.bg, borderRadius:14, padding:16 }}>
              <div style={{ display:"flex", alignItems:"center", gap:8, border:`1px solid ${t.border}`, borderRadius:8, padding:"9px 11px", color:t.text3 }}>
                <Search size={14} strokeWidth={1.5} aria-hidden="true" />
                <span style={{ fontSize:12.5, fontFamily:"var(--font-display)" }}>Search tools by name</span>
              </div>
              <div style={{ display:"flex", gap:6, flexWrap:"wrap", marginTop:10 }}>
                {["All","Development","Design","AI","Finance"].map((c, i) => (
                  <span key={c} style={{ fontSize:11, padding:"4px 9px", borderRadius:999, border:`1px solid ${i === 0 ? t.text : t.border}`, background:i === 0 ? t.text : "transparent", color:i === 0 ? t.bg : t.text2, fontFamily:"var(--font-display)" }}>
                    {c}
                  </span>
                ))}
              </div>
              <div style={{ marginTop:14, border:`1px solid ${t.border}`, borderRadius:10, overflow:"hidden" }}>
                {[
                  { row:"Monthly price", rule:"Lowest verified price leads" },
                  { row:"User rating", rule:"Needs 2 votes, highest leads" },
                  { row:"GitHub stars", rule:"Highest public count leads" },
                  { row:"Plan options", rule:"Most plans leads" },
                ].map((item, i) => (
                  <div key={item.row} style={{ display:"flex", justifyContent:"space-between", alignItems:"center", gap:12, padding:"11px 12px", borderTop:i ? `1px solid ${t.border}` : "none" }}>
                    <span style={{ fontSize:12, color:t.text, fontWeight:500, fontFamily:"var(--font-display)" }}>{item.row}</span>
                    <span style={{ fontSize:11.5, color:t.text3, textAlign:"right", fontFamily:"var(--font-display)" }}>{item.rule}</span>
                  </div>
                ))}
              </div>
              <p style={{ fontSize:11, color:t.text3, marginTop:10, lineHeight:1.6, fontFamily:"var(--font-display)" }}>
                A row has a winner only when at least two tools have real data and there is no tie.
              </p>
            </div>
          </div>
        </div>
      </section>

      <section id="plan" className="section-pad" style={{ padding:"96px 24px", background:t.bg }}>
        <div style={{ maxWidth:1080, margin:"0 auto" }}>
          <div className="story-grid" style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:48, alignItems:"center" }}>
            <Reveal>
              <div style={{ textAlign:"center" }}>
              <Label text="Plan" t={t} />
              <h2 style={{ fontFamily:"var(--font-display)", fontSize:"clamp(28px,4vw,44px)", color:t.text, lineHeight:1.1, maxWidth:520, margin:"0 auto" }}>One ledger for recurring and personal spend</h2>
              <p style={{ fontSize:14, color:t.text2, marginTop:12, lineHeight:1.6, maxWidth:440, fontFamily:"var(--font-display)", marginLeft:"auto", marginRight:"auto" }}>
                Plan your subscriptions and your vault in one monthly forecast. Turn a subscription off to see what changes.
              </p>
              <div style={{ display:"flex", gap:10, marginTop:24, flexWrap:"wrap", justifyContent:"center" }}>
                <span style={{ display:"inline-flex", alignItems:"center", gap:8, fontSize:12, color:t.text2, fontFamily:"var(--font-display)", border:`1px solid ${t.border}`, borderRadius:999, padding:"6px 12px", background:t.surface }}>
                  <ToggleLeft size={14} strokeWidth={1.5} color={t.greenInk} /> Simulation mode
                </span>
                <span style={{ display:"inline-flex", alignItems:"center", gap:8, fontSize:12, color:t.text2, fontFamily:"var(--font-display)", border:`1px solid ${t.border}`, borderRadius:999, padding:"6px 12px", background:t.surface }}>
                  <Wallet size={14} strokeWidth={1.5} color={t.greenInk} /> Separate vault
                </span>
              </div>
              <div style={{ marginTop:24 }}>
                <Link href="/sign-up" style={btnPrimary}>
                  See the plan <ArrowRight size={16} strokeWidth={1.5} />
                </Link>
              </div>
              </div>
            </Reveal>
            <Reveal>
              <div style={{ background:t.surface, border:`1px solid ${t.border}`, borderRadius:16, padding:24, minWidth:0 }}>
                <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between" }}>
                  <div style={{ fontSize:12, color:t.text3, fontFamily:"var(--font-display)" }}>Combined plan</div>
                  <span style={{ fontSize:11, color:t.greenInk, fontFamily:"var(--font-mono)", border:`1px solid ${t.greenBorder}`, borderRadius:999, padding:"3px 8px", background:t.greenDim }}>Forecast</span>
                </div>
                <div style={{ display:"flex", alignItems:"baseline", gap:8, marginTop:8 }}>
                  <div style={{ fontSize:36, fontWeight:500, color:t.text, fontVariantNumeric:"tabular-nums", fontFamily:"var(--font-display)" }}>$214.60</div>
                  <span style={{ fontSize:12, color:t.text3, fontFamily:"var(--font-display)" }}>per month</span>
                </div>
                <div style={{ display:"flex", gap:8, marginTop:16 }}>
                  <div style={{ flex:1, background:t.bg, border:`1px solid ${t.border}`, borderRadius:10, padding:"12px 14px" }}>
                    <div style={{ display:"flex", alignItems:"center", gap:8, color:t.text3, fontSize:11, fontFamily:"var(--font-display)" }}><CreditCard size={13} strokeWidth={1.5} /> Recurring</div>
                    <div style={{ fontSize:18, color:t.text, marginTop:6, fontFamily:"var(--font-display)", fontVariantNumeric:"tabular-nums" }}>$164.60</div>
                  </div>
                  <div style={{ flex:1, background:t.bg, border:`1px solid ${t.border}`, borderRadius:10, padding:"12px 14px" }}>
                    <div style={{ display:"flex", alignItems:"center", gap:8, color:t.text3, fontSize:11, fontFamily:"var(--font-display)" }}><Wallet size={13} strokeWidth={1.5} /> Vault</div>
                    <div style={{ fontSize:18, color:t.text, marginTop:6, fontFamily:"var(--font-display)", fontVariantNumeric:"tabular-nums" }}>$50.00</div>
                  </div>
                </div>
                <div style={{ display:"flex", height:6, borderRadius:3, overflow:"hidden", marginTop:16, background:t.surface3 }}>
                  <div style={{ width:"77%", background:t.green }} />
                  <div style={{ width:"23%", background:t.border2 }} />
                </div>
                <ForecastChart t={t} />
              </div>
            </Reveal>
          </div>
        </div>
      </section>

      {/* ═══ RENEWAL CALENDAR ═══════════════════════════════════════════════════ */}
      <section id="calendar" className="section-pad" style={{ padding:"96px 24px", background:t.bg }}>
        <div style={{ maxWidth:1080, margin:"0 auto" }}>
          <Reveal>
            <div style={{ textAlign:"center", maxWidth:620, margin:"0 auto 52px" }}>
              <Label text="Calendar" t={t} />
              <h2 style={{ fontFamily:"var(--font-display)", fontSize:"clamp(28px,4vw,44px)", color:t.text, lineHeight:1.1 }}>See what renews and when</h2>
              <p style={{ fontSize:14, color:t.text2, marginTop:12, lineHeight:1.6, fontFamily:"var(--font-display)" }}>
                A month view of every upcoming charge, with the next two weeks listed beside it. Export the month as a calendar file when you need it.
              </p>
            </div>
          </Reveal>
          <div className="story-grid cal-grid" style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:24, alignItems:"stretch" }}>
            <Reveal>
              <div style={{ display:"flex", flexDirection:"column", gap:10, height:"100%", background:t.surface, border:`1px solid ${t.border}`, borderRadius:16, padding:20 }}>
                <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", marginBottom:2 }}>
                  <span style={{ fontSize:12, color:t.text3, fontFamily:"var(--font-mono)" }}>UPCOMING</span>
                  <span style={{ fontSize:11, color:t.greenInk, fontFamily:"var(--font-mono)", border:`1px solid ${t.greenBorder}`, background:t.greenDim, borderRadius:999, padding:"3px 8px", whiteSpace:"nowrap" }}>{CAL_RENEWALS.length} renewals · Nov</span>
                </div>
                {CAL_RENEWALS.map(e => (
                  <div key={e.name} className="cal-row" style={{ display:"flex", alignItems:"center", gap:12, border:`1px solid ${t.border}`, borderRadius:12, padding:"12px 14px", background:t.bg, transition:"border-color 0.15s ease, background-color 0.15s ease" }}
                    onMouseEnter={ev=>{ (ev.currentTarget as HTMLElement).style.borderColor=t.border2; (ev.currentTarget as HTMLElement).style.background=t.surface2; }}
                    onMouseLeave={ev=>{ (ev.currentTarget as HTMLElement).style.borderColor=t.border; (ev.currentTarget as HTMLElement).style.background=t.bg; }}>
                    <span style={{ width:38, height:38, borderRadius:10, background: withAlpha(e.brand || t.text, "14"), border:`1px solid ${withAlpha(e.brand || t.text, "38")}`, display:"flex", alignItems:"center", justifyContent:"center", flexShrink:0 }}>
                      <e.Icon size={18} color={e.brand || t.text} aria-hidden="true" />
                    </span>
                    <div style={{ flex:1, minWidth:0 }}>
                      <div style={{ fontSize:13.5, color:t.text, fontFamily:"var(--font-display)", fontWeight:500, whiteSpace:"nowrap", overflow:"hidden", textOverflow:"ellipsis" }}>{e.name}</div>
                      <div style={{ fontSize:11, color:t.text3, fontFamily:"var(--font-display)", whiteSpace:"nowrap", overflow:"hidden", textOverflow:"ellipsis" }}>{e.cat} · Nov {String(e.day).padStart(2,"0")}</div>
                    </div>
                    <div style={{ textAlign:"right", flexShrink:0 }}>
                      <div style={{ fontSize:13, color:t.text, fontFamily:"var(--font-mono)", fontVariantNumeric:"tabular-nums" }}>{e.amt}</div>
                      <div className="cal-amt-sub" style={{ fontSize:10, color:t.text3, fontFamily:"var(--font-mono)" }}>/ mo</div>
                    </div>
                  </div>
                ))}
                <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", gap:12, marginTop:"auto", paddingTop:14, borderTop:`1px solid ${t.border}`, flexWrap:"wrap" }}>
                  <span style={{ fontSize:11, color:t.text3, fontFamily:"var(--font-mono)", display:"inline-flex", alignItems:"center", gap:6 }}><Download size={13} aria-hidden="true" /> Export .ics</span>
                  <span style={{ fontSize:11, color:t.text, fontFamily:"var(--font-mono)", fontVariantNumeric:"tabular-nums" }}>${CAL_TOTAL} / mo</span>
                </div>
              </div>
            </Reveal>
            <Reveal delay={100}>
              <div style={{ background:t.surface, border:`1px solid ${t.border}`, borderRadius:16, padding:20, width:"100%", height:"100%", display:"flex", flexDirection:"column" }}>
                <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", marginBottom:14 }}>
                  <div style={{ fontSize:14, color:t.text, fontFamily:"var(--font-display)", fontWeight:500 }}>November 2026</div>
                  <div style={{ display:"flex", gap:6 }}>
                    {[<ChevronDown key="p" size={14} color={t.text3} style={{ transform:"rotate(90deg)" }} />,<ChevronDown key="n" size={14} color={t.text3} style={{ transform:"rotate(-90deg)" }} />].map((el,i) => (
                      <span key={i} style={{ width:28, height:28, border:`1px solid ${t.border}`, borderRadius:7, display:"flex", alignItems:"center", justifyContent:"center", background:t.bg }}>{el}</span>
                    ))}
                  </div>
                </div>
                <div style={{ display:"grid", gridTemplateColumns:"repeat(7,1fr)", gap:4 }}>
                  {["S","M","T","W","T","F","S"].map((d, i) => <div key={i} style={{ fontSize:10, color:t.text3, textAlign:"center", fontFamily:"var(--font-mono)", paddingBottom:2 }}>{d}</div>)}
                  {Array.from({ length:30 }, (_, i) => i + 1).map((day) => {
                    const ev = CAL_RENEWALS.find(x => x.day === day);
                    return (
                      <div key={day} title={ev ? `${ev.name} renews` : undefined}
                        style={{ aspectRatio:"1 / 1", minWidth:0, border:`1px solid ${ev?t.greenBorder:t.border}`, borderRadius:8, padding:"4px 5px", background:ev?t.greenDim:t.bg, display:"flex", flexDirection:"column", justifyContent:"space-between", overflow:"hidden" }}>
                        <span style={{ fontSize:10.5, lineHeight:1, color:ev?t.greenInk:t.text3, fontFamily:"var(--font-mono)" }}>{day}</span>
                        {ev && <ev.Icon size={11} color={ev.brand || t.greenInk} style={{ alignSelf:"flex-end" }} aria-hidden="true" />}
                      </div>
                    );
                  })}
                </div>
                <div style={{ display:"flex", alignItems:"center", gap:14, marginTop:"auto", paddingTop:14, borderTop:`1px solid ${t.border}`, flexWrap:"wrap" }}>
                  <span style={{ display:"inline-flex", alignItems:"center", gap:6, fontSize:11, color:t.text3, fontFamily:"var(--font-display)" }}><span style={{ width:8, height:8, borderRadius:2, background:t.green }} /> Renewal</span>
                  <span style={{ display:"inline-flex", alignItems:"center", gap:6, fontSize:11, color:t.text3, fontFamily:"var(--font-display)" }}><span style={{ width:8, height:8, borderRadius:2, background:t.border }} /> No charge</span>
                </div>
              </div>
            </Reveal>
          </div>
        </div>
      </section>

      {/* ═══ EXPORT ═════════════════════════════════════════════════════════════ */}
      <section id="export" className="section-pad" style={{ padding:"96px 24px", background:t.bg }}>
        <div style={{ maxWidth:1080, margin:"0 auto" }}>
          <Label text="Export" t={t} />
          <h2 style={{ fontFamily:"var(--font-display)", fontSize:"clamp(28px,4vw,44px)", color:t.text, lineHeight:1.1 }}>Your data, your format</h2>
          <p style={{ fontSize:14, color:t.text2, marginTop:12, lineHeight:1.6, maxWidth:520, fontFamily:"var(--font-display)" }}>
            Download subscriptions and vault items as JSON, CSV, PDF or ICS. Filter by category and renewal date, or import a Wallos JSON backup with a preview first.
          </p>
          <div className="export-grid" style={{ display:"grid", gridTemplateColumns:"repeat(2,1fr)", gap:12, marginTop:32 }}>
            {[
              { Icon: FileJson, title: "JSON", desc: "Full backup of both ledgers", meta:".json", color: "text-icon-blue" },
              { Icon: FileSpreadsheet, title: "CSV", desc: "Spreadsheets for subscriptions and vault", meta:".csv", color: "text-icon-green" },
              { Icon: FileText, title: "PDF", desc: "Written report with paginated tables", meta:".pdf", color: "text-icon-orange" },
              { Icon: Download, title: "ICS", desc: "Renewals in your calendar app", meta:".ics", color: "text-icon-sky" },
            ].map(({ Icon, title, desc, meta, color }) => (
              <div key={title}
                onMouseEnter={e=>{ (e.currentTarget as HTMLElement).style.background=t.surface2; (e.currentTarget as HTMLElement).style.borderColor=t.border2; }}
                onMouseLeave={e=>{ (e.currentTarget as HTMLElement).style.background=t.surface; (e.currentTarget as HTMLElement).style.borderColor=t.border; }}
                style={{ background:t.surface, border:`1px solid ${t.border}`, borderRadius:14, padding:24, display:"flex", gap:16, transition:"background-color 0.15s ease, border-color 0.15s ease" }}>
                <span style={{ width:40, height:40, borderRadius:10, background:t.bg, border:`1px solid ${t.border}`, display:"flex", alignItems:"center", justifyContent:"center", flexShrink:0 }}>
                  <Icon size={18} strokeWidth={1.5} className={color} />
                </span>
                <div style={{ minWidth:0 }}>
                  <div style={{ display:"flex", alignItems:"center", gap:8 }}>
                    <span style={{ fontSize:15, color:t.text, fontFamily:"var(--font-display)", fontWeight:500 }}>{title}</span>
                    <span style={{ fontSize:10, color:t.text3, fontFamily:"var(--font-mono)", border:`1px solid ${t.border}`, borderRadius:4, padding:"2px 6px" }}>{meta}</span>
                  </div>
                  <div style={{ fontSize:12.5, color:t.text2, marginTop:6, lineHeight:1.5, fontFamily:"var(--font-display)" }}>{desc}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ═══ WHY SUBSIGHT ═══════════════════════════════════════════════════════ */}
      <section id="open-source" className="section-pad" style={{ padding:"100px 24px", background:t.surface }}>
        <div style={{ maxWidth:1080, margin:"0 auto" }}>
          <Reveal>
            <div style={{ textAlign:"center", maxWidth:620, margin:"0 auto" }}>
              <Label text="Why Subsight" t={t} />
              <h2 style={{ fontFamily:"var(--font-display)", fontSize:"clamp(28px,4vw,44px)", color:t.text, lineHeight:1.1 }}>Open source and under your control</h2>
              <p style={{ fontSize:14, color:t.text2, marginTop:14, lineHeight:1.78, fontFamily:"var(--font-display)" }}>Subsight never asks for your bank login. It runs on your own Supabase project, is open source, and can be self-hosted. Your records stay yours.</p>
            </div>
          </Reveal>
          <div style={{ display:"grid", gridTemplateColumns:"repeat(3,1fr)", gap:16, marginTop:52 }} className="feat-grid">
            {WHY_ITEMS.map((item, i) => (
              <Reveal key={item.title} delay={i * 60}>
                <WhyCard icon={item.icon} color={item.color} title={item.title} desc={item.desc} t={t} />
              </Reveal>
            ))}
          </div>
          <Reveal delay={120}>
            <div style={{ marginTop:48, padding:"24px 28px", border:`1px solid ${t.border}`, borderRadius:14, background:t.bg, display:"flex", alignItems:"center", justifyContent:"space-between", flexWrap:"wrap", gap:16 }}>
              <div style={{ display:"flex", alignItems:"center", gap:24, flexWrap:"wrap" }}>
                {[
                  { icon: Check, label: "No bank credentials required" },
                  { icon: Check, label: "Zero telemetry or tracking" },
                  { icon: Check, label: "MIT licensed. Fork it freely." },
                ].map(({ icon: Icon, label }) => (
                  <div key={label} style={{ display:"flex", alignItems:"center", gap:7 }}>
                    <span style={{ width:18, height:18, borderRadius:"50%", background:t.greenDim, border:`1px solid ${t.greenBorder}`, display:"flex", alignItems:"center", justifyContent:"center", flexShrink:0 }}>
                      <Icon size={10} color={t.greenInk} />
                    </span>
                    <span style={{ fontSize:12.5, color:t.text2, fontFamily:"var(--font-mono)" }}>{label}</span>
                  </div>
                ))}
              </div>
              <a href="https://github.com/MuhammadTanveerAbbas/Subsight-Tracker" target="_blank" rel="noopener"
                style={{ display:"inline-flex", alignItems:"center", gap:8, fontSize:12.5, color:t.text, fontFamily:"var(--font-display)", fontWeight:500, border:`1px solid ${t.border2}`, borderRadius:8, padding:"9px 14px", background:t.surface, transition:"border-color 0.15s ease, color 0.15s ease", flexShrink:0 }}
                onMouseEnter={e=>{ (e.currentTarget as HTMLElement).style.borderColor=t.green; (e.currentTarget as HTMLElement).style.color=t.greenInk; }}
                onMouseLeave={e=>{ (e.currentTarget as HTMLElement).style.borderColor=t.border2; (e.currentTarget as HTMLElement).style.color=t.text; }}>
                <GitBranch size={14} strokeWidth={1.5} aria-hidden="true" /> Star on GitHub <ArrowUpRight size={13} aria-hidden="true" />
              </a>
            </div>
          </Reveal>
        </div>
      </section>


      {/* ═══ FAQ ════════════════════════════════════════════════════════════════ */}
      <section id="faq" className="section-pad" style={{ padding:"100px 24px", background:t.bg, position:"relative", overflow:"hidden" }}>
        <div style={{ maxWidth:860, margin:"0 auto", position:"relative", zIndex:1 }}>
          {/* Centered header */}
          <Reveal>
            <div style={{ textAlign:"center", marginBottom:56 }}>
              <h2 style={{ fontFamily:"var(--font-display)", fontSize:"clamp(26px,3.4vw,40px)", fontWeight:500, letterSpacing:0, color:t.text, lineHeight:1.1 }}>
                Questions and answers
              </h2>
              <p style={{ fontSize:13.5, color:t.text2, maxWidth:480, margin:"16px auto 0", lineHeight:1.75, fontFamily:"var(--font-display)" }}>
                Everything you need to know before you start tracking.
              </p>
            </div>
          </Reveal>

          {/* Two-column accordion grid */}
          <style>{`
            .faq-grid{display:grid;grid-template-columns:1fr 1fr;gap:10px;align-items:start}
            @media(max-width:680px){.faq-grid{grid-template-columns:1fr!important}}
          `}</style>
          {(() => {
            const faqs = [
              ["Is Subsight really free?","Yes. Every feature is available to all users at no cost, no credit card, no usage caps, no locked features. Subsight Pro is an optional $9/month supporter plan with a 7-day free trial and a Pro badge, and it does not unlock or lock any features. The app is MIT-licensed and fully open source. If you self-host, you only pay for Supabase and Groq, both of which have generous free tiers."],

              ["Where is my data stored?","In your own Supabase PostgreSQL database. Subsight never has direct access to your data. You own it completely and can export or delete it at any time."],
              ["Can it detect subscriptions from my bank?","Not currently. Subsight is manual and AI-assisted. You enter subscriptions yourself; the AI auto-fill fills in details like price and category once you type a service name."],
              ["Can I track personal expenses too?","Yes. The Vault is a private area for personal purchases and possessions. It has its own monthly budget, currency and analytics, and its records stay separate from your subscriptions."],
              ["What export formats are supported?","JSON, CSV, PDF, and ICS. Subscriptions and vault items are included, and every format is available to all users for free."],
              ["Is there a mobile app?","Not yet web only, but the interface is fully responsive and works well on mobile browsers. A native app may come in the future."],
              ["Can I self-host on my own server?","Absolutely. Clone the GitHub repo, set up a Supabase project, add your environment variables, and deploy anywhere Next.js runs: Vercel, Railway, fly.io, or any VPS."],
              ["How do renewal reminders work?","Configure SMTP credentials via environment variables on your server, enable reminders on a subscription, and choose a lead time (1, 3, 7, or 14 days). A daily cron job checks and sends an email before each renewal date."],
            ];
            const left  = faqs.filter((_,i) => i % 2 === 0);
            const right = faqs.filter((_,i) => i % 2 !== 0);
            return (
              <div className="faq-grid">
                <div style={{ display:"flex", flexDirection:"column", gap:10 }}>
                  {left.map(([q,a], i) => <Reveal key={q} delay={i*40}><FAQItem q={q??""} a={a??""} t={t} idx={i*2} /></Reveal>)}
                </div>
                <div style={{ display:"flex", flexDirection:"column", gap:10 }}>
                  {right.map(([q,a], i) => <Reveal key={q} delay={i*40+20}><FAQItem q={q??""} a={a??""} t={t} idx={i*2+1} /></Reveal>)}
                </div>
              </div>
            );
          })()}

        </div>
      </section>

      {/* ═══ FINAL CTA ══════════════════════════════════════════════════════════ */}
      <section className="section-pad" style={{ padding:"80px 24px 100px" }}>
        <div style={{ maxWidth:1080, margin:"0 auto" }}>
          <Reveal>
            <div className="cta-box" style={{ background:t.surface, border:`1px solid ${t.greenBorder}`, borderRadius:18, padding:"72px 40px", position:"relative", overflow:"hidden", textAlign:"center" }}>
              <div className="cta-inner" style={{ display:"flex", flexDirection:"column", alignItems:"center", gap:20, position:"relative", zIndex:1 }}>
                <div style={{ width:48, height:48, borderRadius:12, background:t.greenDim, border:`1px solid ${t.greenBorder}`, display:"flex", alignItems:"center", justifyContent:"center" }}>
                  <Sparkles size={22} strokeWidth={1.5} color={t.greenInk} />
                </div>
                <div style={{ fontSize:12, color:t.greenInk, fontFamily:"var(--font-mono)", letterSpacing:0 }}>Get started now</div>
                <h2 style={{ fontFamily:"var(--font-display)", fontSize:"clamp(28px,4vw,44px)", color:t.text, lineHeight:1.1, maxWidth:620 }}>See where your money goes each month</h2>
                <p style={{ fontSize:14, color:t.text2, maxWidth:460, fontFamily:"var(--font-display)", lineHeight:1.7 }}>Two minutes to set up. Immediate clarity on every recurring charge.</p>
                <div className="cta-btns" style={{ display:"flex", gap:12, flexWrap:"wrap", justifyContent:"center", marginTop:8 }}>
                  <Link href="/sign-up" style={btnPrimary} onMouseEnter={e=>{ (e.currentTarget as HTMLElement).style.background=t.green2; (e.currentTarget as HTMLElement).style.transform="translateY(-2px)"; }} onMouseLeave={e=>{ (e.currentTarget as HTMLElement).style.background=t.green; (e.currentTarget as HTMLElement).style.transform="translateY(0px)"; }}><UserPlus size={15} strokeWidth={1.5} /> Start Free <ArrowRight size={14} /></Link>
                  <a href="https://subsight-tracker.vercel.app/" target="_blank" rel="noopener" style={btnGhost} onMouseEnter={e=>{ (e.currentTarget as HTMLElement).style.borderColor=t.green; (e.currentTarget as HTMLElement).style.color=t.green; }} onMouseLeave={e=>{ (e.currentTarget as HTMLElement).style.borderColor=t.border2; (e.currentTarget as HTMLElement).style.color=t.text; }}><ArrowUpRight size={14} /> Live Demo</a>
                </div>
                <div style={{ display:"flex", gap:24, marginTop:12, flexWrap:"wrap", justifyContent:"center" }}>
                  <span style={{ display:"inline-flex", alignItems:"center", gap:8, fontSize:12, color:t.text3, fontFamily:"var(--font-display)" }}><Check size={13} color={t.greenInk} /> No card required</span>
                  <span style={{ display:"inline-flex", alignItems:"center", gap:8, fontSize:12, color:t.text3, fontFamily:"var(--font-display)" }}><Check size={13} color={t.greenInk} /> MIT licensed</span>
                </div>
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      {/* ═══ FOOTER ═════════════════════════════════════════════════════════════ */}
      <footer className="footer-main" style={{ borderTop:`1px solid ${t.border}`, padding:"64px 24px 0", background:t.surface, overflow:"hidden" }}>
        <div style={{ maxWidth:1080, margin:"0 auto" }}>
          <div className="footer-grid" style={{ display:"grid", gridTemplateColumns:"2fr 1fr 1fr 1fr", gap:40, marginBottom:48 }}>
            <div className="footer-brand">
              <div style={{ display:"flex", alignItems:"center", gap:10, marginBottom:16 }}>
                <Image src="/images/logo.png" className="brand-mark" alt="Subsight" width={34} height={34} style={{ borderRadius:9, display:"block" }} />
                <span style={{ fontFamily:"var(--font-display)", fontSize:21, fontWeight:500, color:t.text }}>Subsight</span>
              </div>
              <p style={{ fontSize:13, color:t.text2, fontFamily:"var(--font-display)", lineHeight:1.7, maxWidth:300 }}>Subscription tracking and personal spending in one place. Open source and free to use.</p>
              <div style={{ display:"flex", gap:8, marginTop:20, flexWrap:"wrap" }}>
                <Link href="/sign-up" style={{ ...btnPrimary, padding:"9px 16px", fontSize:13 }}>
                  Get started <ArrowRight size={14} strokeWidth={1.5} />
                </Link>
                <a href="https://github.com/MuhammadTanveerAbbas/Subsight-Tracker" target="_blank" rel="noopener"
                  style={{ display:"inline-flex", alignItems:"center", gap:8, fontSize:13, color:t.text, fontFamily:"var(--font-display)", border:`1px solid ${t.border2}`, borderRadius:8, padding:"9px 16px", background:t.bg, transition:"border-color 0.15s ease, color 0.15s ease" }}
                  onMouseEnter={e=>{ (e.currentTarget as HTMLElement).style.borderColor=t.green; (e.currentTarget as HTMLElement).style.color=t.greenInk; }}
                  onMouseLeave={e=>{ (e.currentTarget as HTMLElement).style.borderColor=t.border2; (e.currentTarget as HTMLElement).style.color=t.text; }}>
                  <GitBranch size={14} strokeWidth={1.5} /> GitHub
                </a>
              </div>
              <div style={{ display:"flex", alignItems:"center", gap:10, marginTop:18, flexWrap:"wrap", fontSize:11, color:t.text3, fontFamily:"var(--font-mono)" }}>
                <span>MIT License</span>
                <span style={{ width:3, height:3, borderRadius:"50%", background:t.text3 }} />
                <span>Self-hostable</span>
                <span style={{ width:3, height:3, borderRadius:"50%", background:t.text3 }} />
                <span>No tracking</span>
              </div>
            </div>
            {[
              { title:"Product",    Icon:LayoutDashboard, color:"text-icon-blue", links:[["Features","#features"],["Compare","#compare"],["Dashboard","/dashboard"]] },
              { title:"Resources",  Icon:Globe, color:"text-icon-orange", links:[["About","/about"],["GitHub","https://github.com/MuhammadTanveerAbbas/Subsight-Tracker"],["Live Demo","https://subsight-tracker.vercel.app/"],["Author","https://muhammadtanveerabbas.vercel.app/"]] },
              { title:"Legal",      Icon:Shield, color:"text-icon-green", links:[["Privacy Policy","/privacy"],["Terms of Service","/terms"]] },
            ].map(col => (
              <div key={col.title} className="footer-col">
                <div style={{ fontSize:11, fontWeight:500, color:t.text, letterSpacing:0, fontFamily:"var(--font-mono)", marginBottom:16, display:"flex", alignItems:"center", gap:8 }}>
                  <col.Icon size={14} strokeWidth={1.5} className={col.color} />
                  {col.title}
                </div>
                <div style={{ display:"flex", flexDirection:"column", gap:11 }}>
                  {(col.links as [string, string][]).map(([label,href]) => (
                    <a key={label} href={href} target={href.startsWith("http")?"_blank":"_self"} rel={href.startsWith("http")?"noopener":""} style={{ fontSize:13, color:t.text2, fontFamily:"var(--font-display)", transition:"color 0.2s" }} onMouseEnter={e=>(e.currentTarget.style.color=t.greenInk)} onMouseLeave={e=>(e.currentTarget.style.color=t.text2)}>{label}</a>
                  ))}
                </div>
              </div>
            ))}
          </div>
          <div className="footer-bottom" style={{ display:"flex", justifyContent:"space-between", alignItems:"center", paddingTop:24, borderTop:`1px solid ${t.border}`, flexWrap:"wrap", gap:14 }}>
            <p style={{ fontSize:11, color:t.text3, fontFamily:"var(--font-mono)" }}>© 2026 Subsight · MIT License</p>
            <div className="footer-bottom-links" style={{ display:"flex", gap:20, alignItems:"center" }}>
              <span style={{ display:"inline-flex", alignItems:"center", gap:6, fontSize:11, color:t.text3, fontFamily:"var(--font-mono)" }}>Open source</span>
              {([["GitHub","https://github.com/MuhammadTanveerAbbas/Subsight-Tracker"],["Live App","https://subsight-tracker.vercel.app/"],["Privacy","/privacy"],["Terms","/terms"]] as const).map(([label,href]) => (
                <a key={label} href={href} target={href.startsWith("http")?"_blank":"_self"} rel={href.startsWith("http")?"noopener":""} style={{ fontSize:11, color:t.text3, fontFamily:"var(--font-mono)", transition:"color 0.2s" }} onMouseEnter={e=>(e.currentTarget.style.color=t.greenInk)} onMouseLeave={e=>(e.currentTarget.style.color=t.text3)}>{label}</a>
              ))}
              <a href="https://muhammadtanveerabbas.vercel.app/" target="_blank" rel="noopener" style={{ fontSize:12, color:t.text, fontFamily:"var(--font-display)", fontWeight:500, textDecoration:"underline", textUnderlineOffset:3 }}>Built by Tanveer</a>
            </div>
          </div>
        </div>
        {/* Ghost wordmark: SVG text stretched to exactly fill the footer width at any viewport */}
        <div aria-hidden="true" style={{ marginTop:40 }}>
          <svg viewBox="0 0 520 104" width="100%" style={{ display:"block" }} role="presentation" focusable="false">
            <text
              x="0"
              y="80"
              textLength="520"
              lengthAdjust="spacingAndGlyphs"
              style={{ fontFamily:"var(--font-display)", fontWeight:600, fontSize:100, fill: themeKey==="dark" ? "rgba(255,255,255,0.06)" : "rgba(0,0,0,0.05)" }}
            >
              Subsight
            </text>
          </svg>
        </div>
      </footer>
    </div>
  );
}
