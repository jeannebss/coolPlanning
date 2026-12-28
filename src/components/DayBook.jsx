import { useEffect, useRef, useState } from "react";
import { addDaysKey, eventsOn } from "../lib/agenda.js";
import { catCol, defaultCatId } from "../lib/categories.js";
import { L, _LANG } from "../lib/i18n.js";
import { COVER_MS, FLIP_MS, INK, LINE, OPEN_MS, PAGE_H, PAPER, SERIF, SUB, inp, miniBtn, reduced, tint } from "../lib/notebook.js";
import { FONT_BODY } from "../lib/theme.js";
import { getTodayKey, getWeekDays, getWeekKey, localDate, uid } from "../lib/utils.js";

// ── One day as an open notebook ───────────────────────────────────────────────
// Left page: the date, the week strip and the day hour by hour.
// Right page: three priorities, the intention of the day, the checklist, notes.
// Everything reads the existing data (tasks, events, courses, habits, journal);
// only the priorities and the intention are new (data.dayPriorities, data.intentions).

const loc = () => (_LANG === "fr" ? "fr-FR" : "en-US");
const cap = x => x.charAt(0).toUpperCase() + x.slice(1);   // "Dimanche 27 décembre"
const HOUR_H = 46;
const GOLD = "#c9a050";
const NOW_RED = "#d6455f";
const toMin = tm => { const [h, m] = (tm || "0:0").split(":").map(Number); return h * 60 + (m || 0); };
const fmtMin = m => `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
const lined = { backgroundImage:`repeating-linear-gradient(transparent 0 27px, ${LINE} 27px 28px)`, lineHeight:"28px" };

// Side-by-side lanes for events that overlap
function layout(items) {
    const sorted = [...items].sort((a, b) => a.start - b.start || b.end - a.end);
    const out = []; let cluster = [], lanes = [], clusterEnd = -1;
    const flush = () => { cluster.forEach(c => { c.lanes = lanes.length; }); out.push(...cluster); cluster = []; lanes = []; };
    for (const it of sorted) {
        if (it.start >= clusterEnd && cluster.length) flush();
        let lane = lanes.findIndex(end => end <= it.start);
        if (lane < 0) { lane = lanes.length; lanes.push(it.end); } else lanes[lane] = it.end;
        cluster.push({ ...it, lane });
        clusterEnd = Math.max(clusterEnd, it.end);
    }
    if (cluster.length) flush();
    return out;
}

// ── Left page ─────────────────────────────────────────────────────────────────

function LeftPage({ dk, d, readOnly, onSelectDay, t }) {
    const [now, setNow] = useState(() => new Date());
    const [form, setForm] = useState(null);   // { title, time, end }
    const [sel, setSel] = useState(null);
    const scroller = useRef(null);
    const date = localDate(dk);
    const isToday = dk === getTodayKey();
    const deep = `rgb(${t.accDeep})`;
    useEffect(() => { const id = setInterval(() => setNow(new Date()), 30000); return () => clearInterval(id); }, []);

    const goals = d.getGoals(dk);
    const evs = eventsOn(d.events, dk);
    const timed = [
        ...evs.filter(e => e.time).map(e => ({ kind:"event", key:e.id, e, title:e.title, start:toMin(e.time), end:e.endTime ? toMin(e.endTime) : toMin(e.time) + 60, hasEnd:!!e.endTime, color:catCol(e.cat, { isDark:false }) })),
        ...d.getSessions(dk).map(s => ({ kind:"course", key:`${s.courseId}-${s.slotId}`, title:`${s.courseEmoji || ""} ${s.courseName}`.trim(), start:toMin(s.startTime), end:toMin(s.endTime || s.startTime) || toMin(s.startTime) + 60, hasEnd:!!s.endTime, color:s.courseColor || "#8a6a9a" })),
        ...goals.filter(g => g.startTime).map(g => ({ kind:"task", key:g.id, g, title:g.text, start:toMin(g.startTime), end:toMin(g.startTime) + (g.duration || 45), hasEnd:!!g.duration, color:catCol(g.cat, { isDark:false }) })),
    ].map(it => ({ ...it, end: Math.max(it.end, it.start + 20) }));
    const allDay = evs.filter(e => !e.time);
    const nowMin = now.getHours() * 60 + now.getMinutes();
    const first = Math.min(7, ...timed.map(it => Math.floor(it.start / 60)), isToday ? now.getHours() : 24);
    const last = Math.max(23, ...timed.map(it => Math.ceil(it.end / 60)));
    const hours = Array.from({ length:last - first }, (_, i) => first + i);
    const placed = layout(timed);
    const done = goals.filter(g => g.done).length;
    const days = getWeekDays(getWeekKey(date));

    // open on the current hour (or the first event)
    useEffect(() => {
        const el = scroller.current; if (!el) return;
        const target = isToday ? nowMin : timed.length ? Math.min(...timed.map(x => x.start)) : 8 * 60;
        el.scrollTop = Math.max(0, (target - first * 60) / 60 * HOUR_H - 80);
    }, [dk]); // eslint-disable-line react-hooks/exhaustive-deps

    const add = e => {
        e.preventDefault();
        if (!form.title.trim()) return;
        d.onAddEvent({ title:form.title.trim(), date:dk, time:form.time, ...(form.time && form.end > form.time ? { endTime:form.end } : {}), cat:defaultCatId(), repeat:null });
        setForm(null);
    };
    const span = it => `${fmtMin(it.start)}${it.hasEnd ? ` – ${fmtMin(it.end)}` : ""}`;

    return (
        <div style={{ display:"flex", flexDirection:"column", height:"100%", minHeight:0, padding:"22px 22px 0" }}>
            {/* date */}
            <div style={{ display:"flex", alignItems:"flex-end", gap:14 }}>
                <span style={{ fontFamily:SERIF, fontSize:68, lineHeight:0.85, color:deep, letterSpacing:"-0.03em" }}>{date.getDate()}</span>
                <div style={{ paddingBottom:2 }}>
                    <div style={{ fontFamily:SERIF, fontStyle:"italic", fontSize:32, lineHeight:1, color:INK, textTransform:"capitalize" }}>{date.toLocaleDateString(loc(), { weekday:"long" })}</div>
                    <div style={{ fontSize:13, color:SUB, marginTop:6, textTransform:"capitalize" }}>{date.toLocaleDateString(loc(), { month:"long", year:"numeric" })}</div>
                </div>
                <span title={L("Tâches faites", "Tasks done")} style={{ marginLeft:"auto", minWidth:40, height:40, padding:"0 6px", boxSizing:"border-box", borderRadius:99, border:`1.5px solid ${tint("#7c3a52", 0.3)}`, display:"grid", placeItems:"center", fontSize:13, color:INK, fontVariantNumeric:"tabular-nums" }}>{done}/{goals.length}</span>
            </div>
            {/* week strip */}
            <div style={{ display:"grid", gridTemplateColumns:"repeat(7,1fr)", gap:4, margin:"18px 0 14px" }}>
                {days.map(x => {
                    const on = x === dk, td = x === getTodayKey(), dd = localDate(x);
                    return (
                        <button key={x} type="button" disabled={readOnly} onClick={() => onSelectDay(x)} aria-pressed={on}
                                style={{ padding:"6px 0 7px", borderRadius:10, border:"none", cursor:"pointer", display:"grid", gap:2, justifyItems:"center", background: on ? deep : "transparent", color: on ? "#fff" : INK }}>
                            <span style={{ fontSize:11, opacity:0.75, textTransform:"capitalize" }}>{dd.toLocaleDateString(loc(), { weekday:"short" }).replace(".", "")}</span>
                            <span style={{ fontSize:16, fontWeight:600, borderBottom: td && !on ? `2px solid ${GOLD}` : "2px solid transparent", lineHeight:1.2 }}>{dd.getDate()}</span>
                        </button>
                    );
                })}
            </div>
            {/* hour by hour */}
            <div style={{ display:"flex", alignItems:"center", gap:8, paddingBottom:8, borderBottom:`1px solid ${LINE}` }}>
                <span style={{ fontFamily:SERIF, fontSize:18, color:INK }}>{L("Heure par heure", "Hour by hour")}</span>
                {!readOnly && <button type="button" onClick={() => setForm(f => f ? null : { title:"", time:"", end:"" })} style={{ ...miniBtn(false), marginLeft:"auto" }}>＋ {L("Ajouter", "Add")}</button>}
            </div>
            {form && !readOnly && (
                <form onSubmit={add} onKeyDown={e => { if (e.key === "Escape") setForm(null); }} className="fu" style={{ display:"flex", gap:6, flexWrap:"wrap", alignItems:"center", padding:"10px 0", borderBottom:`1px solid ${LINE}` }}>
                    <input autoFocus value={form.title} onChange={e => setForm({ ...form, title:e.target.value })} placeholder={L("Événement", "Event")} aria-label={L("Événement", "Event")} style={inp({ flex:"2 1 150px" })} />
                    <input type="time" value={form.time} onChange={e => setForm({ ...form, time:e.target.value, end: form.end && form.end <= e.target.value ? "" : form.end })} aria-label={L("Début", "Start")} style={inp({ flex:"0 0 96px", padding:"8px 6px" })} />
                    <span style={{ color:SUB }}>–</span>
                    <input type="time" value={form.end} min={form.time || undefined} disabled={!form.time} onChange={e => setForm({ ...form, end:e.target.value })} aria-label={L("Fin", "End")} style={inp({ flex:"0 0 96px", padding:"8px 6px", opacity: form.time ? 1 : 0.5 })} />
                    <button type="submit" disabled={!form.title.trim()} style={{ padding:"8px 14px", borderRadius:12, border:"none", background:deep, color:"#fff", fontWeight:600, cursor:"pointer", opacity: form.title.trim() ? 1 : 0.5 }}>{L("Ajouter", "Add")}</button>
                </form>
            )}
            {allDay.length > 0 && (
                <div style={{ display:"flex", gap:6, flexWrap:"wrap", padding:"8px 0", borderBottom:`1px solid ${LINE}` }}>
                    <span style={{ fontSize:11, color:SUB, alignSelf:"center", width:42 }}>{L("Journée", "All day")}</span>
                    {allDay.map(e => <span key={e.id} style={{ padding:"3px 10px", borderRadius:99, fontSize:12, color:INK, background:tint(catCol(e.cat, { isDark:false }), 0.16) }}>{e.title}</span>)}
                </div>
            )}
            <div ref={scroller} className="wb-scroll" style={{ flex:1, minHeight:0, overflowY:"auto", position:"relative", marginRight:-10, paddingRight:10 }}>
                <div style={{ position:"relative", height:hours.length * HOUR_H }}>
                    {hours.map((h, i) => (
                        <div key={h} onClick={() => !readOnly && setForm({ title:"", time:fmtMin(h * 60), end:fmtMin(Math.min(23 * 60 + 59, h * 60 + 60)) })}
                             style={{ position:"absolute", left:0, right:0, top:i * HOUR_H, height:HOUR_H, borderTop:`1px solid ${LINE}`, cursor: readOnly ? "default" : "copy" }}>
                            <span style={{ position:"absolute", left:0, top:3, fontSize:11, color:SUB, fontVariantNumeric:"tabular-nums" }}>{_LANG === "fr" ? `${h} h` : new Date(2000, 0, 1, h).toLocaleTimeString("en-US", { hour:"numeric" })}</span>
                        </div>
                    ))}
                    {placed.map(it => {
                        const top = (it.start - first * 60) / 60 * HOUR_H, h = Math.max(24, (it.end - it.start) / 60 * HOUR_H - 3);
                        const w = `calc((100% - 50px) / ${it.lanes})`;
                        const isTask = it.kind === "task", open = sel === it.key;
                        return (
                            <div key={it.key} style={{ position:"absolute", top:top + 2, height:h, left:`calc(50px + ${w} * ${it.lane})`, width:`calc(${w} - 4px)`, zIndex: open ? 3 : 1 }}>
                                <button type="button" disabled={readOnly || it.kind === "course"} onClick={() => isTask ? d.onCheck(dk, it.g) : setSel(open ? null : it.key)}
                                        style={{ width:"100%", height:"100%", textAlign:"left", overflow:"hidden", padding:"4px 8px", borderRadius:10, border:"none", borderLeft:`3px solid ${it.color}`,
                                            background:tint(it.color, open ? 0.3 : 0.16), color:INK, font:`13px ${FONT_BODY}`, cursor: it.kind === "course" ? "default" : "pointer", display:"flex", flexDirection: h < 40 ? "row" : "column", gap: h < 40 ? 6 : 1, alignItems: h < 40 ? "center" : "stretch" }}>
                                    <span style={{ fontSize:11, color:SUB, flexShrink:0, fontVariantNumeric:"tabular-nums" }}>{span(it)}</span>
                                    <span style={{ fontWeight:500, textDecoration: isTask && it.g.done ? "line-through" : "none", overflow:"hidden", textOverflow:"ellipsis", whiteSpace: h < 40 ? "nowrap" : "normal" }}>{isTask ? (it.g.done ? "✓ " : "○ ") : ""}{it.title}</span>
                                </button>
                                {open && it.kind === "event" && !readOnly && (
                                    <div className="fu" style={{ position:"absolute", top:"100%", left:0, marginTop:4, width:"max(220px, 100%)", padding:"10px 12px", borderRadius:12, background:"#fff", border:"1px solid rgba(80,30,50,0.12)", boxShadow:"0 14px 30px -14px rgba(60,20,35,0.5)", display:"grid", gap:8, zIndex:4 }}>
                                        <div style={{ fontSize:13, color:INK, fontWeight:600 }}>{it.title}</div>
                                        <div style={{ fontSize:12, color:SUB }}>{span(it)}{it.e.repeat?.length ? ` · ${L("chaque semaine", "every week")}` : ""}</div>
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
                        );
                    })}
                    {isToday && nowMin >= first * 60 && nowMin <= last * 60 && (
                        <div aria-label={L("Maintenant", "Now")} style={{ position:"absolute", left:0, right:0, top:(nowMin - first * 60) / 60 * HOUR_H, height:0, zIndex:2, pointerEvents:"none" }}>
                            <div style={{ position:"absolute", left:44, right:0, top:-1, height:2, background:NOW_RED, borderRadius:2 }} />
                            <span className="db-now" style={{ position:"absolute", left:0, top:-10, padding:"2px 6px", borderRadius:99, background:NOW_RED, color:"#fff", fontSize:10, fontWeight:700, fontVariantNumeric:"tabular-nums" }}>{fmtMin(nowMin)}</span>
                        </div>
                    )}
                </div>
                {!timed.length && !readOnly && <p style={{ position:"absolute", top:HOUR_H * 1.2, left:60, right:10, margin:0, fontSize:12, color:SUB, fontStyle:"italic", pointerEvents:"none" }}>{L("Clique sur une heure pour y poser quelque chose.", "Click an hour to put something there.")}</p>}
            </div>
        </div>
    );
}

// ── Right page ────────────────────────────────────────────────────────────────

const RIGHT_TITLE = { fontFamily:SERIF, fontSize:19, color:INK, margin:"0 0 6px" };

function RightPage({ dk, d, readOnly, t }) {
    const [task, setTask] = useState("");
    const deep = `rgb(${t.accDeep})`;
    const pri = d.getPriorities(dk);
    const slots = [0, 1, 2].map(i => pri[i] || { id:`p${i}`, text:"", done:false });
    const goals = d.getGoals(dk);
    const habits = d.getHabits(dk), hDone = d.getHabitsDone(dk);
    const setSlot = (i, patch) => d.onPriorities(dk, slots.map((x, j) => j === i ? { ...x, id: x.id.startsWith("p") && x.id.length < 3 ? uid() : x.id, ...patch } : x));
    const ph = [L("Le plus important", "Most important"), L("Ensuite", "Second"), L("Si j'ai le temps", "Third")];
    const box = on => ({ width:20, height:20, flexShrink:0, borderRadius:"50%", padding:0, cursor: readOnly ? "default" : "pointer", border: on ? "none" : `1.6px solid ${tint("#7c3a52", 0.5)}`, background: on ? deep : "transparent", color:"#fff", fontSize:10, fontWeight:900, display:"grid", placeItems:"center" });

    return (
        <div className="wb-scroll" style={{ height:"100%", overflowY:"auto", padding:"22px 24px 18px", boxSizing:"border-box", display:"grid", gap:20, alignContent:"start" }}>
            <section>
                <h3 style={RIGHT_TITLE}>{L("Trois priorités", "Top three priorities")}</h3>
                {slots.map((p, i) => (
                    <div key={p.id + i} style={{ display:"flex", alignItems:"center", gap:10, padding:"6px 0", borderBottom:`1px solid ${LINE}` }}>
                        <span style={{ fontFamily:SERIF, fontStyle:"italic", fontSize:20, width:14, color:deep }}>{i + 1}</span>
                        <button type="button" disabled={readOnly || !p.text} onClick={() => setSlot(i, { done:!p.done })} aria-label={p.text || ph[i]} style={{ ...box(p.done), opacity: p.text ? 1 : 0.45 }}>{p.done ? "✓" : ""}</button>
                        <input key={`${dk}-${i}-${p.text}`} defaultValue={p.text} readOnly={readOnly} placeholder={ph[i]} aria-label={ph[i]}
                               onBlur={e => e.target.value.trim() !== p.text && setSlot(i, { text:e.target.value.trim(), done: e.target.value.trim() ? p.done : false })}
                               onKeyDown={e => { if (e.key === "Enter") e.currentTarget.blur(); }}
                               style={{ flex:1, minWidth:0, border:"none", background:"transparent", outline:"none", font:`15px ${FONT_BODY}`, color: p.done ? SUB : INK, textDecoration: p.done ? "line-through" : "none", padding:"4px 0" }} />
                    </div>
                ))}
            </section>

            <section>
                <h3 style={RIGHT_TITLE}>{L("Intention du jour", "Daily intention")}</h3>
                <textarea key={`int-${dk}`} defaultValue={d.getIntention(dk)} readOnly={readOnly} rows={2} aria-label={L("Intention du jour", "Daily intention")}
                          placeholder={L("Comment veux-tu te sentir aujourd'hui ?", "How do you want this day to feel?")}
                          onBlur={e => e.target.value !== d.getIntention(dk) && d.onIntention(dk, e.target.value)}
                          style={{ width:"100%", boxSizing:"border-box", border:"none", outline:"none", resize:"none", background:"transparent", ...lined, font:`italic 16px ${SERIF}`, color:INK, padding:0 }} />
            </section>

            <section>
                <h3 style={{ ...RIGHT_TITLE, display:"flex", alignItems:"baseline" }}>{L("Checklist du jour", "Daily checklist")}<span style={{ marginLeft:"auto", font:`12px ${FONT_BODY}`, color:SUB }}>{goals.filter(g => g.done).length}/{goals.length}</span></h3>
                {goals.map(g => (
                    <div key={g.id} style={{ display:"flex", alignItems:"center", borderBottom:`1px solid ${LINE}` }}>
                    <button type="button" disabled={readOnly} onClick={() => d.onCheck(dk, g)}
                            style={{ display:"flex", alignItems:"center", gap:10, flex:1, minWidth:0, textAlign:"left", padding:"6px 0", border:"none", background:"none", cursor:"pointer", font:`14px ${FONT_BODY}`, color:INK }}>
                        <span style={box(g.done)}>{g.done ? "✓" : ""}</span>
                        <span style={{ flex:1, minWidth:0, textDecoration: g.done ? "line-through" : "none", color: g.done ? SUB : INK, overflowWrap:"anywhere" }}>{g.text}</span>
                        {g.startTime && <span style={{ fontSize:11, color:SUB }}>{g.startTime}</span>}
                        <span style={{ width:7, height:7, borderRadius:"50%", flexShrink:0, background:catCol(g.cat, { isDark:false }) }} />
                    </button>
                    {!g.done && !readOnly && dk === getTodayKey() && (g.doing
                        ? <span style={{ fontSize:11, color:deep, padding:"0 4px 0 10px", whiteSpace:"nowrap" }}>● {L("en cours", "in progress")}</span>
                        : <button type="button" onClick={() => d.onStart(dk, g)} title={L("Lancer avec le minuteur", "Start with the timer")} aria-label={L(`Lancer : ${g.text}`, `Start: ${g.text}`)}
                                  style={{ border:"none", background:"none", color:deep, cursor:"pointer", fontSize:11, padding:"8px 4px 8px 12px" }}>▶</button>)}
                    </div>
                ))}
                {!readOnly && (
                    <form onSubmit={e => { e.preventDefault(); if (!task.trim()) return; d.onAddGoal(dk, task.trim()); setTask(""); }} style={{ marginTop:8 }}>
                        <input value={task} onChange={e => setTask(e.target.value)} placeholder={L("＋ Une tâche", "＋ A task")} aria-label={L("Ajouter une tâche", "Add a task")} style={inp()} />
                    </form>
                )}
                {habits.length > 0 && (
                    <div style={{ display:"flex", gap:6, flexWrap:"wrap", marginTop:12 }}>
                        {habits.map(h => {
                            const on = hDone.includes(h.id);
                            return (
                                <button key={h.id} type="button" disabled={readOnly} onClick={() => d.onToggleHabit(dk, h.id)} aria-pressed={on}
                                        style={{ display:"inline-flex", alignItems:"center", gap:5, padding:"5px 11px", borderRadius:99, cursor:"pointer", font:`12px ${FONT_BODY}`,
                                            border:`1px solid ${on ? "transparent" : "rgba(80,30,50,0.16)"}`, background: on ? tint("#b5577c", 0.18) : "#fff", color:INK }}>
                                    <span aria-hidden="true">{h.icon}</span>{h.text}{on && <span style={{ color:deep, fontWeight:800 }}>✓</span>}
                                </button>
                            );
                        })}
                    </div>
                )}
            </section>

            <section>
                <h3 style={RIGHT_TITLE}>{L("Notes", "Notes")}</h3>
                <textarea key={`j-${dk}`} defaultValue={d.getJournal(dk)} readOnly={readOnly} rows={5} aria-label={L("Notes du jour", "Notes of the day")}
                          placeholder={L("Une pensée, un moment, ce que j'ai appris…", "A thought, a moment, something I learned…")}
                          onBlur={e => e.target.value !== d.getJournal(dk) && d.onJournal(dk, e.target.value)}
                          style={{ width:"100%", boxSizing:"border-box", border:"none", outline:"none", resize:"vertical", background:"transparent", ...lined, font:`15px ${FONT_BODY}`, color:INK, padding:0 }} />
            </section>
        </div>
    );
}

function Page({ dk, side, d, readOnly, onSelectDay, t }) {
    return (
        <div style={{ height:PAGE_H, background:PAPER, boxShadow: side === "left" ? "inset -46px 0 50px -44px rgba(70,20,40,0.35)" : "inset 46px 0 50px -44px rgba(70,20,40,0.35)" }}>
            {side === "left" ? <LeftPage key={dk} dk={dk} d={d} readOnly={readOnly} onSelectDay={onSelectDay} t={t} /> : <RightPage key={dk} dk={dk} d={d} readOnly={readOnly} t={t} />}
        </div>
    );
}

// ── The notebook ──────────────────────────────────────────────────────────────

export function DayBook({ selectedDay, onSelectDay, d, t }) {
    const dk = selectedDay;
    const [shown, setShown] = useState(dk);
    const [flip, setFlip] = useState(null);
    const [phase, setPhase] = useState(reduced() ? "open" : "cover");
    const [narrow, setNarrow] = useState(() => typeof innerWidth !== "undefined" && innerWidth < 900);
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

    if (dk !== shown) {
        setShown(dk);
        setFlip(reduced() || narrow ? null : { dir: dk > shown ? 1 : -1, from:shown, to:dk });
    }
    useEffect(() => { if (!flip) return; const id = setTimeout(() => setFlip(null), FLIP_MS); return () => clearTimeout(id); }, [flip]);

    const go = n => onSelectDay(addDaysKey(dk, n));
    useEffect(() => {
        const k = e => {
            if (e.target.closest?.("input,textarea,select,[contenteditable=true]")) return;
            if (e.key === "ArrowRight") go(1); else if (e.key === "ArrowLeft") go(-1);
        };
        addEventListener("keydown", k); return () => removeEventListener("keydown", k);
    });

    const date = localDate(shown);
    const title = cap(date.toLocaleDateString(loc(), { weekday:"long", day:"numeric", month:"long", year:"numeric" }));
    const curMonth = localDate(dk).getMonth(), curYear = localDate(dk).getFullYear();
    const months = Array.from({ length:12 }, (_, m) => new Date(curYear, m, 1).toLocaleDateString(loc(), { month:"short" }).replace(".", ""));
    const tabTints = ["#f3d9e1", "#ead7e6", "#f0dcd3", "#e7dfcf"];
    const iconBtn = { width:40, height:40, borderRadius:12, border:`1px solid ${t.inpBdr}`, background:t.card, color:t.text, cursor:"pointer", fontSize:16 };

    const leaf = flip && (() => {
        const next = flip.dir > 0;
        return (
            <div key={`${flip.from}-${flip.to}`} aria-hidden="true" className={next ? "wb-flip-next" : "wb-flip-prev"}
                 style={{ position:"absolute", top:0, bottom:0, width:"50%", [next ? "right" : "left"]:0, transformOrigin: next ? "left center" : "right center", transformStyle:"preserve-3d", zIndex:5, pointerEvents:"none" }}>
                <div style={{ position:"absolute", inset:0, backfaceVisibility:"hidden", WebkitBackfaceVisibility:"hidden" }}>
                    <Page dk={flip.from} side={next ? "right" : "left"} d={d} readOnly t={t} onSelectDay={onSelectDay} />
                    <div className="wb-shade" style={{ position:"absolute", inset:0 }} />
                </div>
                <div style={{ position:"absolute", inset:0, backfaceVisibility:"hidden", WebkitBackfaceVisibility:"hidden", transform:"rotateY(180deg)" }}>
                    <Page dk={flip.to} side={next ? "left" : "right"} d={d} readOnly t={t} onSelectDay={onSelectDay} />
                </div>
            </div>
        );
    })();
    const leftDk = flip ? (flip.dir > 0 ? flip.from : flip.to) : shown;
    const rightDk = flip ? (flip.dir > 0 ? flip.to : flip.from) : shown;

    return (
        <div className="fi" style={{ fontFamily:FONT_BODY }}>
            <div style={{ display:"flex", alignItems:"center", gap:10, flexWrap:"wrap", marginBottom:16 }}>
                <button type="button" onClick={() => go(-1)} aria-label={L("Jour précédent", "Previous day")} style={iconBtn}>‹</button>
                <h2 style={{ margin:0, fontFamily:SERIF, fontWeight:500, fontSize:24, color:t.text, minWidth:300, textAlign:"center" }}>{title}</h2>
                <button type="button" onClick={() => go(1)} aria-label={L("Jour suivant", "Next day")} style={iconBtn}>›</button>
                <input type="date" value={dk} onChange={e => e.target.value && onSelectDay(e.target.value)} aria-label={L("Aller à une date", "Go to a date")}
                       style={{ height:40, padding:"0 12px", borderRadius:12, border:`1px solid ${t.inpBdr}`, background:t.card, color:t.text, colorScheme: t.isDark ? "dark" : "light" }} />
                {dk !== getTodayKey() && <button type="button" onClick={() => onSelectDay(getTodayKey())} style={{ ...iconBtn, width:"auto", padding:"0 14px", fontSize:13 }}>{L("Revenir à aujourd'hui", "Back to today")}</button>}
            </div>

            {!narrow && (
                <div className={`wb-late-${ph}`} style={{ display:"flex", gap:6, padding:"0 48px", position:"relative", zIndex:0 }}>
                    {months.map((m, i) => {
                        const on = i === curMonth;
                        return (
                            <button key={i} type="button" onClick={() => onSelectDay(i === new Date().getMonth() && curYear === new Date().getFullYear() ? getTodayKey() : `${curYear}-${String(i + 1).padStart(2, "0")}-01`)}
                                    style={{ flex:1, padding:"9px 0 16px", marginBottom:-8, borderRadius:"12px 12px 0 0", border:"none", cursor:"pointer", textTransform:"capitalize",
                                        background: on ? cover : tabTints[i % 4], color: on ? "#fff" : "#5a3a46", fontWeight:600, fontSize:13, transform: on ? "translateY(-4px)" : "none", transition:"transform .2s" }}>{m}</button>
                        );
                    })}
                </div>
            )}

            <div onTouchStart={e => { touch.current = e.touches[0].clientX; }}
                 onTouchEnd={e => { const dx = e.changedTouches[0].clientX - (touch.current ?? 0); if (Math.abs(dx) > 60) go(dx < 0 ? 1 : -1); }}
                 style={{ position:"relative", minWidth:0, padding:12, borderRadius:22, perspective:6000, overflow:"clip", overflowClipMargin:"4px" }}>
                <div aria-hidden="true" className={`wb-frame-${ph}`} style={{ position:"absolute", inset:0, borderRadius:22, background:cover, boxShadow:`0 30px 60px -30px rgba(40,5,20,0.7), inset 0 1px 0 rgba(255,255,255,0.12)` }} />
                {narrow
                    ? <div key={shown} className="fi" style={{ position:"relative", borderRadius:12, overflow:"hidden", background:PAPER }}>
                        <div style={{ height:PAGE_H }}><LeftPage dk={shown} d={d} onSelectDay={onSelectDay} t={t} /></div>
                        <RightPage dk={shown} d={d} t={t} />
                    </div>
                    : <div className={`wb-spread-${ph}`} style={{ position:"relative", display:"grid", gridTemplateColumns:"repeat(2,minmax(0,1fr))", borderRadius:12, overflow:"visible", transformStyle:"preserve-3d" }}>
                        <div className={`wb-left-${ph}`} style={{ borderRadius:"12px 0 0 12px", overflow:"hidden" }}><Page dk={leftDk} side="left" d={d} readOnly={!!flip} onSelectDay={onSelectDay} t={t} /></div>
                        <div style={{ borderRadius:"0 12px 12px 0", overflow:"hidden" }}><Page dk={rightDk} side="right" d={d} readOnly={!!flip} onSelectDay={onSelectDay} t={t} /></div>
                        <div aria-hidden="true" style={{ position:"absolute", top:0, bottom:0, left:"50%", width:2, marginLeft:-1, background:"rgba(70,20,40,0.12)", zIndex:4 }} />
                        {leaf}
                        {ph !== "open" && (
                            <div aria-hidden="true" onClick={() => phase === "cover" && setPhase("opening")} className={phase === "opening" ? "wb-cover-open" : ""}
                                 style={{ position:"absolute", top:-12, bottom:-12, right:-12, width:"calc(50% + 12px)", transformOrigin:"left center", transformStyle:"preserve-3d", zIndex:6, cursor: phase === "cover" ? "pointer" : "default" }}>
                                <div style={{ position:"absolute", inset:0, borderRadius:"6px 22px 22px 6px", background:`radial-gradient(120% 90% at 30% 20%, color-mix(in srgb, ${cover} 80%, #fff) 0%, ${cover} 55%, color-mix(in srgb, ${cover} 80%, #000) 100%)`, backfaceVisibility:"hidden", WebkitBackfaceVisibility:"hidden", boxShadow:"inset 10px 0 18px -8px rgba(0,0,0,0.45), 0 30px 60px -30px rgba(40,5,20,0.8)" }}>
                                    <div style={{ position:"absolute", inset:22, border:"1.5px solid rgba(224,192,122,0.55)", borderRadius:14, display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center", gap:14, textAlign:"center", padding:20 }}>
                                        <span style={{ fontSize:12, letterSpacing:"0.32em", textTransform:"uppercase", color:"rgba(224,192,122,0.9)", fontWeight:600 }}>{date.getFullYear()}</span>
                                        <span style={{ fontFamily:SERIF, fontStyle:"italic", fontSize:"clamp(40px,4.4vw,60px)", lineHeight:1, color:"rgba(255,238,226,0.95)" }}>{L("Ma journée", "My day")}</span>
                                        <span aria-hidden="true" style={{ color:"rgba(224,192,122,0.85)", fontSize:16, letterSpacing:"0.5em" }}>✦ ✦ ✦</span>
                                        <span style={{ fontFamily:SERIF, fontSize:18, color:"rgba(255,232,220,0.8)" }}>{cap(date.toLocaleDateString(loc(), { weekday:"long", day:"numeric", month:"long" }))}</span>
                                    </div>
                                    <div aria-hidden="true" style={{ position:"absolute", top:0, bottom:0, left:0, width:14, background:"linear-gradient(90deg, rgba(0,0,0,0.35), rgba(0,0,0,0))", borderRadius:"6px 0 0 6px" }} />
                                </div>
                                <div style={{ position:"absolute", inset:12, left:0, transform:"rotateY(180deg)", backfaceVisibility:"hidden", WebkitBackfaceVisibility:"hidden", borderRadius:"12px 0 0 12px", overflow:"hidden" }}>
                                    <Page dk={shown} side="left" d={d} readOnly onSelectDay={onSelectDay} t={t} />
                                </div>
                            </div>
                        )}
                    </div>}
                {!narrow && <div aria-hidden="true" className={`wb-late-${ph}`} style={{ position:"absolute", top:-6, left:"calc(50% - 11px)", width:22, height:86, zIndex:7, background:"linear-gradient(90deg,#b8924a,#e0c07a 50%,#b8924a)", clipPath:"polygon(0 0,100% 0,100% 100%,50% 82%,0 100%)", filter:"drop-shadow(0 3px 3px rgba(0,0,0,0.25))" }} />}
            </div>
            <p style={{ fontSize:12, color:t.textDim, textAlign:"center", marginTop:10 }}>{L("← → pour tourner les pages · clique sur une heure pour y ajouter un événement", "← → to turn the pages · click an hour to add an event")}</p>
        </div>
    );
}
