import { useState } from "react";
import { CardTitle, DayHero, GlassCard, SleepCard, WaterCard } from "./DayExtras.jsx";
import { AliveCard, RemindersCard } from "./SoulCards.jsx";
import { CapCard } from "./GoalsView.jsx";
import { ReadingCard } from "./BooksView.jsx";
import { MemoryCard, SupplementsCard } from "./HomeCards.jsx";
import { eventsOn } from "../lib/agenda.js";
import { catCol } from "../lib/categories.js";
import { L } from "../lib/i18n.js";
import { memoryOf } from "../lib/journal.js";
import { FONT_EM } from "../lib/theme.js";

// ── HomeView: the main page — what matters today, at a glance ─────────────────
// Detailed planning (stats, filters, timeline, journal…) lives in the Week tab.

// Classes and appointments of the day, one line each (nothing shown on a free day)
function DayTimes({ events, sessions, onOpen, t }) {
    const rows = [
        ...sessions.map(x => ({ id:x.courseId + x.slotId, time:x.startTime, end:x.endTime, text:`${x.courseEmoji || ""} ${x.courseName}`.trim(), color:x.courseColor || "#60a5fa", done:x.done })),
        ...events.map(e => ({ id:e.id, time:e.time, end:e.endTime, text:e.title, color:catCol(e.cat, t) })),
    ].sort((a, b) => (a.time || "99").localeCompare(b.time || "99"));
    if (!rows.length) return null;
    return (
        <button type="button" onClick={onOpen} title={L("Ouvrir ma journée", "Open my day")} style={{ display:"grid", gap:6, width:"100%", marginBottom:8, padding:"10px 12px", border:"none", borderRadius:14, background:t.inp, color:t.text, fontSize:13, textAlign:"left", cursor:"pointer" }}>
            {rows.map(x => (
                <span key={x.id} style={{ display:"flex", alignItems:"center", gap:10, opacity: x.done ? 0.6 : 1 }}>
                    <span style={{ minWidth:84, color:t.textSub, fontVariantNumeric:"tabular-nums" }}>{x.time ? (x.end ? `${x.time}–${x.end}` : x.time) : L("journée", "all day")}</span>
                    <span aria-hidden="true" style={{ width:8, height:8, borderRadius:"50%", flexShrink:0, background:x.color }} />
                    <span style={{ minWidth:0, overflowWrap:"anywhere", textDecoration: x.done ? "line-through" : "none" }}>{x.text}</span>
                </span>
            ))}
        </button>
    );
}

