import { useEffect, useRef, useState } from "react";
import { addDaysKey, eventsOn } from "../lib/agenda.js";
import { catCol, defaultCatId } from "../lib/categories.js";
import { L, _LANG } from "../lib/i18n.js";
import { FONT_BODY } from "../lib/theme.js";
import { getTodayKey, getWeekDays, getWeekKey, localDate, uid } from "../lib/utils.js";

// ── Week as an open notebook: cream pages, page-turn animation ────────────────
// Reads the same data as the list view (tasks, agenda events, courses): nothing
// is entered twice. Only the weekly priorities are new (data.weekPriorities).

const SERIF = "'Fraunces Variable','Fraunces',Georgia,serif";
const loc = () => (_LANG === "fr" ? "fr-FR" : "en-US");
const PAPER = "#fcf9f5", INK = "#2b1a20", SUB = "#7c6870", LINE = "rgba(80,30,50,0.10)";
const FLIP_MS = 720, OPEN_MS = 950, COVER_MS = 850;
const PAGE_H = "max(640px, min(820px, calc(100vh - 250px)))";
const reduced = () => typeof matchMedia !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches;
const tint = (hex, a) => { const h = hex.replace("#", ""); const n = parseInt(h.length === 3 ? h.replace(/./g, c => c + c) : h, 16); return `rgba(${n >> 16 & 255},${n >> 8 & 255},${n & 255},${a})`; };

// List / Notebook switch, shown above the week in both modes.
export function WeekModeSwitch({ mode, onChange, t }) {
    const opt = (id, label) => (
        <button type="button" onClick={() => mode !== id && onChange(id)} aria-pressed={mode === id}
                style={{ padding:"7px 16px", borderRadius:999, border:"none", background: mode === id ? `rgb(${t.accDeep})` : "transparent", color: mode === id ? "#fff" : t.textSub, fontWeight:600, fontSize:13, cursor:"pointer", transition:"background .25s" }}>{label}</button>
    );
    return (
        <div role="group" aria-label={L("Affichage de la semaine", "Week layout")} style={{ display:"inline-flex", padding:3, borderRadius:999, border:`1px solid ${t.inpBdr}`, background:t.card }}>
            {opt("list", `📋 ${L("Liste", "List")}`)}{opt("book", `📖 ${L("Carnet", "Notebook")}`)}
        </div>
    );
}

// ── One day on the page ───────────────────────────────────────────────────────

