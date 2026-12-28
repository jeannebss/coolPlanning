import { useState } from "react";
import { addDaysKey, dayShines, dowOf, eventsOn } from "../lib/agenda.js";
import { catCol } from "../lib/categories.js";
import { DAYS_FR, MONTHS_FR } from "../lib/constants.js";
import { L, tr } from "../lib/i18n.js";
import { INK, LINE, PAPER, SERIF, SUB, inp } from "../lib/notebook.js";
import { getMonthKey, getTodayKey, localDate } from "../lib/utils.js";

// ── MonthView: a wall-calendar page ───────────────────────────────────────────
// Nothing is entered twice: events, exams, project deadlines, goals and trips come from their own tabs.

const GOLD = "#9a7420", WINE = "#8c2855";

// [sky, low sky, sun, far hills, near hills, snow or bloom on the tops]
const SEASONS = {
    winter:["#d98fa9", "#efb9c4", "#fbead0", "#a8546f", "#6e1f42", "#fff3ee"],
    spring:["#f2b9c6", "#fbdcd3", "#fff3d6", "#b98aa8", "#5f7f66", "#f9cfda"],
    summer:["#f0a184", "#f9d3a6", "#fff1c9", "#c4668a", "#7a3b63", ""],
    autumn:["#dd9a7c", "#f1c69c", "#fbe3b5", "#a75a4a", "#6b2f35", ""],
};
const seasonOf = m => (m < 2 || m === 11 ? "winter" : m < 5 ? "spring" : m < 8 ? "summer" : "autumn");

function Landscape({ month }) {
    const season = seasonOf(month), [sky, low, sun, far, near, tops] = SEASONS[season], sx = 620 + (month % 3) * 130;
    return (
        <svg viewBox="0 0 1100 170" preserveAspectRatio="xMidYMax slice" aria-hidden="true" style={{ position:"absolute", inset:0, width:"100%", height:"100%" }}>
            <defs><linearGradient id="mv-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={sky} /><stop offset="1" stopColor={low} /></linearGradient></defs>
            <rect width="1100" height="170" fill="url(#mv-sky)" />
            <circle cx={sx} cy="82" r="34" fill={sun} />
            <path d="M0 146 L180 104 L310 132 L470 38 L650 130 L810 78 L1100 142 V170 H0Z" fill={far} />
            {tops && <path d="M470 38 L522 64 L474 74 L428 59Z M810 78 L850 87 L812 95 L778 90Z" fill={tops} />}
            <path d="M0 152 Q275 108 550 148 T1100 138 V170 H0Z" fill={near} />
            {season === "winter" && [60, 130, 890, 960, 1030].map((x, i) => <path key={x} d={`M${x} ${150 - i % 2 * 5} l-13 0 l13 -34 l13 34 Z`} fill="#4a1230" />)}
            {season === "spring" && [90, 170, 900, 990].map(x => <g key={x}><path d={`M${x} 146 V118`} stroke="#4a3040" strokeWidth="4" /><circle cx={x} cy="106" r="17" fill="#f7cdd8" /><circle cx={x + 11} cy="113" r="11" fill="#f0b0c2" /></g>)}
            {season === "autumn" && [80, 160, 920, 1000].map((x, i) => <g key={x}><path d={`M${x} 146 V118`} stroke="#4a2020" strokeWidth="4" /><circle cx={x} cy="106" r="17" fill={i % 2 ? "#d98a4a" : "#c9633f"} /></g>)}
            {season === "summer" && <path d="M560 152 H760 M590 159 H730 M620 166 H700" stroke={sun} strokeWidth="2.5" strokeLinecap="round" opacity="0.7" />}
        </svg>
    );
}

function marksOn(data, dk) {
    const trip = (data.travel?.trips || []).find(x => x.start && dk >= x.start && dk <= (x.end || x.start));
    return [
        ...(data.exams || []).filter(e => e.date === dk).map(e => ({ id:e.id, text:`${L("Examen", "Exam")} ${e.name}`, bg:WINE, ink:"#fff" })),
        ...(trip ? [{ id:trip.id, text:`✈ ${trip.title || trip.place || trip.country}`, bg:"#ecd3a0" }] : []),
        ...(data.projects || []).filter(p => !p.archived && p.deadline === dk).map(p => ({ id:p.id, text:`${p.emoji || ""} ${p.name}`, bg:"#f4b6c4" })),
        ...(data.longGoals || []).filter(g => !g.doneAt && g.due === dk).map(g => ({ id:g.id, text:`🎯 ${g.title}`, bg:"#f4b6c4" })),
        ...eventsOn(data.events, dk).map(e => ({ id:e.id, text:`${e.title}${e.time ? ` ${e.time}` : ""}`, bg:`color-mix(in srgb, ${catCol(e.cat, { isDark:false })} 24%, #fff)` })),
    ];
}

