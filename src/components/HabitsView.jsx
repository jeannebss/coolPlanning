import { useState } from "react";
import { ProgressBar, StatCard } from "./common.jsx";
import { catCol } from "../lib/categories.js";
import { useDragReorder } from "../lib/hooks.js";
import { _LANG, tr } from "../lib/i18n.js";
import { computeDayStreak, computeWeekStreak, habitOnDay, localDate, pc } from "../lib/utils.js";

const DOW = () => (_LANG==="fr" ? "L,M,M,J,V,S,D" : "M,T,W,T,F,S,S").split(",");
const DOW_LONG = () => (_LANG==="fr" ? "lun.,mar.,mer.,jeu.,ven.,sam.,dim." : "Mon,Tue,Wed,Thu,Fri,Sat,Sun").split(",");
const daysLabel = days => days?.length && days.length < 7 ? days.slice().sort().map(d => DOW_LONG()[d]).join(" ") : "";

// ── HabitsView ────────────────────────────────────────────────────────────────

function HabitRow({ habit, idx, done, streak, onToggle, onRemove, onUpdate, onReorder, schedulable, offDay, t }) {
    const [picking,  setPicking]  = useState(false);
    const [editing,  setEditing]  = useState(false);
    const [editText, setEditText] = useState(habit.text);
    const [editIcon, setEditIcon] = useState(habit.icon);
    const { dragOver, dragProps } = useDragReorder(idx, onReorder, "habitIdx");

    const commitEdit = () => {
        if (editText.trim()) onUpdate(habit.id, { text:editText.trim(), icon:editIcon||habit.icon });
        setEditing(false);
    };

    return (
        <div style={{ marginBottom:5 }}>
        <div
            {...dragProps}
            className="fu"
            style={{ display:"flex", alignItems:"center", gap:11, padding:"11px 14px", borderRadius:10, opacity: offDay ? 0.5 : 1, background:done?"rgba(52,211,153,0.06)":t.habitBg, border:`1px solid ${dragOver?"rgba(var(--acc),0.5)":done?"rgba(52,211,153,0.2)":t.cardBdr}`, outline:dragOver?"2px dashed rgba(var(--acc),0.35)":"none" }}>
            <span style={{ cursor:"grab", color:t.textTiny, fontSize:13, flexShrink:0, userSelect:"none" }}>⠿</span>
            {editing ? (
                <>
                    <input value={editIcon} onChange={e=>setEditIcon(e.target.value)}
                           style={{ width:38, textAlign:"center", background:t.inp, border:`1px solid ${t.inpBdr}`, borderRadius:6, padding:"3px 4px", fontSize:18, color:t.text, flexShrink:0 }} />
                    <input value={editText} onChange={e=>setEditText(e.target.value)} autoFocus
                           onKeyDown={e=>{ if(e.key==="Enter"||e.key==="Escape") commitEdit(); }} onBlur={commitEdit}
                           style={{ flex:1, background:t.inp, border:`1px solid ${t.inpBdr}`, borderRadius:6, padding:"5px 8px", fontSize:13, color:t.text }} />
                </>
            ) : (
                <div className="hr" style={{ display:"flex", alignItems:"center", gap:11, flex:1, cursor:"pointer" }} onClick={()=>onToggle(habit.id)}>
                    <span style={{ fontSize:20 }}>{habit.icon}</span>
                    <span onDoubleClick={e=>{ e.stopPropagation(); setEditing(true); setEditText(habit.text); setEditIcon(habit.icon); }}
                          title={tr("double_click")}
                          style={{ flex:1, fontSize:13, color:done?t.textDim:t.text, textDecoration:done?"line-through":"none", fontWeight:done?400:500 }}>{habit.text}</span>
                    {schedulable && daysLabel(habit.days) && <span style={{ fontSize:11, color:t.textSub, whiteSpace:"nowrap" }}>{daysLabel(habit.days)}</span>}
                    {streak>1 && <span className="fl" style={{ fontSize:12, color:"#f97316", fontWeight:700 }}>🔥{streak}</span>}
                    <div style={{ width:22, height:22, borderRadius:6, border:`2px solid ${done?"#34d399":t.checkboxBdr}`, background:done?"#34d399":"transparent", display:"flex", alignItems:"center", justifyContent:"center", flexShrink:0, boxShadow:done?"0 0 12px #34d39966":"none", transition:"all 0.2s" }}>
                        {done && <span style={{ color:"#0f0f1a", fontSize:11, fontWeight:900 }}>✓</span>}
                    </div>
                </div>
            )}
            {schedulable && <button type="button" onClick={e=>{ e.stopPropagation(); onUpdate(habit.id, { supp: !habit.supp }); }} aria-pressed={!!habit.supp}
                                    title={_LANG==="fr" ? (habit.supp ? "Complément (affiché sur l'accueil)" : "Marquer comme complément") : (habit.supp ? "Supplement (shown on the home page)" : "Mark as a supplement")}
                                    aria-label={_LANG==="fr" ? "Complément" : "Supplement"}
                                    style={{ background:"none", border:"none", cursor:"pointer", fontSize:14, padding:"2px 4px", flexShrink:0, opacity: habit.supp ? 1 : 0.35, filter: habit.supp ? "none" : "grayscale(1)" }}>💊</button>}
            {schedulable && <button type="button" onClick={e=>{ e.stopPropagation(); setPicking(v=>!v); }} aria-expanded={picking}
                                    title={_LANG==="fr" ? "Choisir les jours" : "Pick the days"} aria-label={_LANG==="fr" ? "Choisir les jours" : "Pick the days"}
                                    style={{ background:"none", border:"none", cursor:"pointer", fontSize:14, padding:"2px 4px", flexShrink:0, opacity: picking || daysLabel(habit.days) ? 1 : 0.55 }}>📅</button>}
            <button className="db" style={{ background:"none", border:"none", cursor:"pointer", fontSize:14, color:t.delColor, padding:"2px 4px", flexShrink:0 }} onClick={e=>{ e.stopPropagation(); onRemove(habit.id); }}>✕</button>
        </div>
        {picking && (
            <div className="fu" style={{ display:"flex", alignItems:"center", gap:6, flexWrap:"wrap", padding:"8px 14px 4px 38px" }}>
                <span style={{ fontSize:11, color:t.textSub, marginRight:4 }}>{_LANG==="fr" ? "Quels jours ?" : "Which days?"}</span>
                {DOW().map((lbl, d) => {
                    const on = !habit.days?.length || habit.days.includes(d);
                    const toggle = () => {
                        const cur = habit.days?.length ? habit.days : [0,1,2,3,4,5,6];
                        const next = on ? cur.filter(x => x !== d) : [...cur, d].sort();
                        if (next.length === 0) return; // at least one day
                        onUpdate(habit.id, { days: next.length === 7 ? [] : next });
                    };
                    return <button key={d} type="button" onClick={toggle} aria-pressed={on} aria-label={DOW_LONG()[d]}
                                   style={{ width:30, height:30, borderRadius:"50%", border:`1px solid ${on ? "transparent" : t.inpBdr}`, background: on ? "rgb(var(--acc))" : "transparent", color: on ? "#fff" : t.textSub, fontSize:12, fontWeight:700, cursor:"pointer" }}>{lbl}</button>;
                })}
                <button type="button" onClick={() => onUpdate(habit.id, { days: [] })} style={{ marginLeft:4, background:"none", border:"none", color:t.textSub, fontSize:11, cursor:"pointer", textDecoration:"underline" }}>{_LANG==="fr" ? "tous les jours" : "every day"}</button>
            </div>
        )}
        </div>
    );
}