function DayCell({ dk, d, readOnly, t }) {
    const [task, setTask] = useState("");
    const [adding, setAdding] = useState(false);
    const [ev, setEv] = useState({ time:"", end:"", title:"" });
    const [sel, setSel] = useState(null);   // the event opened by a click
    const today = dk === getTodayKey();
    const date = localDate(dk);
    const goals = d.getGoals(dk);
    const items = [
        ...goals.filter(g => !g.startTime).map(g => ({ kind:"task", key:g.id, g })),
        ...[
            ...eventsOn(d.events, dk).map(e => ({ kind:"event", key:e.id, e, time:e.time, end:e.endTime, title:e.title, color:catCol(e.cat, { isDark:false }) })),
            ...d.getSessions(dk).map(s => ({ kind:"course", key:`${s.courseId}-${s.slotId}`, time:s.startTime, end:s.endTime, title:`${s.courseEmoji || ""} ${s.courseName}`.trim(), color:s.courseColor || "#8a6a9a" })),
            ...goals.filter(g => g.startTime).map(g => ({ kind:"task", key:g.id, time:g.startTime, g })),
        ].sort((a, b) => (a.time || "99").localeCompare(b.time || "99")),
    ];
    const fmtTime = tm => tm ? new Date(`2000-01-01T${tm}`).toLocaleTimeString(loc(), { hour:"numeric", minute: tm.endsWith(":00") && _LANG !== "fr" ? undefined : "2-digit" }) : "";
    const span = it => it.time ? fmtTime(it.time) + (it.end ? ` – ${fmtTime(it.end)}` : "") : "";
    const check = g => !readOnly && d.onCheck(dk, g);
    const addEv = e => {
        e.preventDefault();
        if (!ev.title.trim()) return;
        d.onAddEvent({ title:ev.title.trim(), date:dk, time:ev.time, ...(ev.time && ev.end > ev.time ? { endTime:ev.end } : {}), cat:defaultCatId(), repeat:null });
        setEv({ time:"", end:"", title:"" }); setAdding(false);
    };
    return (
        <div style={{ display:"flex", flexDirection:"column", minHeight:0, padding:"14px 14px 12px", borderTop:`1px solid ${LINE}` }}>
            <div style={{ display:"flex", alignItems:"baseline", gap:8, marginBottom:10 }}>
                <button type="button" disabled={readOnly} onClick={() => d.onOpenDay(dk)} title={L("Ouvrir ce jour", "Open this day")}
                        style={{ display:"flex", alignItems:"baseline", gap:8, border:"none", background:"none", padding:0, cursor:"pointer", color:INK }}>
                    <span style={{ fontSize:14, fontWeight:600, color: today ? `rgb(${t.accDeep})` : INK, textTransform:"capitalize" }}>{date.toLocaleDateString(loc(), { weekday:"short" }).replace(".", "")}</span>
                    <span style={{ fontFamily:SERIF, fontSize:28, lineHeight:1, color: today ? `rgb(${t.accDeep})` : INK, borderBottom: today ? `2px solid ${"#c9a050"}` : "2px solid transparent" }}>{date.getDate()}</span>
                </button>
                <button type="button" disabled={readOnly} onClick={() => setAdding(v => !v)} aria-label={L("Ajouter un événement", "Add an event")}
                        style={{ marginLeft:"auto", width:28, height:28, border:"none", background:"none", color:SUB, fontSize:20, cursor:"pointer", lineHeight:1 }}>+</button>
            </div>
            {adding && !readOnly && (
                <form onSubmit={addEv} onKeyDown={e => { if (e.key === "Escape") setAdding(false); }}
                      style={{ display:"grid", gap:6, marginBottom:8, padding:8, borderRadius:12, background:"rgba(124,58,82,0.06)" }}>
                    <input autoFocus value={ev.title} onChange={e => setEv({ ...ev, title:e.target.value })} placeholder={L("Événement", "Event")} aria-label={L("Événement", "Event")} style={inp()} />
                    <div style={{ display:"flex", alignItems:"center", gap:4, fontSize:12, color:SUB }}>
                        <input type="time" value={ev.time} onChange={e => setEv({ ...ev, time:e.target.value, end: ev.end && ev.end <= e.target.value ? "" : ev.end })} aria-label={L("Début", "Start")} style={inp({ padding:"7px 6px" })} />
                        –
                        <input type="time" value={ev.end} min={ev.time || undefined} disabled={!ev.time} onChange={e => setEv({ ...ev, end:e.target.value })} aria-label={L("Fin", "End")} style={inp({ padding:"7px 6px", opacity: ev.time ? 1 : 0.5 })} />
                    </div>
                    <button type="submit" disabled={!ev.title.trim()} style={{ padding:"7px", borderRadius:10, border:"none", background:`rgb(${t.accDeep})`, color:"#fff", fontWeight:600, fontSize:13, cursor:"pointer", opacity: ev.title.trim() ? 1 : 0.5 }}>{L("Ajouter", "Add")}</button>
                </form>
            )}
            <div style={{ display:"grid", gap:6, alignContent:"start", flex:1 }}>
                {items.map(it => it.kind === "task" ? (
                    <button type="button" key={it.key} onClick={() => check(it.g)} disabled={readOnly}
                            style={{ display:"flex", alignItems:"center", gap:10, textAlign:"left", padding: it.time ? "6px 10px" : "7px 10px", borderRadius:10, cursor:"pointer",
                                border:"none", borderLeft:`3px solid ${tint(catCol(it.g.cat, { isDark:false }), 0.7)}`, background: tint(catCol(it.g.cat, { isDark:false }), 0.10), color:INK, font:`14px ${FONT_BODY}` }}>
                        <span aria-hidden="true" style={{ width:18, height:18, flexShrink:0, borderRadius:"50%", display:"grid", placeItems:"center", border: it.g.done ? "none" : `1.6px solid ${tint("#7c3a52", 0.55)}`, background: it.g.done ? `rgb(${t.accDeep})` : "transparent", color:"#fff", fontSize:10, fontWeight:900 }}>{it.g.done ? "✓" : ""}</span>
                        <span style={{ flex:1, minWidth:0 }}>
                            {it.time && <span style={{ display:"block", fontSize:12, color:SUB }}>{span(it)}</span>}
                            <span style={{ textDecoration: it.g.done ? "line-through" : "none", color: it.g.done ? SUB : INK, overflowWrap:"anywhere" }}>{it.g.text}</span>
                        </span>
                    </button>
                ) : it.kind === "event" ? (
                    <div key={it.key}>
                        <button type="button" disabled={readOnly} onClick={() => setSel(v => v === it.key ? null : it.key)} aria-expanded={sel === it.key}
                                style={{ display:"block", width:"100%", textAlign:"left", padding:"6px 10px", borderRadius:10, border:"none", borderLeft:`3px solid ${it.color}`, background:tint(it.color, sel === it.key ? 0.26 : 0.14), font:`14px ${FONT_BODY}`, color:INK, cursor:"pointer" }}>
                            {it.time && <span style={{ display:"block", fontSize:12, color:SUB }}>{span(it)}</span>}
                            <span style={{ overflowWrap:"anywhere" }}>{it.title}</span>
                        </button>
                        {sel === it.key && !readOnly && (
                            <div className="fu" style={{ margin:"4px 0 2px", padding:"10px 12px", borderRadius:12, background:"#fff", border:"1px solid rgba(80,30,50,0.12)", boxShadow:"0 10px 24px -14px rgba(60,20,35,0.45)", display:"grid", gap:8 }}>
                                <div style={{ fontSize:13, color:INK, fontWeight:600, overflowWrap:"anywhere" }}>{it.title}</div>
                                <div style={{ fontSize:12, color:SUB }}>
                                    {date.toLocaleDateString(loc(), { weekday:"long", day:"numeric", month:"long" })}{it.time ? ` · ${span(it)}` : ` · ${L("toute la journée", "all day")}`}
                                    {it.e.repeat?.length ? ` · ${L("chaque semaine", "every week")}` : ""}
                                </div>
                                <div style={{ display:"flex", gap:6, flexWrap:"wrap" }}>
                                    {it.e.repeat?.length
                                        ? <>
                                            <button type="button" onClick={() => { d.onSkipEvent(it.e.id, dk); setSel(null); }} style={miniBtn(true)}>{L("Supprimer ce jour", "Delete this day")}</button>
                                            <button type="button" onClick={() => { d.onDeleteEvent(it.e.id); setSel(null); }} style={miniBtn(false)}>{L("Toute la série", "Whole series")}</button>
                                        </>
                                        : <button type="button" onClick={() => { d.onDeleteEvent(it.e.id); setSel(null); }} style={miniBtn(true)}>🗑 {L("Supprimer", "Delete")}</button>}
                                    <button type="button" onClick={() => setSel(null)} style={{ ...miniBtn(false), marginLeft:"auto", border:"none" }}>{L("Fermer", "Close")}</button>
                                </div>
                            </div>
                        )}
                    </div>
                ) : (
                    <div key={it.key} style={{ padding:"6px 10px", borderRadius:10, borderLeft:`3px solid ${it.color}`, background:tint(it.color, 0.14), fontSize:14, color:INK }}>
                        {it.time && <div style={{ fontSize:12, color:SUB }}>{span(it)}</div>}
                        <div style={{ overflowWrap:"anywhere" }}>{it.title}</div>
                    </div>
                ))}
            </div>
            {!readOnly && (
                <form onSubmit={e => { e.preventDefault(); if (!task.trim()) return; d.onAddGoal(dk, task.trim()); setTask(""); }} style={{ marginTop:10 }}>
                    <input value={task} onChange={e => setTask(e.target.value)} placeholder={L("Tâche", "Task")} aria-label={L(`Ajouter une tâche le ${date.toLocaleDateString(loc(), { weekday:"long" })}`, `Add a task on ${date.toLocaleDateString(loc(), { weekday:"long" })}`)} style={inp()} />
                </form>
            )}
        </div>
    );
}
const miniBtn = danger => ({ padding:"5px 10px", borderRadius:9, border:`1px solid ${danger ? "rgba(200,70,80,0.35)" : "rgba(80,30,50,0.16)"}`, background: danger ? "rgba(220,80,90,0.08)" : "#fff", color: danger ? "#b23a48" : INK, font:`600 12px ${FONT_BODY}`, cursor:"pointer" });
const inp = extra => ({ flex:1, minWidth:0, width:"100%", boxSizing:"border-box", padding:"9px 12px", borderRadius:12, border:"1px solid rgba(80,30,50,0.14)", background:"#fff", color:INK, font:`14px ${FONT_BODY}`, outline:"none", ...extra });