function TodayCard({ events, sessions, onOpenDay, goals, soft, onToggleSoft, onCheck, onStart, onPostpone, onAdd, onAddMe, onMoveRest, onPlan, s, t, delay }) {
    const [text, setText] = useState("");
    const [asMe, setAsMe] = useState(false);
    const me = goals.filter(g => g.me);
    const rest = goals.filter(g => !g.me);
    const open = rest.filter(g => !g.done);
    const shownOpen = soft ? open.slice(0, 3) : open.slice(0, 7);
    const hidden = open.length - shownOpen.length;
    const done = goals.filter(g => g.done).length;
    const submit = e => { e.preventDefault(); if (!text.trim()) return; (asMe ? onAddMe : onAdd)(text.trim()); setText(""); setAsMe(false); };
    const row = (g, highlight) => (
        <li key={g.id} className="fu" style={{ display:"flex", alignItems:"center", gap:6, padding:"2px 4px 2px 0", borderRadius:14, background: highlight ? `linear-gradient(100deg,rgba(${t.accHi},0.16),rgba(${t.accMid},0.18))` : "transparent" }}>
            <button type="button" role="checkbox" aria-checked={!!g.done} aria-label={g.text} onClick={() => onCheck(g)}
                    style={{ width:40, height:40, flexShrink:0, display:"grid", placeItems:"center", border:"none", background:"none", cursor:"pointer", padding:0 }}>
                <span className={g.done ? "pop" : ""} style={{ width:20, height:20, borderRadius:"50%", display:"grid", placeItems:"center", border: g.done ? "none" : `2px solid ${t.checkboxBdr}`, background: g.done ? t.btn : "transparent", color:t.btnInk, fontSize:11, fontWeight:900, transition:"background .25s" }}>{g.done ? "✓" : ""}</span>
            </button>
            <span style={{ flex:1, minWidth:0, fontSize:14, color: g.done ? t.textDim : t.text, textDecoration: g.done ? "line-through" : "none", overflowWrap:"anywhere" }}>{g.text}</span>
            {highlight && <span style={{ fontSize:11, color:t.textSub }}>{L("pour moi", "for me")}</span>}
            {g.startTime && <span style={{ fontSize:11, color:t.textSub, fontVariantNumeric:"tabular-nums" }}>{g.startTime}</span>}
            <span title={g.cat} style={{ width:7, height:7, borderRadius:"50%", flexShrink:0, background:catCol(g.cat, t) }} />
            {!g.done && (g.doing
                ? <span style={{ fontSize:11, color:`rgb(${t.accMid})`, whiteSpace:"nowrap" }}>● {L("en cours", "in progress")}</span>
                : <button type="button" onClick={() => onStart(g.id)} title={L("Lancer avec le minuteur", "Start with the timer")} aria-label={L(`Lancer : ${g.text}`, `Start: ${g.text}`)}
                          style={{ width:30, height:34, border:"none", borderRadius:"50%", background:"none", color:t.textSub, cursor:"pointer", fontSize:11 }}>▶</button>)}
            {!g.done && <button type="button" onClick={() => onPostpone(g.id)} title={L("Reporter à demain", "Move to tomorrow")} aria-label={L("Reporter à demain", "Move to tomorrow")}
                                style={{ width:34, height:34, border:"none", borderRadius:"50%", background:"none", color:t.textSub, cursor:"pointer", fontSize:14 }}>→</button>}
        </li>
    );
    return (
        <GlassCard s={s} delay={delay} label={L("Aujourd'hui", "Today")} style={{ display:"flex", flexDirection:"column" }}>
            <CardTitle main={L("Aujourd'hui", "Today")} right={goals.length ? `${done}/${goals.length}` : ""} t={t} />
            <div style={{ display:"flex", gap:6, flexWrap:"wrap", marginTop:-4, marginBottom:8 }}>
                <button type="button" className="pill" aria-pressed={!!soft} onClick={onToggleSoft}
                        style={{ fontSize:11, padding:"5px 12px", borderRadius:999, border:`1px solid ${soft ? "transparent" : t.inpBdr}`, background: soft ? t.btn : "transparent", color: soft ? t.btnInk : t.textSub, cursor:"pointer", fontWeight:600 }}>
                    ☁ {L("Journée douce", "Gentle day")}
                </button>
                <button type="button" className="pill" onClick={onPlan}
                        style={{ fontSize:11, padding:"5px 12px", borderRadius:999, border:`1px solid ${t.inpBdr}`, background:"transparent", color:t.textSub, cursor:"pointer" }}>
                    {L("Planifier la semaine →", "Plan the week →")}
                </button>
            </div>
            {soft && hidden > 0 && (
                <div style={{ marginBottom:8, padding:"8px 12px", borderRadius:14, background:t.inp, fontSize:12, color:t.textSub, display:"flex", gap:8, alignItems:"center", flexWrap:"wrap" }}>
                    <span style={{ flex:"1 1 160px" }}>{L(`Juste ces trois-là. ${hidden} autre${hidden > 1 ? "s" : ""} peu${hidden > 1 ? "vent" : "t"} attendre.`, `Just these three. ${hidden} more can wait.`)}</span>
                    <button type="button" onClick={() => onMoveRest(open.slice(3).map(g => g.id))} style={{ padding:"5px 10px", borderRadius:999, border:`1px solid ${t.inpBdr}`, background:t.card, color:t.text, fontSize:11, cursor:"pointer" }}>{L("Reporter à demain", "Move to tomorrow")}</button>
                </div>
            )}
            <DayTimes events={events} sessions={sessions} onOpen={onOpenDay} t={t} />
            <ul style={{ listStyle:"none", margin:0, padding:0, display:"grid", gap:2 }}>
                {me.map(g => row(g, true))}
                {shownOpen.map(g => row(g, false))}
                {rest.filter(g => g.done).slice(0, 3).map(g => row(g, false))}
            </ul>
            {goals.length === 0 && <p style={{ margin:"4px 0 8px", fontSize:13, color:t.textSub }}>{L("Rien de prévu. Ajoute une tâche ou écris une phrase en haut.", "Nothing planned. Add a task or type a sentence above.")}</p>}
            {!soft && hidden > 0 && <button type="button" onClick={onPlan} style={{ alignSelf:"flex-start", margin:"4px 0 0 8px", border:"none", background:"none", color:t.textSub, fontSize:12, cursor:"pointer" }}>+{hidden} {L("autres dans Semaine", "more in Week")}</button>}
            <form onSubmit={submit} style={{ display:"flex", gap:6, marginTop:"auto", paddingTop:10 }}>
                <button type="button" onClick={() => setAsMe(v => !v)} aria-pressed={asMe} title={L("Un moment rien que pour moi", "Something just for me")}
                        style={{ width:40, flexShrink:0, borderRadius:12, border:`1px solid ${asMe ? "transparent" : t.inpBdr}`, background: asMe ? t.btn : t.inp, color: asMe ? t.btnInk : t.textSub, cursor:"pointer" }}>♡</button>
                <input value={text} onChange={e => setText(e.target.value)} placeholder={asMe ? L("Un moment pour moi…", "Something for me…") : L("Ajouter une tâche", "Add a task")} aria-label={L("Ajouter une tâche", "Add a task")} style={{ ...s.input, flex:1 }} />
                <button type="submit" className="bg" style={s.addBtn}>{L("Ajouter", "Add")}</button>
            </form>
        </GlassCard>
    );
}