function AddHabitRow({ text, setText, icon, setIcon, onAdd, placeholder, divider, s }) {
    return (
        <div style={{ display:"flex", gap:6, padding:"10px 12px", borderTop:`1px solid ${divider}` }}>
            <input value={icon} onChange={e=>setIcon(e.target.value)} style={{ ...s.input, width:46, textAlign:"center", padding:"8px 4px", flexShrink:0 }} placeholder="🌟" />
            <input value={text} onChange={e=>setText(e.target.value)}
                   onKeyDown={e=>{ if(e.key==="Enter"&&text.trim()){ onAdd(text.trim(), icon||"⭐"); setText(""); setIcon("⭐"); } }}
                   style={{ ...s.input, flex:1 }} placeholder={placeholder || tr("add_habit_ph")} />
            <button className="bg" style={{ ...s.addBtn, padding:"8px 14px", fontSize:12 }}
                    onClick={()=>{ if(text.trim()){ onAdd(text.trim(), icon||"⭐"); setText(""); setIcon("⭐"); } }}>+</button>
        </div>
    );
}

export function HabitsView({ weekDone, dayDone, onToggleWeek, onToggleDay, habitsData, weekKey, selectedDay, weeklyHabits, dailyHabits, onAddWeekly, onRemoveWeekly, onUpdateWeekly, onReorderWeekly, onAddDaily, onRemoveDaily, onUpdateDaily, onReorderDaily, s, t }) {
    const wPct = weeklyHabits.length===0?0:Math.round(weekDone.length/weeklyHabits.length*100);
    // supplements are daily habits too, but get their own card under the weekly ones
    const dailyRows = dailyHabits.map((h, i) => ({ h, i }));   // i = place in the full list, needed to reorder
    const suppRows = dailyRows.filter(x => x.h.supp), plainRows = dailyRows.filter(x => !x.h.supp);
    const suppToday = suppRows.filter(x => habitOnDay(x.h, selectedDay));
    const suppDone = suppToday.filter(x => dayDone.includes(x.h.id)).length;
    const dayRow = ({ h, i }) => <HabitRow key={h.id} habit={h} idx={i} done={dayDone.includes(h.id)} streak={computeDayStreak(h.id,habitsData,selectedDay,h)} schedulable offDay={!habitOnDay(h,selectedDay)} onToggle={onToggleDay} onRemove={onRemoveDaily} onUpdate={onUpdateDaily} onReorder={onReorderDaily} t={t} />;
    const todays = dailyHabits.filter(h => !h.supp && habitOnDay(h, selectedDay));
    const todayDone = dayDone.filter(id => todays.some(h => h.id === id));
    const dPct = todays.length===0 ?0:Math.round(todayDone.length/todays.length*100);
    const wc=pc(wPct,t), dc=pc(dPct,t);
    const dayLabel = localDate(selectedDay).toLocaleDateString(_LANG==="fr"?"fr-FR":"en-US",{weekday:"short",day:"numeric",month:"short"});

    const [wText, setWText] = useState("");
    const [wIcon, setWIcon] = useState("⭐");
    const [dText, setDText] = useState("");
    const [dIcon, setDIcon] = useState("⭐");
    const [sText, setSText] = useState("");
    const [sIcon, setSIcon] = useState("💊");

    return (
        <div className="fi" style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:22 }}>
            <div>
                <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fit,minmax(120px,1fr))", gap:10, marginBottom:16 }}>
                    <StatCard label={tr("this_week_stat")} value={`${weekDone.length}/${weeklyHabits.length}`} color={t.isDark===false?"#4338ca":"#818cf8"} delay={0}    t={t} />
                    <StatCard label={tr("success_rate")}       value={`${wPct}%`}                                  color={wc}      delay={0.05} t={t} />
                </div>
                <div className="gc" style={s.card}>
                    <div style={s.cardHead}>
                        <span style={s.cardTitle}>{tr("weekly_habits_title")}</span>
                    </div>
                    <div style={{ padding:"10px 12px" }}>
                        {weeklyHabits.length===0
                            ? (<div style={{ textAlign:"center", color:t.textTiny, padding:"32px 12px", fontSize:13, border:`1px dashed ${t.divider}`, borderRadius:12, fontStyle:"italic" }}>🗓 {tr("habits_empty_weekly")}</div>)
                            : weeklyHabits.map((h,i)=><HabitRow key={h.id} habit={h} idx={i} done={weekDone.includes(h.id)} streak={computeWeekStreak(h.id,habitsData,weekKey)} onToggle={onToggleWeek} onRemove={onRemoveWeekly} onUpdate={onUpdateWeekly} onReorder={onReorderWeekly} t={t} />)
                        }
                    </div>
                    <AddHabitRow text={wText} setText={setWText} icon={wIcon} setIcon={setWIcon} onAdd={onAddWeekly} divider={t.divider} s={s} />
                    <div style={{ padding:"10px 16px", borderTop:`1px solid ${t.divider}` }}>
                        <ProgressBar pct={wPct} color={wc} t={t} />
                    </div>
                </div>
                <div className="gc" style={{ ...s.card, marginTop:16 }}>
                    <div style={{ ...s.cardHead, display:"flex", alignItems:"center", justifyContent:"space-between" }}>
                        <span style={s.cardTitle}>💊 {_LANG==="fr" ? "Compléments" : "Supplements"}</span>
                        {suppToday.length > 0 && <span style={{ fontSize:12, color:t.textSub }}>{dayLabel} · {suppDone}/{suppToday.length}</span>}
                    </div>
                    <div style={{ padding:"10px 12px" }}>
                        {suppRows.length === 0
                            ? <div style={{ textAlign:"center", color:t.textSub, padding:"20px 12px", fontSize:13, border:`1px dashed ${t.divider}`, borderRadius:12 }}>{_LANG==="fr" ? "Ajoute un complément ici, ou clique sur 💊 à côté d'une habitude quotidienne." : "Add a supplement here, or click 💊 next to a daily habit."}</div>
                            : suppRows.map(dayRow)}
                    </div>
                    <AddHabitRow text={sText} setText={setSText} icon={sIcon === "⭐" ? "💊" : sIcon} setIcon={setSIcon} onAdd={(text, icon) => onAddDaily(text, icon === "⭐" ? "💊" : icon, { supp:true })} placeholder={_LANG==="fr" ? "Vitamine D, magnésium…" : "Vitamin D, magnesium…"} divider={t.divider} s={s} />
                </div>
            </div>
            <div>
                <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fit,minmax(120px,1fr))", gap:10, marginBottom:16 }}>
                    <StatCard label={dayLabel} value={`${todayDone.length}/${todays.length}`} color={catCol("sport",t)} delay={0.05} t={t} />
                    <StatCard label={tr("success_rate")}  value={`${dPct}%`}                                color={dc}      delay={0.1}  t={t} />
                </div>
                <div className="gc" style={s.card}>
                    <div style={s.cardHead}>
                        <span style={s.cardTitle}>{tr("daily_habits_title")}</span>
                    </div>
                    <div style={{ padding:"10px 12px" }}>
                        {plainRows.length===0
                            ? (<div style={{ textAlign:"center", color:t.textTiny, padding:"32px 12px", fontSize:13, border:`1px dashed ${t.divider}`, borderRadius:12, fontStyle:"italic" }}>📅 {tr("habits_empty_daily")}</div>)
                            : plainRows.map(dayRow)
                        }
                    </div>
                    <AddHabitRow text={dText} setText={setDText} icon={dIcon} setIcon={setDIcon} onAdd={onAddDaily} divider={t.divider} s={s} />
                    <div style={{ padding:"10px 16px", borderTop:`1px solid ${t.divider}` }}>
                        <ProgressBar pct={dPct} color={dc} t={t} />
                    </div>
                </div>
            </div>
        </div>
    );
}