function Priorities({ wk, d, readOnly, t }) {
    const [text, setText] = useState("");
    const list = d.getPriorities(wk);
    const monday = localDate(wk);
    return (
        <div style={{ padding:"18px 18px 12px" }}>
            <div style={{ fontFamily:SERIF, fontStyle:"italic", fontSize:24, color:`rgb(${t.accDeep})`, lineHeight:1 }}>{L("Semaine du", "Week of")}</div>
            <div style={{ fontFamily:SERIF, fontSize:30, color:INK, letterSpacing:"-0.02em", margin:"2px 0 14px", textTransform:"capitalize" }}>{monday.toLocaleDateString(loc(), { day:"numeric", month:"long" })}</div>
            <div style={{ fontFamily:SERIF, fontSize:18, color:INK, marginBottom:6 }}>{L("Priorités de la semaine", "Weekly priorities")}</div>
            {list.map(p => (
                <div key={p.id} style={{ display:"flex", alignItems:"center", gap:10, padding:"8px 0", borderBottom:`1px solid ${LINE}` }}>
                    <button type="button" disabled={readOnly} onClick={() => d.onPriorities(wk, list.map(x => x.id === p.id ? { ...x, done:!x.done } : x))} aria-label={p.text}
                            style={{ width:22, height:22, flexShrink:0, borderRadius:"50%", padding:0, cursor:"pointer", border: p.done ? "none" : `1.6px solid ${tint("#7c3a52", 0.55)}`, background: p.done ? `rgb(${t.accDeep})` : "transparent", color:"#fff", fontSize:11, fontWeight:900 }}>{p.done ? "✓" : ""}</button>
                    <span style={{ flex:1, fontSize:15, color: p.done ? SUB : INK, textDecoration: p.done ? "line-through" : "none" }}>{p.text}</span>
                    {!readOnly && <button type="button" onClick={() => d.onPriorities(wk, list.filter(x => x.id !== p.id))} aria-label={L("Supprimer", "Delete")} style={{ border:"none", background:"none", color:SUB, cursor:"pointer" }}>✕</button>}
                </div>
            ))}
            {!readOnly && (
                <form onSubmit={e => { e.preventDefault(); if (!text.trim()) return; d.onPriorities(wk, [...list, { id:uid(), text:text.trim(), done:false }]); setText(""); }} style={{ display:"flex", gap:6, marginTop:12 }}>
                    <input value={text} onChange={e => setText(e.target.value)} placeholder={L("Ajouter une priorité", "Add a priority")} aria-label={L("Ajouter une priorité", "Add a priority")} style={inp()} />
                    <button type="submit" aria-label={L("Ajouter", "Add")} style={{ width:40, flexShrink:0, borderRadius:12, border:"1px solid rgba(80,30,50,0.14)", background:"#fff", color:SUB, fontSize:18, cursor:"pointer" }}>+</button>
                </form>
            )}
        </div>
    );
}