function Priorities({ tasks, onAdd, onToggle, onRemove }) {
    const [text, setText] = useState("");
    const submit = e => { e.preventDefault(); if (text.trim()) { onAdd(text); setText(""); } };
    return (
        <section>
            <h3 style={{ margin:"0 0 6px", font:`500 19px ${SERIF}`, color:WINE }}>{L("Mes 3 priorités", "My 3 priorities")}</h3>
            <ol style={{ listStyle:"none", margin:0, padding:0 }}>
                {tasks.map((x, i) => (
                    <li key={x.id} style={{ display:"flex", alignItems:"center", gap:4, borderBottom:`1px solid ${LINE}` }}>
                        <button type="button" role="checkbox" aria-checked={!!x.done} onClick={() => onToggle(x.id)} style={{ flex:1, minWidth:0, display:"flex", gap:9, alignItems:"baseline", padding:"9px 0", border:"none", background:"none", color: x.done ? SUB : INK, fontSize:14, textAlign:"left", cursor:"pointer" }}>
                            <span style={{ font:`500 15px ${SERIF}`, color:WINE, minWidth:14 }}>{x.done ? "✓" : i + 1}</span>
                            <span style={{ textDecoration: x.done ? "line-through" : "none", overflowWrap:"anywhere" }}>{x.text}</span>
                        </button>
                        <button type="button" onClick={() => onRemove(x.id)} aria-label={L(`Retirer : ${x.text}`, `Remove: ${x.text}`)} style={{ width:30, height:30, border:"none", background:"none", color:SUB, cursor:"pointer", fontSize:12 }}>✕</button>
                    </li>
                ))}
            </ol>
            {tasks.length < 3 && <form onSubmit={submit} style={{ marginTop:8 }}><input value={text} onChange={e => setText(e.target.value)} aria-label={L("Nouvelle priorité", "New priority")} placeholder={tr("month_prio_ph").replace("{n}", tasks.length + 1)} style={inp()} /></form>}
        </section>
    );
}

