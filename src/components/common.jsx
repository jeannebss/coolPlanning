import { useState } from "react";
import { CATEGORIES, CAT_ICONS, catCol } from "../lib/categories.js";
import { _LANG, tr } from "../lib/i18n.js";
import { computeDayStreak, pc } from "../lib/utils.js";

export function EmptyState({ t, padding = 32, fontSize = 13, children }) {
    return <div style={{ textAlign:"center", color:t.textTiny, padding:`${padding}px 0`, fontSize }}>{children}</div>;
}

// ── Shared atoms ──────────────────────────────────────────────────────────────

export function StatCard({ label, value, color, delay=0, t }) {
    return (
        <div className="sc fu" style={{ background:t.statCard, border:`1px solid ${t.statBdr}`, borderTop:`3px solid ${color}`, borderRadius:14, padding:"16px 20px", boxShadow:"0 4px 24px rgba(0,0,0,0.15)", animationDelay:`${delay}s` }}>
            <div style={{ fontSize:26, fontWeight:800, color:t.text, lineHeight:1, marginBottom:4 }}>{value}</div>
            <div style={{ fontSize:11, color:t.textSub, fontWeight:500 }}>{label}</div>
        </div>
    );
}

export function ProgressBar({ pct, color, t }) {
    return (
        <div style={{ background:t.progressBg, borderRadius:99, height:6, overflow:"hidden" }}>
            <div className="pb" style={{ height:"100%", borderRadius:99, width:`${pct}%`, background:`linear-gradient(90deg,${color},${color}bb)`, boxShadow:pct>0?`0 0 10px ${color}55`:"none" }} />
        </div>
    );
}

export function Checkbox({ done, doing, color="#34d399", t, onToggle }) {
    const bdrCol = done ? color : doing ? "#f97316" : t.checkboxBdr;
    const bgCol  = done ? color : doing ? "rgba(249,115,22,0.15)" : "transparent";
    return (
        <button className={`ck${doing&&!done?" doing-ring":""}`}
                style={{ width:22, height:22, borderRadius:6, border:`2px solid ${bdrCol}`, background:bgCol,
                    cursor:"pointer", flexShrink:0, display:"flex", alignItems:"center", justifyContent:"center",
                    boxShadow:done?`0 0 12px ${color}55`:"none", transition:"border-color 0.2s,background 0.2s" }}
                onClick={onToggle}
                title={done?tr("ck_reset"):doing?tr("ck_mark_done"):tr("ck_start")}>
            {done  && <span style={{ color:"#0f0f1a", fontSize:11, fontWeight:900 }}>✓</span>}
            {doing && !done && <span style={{ color:"#f97316", fontSize:10, fontWeight:900 }}>▶</span>}
        </button>
    );
}

export function GoalFilters({ filterStatus, setFS, filterCat, setFC, t }) {
    return (
        <div style={{ padding:"9px 14px", borderBottom:`1px solid ${t.divider}`, display:"flex", gap:5, flexWrap:"wrap" }}>
            {["all","doing","todo","done"].map(f=>(
                <button key={f} className="fp" style={{ padding:"4px 12px", borderRadius:20, border:`1px solid ${filterStatus===f?(f==="doing"?"rgba(249,115,22,0.5)":"rgba(var(--acc),0.5)"):t.filterBdr}`, background:filterStatus===f?(f==="doing"?"rgba(249,115,22,0.12)":t.filterActive):"transparent", color:filterStatus===f?(f==="doing"?"#f97316":"rgb(var(--acc-hi))"):t.textSub, fontSize:11, cursor:"pointer" }} onClick={()=>setFS(f)}>
                    {f==="all"?tr("f_all"):f==="doing"?tr("f_doing"):f==="todo"?tr("f_todo"):tr("f_done")}
                </button>
            ))}
            <span style={{ color:t.divider, margin:"0 4px", lineHeight:"26px" }}>|</span>
            <button className="fp" style={{ padding:"4px 12px", borderRadius:20, border:`1px solid ${filterCat==="all"?"rgba(var(--acc),0.5)":t.filterBdr}`, background:filterCat==="all"?t.filterActive:"transparent", color:filterCat==="all"?"rgb(var(--acc-hi))":t.textSub, fontSize:11, cursor:"pointer" }} onClick={()=>setFC("all")}>{tr("all_cats_lbl")}</button>
            {CATEGORIES.map(c=>{ const cc=catCol(c.id,t); return (
                <button key={c.id} className="fp" style={{ padding:"4px 10px", borderRadius:20, border:`1px solid ${filterCat===c.id?cc+"bb":t.filterBdr}`, background:filterCat===c.id?cc+"22":"transparent", color:filterCat===c.id?cc:t.textSub, fontSize:11, cursor:"pointer" }} onClick={()=>setFC(c.id)}>{CAT_ICONS[c.id]}</button>
            );})}
        </div>
    );
}

export function CatProgressBars({ goals, t }) {
    if (!goals.length) return null;
    return (
        <div style={{ padding:"12px 18px", borderTop:`1px solid ${t.divider}`, display:"flex", gap:14, flexWrap:"wrap" }}>
            {CATEGORIES.map(c => {
                const cg=goals.filter(g=>g.cat===c.id); if(!cg.length) return null;
                const cd=cg.filter(g=>g.done).length;
                return (
                    <div key={c.id} style={{ flex:1, minWidth:80 }}>
                        <div style={{ fontSize:10, color:t.textDim, marginBottom:4 }}>{CAT_ICONS[c.id]} {c.label}</div>
                        <ProgressBar pct={Math.round(cd/cg.length*100)} color={catCol(c.id,t)} t={t} />
                        <div style={{ fontSize:9, color:catCol(c.id,t), marginTop:3, fontWeight:700 }}>{cd}/{cg.length}</div>
                    </div>
                );
            })}
        </div>
    );
}