// A page = half of the spread. Left: priorities + Mon–Wed, right: Thu–Sun.
function Page({ wk, side, d, readOnly, t }) {
    const days = getWeekDays(wk);
    const cells = side === "left" ? days.slice(0, 3) : days.slice(3);
    return (
        <div style={{ display:"grid", gridTemplateColumns:"repeat(2,minmax(0,1fr))", gridTemplateRows:"repeat(2,minmax(0,1fr))", height:PAGE_H, background:PAPER,
            boxShadow: side === "left" ? "inset -46px 0 50px -44px rgba(70,20,40,0.35)" : "inset 46px 0 50px -44px rgba(70,20,40,0.35)" }}>
            {side === "left" && <div className="wb-scroll" style={{ overflowY:"auto", minHeight:0 }}><Priorities wk={wk} d={d} readOnly={readOnly} t={t} /></div>}
            {cells.map((dk, i) => (
                <div key={dk} className="wb-scroll" style={{ overflowY:"auto", minHeight:0, borderLeft: (side === "left" ? (i % 2 === 0) : (i % 2 === 1)) ? `1px solid ${LINE}` : "none", display:"flex", flexDirection:"column" }}>
                    <DayCell dk={dk} d={d} readOnly={readOnly} t={t} />
                </div>
            ))}
        </div>
    );
}