function HabitsCard({ habits, done, onToggle, onManage, s, t, delay }) {
    return (
        <GlassCard s={s} delay={delay} label={L("Habitudes", "Habits")}>
            <CardTitle main={L("Habitudes", "Habits")} right={habits.length ? `${done.length}/${habits.length}` : ""} t={t} />
            {habits.length === 0
                ? <p style={{ margin:0, fontSize:13, color:t.textSub }}>{L("Aucune habitude quotidienne.", "No daily habits yet.")} <button type="button" onClick={onManage} style={{ border:"none", background:"none", padding:0, color:`rgb(${t.accHi})`, cursor:"pointer", fontSize:13 }}>{L("En ajouter →", "Add some →")}</button></p>
                : <div style={{ display:"flex", flexWrap:"wrap", gap:8 }}>
                    {habits.map(h => {
                        const on = done.includes(h.id);
                        return (
                            <button key={h.id} type="button" className={`pill${on ? " pop" : ""}`} aria-pressed={on} onClick={() => onToggle(h.id)}
                                    style={{ minHeight:40, padding:"0 14px", borderRadius:999, fontSize:13, fontWeight:500, cursor:"pointer", display:"inline-flex", alignItems:"center", gap:6,
                                        border: on ? "1px solid transparent" : `1px solid ${t.inpBdr}`, background: on ? t.btn : t.inp, color: on ? t.btnInk : t.text, boxShadow: on ? `0 8px 18px -10px ${t.shadow}` : "none" }}>
                                <span aria-hidden="true">{h.icon}</span>{h.text}
                            </button>
                        );
                    })}
                </div>}
        </GlassCard>
    );
}

