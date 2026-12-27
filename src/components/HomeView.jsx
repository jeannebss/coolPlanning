import { useState } from "react";
import { AgendaCard, CardTitle, DayHero, GlassCard, SleepCard, StarsCard, WaterCard, YearGoalCard } from "./DayExtras.jsx";
import { AliveCard, RemindersCard } from "./SoulCards.jsx";
import { catCol } from "../lib/categories.js";
import { L } from "../lib/i18n.js";

// ── HomeView: the main page — what matters today, at a glance ─────────────────
// Detailed planning (stats, filters, timeline, journal…) lives in the Week tab.

function TodayCard({ goals, soft, onToggleSoft, onCheck, onPostpone, onAdd, onAddMe, onMoveRest, onPlan, s, t, delay }) {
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
            {/* 1. what to do today */}
            <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fit,minmax(320px,1fr))", gap:16, marginBottom:16, alignItems:"stretch" }}>
                <TodayCard goals={h.goals} soft={h.soft} onToggleSoft={h.onToggleSoft} onCheck={h.onCheck} onPostpone={h.onPostpone} onAdd={h.onAddGoal} onAddMe={h.onAddMe} onMoveRest={h.onMoveRest} onPlan={h.onPlan} s={s} t={t} delay={200} />
                <AgendaCard events={h.events} sessions={h.sessions} dayKey={h.dayKey} onAdd={h.onAddEvent} onSkip={h.onSkipEvent} onDelete={h.onDeleteEvent} s={s} t={t} delay={250} />
            </div>
            {/* 2. small daily trackers */}
            <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fit,minmax(250px,1fr))", gap:16, marginBottom:16, alignItems:"start" }}>
                <WaterCard water={h.water} goal={h.waterGoal} onAdd={h.onWater} s={s} t={t} delay={300} />
                <SleepCard sleep={h.sleep} onChange={h.onSleep} s={s} t={t} delay={340} />
                <HabitsCard habits={h.habits} done={h.habitsDone} onToggle={h.onToggleHabit} onManage={h.onManageHabits} s={s} t={t} delay={380} />
            </div>
            {/* 3. the softer side: reminders, theme of the month, alive moments */}
            <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fit,minmax(320px,1fr))", gap:16, marginBottom:16, alignItems:"start" }}>
                <RemindersCard reminders={h.reminders} themes={h.monthThemes} onReminders={h.onReminders} onTheme={h.onMonthTheme} s={s} t={t} delay={400} />
                <AliveCard moments={h.alive} dayKey={h.dayKey} onAdd={h.onAddAlive} onOpenAll={h.onOpenAlive} s={s} t={t} delay={410} />
            </div>
            {/* 4. the longer view */}
            <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fit,minmax(320px,1fr))", gap:16, alignItems:"start" }}>
                <StarsCard data={h.data} dayKey={h.dayKey} todayKey={h.dayKey} onPickDay={h.onPickDay} s={s} t={t} delay={420} />
                <YearGoalCard goals={h.yearGoals} onChange={h.onYearGoals} onAddStep={h.onAddStep} s={s} t={t} delay={460} />
            </div>
        </div>
    );
}