export function PresetPanel({ habits, habitsDone, habitsData, dayKey, onToggle, label, s, t }) {
    const done = habitsDone.length;
    const total = habits.length;
    const pct = total ? Math.round(done/total*100) : 0;
    return (
        <div className="gc fi" style={s.card}>
            <div style={s.cardHead}>
                <span style={s.cardTitle}>{label}</span>
                <span style={{ fontSize:11, fontWeight:700, color:pc(pct,t) }}>{done}/{total}</span>
            </div>
            <div style={{ padding:"10px 12px", overflowY:"auto", maxHeight:460 }}>
                {habits.length === 0
                    ? <EmptyState t={t} padding={24} fontSize={12}>{tr("habits_empty_daily")}</EmptyState>
                    : habits.map(h => {
                        const isDone = habitsDone.includes(h.id);
                        const streak = dayKey ? computeDayStreak(h.id, habitsData, dayKey, h) : 0;
                        return (
                            <div key={h.id} className="hr fu" onClick={()=>onToggle(h.id)}
                                 style={{ display:"flex", alignItems:"center", gap:10, padding:"9px 11px", borderRadius:10, marginBottom:4, cursor:"pointer",
                                     background:isDone?"rgba(52,211,153,0.07)":t.habitBg,
                                     border:`1px solid ${isDone?"rgba(52,211,153,0.25)":t.cardBdr}` }}>
                                <div style={{ width:20, height:20, borderRadius:5, border:`2px solid ${isDone?"#34d399":t.checkboxBdr}`, background:isDone?"#34d399":"transparent", display:"flex", alignItems:"center", justifyContent:"center", flexShrink:0, transition:"all 0.15s", boxShadow:isDone?"0 0 8px #34d39966":"none" }}>
                                    {isDone && <span style={{ color:"#0f0f1a", fontSize:10, fontWeight:900 }}>✓</span>}
                                </div>
                                <span style={{ fontSize:16, flexShrink:0 }}>{h.icon}</span>
                                <span style={{ flex:1, fontSize:12, color:isDone?t.textDim:t.text, textDecoration:isDone?"line-through":"none" }}>{h.text}</span>
                                {streak > 1 && <span style={{ fontSize:12, color:"#f97316", fontWeight:700 }}>🔥{streak}</span>}
                            </div>
                        );
                    })
                }
            </div>
            {total > 0 && (
                <div style={{ padding:"8px 14px 12px" }}>
                    <ProgressBar pct={pct} color={pc(pct,t)} t={t} />
                </div>
            )}
        </div>
    );
}

// ── HistoryView ───────────────────────────────────────────────────────────────

export function SectionHeader({ label, count, open, onToggle, t }) {
    return (
        <button onClick={onToggle} style={{ width:"100%", display:"flex", justifyContent:"space-between", alignItems:"center", padding:"12px 18px", background:"none", border:"none", cursor:"pointer", borderBottom: open ? `1px solid ${t.divider}` : "none" }}>
            <span style={{ fontSize:13, fontWeight:700, color:t.text }}>{label}</span>
            <div style={{ display:"flex", alignItems:"center", gap:8 }}>
                <span style={{ fontSize:11, color:t.textDim, padding:"2px 10px", borderRadius:20, background:t.progressBg }}>{count}</span>
                <span style={{ fontSize:12, color:t.textDim }}>{open ? "▲" : "▼"}</span>
            </div>
        </button>
    );
}

// Rating out of 5, by half stars: the left half of a star gives ½, the same click again clears it.
// Without onChange it is display only. With the keyboard: ← and → move by half a star.
export function StarRating({ value = 0, onChange, size = 17, color = "#fbbf24", empty = "rgba(148,163,184,0.3)" }) {
    const [hover, setHover] = useState(0);
    const shown = hover || value || 0;
    const text = `${String(shown).replace(".", _LANG === "fr" ? "," : ".")}/5`;
    const at = (e, n) => { const r = e.currentTarget.getBoundingClientRect(); return e.clientX - r.left < r.width / 2 ? n - 0.5 : n; };
    const onKey = e => {
        const step = { ArrowRight:0.5, ArrowUp:0.5, ArrowLeft:-0.5, ArrowDown:-0.5 }[e.key];
        if (!step) return;
        e.preventDefault(); e.stopPropagation();
        onChange(Math.max(0, Math.min(5, (value || 0) + step)));
    };
    const a11y = onChange
        ? { role:"slider", tabIndex:0, "aria-valuemin":0, "aria-valuemax":5, "aria-valuenow":value || 0, "aria-valuetext":text, onKeyDown:onKey, onMouseLeave:() => setHover(0) }
        : { role:"img" };
    return (
        <span {...a11y} aria-label={onChange ? (_LANG === "fr" ? "Note" : "Rating") : text} title={shown ? text : undefined} style={{ display:"inline-flex", flexShrink:0, borderRadius:4 }}>
            {[1, 2, 3, 4, 5].map(n => {
                const fill = Math.max(0, Math.min(1, shown - n + 1)) * 100;
                return (
                    <span key={n} onMouseMove={onChange && (e => setHover(at(e, n)))} onClick={onChange && (e => { e.stopPropagation(); const v = at(e, n); setHover(0); onChange(v === value ? 0 : v); })}
                          style={{ position:"relative", padding:"0 1px", cursor: onChange ? "pointer" : "inherit", fontSize:size, lineHeight:1, color:empty, userSelect:"none" }}>
                        ★<span aria-hidden="true" style={{ position:"absolute", top:0, left:1, right:1, color, clipPath:`inset(0 ${100 - fill}% 0 0)` }}>★</span>
                    </span>
                );
            })}
        </span>
    );
}