// ── The notebook ──────────────────────────────────────────────────────────────

export function WeekBook({ selectedDay, onSelectDay, onMode, d, t }) {
    const wk = getWeekKey(localDate(selectedDay));
    const [shown, setShown] = useState(wk);
    const [flip, setFlip] = useState(null); // { dir, from, to }
    const [phase, setPhase] = useState(reduced() ? "open" : "cover"); // cover → opening → open, then closing
    const [narrow, setNarrow] = useState(() => typeof innerWidth !== "undefined" && innerWidth < 900);
    const [showEv, setShowEv] = useState(false);
    const [ev, setEv] = useState({ date:selectedDay, time:"", end:"", title:"" });
    const touch = useRef(null);
    const deep = `rgb(${t.accDeep})`;
    const cover = `color-mix(in srgb, ${deep} 52%, #1c0610)`;

    useEffect(() => { const f = () => setNarrow(innerWidth < 900); addEventListener("resize", f); return () => removeEventListener("resize", f); }, []);
    useEffect(() => {
        if (phase !== "cover" && phase !== "opening") return;
        const id = setTimeout(() => setPhase(phase === "cover" ? "opening" : "open"), phase === "cover" ? COVER_MS : OPEN_MS);
        return () => clearTimeout(id);
    }, [phase]);
    const ph = narrow ? "open" : phase;

    // the week changed (arrows, month tab, date picker…): turn the page
    if (wk !== shown) {
        setShown(wk);
        setFlip(reduced() || narrow ? null : { dir: wk > shown ? 1 : -1, from:shown, to:wk });
    }
    useEffect(() => { if (!flip) return; const id = setTimeout(() => setFlip(null), FLIP_MS); return () => clearTimeout(id); }, [flip]);

    const go = n => onSelectDay(addDaysKey(selectedDay, 7 * n));
    useEffect(() => {
        const k = e => {
            if (e.target.closest?.("input,textarea,select,[contenteditable=true]")) return;
            if (e.key === "ArrowRight") go(1); else if (e.key === "ArrowLeft") go(-1);
        };
        addEventListener("keydown", k); return () => removeEventListener("keydown", k);
    });

    const close = mode => {
        if (reduced()) { onMode(mode); return; }
        setPhase("closing"); setTimeout(() => onMode(mode), OPEN_MS);
    };

    const days = getWeekDays(shown);
    const range = `${localDate(days[0]).toLocaleDateString(loc(), { day:"numeric", month:"short" })} → ${localDate(days[6]).toLocaleDateString(loc(), { day:"numeric", month:"short", year:"numeric" })}`;
    const curMonth = localDate(selectedDay).getMonth(), curYear = localDate(selectedDay).getFullYear();
    const months = Array.from({ length:12 }, (_, m) => new Date(curYear, m, 1).toLocaleDateString(loc(), { month:"short" }).replace(".", ""));
    const tabTints = ["#f3d9e1", "#ead7e6", "#f0dcd3", "#e7dfcf"];
    const iconBtn = { width:40, height:40, borderRadius:12, border:`1px solid ${t.inpBdr}`, background:t.card, color:t.text, cursor:"pointer", fontSize:16 };

    const leaf = flip && (() => {
        // next: right page turns over to the left (front = old right, back = new left)
        const next = flip.dir > 0;
        return (
            <div key={`${flip.from}-${flip.to}`} aria-hidden="true" className={next ? "wb-flip-next" : "wb-flip-prev"}
                 style={{ position:"absolute", top:0, bottom:0, width:"50%", [next ? "right" : "left"]:0, transformOrigin: next ? "left center" : "right center", transformStyle:"preserve-3d", zIndex:5, pointerEvents:"none" }}>
                <div style={{ position:"absolute", inset:0, backfaceVisibility:"hidden", WebkitBackfaceVisibility:"hidden" }}>
                    <Page wk={flip.from} side={next ? "right" : "left"} d={d} readOnly t={t} />
                    <div className="wb-shade" style={{ position:"absolute", inset:0 }} />
                </div>
                <div style={{ position:"absolute", inset:0, backfaceVisibility:"hidden", WebkitBackfaceVisibility:"hidden", transform:"rotateY(180deg)" }}>
                    <Page wk={flip.to} side={next ? "left" : "right"} d={d} readOnly t={t} />
                </div>
            </div>
        );
    })();
    // under the turning leaf, the side it leaves already shows the new week; the other side keeps the old one until it lands
    const leftWk = flip ? (flip.dir > 0 ? flip.from : flip.to) : shown;
    const rightWk = flip ? (flip.dir > 0 ? flip.to : flip.from) : shown;

    return (
        <div className="fi" style={{ fontFamily:FONT_BODY }}>
            {/* toolbar */}
            <div style={{ display:"flex", alignItems:"center", gap:10, flexWrap:"wrap", marginBottom:16 }}>
                <button type="button" onClick={() => go(-1)} aria-label={L("Semaine précédente", "Previous week")} style={iconBtn}>‹</button>
                <h2 style={{ margin:0, fontFamily:SERIF, fontWeight:500, fontSize:24, color:t.text, minWidth:220, textAlign:"center" }}>{range}</h2>
                <button type="button" onClick={() => go(1)} aria-label={L("Semaine suivante", "Next week")} style={iconBtn}>›</button>
                <input type="date" value={selectedDay} onChange={e => e.target.value && onSelectDay(e.target.value)} aria-label={L("Aller à une date", "Go to a date")}
                       style={{ height:40, padding:"0 12px", borderRadius:12, border:`1px solid ${t.inpBdr}`, background:t.card, color:t.text, colorScheme: t.isDark ? "dark" : "light" }} />
                <button type="button" onClick={() => onSelectDay(getTodayKey())} style={{ ...iconBtn, width:"auto", padding:"0 14px", fontSize:13 }}>{L("Aujourd'hui", "Today")}</button>
                <button type="button" onClick={() => { setEv({ date:selectedDay, time:"", end:"", title:"" }); setShowEv(v => !v); }}
                        style={{ height:40, padding:"0 18px", borderRadius:12, border:"none", background:deep, color:"#fff", fontWeight:600, fontSize:14, cursor:"pointer" }}>＋ {L("Événement", "Event")}</button>
                <span style={{ marginLeft:"auto" }}><WeekModeSwitch mode="book" onChange={close} t={t} /></span>
            </div>
            {showEv && (
                <form onSubmit={e => { e.preventDefault(); if (!ev.title.trim()) return; d.onAddEvent({ title:ev.title.trim(), date:ev.date, time:ev.time, ...(ev.time && ev.end > ev.time ? { endTime:ev.end } : {}), cat:defaultCatId(), repeat:null }); setShowEv(false); }}
                      className="fu" style={{ display:"flex", gap:8, flexWrap:"wrap", marginBottom:14, padding:12, borderRadius:16, background:t.card, border:`1px solid ${t.cardBdr}` }}>
                    <input autoFocus value={ev.title} onChange={e => setEv({ ...ev, title:e.target.value })} placeholder={L("Dentiste, pilates, anniversaire…", "Dentist, pilates, birthday…")} aria-label={L("Événement", "Event")} style={inp({ flex:"2 1 200px" })} />
                    <input type="date" value={ev.date} onChange={e => setEv({ ...ev, date:e.target.value })} aria-label={L("Date", "Date")} style={inp({ flex:"0 0 150px" })} />
                    <input type="time" value={ev.time} onChange={e => setEv({ ...ev, time:e.target.value, end: ev.end && ev.end <= e.target.value ? "" : ev.end })} aria-label={L("Début", "Start")} style={inp({ flex:"0 0 110px" })} />
                    <span style={{ alignSelf:"center", color:t.textSub }}>→</span>
                    <input type="time" value={ev.end} min={ev.time || undefined} disabled={!ev.time} onChange={e => setEv({ ...ev, end:e.target.value })} aria-label={L("Fin", "End")} style={inp({ flex:"0 0 110px", opacity: ev.time ? 1 : 0.5 })} />
                    <button type="submit" style={{ padding:"0 18px", borderRadius:12, border:"none", background:deep, color:"#fff", fontWeight:600, cursor:"pointer" }}>{L("Ajouter", "Add")}</button>
                </form>
            )}

            {/* month tabs */}
            {!narrow && (
                <div className={`wb-late-${ph}`} style={{ display:"flex", gap:6, padding:"0 48px", position:"relative", zIndex:0 }}>
                    {months.map((m, i) => {
                        const on = i === curMonth;
                        return (
                            <button key={i} type="button" onClick={() => onSelectDay(`${curYear}-${String(i + 1).padStart(2, "0")}-01`)}
                                    style={{ flex:1, padding:"9px 0 16px", marginBottom:-8, borderRadius:"12px 12px 0 0", border:"none", cursor:"pointer", textTransform:"capitalize",
                                        background: on ? cover : tabTints[i % 4], color: on ? "#fff" : "#5a3a46", fontWeight:600, fontSize:13, transform: on ? "translateY(-4px)" : "none", transition:"transform .2s" }}>{m}</button>
                        );
                    })}
                </div>
            )}

            {/* the book */}
            <div style={{ position:"relative", display:"flex", alignItems:"stretch", minWidth:0 }}>
                <div onTouchStart={e => { touch.current = e.touches[0].clientX; }}
                     onTouchEnd={e => { const dx = e.changedTouches[0].clientX - (touch.current ?? 0); if (Math.abs(dx) > 60) go(dx < 0 ? 1 : -1); }}
                     style={{ position:"relative", flex:1, minWidth:0, padding:12, borderRadius:22, perspective:2600 }}>
                    <div aria-hidden="true" className={`wb-frame-${ph}`} style={{ position:"absolute", inset:0, borderRadius:22, background:cover, boxShadow:`0 30px 60px -30px rgba(40,5,20,0.7), inset 0 1px 0 rgba(255,255,255,0.12)` }} />
                    {narrow
                        ? <div key={shown} className="fi" style={{ borderRadius:12, overflow:"hidden", background:PAPER }}>
                            <Priorities wk={shown} d={d} t={t} />
                            {getWeekDays(shown).map(dk => <DayCell key={dk} dk={dk} d={d} t={t} />)}
                        </div>
                        : <div className={`wb-spread-${ph}`} style={{ position:"relative", display:"grid", gridTemplateColumns:"repeat(2,minmax(0,1fr))", borderRadius:12, overflow:"visible", transformStyle:"preserve-3d" }}>
                            <div className={`wb-left-${ph}`} style={{ borderRadius:"12px 0 0 12px", overflow:"hidden" }}><Page wk={leftWk} side="left" d={d} readOnly={!!flip} t={t} /></div>
                            <div style={{ borderRadius:"0 12px 12px 0", overflow:"hidden" }}><Page wk={rightWk} side="right" d={d} readOnly={!!flip} t={t} /></div>
                            {/* spine */}
                            <div aria-hidden="true" style={{ position:"absolute", top:0, bottom:0, left:"50%", width:2, marginLeft:-1, background:"rgba(70,20,40,0.12)", zIndex:4 }} />
                            {leaf}
                            {/* cover leaf for opening / closing */}
                            {ph !== "open" && (
                                <div aria-hidden="true" onClick={() => phase === "cover" && setPhase("opening")} className={phase === "opening" ? "wb-cover-open" : phase === "closing" ? "wb-cover-close" : ""}
                                     style={{ position:"absolute", top:-12, bottom:-12, right:-12, width:"calc(50% + 12px)", transformOrigin:"left center", transformStyle:"preserve-3d", zIndex:6, cursor: phase === "cover" ? "pointer" : "default" }}>
                                    {/* the cover page */}
                                    <div style={{ position:"absolute", inset:0, borderRadius:"6px 22px 22px 6px", background:`radial-gradient(120% 90% at 30% 20%, color-mix(in srgb, ${cover} 80%, #fff) 0%, ${cover} 55%, color-mix(in srgb, ${cover} 80%, #000) 100%)`, backfaceVisibility:"hidden", WebkitBackfaceVisibility:"hidden", boxShadow:"inset 10px 0 18px -8px rgba(0,0,0,0.45), 0 30px 60px -30px rgba(40,5,20,0.8)" }}>
                                        <div style={{ position:"absolute", inset:22, border:"1.5px solid rgba(224,192,122,0.55)", borderRadius:14, display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center", gap:14, textAlign:"center", padding:20 }}>
                                            <span style={{ fontSize:12, letterSpacing:"0.32em", textTransform:"uppercase", color:"rgba(224,192,122,0.9)", fontWeight:600 }}>{localDate(days[0]).getFullYear()}</span>
                                            <span style={{ fontFamily:SERIF, fontStyle:"italic", fontSize:"clamp(40px,4.4vw,60px)", lineHeight:1, color:"rgba(255,238,226,0.95)" }}>{L("Ma semaine", "My week")}</span>
                                            <span aria-hidden="true" style={{ color:"rgba(224,192,122,0.85)", fontSize:16, letterSpacing:"0.5em" }}>✦ ✦ ✦</span>
                                            <span style={{ fontFamily:SERIF, fontSize:18, color:"rgba(255,232,220,0.8)" }}>{range}</span>
                                        </div>
                                        <div aria-hidden="true" style={{ position:"absolute", top:0, bottom:0, left:0, width:14, background:"linear-gradient(90deg, rgba(0,0,0,0.35), rgba(0,0,0,0))", borderRadius:"6px 0 0 6px" }} />
                                    </div>
                                    {/* inside of the cover = the left page, so it lands exactly on it */}
                                    <div style={{ position:"absolute", inset:12, left:0, transform:"rotateY(180deg)", backfaceVisibility:"hidden", WebkitBackfaceVisibility:"hidden", borderRadius:"12px 0 0 12px", overflow:"hidden" }}>
                                        <Page wk={shown} side="left" d={d} readOnly t={t} />
                                    </div>
                                </div>
                            )}
                        </div>}
                    {/* ribbon */}
                    {!narrow && <div aria-hidden="true" className={`wb-late-${ph}`} style={{ position:"absolute", top:-6, left:"calc(50% - 11px)", width:22, height:86, zIndex:7, background:"linear-gradient(90deg,#b8924a,#e0c07a 50%,#b8924a)", clipPath:"polygon(0 0,100% 0,100% 100%,50% 82%,0 100%)", filter:"drop-shadow(0 3px 3px rgba(0,0,0,0.25))" }} />}
                </div>
            </div>
            <p style={{ fontSize:12, color:t.textDim, textAlign:"center", marginTop:10 }}>{narrow ? L("Glisse pour changer de semaine", "Swipe to change week") : L("← → pour tourner les pages · clique sur un jour pour l'ouvrir", "← → to turn the pages · click a day to open it")}</p>
        </div>
    );
}