export function HomeView({ h, s, t }) {
    return (
        <div className="fi">
            <DayHero name={h.name} onQuickAdd={h.onQuickAdd} t={t} />
            {h.retro && (
                <section aria-label={L(`Ta rétro ${h.retro.year}`, `Your ${h.retro.year} in review`)} className="up" style={{ display:"flex", alignItems:"center", gap:"14px 26px", flexWrap:"wrap", marginBottom:16, padding:"18px 24px", borderRadius:24, background:"linear-gradient(100deg,#6e1f42,#b24d72 55%,#e9a184)", color:"#fff" }}>
                    <span style={{ font:`400 54px/0.9 ${FONT_EM}`, letterSpacing:"-0.04em" }}>{h.retro.year}</span>
                    <span style={{ flex:"1 1 220px", font:`400 21px/1.3 ${FONT_EM}` }}>{L("Ton année est prête à être racontée.", "Your year is ready to be told.")}</span>
                    <button type="button" onClick={h.retro.onOpen} style={{ minHeight:42, padding:"0 20px", borderRadius:999, border:"none", background:"#fff3ee", color:"#5b1a38", fontSize:14, fontWeight:600, cursor:"pointer" }}>{L("Voir ma rétro", "See my year")}</button>
                    <button type="button" onClick={h.retro.onHide} aria-label={L("Masquer (elle reste dans Bilan)", "Hide (it stays in Review)")} title={L("Masquer (elle reste dans Bilan)", "Hide (it stays in Review)")} style={{ width:36, height:36, border:"none", borderRadius:"50%", background:"rgba(74,16,40,0.35)", color:"#fff", cursor:"pointer" }}>✕</button>
                </section>
            )}
            {/* two independent columns: a short card (an empty day, say) lets the next one move up */}
            <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fit,minmax(320px,1fr))", gap:16, alignItems:"start" }}>
                <div style={{ display:"grid", gap:16 }}>
                    <TodayCard events={eventsOn(h.events, h.dayKey)} sessions={h.sessions} onOpenDay={h.onOpenDay} goals={h.goals} soft={h.soft} onToggleSoft={h.onToggleSoft} onCheck={h.onCheck} onStart={h.onStart} onPostpone={h.onPostpone} onAdd={h.onAddGoal} onAddMe={h.onAddMe} onMoveRest={h.onMoveRest} onPlan={h.onPlan} s={s} t={t} delay={200} />
                    <RemindersCard reminders={h.reminders} themes={h.monthThemes} onReminders={h.onReminders} onTheme={h.onMonthTheme} s={s} t={t} delay={420} />
                    <WaterCard water={h.water} goal={h.waterGoal} onAdd={h.onWater} s={s} t={t} delay={370} />
                    <MemoryCard memory={memoryOf(h.data, h.dayKey)} onOpen={h.onOpenPage} s={s} t={t} delay={420} />
                </div>
                <div style={{ display:"grid", gap:16 }}>
                    <ReadingCard books={h.books} current={h.currentBook} today={h.pagesToday} goal={h.pagesGoal} onPages={h.onPages} onOpen={h.onOpenBooks} s={s} t={t} delay={290} />
                    <SupplementsCard supps={h.supps} hasAny={h.hasSupps} done={h.habitsDone} onToggle={h.onToggleHabit} onAdd={h.onAddSupp} onManage={h.onManageHabits} s={s} t={t} delay={320} />
                    <HabitsCard habits={h.habits.filter(x => !x.supp)} done={h.habitsDone} onToggle={h.onToggleHabit} onManage={h.onManageHabits} s={s} t={t} delay={410} />
                    <SleepCard sleep={h.sleep} onChange={h.onSleep} s={s} t={t} delay={390} />
                    <CapCard {...h.cap} data={h.data} s={s} t={t} delay={460} />
                    <AliveCard moments={h.alive} dayKey={h.dayKey} onAdd={h.onAddAlive} onOpenAll={h.onOpenAlive} s={s} t={t} delay={430} />
                </div>
            </div>
        </div>
    );
}