export function MonthView({ data, onAdd, onToggle, onRemove, onTheme, onPickDay }) {
    const today = getTodayKey(), thisMonth = getMonthKey();
    const [mk, setMk] = useState(thisMonth);
    const [y, m] = [+mk.slice(0, 4), +mk.slice(5) - 1];
    const move = n => setMk(getMonthKey(new Date(y, m + n, 1, 12)));

    const first = `${mk}-01`, count = new Date(y, m + 1, 0).getDate();
    const days = Array.from({ length:count }, (_, i) => addDaysKey(first, i));
    const lead = dowOf(first), tail = (7 - (lead + count) % 7) % 7;
    const shining = days.filter(dk => dk <= today && dayShines(data, dk)).length;
    const cell = { minHeight:92, boxSizing:"border-box", borderTop:`1px solid ${LINE}`, borderRight:`1px solid ${LINE}` };
    const nav = { width:38, height:38, border:"none", borderRadius:"50%", background:"rgba(255,250,245,0.82)", color:WINE, fontSize:17, cursor:"pointer" };

    return (
        <div className="fi" style={{ borderRadius:18, overflow:"hidden", background:PAPER, color:INK, boxShadow:"0 30px 70px -34px rgba(0,0,0,0.7)" }}>
            <header style={{ position:"relative", height:170, padding:"20px 26px", boxSizing:"border-box", display:"flex", alignItems:"flex-start", gap:8 }}>
                <Landscape month={m} />
                <h2 style={{ position:"relative", margin:0, flex:1, font:`400 44px/1.1 ${SERIF}`, color:"#43101f" }}>{MONTHS_FR[m]} <span style={{ fontSize:24 }}>{y}</span></h2>
                <div style={{ position:"relative", display:"flex", gap:6 }}>
                    {mk !== thisMonth && <button type="button" onClick={() => setMk(thisMonth)} style={{ ...nav, width:"auto", padding:"0 14px", borderRadius:999, fontSize:13, fontWeight:600 }}>{L("Ce mois-ci", "This month")}</button>}
                    <button type="button" onClick={() => move(-1)} aria-label={L("Mois précédent", "Previous month")} style={nav}>‹</button>
                    <button type="button" onClick={() => move(1)} aria-label={L("Mois suivant", "Next month")} style={nav}>›</button>
                </div>
            </header>
            <div style={{ display:"flex", flexWrap:"wrap" }}>
                <div style={{ flex:"1 1 600px", minWidth:0 }}>
                    <div style={{ display:"grid", gridTemplateColumns:"repeat(7,minmax(0,1fr))" }}>
                        {DAYS_FR.map(d => <span key={d} style={{ padding:"9px 8px", fontSize:12, color:WINE }}>{d.slice(0, 3).toLowerCase()}</span>)}
                        {Array.from({ length:lead }, (_, i) => <span key={`a${i}`} style={cell} />)}
                        {days.map(dk => {
                            const marks = marksOn(data, dk), star = dk <= today && dayShines(data, dk), isToday = dk === today;
                            const open = dk >= today ? (data.days?.[dk]?.goals || []).filter(g => !g.done).length : 0;
                            const max = marks.length > 3 ? 2 : 3;
                            return (
                                <button key={dk} type="button" className="mv-day" onClick={() => onPickDay(dk)} aria-label={`${localDate(dk).toLocaleDateString(L("fr-FR", "en-US"), { weekday:"long", day:"numeric", month:"long" })}${star ? " ★" : ""}${marks.length ? ` : ${marks.map(x => x.text).join(", ")}` : ""}`}
                                        style={{ ...cell, borderLeft:"none", borderBottom:"none", padding:"6px 7px", display:"flex", flexDirection:"column", gap:3, textAlign:"left", color:INK, cursor:"pointer", background: isToday ? "#fde6ea" : "transparent", minWidth:0 }}>
                                    <span style={{ display:"flex", justifyContent:"space-between", alignItems:"center" }}>
                                        <span style={{ font:`400 17px ${SERIF}`, ...(isToday ? { color:"#fff", background:WINE, borderRadius:"50%", width:27, height:27, display:"grid", placeItems:"center" } : {}) }}>{+dk.slice(8)}</span>
                                        {star && <span aria-hidden="true" style={{ color:GOLD, fontSize:15 }}>★</span>}
                                    </span>
                                    {marks.slice(0, max).map(x => <span key={x.id} title={x.text} style={{ padding:"2px 6px", borderRadius:4, background:x.bg, color:x.ink || INK, fontSize:12, whiteSpace:"nowrap", overflow:"hidden", textOverflow:"ellipsis" }}>{x.text}</span>)}
                                    {marks.length > max && <span style={{ fontSize:11, color:SUB }}>+{marks.length - max}</span>}
                                    {open > 0 && <span style={{ marginTop:"auto", fontSize:11, color:SUB }}>{open} {open > 1 ? L("tâches", "tasks") : L("tâche", "task")}</span>}
                                </button>
                            );
                        })}
                        {Array.from({ length:tail }, (_, i) => <span key={`z${i}`} style={cell} />)}
                    </div>
                </div>
                <aside style={{ flex:"0 1 260px", minWidth:220, padding:"18px 22px 24px", boxSizing:"border-box", display:"grid", gap:26, alignContent:"start" }}>
                    <Priorities key={mk} tasks={data.months?.[mk]?.tasks || []} onAdd={x => onAdd(mk, x)} onToggle={id => onToggle(mk, id)} onRemove={id => onRemove(mk, id)} />
                    <label style={{ display:"block", padding:"14px 16px 16px", borderRadius:3, background:"#f7b9cb", transform:"rotate(-1.5deg)", boxShadow:"0 14px 22px -16px rgba(80,20,40,0.6)" }}>
                        <span style={{ fontSize:12 }}>{L("Le thème du mois", "Theme of the month")}</span>
                        <input key={mk + (data.settings?.monthThemes?.[mk] || "")} defaultValue={data.settings?.monthThemes?.[mk] || ""} onBlur={e => { const v = e.target.value.trim(); if (v !== (data.settings?.monthThemes?.[mk] || "")) onTheme(mk, v); }} onKeyDown={e => { if (e.key === "Enter") e.target.blur(); }}
                               placeholder={L("Dormir tôt…", "Sleep early…")} style={{ width:"100%", boxSizing:"border-box", border:"none", background:"none", color:INK, font:`400 20px ${SERIF}`, padding:"4px 0", colorScheme:"light" }} />
                    </label>
                    {mk <= thisMonth && <section>
                        <p style={{ margin:0, font:`400 30px ${SERIF}`, color:GOLD }}>★ {shining}</p>
                        <p style={{ margin:"2px 0 8px", fontSize:14 }}>{shining > 1 ? L("jours qui ont brillé", "days that shone") : L("jour qui a brillé", "day that shone")}</p>
                        <p style={{ margin:0, fontSize:12, lineHeight:1.5, color:SUB }}>{L("Un jour s'allume dès que 3 petites choses sont faites : tâches, habitudes ou objectif d'eau.", "A day lights up once 3 small things are done: tasks, habits or your water goal.")}</p>
                    </section>}
                </aside>
            </div>
        </div>
    );
}
