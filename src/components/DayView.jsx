import { useEffect, useRef, useState } from "react";
import { AgendaCard, DayHero, SleepCard, StarsCard, WaterCard, YearGoalCard } from "./DayExtras.jsx";
import { GoalItem } from "./GoalItem.jsx";
import { TimelineView } from "./TimelineView.jsx";
import { CatProgressBars, GoalFilters, PresetPanel, StatCard } from "./common.jsx";
import { CATEGORIES, CAT_ICONS, PRIORITIES, catCol, defaultCatId, priCol } from "../lib/categories.js";
import { EXAM_TYPES, SCORE_MIN_L1, SCORE_MIN_L2, SCORE_MIN_L3, SCORE_TARGET } from "../lib/constants.js";
import { L, tr } from "../lib/i18n.js";
import { MEAL_SLOTS } from "../lib/recipes.js";
import { pc, relDayLabel } from "../lib/utils.js";

// ── DayView ───────────────────────────────────────────────────────────────────

export function DayView({ goals, dayKey, onAdd, onToggle, onRemove, onUpdate, onReorder, showPresets, habits, habitsDone, habitsData, onToggleHabit, journal, onJournalChange, suggestions, onAcceptSugg, onDismissSugg, onMarkSuggDone, onAcceptAllSugg, onDismissAllSugg, weekDoneTasks, monthTasks, todoCount, todayKey, weekReview, onWeekReviewChange, onAddSubtask, onToggleSubtask, onRemoveSubtask, mood, onMoodChange, meals, onRemoveMeal, projects, courses, courseSessions, upcomingExams, settings, onUpdateSettings, onGoToMonth, extras, s, t }) {
    const x = extras;
    const [meText, setMeText] = useState("");
    const [text, setText]       = useState("");
    const [cat,  setCat]        = useState(defaultCatId);
    const [pri,  setPri]        = useState("mid");
    const [filterCat,  setFC]   = useState("all");
    const [filterStatus, setFS] = useState("all");
    const [viewMode,    setVM]  = useState("list");
    const [showScoreSettings, setShowScoreSettings] = useState(false);
    const [editScoreTarget, setEditScoreTarget] = useState("");
    const [editScoreMinL3,  setEditScoreMinL3]  = useState("");
    const [editScoreMinL2,  setEditScoreMinL2]  = useState("");
    const [editScoreMinL1,  setEditScoreMinL1]  = useState("");
    const [journalDraft, setJournalDraft] = useState(journal);
    useEffect(()=>{ setJournalDraft(journal); }, [journal]);

    // Autosave journal toutes les 2s si le draft a changé
    const journalSaveRef = useRef(null);
    useEffect(() => {
        if (journalDraft === journal) return;
        if (journalSaveRef.current) clearTimeout(journalSaveRef.current);
       journalSaveRef.current = setTimeout(() => {
            if (journalDraft !== journal) onJournalChange(journalDraft);
        }, 500);
        return () => clearTimeout(journalSaveRef.current);
        // Intentionally scoped to journalDraft only: this is a debounce-on-edit effect,
        // re-running it when `journal` (the just-saved value) or `onJournalChange` change
        // would retrigger the timer and break the debounce.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [journalDraft]);

    const dayOfWeek = (() => { const d = new Date(dayKey + "T12:00:00"); return (d.getDay()+6)%7; })(); // Mon=0
    const isSunday = dayOfWeek === 6;
    const isMonday = dayOfWeek === 0;
    const isToday = dayKey === todayKey;

    const done = goals.filter(g=>g.done).length;
    const pct  = goals.length===0?0:Math.round(done/goals.length*100);
    const pcol = pc(pct, t);

    const meGoals = goals.filter(g=>g.me);
    // Gentle day: only the first three unfinished tasks stay visible
    const softKeep = x.soft ? new Set(goals.filter(g=>!g.done&&!g.me&&!g.isBonus).slice(0,3).map(g=>g.id)) : null;
    const softHidden = x.soft ? goals.filter(g=>!g.done&&!g.me&&!g.isBonus&&!softKeep.has(g.id)).length : 0;
    const filtered = goals
        .filter(g=>!g.me)
        .filter(g=>!softKeep||g.done||g.isBonus||softKeep.has(g.id))
        .filter(g=>filterCat==="all"||g.cat===filterCat)
        .filter(g=>filterStatus==="all"
            ||(filterStatus==="done"  ? g.done
                :  filterStatus==="doing" ? (g.doing&&!g.done)
                    :  (!g.done&&!g.doing)))
        .sort((a,b) => {
            const rank = g => g.done ? 2 : (g.doing ? 0 : 1);
            return rank(a) - rank(b);
        });

    const handleReorder = (fromIdx, toIdx) => {
        onReorder(fromIdx, toIdx);
    };

    return (
        <div className="fi">
            <DayHero name={x.name} onQuickAdd={x.onQuickAdd} t={t} />
            <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fit,minmax(260px,1fr))", gap:16, marginBottom:18, alignItems:"start" }}>
                <WaterCard water={x.water} goal={x.waterGoal} onAdd={x.onWater} s={s} t={t} delay={200} />
                <SleepCard sleep={x.sleep} onChange={x.onSleep} s={s} t={t} delay={260} />
                <StarsCard data={x.data} dayKey={dayKey} todayKey={todayKey} onPickDay={x.onPickDay} s={s} t={t} delay={320} />
            </div>
            <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fit,minmax(140px,1fr))", gap:12, marginBottom:upcomingExams&&upcomingExams.length>0?12:22 }}>
                <StatCard label={tr("planned_tasks")} value={goals.length}      color={t.isDark===false?"#4338ca":"#818cf8"}   delay={0}    t={t} />
                <StatCard label={tr("done_lbl")}        value={done}              color={catCol("sport",t)} delay={0.05} t={t} />
                <StatCard label={tr("remaining")}         value={goals.length-done} color={priCol("mid",t)}   delay={0.1}  t={t} />
            </div>
            {/* Upcoming exams strip */}
            {upcomingExams && upcomingExams.length > 0 && (
                <div style={{ marginBottom:18, display:"flex", flexWrap:"wrap", gap:7 }}>
                    {upcomingExams.map(exam => {
                        const et = EXAM_TYPES.find(e=>e.id===exam.type);
                        const diff = Math.round((new Date(exam.date+"T12:00:00")-new Date(dayKey+"T12:00:00"))/86400000);
                        const urg = diff===0?"#f87171":diff<=3?"#f97316":diff<=7?"#fbbf24":"#38bdf8";
                        return (
                            <div key={exam.id} style={{ padding:"4px 12px", borderRadius:20, background:urg+"18", border:`1px solid ${urg}40`, display:"flex", alignItems:"center", gap:6 }}>
                                <span style={{ fontSize:12 }}>{et?.emoji||"📋"}</span>
                                <span style={{ fontSize:11, color:urg, fontWeight:700 }}>{exam.name}</span>
                                <span style={{ fontSize:10, color:t.textDim }}>· {relDayLabel(diff)}</span>
                            </div>
                        );
                    })}
                </div>
            )}
            {/* Section Suggestions (Tâches oubliées la veille) */}
            {suggestions && suggestions.length > 0 && (
                <div className="fu" style={{
                    marginBottom: 16,
                    padding: "12px 16px",
                    background: "rgba(249, 115, 22, 0.08)",
                    border: "1px dashed rgba(249, 115, 22, 0.4)",
                    borderRadius: 14
                }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
            <span style={{ fontSize: 12, fontWeight: 700, color: "#f97316" }}>
              ⏳ {suggestions.length} {suggestions.length!==1?tr("sugg_title_pl"):tr("sugg_title")} :
            </span>
                        <div style={{ display: "flex", gap: 8 }}>
                            <button onClick={onDismissAllSugg} style={{ background: "none", border: "none", color: t.textDim, fontSize: 11, cursor: "pointer" }}>{tr("sugg_dismiss_all")}</button>
                            <button onClick={onAcceptAllSugg} style={{ background: "#f97316", border: "none", color: "white", padding: "4px 10px", borderRadius: 8, fontSize: 11, fontWeight: 700, cursor: "pointer" }}>{tr("sugg_import_all")}</button>
                        </div>
                    </div>
                    <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                        {suggestions.map(sugg => (
                            <div key={sugg.id} style={{ display: "flex", alignItems: "center", gap:10, background: t.card, padding: "8px 12px", borderRadius: 10, border: `1px solid ${t.cardBdr}` }}>
                                <span style={{ flex: 1, fontSize: 12, color: t.text }}>{sugg.text}</span>
                                <button onClick={() => onMarkSuggDone(sugg)} style={{ background: "none", border: "none", cursor: "pointer", fontSize: 12 }} title={tr("sugg_done_title")}>✅</button>
                                <button onClick={() => onAcceptSugg(sugg)} style={{ background: "rgba(var(--acc),0.15)", border: "none", color: "rgb(var(--acc-hi))", padding: "4px 8px", borderRadius: 6, fontSize: 11, cursor: "pointer" }}>{tr("sugg_import")}</button>
                                <button onClick={() => onDismissSugg(sugg.id)} style={{ background: "none", border: "none", color: t.delColor, cursor: "pointer", fontSize: 12 }}>✕</button>
                            </div>
                        ))}
                    </div>
                </div>
            )}
            <div style={{ display:"grid", gridTemplateColumns:showPresets?"1fr 250px":"1fr", gap:18 }}>
                <div className="gc" style={s.card}>
                    <div style={s.cardHead}>
                        <span style={s.cardTitle}>{tr("day_tasks_title")}</span>
                        <button type="button" className="pill" aria-pressed={!!x.soft} onClick={x.onToggleSoft} title={L("Garder seulement 3 tâches aujourd'hui","Keep only three tasks today")}
                                style={{ marginLeft:"auto", marginRight:8, fontSize:11, padding:"4px 12px", borderRadius:999, border:`1px solid ${x.soft?"transparent":t.inpBdr}`, background:x.soft?t.btn:"transparent", color:x.soft?t.btnInk:t.textSub, cursor:"pointer", fontWeight:600, flexShrink:0 }}>
                            ☁ {L("Journée douce","Gentle day")}
                        </button>
                        {goals.length > 0 && (() => {
                            const info = goals.length <= 3 ? { label:tr("light_day"), color:"#34d399" }
                                : goals.length <= 6 ? { label:tr("normal_day"), color:"#38bdf8" }
                                    : goals.length <= 9 ? { label:tr("busy_day"), color:"#f97316" }
                                        : { label:tr("ambitious_day"), color:"#fb923c" };
                            return <span style={{ fontSize:10, padding:"2px 9px", borderRadius:20, background:info.color+"1a", color:info.color, border:`1px solid ${info.color}33`, fontWeight:600 }}>{info.label}</span>;
                        })()}
                        <span style={{ fontSize:11, color:goals.length>0?pcol:t.textDim }}>{done}/{goals.length}</span>
                        <button onClick={()=>setVM(v=>v==="list"?"horaire":"list")}
                                style={{ fontSize:11, padding:"3px 10px", borderRadius:8, border:`1px solid ${viewMode==="horaire"?"rgba(56,189,248,0.45)":t.inpBdr}`, background:viewMode==="horaire"?"rgba(56,189,248,0.12)":"transparent", color:viewMode==="horaire"?"#38bdf8":t.textSub, cursor:"pointer", fontWeight:viewMode==="horaire"?600:400, flexShrink:0 }}>
                            {viewMode==="list"?tr("timeline_btn"):tr("list_btn")}
                        </button>
                    </div>
                    <div style={{ padding:"12px 16px", borderBottom:`1px solid ${t.divider}`, display:"flex", gap:8, flexWrap:"wrap" }}>
                        <input style={{ ...s.input, flex:1, minWidth:140 }} value={text} onChange={e=>setText(e.target.value)}
                               onKeyDown={e=>{ if(e.key==="Enter"){ onAdd(text,cat,pri); setText(""); } }}
                               placeholder={tr("add_task")} />
                        <select style={s.sel} value={cat} onChange={e=>setCat(e.target.value)}>
                            {CATEGORIES.map(c=><option key={c.id} value={c.id}>{CAT_ICONS[c.id]} {c.label}</option>)}
                        </select>
                        <select style={s.sel} value={pri} onChange={e=>setPri(e.target.value)}>
                            {PRIORITIES.map(p=><option key={p.id} value={p.id}>{p.label}</option>)}
                        </select>
                        <button className="bg" style={s.addBtn} onClick={()=>{ onAdd(text,cat,pri); setText(""); }}>{tr("add")}</button>
                    </div>
                    {viewMode==="list" && <GoalFilters filterStatus={filterStatus} setFS={setFS} filterCat={filterCat} setFC={setFC} t={t} />}
                    {viewMode==="list" && x.soft && (
                        <div className="fu" style={{ margin:"8px 14px 0", padding:"10px 14px", borderRadius:16, background:t.inp, display:"flex", alignItems:"center", gap:10, flexWrap:"wrap", fontSize:12, color:t.textSub }}>
                            <span style={{ flex:"1 1 200px" }}><b style={{ color:t.text }}>{L("Journée douce.","Gentle day.")}</b> {softHidden ? L(`Juste ces trois-là. ${softHidden} autre${softHidden>1?"s":""} peu${softHidden>1?"vent":"t"} attendre demain.`,`Just these three. ${softHidden} more can wait until tomorrow.`) : L("Rien d'autre ne t'attend.","Nothing else needs you.")}</span>
                            {softHidden>0 && <button type="button" className="pill" onClick={()=>x.onMoveRest([...goals.filter(g=>!g.done&&!g.me&&!g.isBonus&&!softKeep.has(g.id)).map(g=>g.id)])} style={{ padding:"6px 12px", borderRadius:999, border:`1px solid ${t.inpBdr}`, background:t.card, color:t.text, fontSize:12, cursor:"pointer" }}>{L("Reporter le reste à demain","Move the rest to tomorrow")}</button>}
                        </div>
                    )}
                    {viewMode==="list" && (
                        <div style={{ padding:"8px 14px 0" }}>
                            {meGoals.map(g => (
                                <div key={g.id} className="fu" style={{ borderRadius:14, marginBottom:4, background:`linear-gradient(100deg,rgba(${t.accHi},0.16),rgba(${t.accMid},0.18))` }}>
                                    <GoalItem goal={g} idx={goals.indexOf(g)} onToggle={()=>onToggle(g.id)} onRemove={()=>onRemove(g.id)} onUpdate={p=>onUpdate(g.id,p)} onReorder={handleReorder} onPostpone={()=>x.onPostpone(g.id)} isDay projects={projects||[]} courses={courses||[]} onAddSubtask={text=>onAddSubtask(g.id,text)} onToggleSubtask={sid=>onToggleSubtask(g.id,sid)} onRemoveSubtask={sid=>onRemoveSubtask(g.id,sid)} t={t} s={s} />
                                </div>
                            ))}
                            {meGoals.length===0 && (
                                <form onSubmit={e=>{ e.preventDefault(); if(!meText.trim()) return; x.onAddMe(meText.trim()); setMeText(""); }} style={{ display:"flex", gap:8, alignItems:"center", padding:"6px 10px", borderRadius:14, background:`linear-gradient(100deg,rgba(${t.accHi},0.10),rgba(${t.accMid},0.12))` }}>
                                    <span aria-hidden="true" style={{ color:`rgb(${t.accMid})` }}>♡</span>
                                    <input value={meText} onChange={e=>setMeText(e.target.value)} placeholder={L("D'abord, un moment rien que pour moi…","First, one thing just for me…")} aria-label={L("Un moment pour moi","One thing for me")}
                                           style={{ flex:1, minWidth:0, border:"none", background:"transparent", color:t.text, fontSize:13, padding:"6px 0", boxShadow:"none" }} />
                                    {meText.trim() && <button type="submit" style={{ border:"none", background:"none", color:`rgb(${t.accHi})`, fontWeight:700, fontSize:12, cursor:"pointer" }}>{L("Ajouter","Add")}</button>}
                                </form>
                            )}
                        </div>
                    )}
                    {viewMode==="list" ? (
                        <div style={{ padding:"6px 8px", minHeight:80, maxHeight:420, overflowY:"auto" }}>
                            {(()=>{
                                const committedFiltered = filtered.filter(g => !g.isBonus);
                                const bonusFiltered = filtered.filter(g => g.isBonus);
                                const scoreTarget  = settings?.scoreTarget ?? SCORE_TARGET;
                                const scoreMinL3   = settings?.scoreMinL3  ?? SCORE_MIN_L3;
                                const scoreMinL2   = settings?.scoreMinL2  ?? SCORE_MIN_L2;
                                const scoreMinL1   = settings?.scoreMinL1  ?? SCORE_MIN_L1;
                                const earnedScore = [...committedFiltered, ...bonusFiltered].filter(g=>g.done&&g.level).reduce((s,g)=>s+g.level,0);
                                const bonusScore  = bonusFiltered.filter(g=>g.done&&g.level).reduce((s,g)=>s+g.level,0);
                                const l3Done      = committedFiltered.filter(g=>g.done&&g.level===3).length;
                                const l2Done      = committedFiltered.filter(g=>g.done&&g.level===2).length;
                                const l1Done      = committedFiltered.filter(g=>g.done&&g.level===1).length;
                                const l3Total     = committedFiltered.filter(g=>g.level===3).length;
                                const l2Total     = committedFiltered.filter(g=>g.level===2).length;
                                const l1Total     = committedFiltered.filter(g=>g.level===1).length;
                                const scorePct    = Math.min(100, earnedScore / scoreTarget * 100);
                                const pointsOk    = earnedScore >= scoreTarget;
                                const scoreOk     = pointsOk && l3Done >= scoreMinL3 && l2Done >= scoreMinL2 && l1Done >= scoreMinL1;
                                const scoreColor  = scoreOk ? "#34d399" : pointsOk ? "#a3e635" : earnedScore >= scoreTarget/2 ? "#f97316" : "#f87171";
                                return <>
                                    {/* Score panel */}
                                    {committedFiltered.some(g=>g.level) && (
                                        <div style={{ margin:"6px 8px 4px", padding:"8px 12px", borderRadius:10, background:scoreOk?"rgba(52,211,153,0.06)":"rgba(var(--acc),0.05)", border:`1px solid ${scoreColor}25` }}>
                                            <div style={{ display:"flex", alignItems:"center", gap:8, marginBottom:4 }}>
                                                <span style={{ fontSize:11, fontWeight:700, color:t.textSub, flex:1 }}>{tr("day_score")}</span>
                                                {pointsOk && (
                                                    <span style={{ fontSize:15, fontWeight:900, color:"#4ade80", background:"rgba(74,222,128,0.12)", border:"1px solid rgba(74,222,128,0.35)", borderRadius:8, padding:"1px 9px", letterSpacing:"-0.5px" }}>
                            {earnedScore} ✓
                          </span>
                                                )}
                                                {!pointsOk && <span style={{ fontSize:14, fontWeight:800, color:scoreColor }}>{earnedScore}<span style={{ fontSize:10, fontWeight:400, color:t.textDim }}> / {scoreTarget} pts</span></span>}
                                                <button onClick={()=>{ setShowScoreSettings(v=>!v); setEditScoreTarget(String(scoreTarget)); setEditScoreMinL3(String(scoreMinL3)); setEditScoreMinL2(String(scoreMinL2)); setEditScoreMinL1(String(scoreMinL1)); }}
                                                        style={{ background:"none", border:"none", cursor:"pointer", fontSize:13, opacity:showScoreSettings?1:0.35, padding:"1px 3px", transition:"opacity 0.15s" }}
                                                        onMouseEnter={e=>e.currentTarget.style.opacity="1"} onMouseLeave={e=>e.currentTarget.style.opacity=showScoreSettings?"1":"0.35"}>⚙️</button>
                                            </div>
                                            {showScoreSettings && (
                                                <div style={{ display:"flex", flexWrap:"wrap", gap:8, alignItems:"center", marginBottom:8, padding:"6px 8px", borderRadius:8, background:"rgba(255,255,255,0.04)", border:`1px solid ${t.glassBdr}` }}>
                                                    <span style={{ fontSize:10, color:t.textDim, whiteSpace:"nowrap" }}>{tr("score_target")}</span>
                                                    <input type="number" min="1" max="50" value={editScoreTarget} onChange={e=>setEditScoreTarget(e.target.value)}
                                                           style={{ ...s.input, width:44, padding:"3px 6px", fontSize:12, textAlign:"center" }} />
                                                    <span style={{ fontSize:10, color:"#f87171", whiteSpace:"nowrap" }}>{tr("score_min_l3")}</span>
                                                    <input type="number" min="0" max="20" value={editScoreMinL3} onChange={e=>setEditScoreMinL3(e.target.value)}
                                                           style={{ ...s.input, width:44, padding:"3px 6px", fontSize:12, textAlign:"center" }} />
                                                    <span style={{ fontSize:10, color:"#f97316", whiteSpace:"nowrap" }}>{tr("score_min_l2")}</span>
                                                    <input type="number" min="0" max="20" value={editScoreMinL2} onChange={e=>setEditScoreMinL2(e.target.value)}
                                                           style={{ ...s.input, width:44, padding:"3px 6px", fontSize:12, textAlign:"center" }} />
                                                    <span style={{ fontSize:10, color:"#34d399", whiteSpace:"nowrap" }}>{tr("score_min_l1")}</span>
                                                    <input type="number" min="0" max="20" value={editScoreMinL1} onChange={e=>setEditScoreMinL1(e.target.value)}
                                                           style={{ ...s.input, width:44, padding:"3px 6px", fontSize:12, textAlign:"center" }} />
                                                    <button onClick={()=>{ onUpdateSettings({ scoreTarget:+editScoreTarget||scoreTarget, scoreMinL3:+editScoreMinL3, scoreMinL2:+editScoreMinL2, scoreMinL1:+editScoreMinL1 }); setShowScoreSettings(false); }}
                                                            style={{ padding:"3px 10px", borderRadius:7, border:"none", background:"rgba(var(--acc),0.2)", color:"rgb(var(--acc-hi))", cursor:"pointer", fontSize:11, fontWeight:600, whiteSpace:"nowrap" }}>✓ OK</button>
                                                </div>
                                            )}
                                            <div style={{ height:5, borderRadius:3, background:"rgba(255,255,255,0.07)", overflow:"hidden", marginBottom:5 }}>
                                                <div style={{ height:"100%", borderRadius:3, width:`${scorePct}%`, background:scoreColor, transition:"width 0.4s ease" }}/>
                                            </div>
                                            <div style={{ display:"flex", gap:10, fontSize:10, color:t.textDim, flexWrap:"wrap" }}>
                                                {scoreMinL3>0 && <span style={{ color: l3Done>=scoreMinL3?"#34d399":t.textDim }}>×3 : {l3Done}/{Math.max(scoreMinL3,l3Total)} {l3Done>=scoreMinL3?"✓":""}</span>}
                                                {scoreMinL2>0 && <span style={{ color: l2Done>=scoreMinL2?"#34d399":t.textDim }}>×2 : {l2Done}/{Math.max(scoreMinL2,l2Total)} {l2Done>=scoreMinL2?"✓":""}</span>}
                                                {scoreMinL1>0 && <span style={{ color: l1Done>=scoreMinL1?"#34d399":t.textDim }}>×1 : {l1Done}/{Math.max(scoreMinL1,l1Total)} {l1Done>=scoreMinL1?"✓":""}</span>}
                                                {scoreMinL3===0&&scoreMinL2===0&&scoreMinL1===0 && l3Total>0 && <span style={{ color: l3Done>=scoreMinL3?"#34d399":t.textDim }}>×3 : {l3Done}/{l3Total}</span>}
                                                <span>· {tr("committed_stat")} : {committedFiltered.filter(g=>g.done).length}/{committedFiltered.length}</span>
                                                {bonusFiltered.length>0 && <span>· {tr("bonus_stat")} : {bonusFiltered.filter(g=>g.done).length}/{bonusFiltered.length} ⭐{bonusScore>0?` +${bonusScore}pts`:""}</span>}
                                            </div>
                                        </div>
                                    )}
                                    {committedFiltered.length===0 && bonusFiltered.length===0
                                        ? <div style={{textAlign:"center",color:t.textTiny,padding:"32px 0",fontSize:13}}>{tr("no_tasks_day")}</div>
                                        : <>
                                            {committedFiltered.map((g)=>(
                                                <GoalItem key={g.id} goal={g} idx={goals.indexOf(g)} onToggle={()=>onToggle(g.id)} onRemove={()=>onRemove(g.id)} onUpdate={p=>onUpdate(g.id,p)} onReorder={handleReorder} showPendingBadge isDay onPostpone={()=>x.onPostpone(g.id)} onAddSubtask={text=>onAddSubtask(g.id,text)} onToggleSubtask={sid=>onToggleSubtask(g.id,sid)} onRemoveSubtask={sid=>onRemoveSubtask(g.id,sid)} projects={projects||[]} courses={courses||[]} t={t} s={s} />
                                            ))}
                                            {bonusFiltered.length>0 && (
                                                <>
                                                    <div style={{ display:"flex", alignItems:"center", gap:8, padding:"6px 8px 2px" }}>
                                                        <div style={{ flex:1, height:1, background:t.divider }}/>
                                                        <span style={{ fontSize:10, color:t.textDim, fontWeight:600, whiteSpace:"nowrap" }}>⭐ Bonus</span>
                                                        <div style={{ flex:1, height:1, background:t.divider }}/>
                                                    </div>
                                                    {bonusFiltered.map((g)=>(
                                                        <GoalItem key={g.id} goal={g} idx={goals.indexOf(g)} onToggle={()=>onToggle(g.id)} onRemove={()=>onRemove(g.id)} onUpdate={p=>onUpdate(g.id,p)} onReorder={handleReorder} showPendingBadge isDay onPostpone={()=>x.onPostpone(g.id)} onAddSubtask={text=>onAddSubtask(g.id,text)} onToggleSubtask={sid=>onToggleSubtask(g.id,sid)} onRemoveSubtask={sid=>onRemoveSubtask(g.id,sid)} projects={projects||[]} courses={courses||[]} t={t} s={s} />
                                                    ))}
                                                </>
                                            )}
                                        </>
                                    }
                                </>;
                            })()}
                        </div>
                    ) : (
                        <div style={{ padding:"12px 14px", maxHeight:520, overflowY:"auto" }}>
                            <TimelineView goals={goals} courseSessions={courseSessions||[]} projects={projects||[]} meals={meals||[]} dayKey={dayKey} onToggleGoal={onToggle} t={t} />
                        </div>
                    )}
                    <CatProgressBars goals={goals} t={t} />
                </div>
                {showPresets && <PresetPanel habits={habits} habitsDone={habitsDone} habitsData={habitsData} dayKey={dayKey} onToggle={onToggleHabit} label={tr("preset_habits_label")} s={s} t={t} />}
            </div>
            <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fit,minmax(320px,1fr))", gap:16, marginTop:18, alignItems:"start" }}>
                <AgendaCard events={x.events} dayKey={dayKey} onAdd={x.onAddEvent} onSkip={x.onSkipEvent} onDelete={x.onDeleteEvent} s={s} t={t} delay={100} />
                <YearGoalCard goals={x.yearGoals} onChange={x.onYearGoals} onAddStep={x.onAddStep} s={s} t={t} delay={160} />
            </div>
            {/* Feature 6: Monday planning mode */}
            {isMonday && isToday && (
                <div className="gc" style={{ ...s.card, marginTop:18, border:"1px solid rgba(var(--acc),0.3)", background:"rgba(var(--acc),0.05)" }}>
                    <div style={s.cardHead}>
                        <span style={s.cardTitle}>{tr("monday_title")}</span>
                    </div>
                    <div style={{ padding:"14px 18px" }}>
                        <div style={{ fontSize:13, color:"rgb(var(--acc-hi))", fontWeight:600, marginBottom:12 }}>{tr("monday_text")}</div>
                        <div style={{ display:"flex", gap:18, flexWrap:"wrap" }}>
                            <div style={{ display:"flex", flexDirection:"column", gap:4 }}>
                                <div style={{ fontSize:11, color:t.textDim }}>{tr("month_prio")}</div>
                                <div style={{ fontSize:20, fontWeight:800, color:t.text }}>{monthTasks?.length ?? 0}/3</div>
                                {monthTasks && monthTasks.filter(x=>x.done).length > 0 && <div style={{ fontSize:10, color:"#34d399" }}>{monthTasks.filter(x=>x.done).length} {tr("monday_accomplished")}</div>}
                            </div>
                            <div style={{ display:"flex", flexDirection:"column", gap:4 }}>
                                <div style={{ fontSize:11, color:t.textDim }}>{tr("backlog")}</div>
                                <div style={{ fontSize:20, fontWeight:800, color:t.text }}>{todoCount ?? 0}</div>
                            </div>
                        </div>
                        {monthTasks && monthTasks.length > 0 && (
                            <div style={{ marginTop:12, display:"flex", flexDirection:"column", gap:5 }}>
                                {monthTasks.map((mt,i) => (
                                    <div key={mt.id} style={{ fontSize:12, color:mt.done?"#34d399":t.text, display:"flex", gap:6, alignItems:"center" }}>
                                        <span style={{ color:t.textTiny }}>{i+1}.</span>
                                        <span style={{ textDecoration:mt.done?"line-through":"none" }}>{mt.text}</span>
                                        {mt.done && <span style={{ fontSize:10 }}>✓</span>}
                                    </div>
                                ))}
                            </div>
                        )}
                        <button onClick={onGoToMonth} style={{ marginTop:14, padding:"7px 16px", borderRadius:10, border:"1px solid rgba(var(--acc),0.4)", background:"rgba(var(--acc),0.12)", color:"rgb(var(--acc-hi))", fontSize:12, cursor:"pointer", fontWeight:600 }}>
                            {tr("go_goals")}
                        </button>
                    </div>
                </div>
            )}

            {/* Résumé de semaine — dimanche uniquement, 4 questions sauvegardées */}
            {isSunday && (
                <div className="gc" style={{ ...s.card, marginTop:18, border:"1px solid rgba(249,115,22,0.3)", background:"rgba(249,115,22,0.04)" }}>
                    <div style={s.cardHead}>
                        <span style={s.cardTitle}>{tr("review_title")}</span>
                        <span style={{ fontSize:11, color:"#f97316" }}>{weekDoneTasks ?? 0} {tr("review_tasks")}</span>
                    </div>
                    <div style={{ padding:"14px 16px", display:"flex", flexDirection:"column", gap:14 }}>
                        <div style={{ fontSize:12, color:t.textDim }}>{tr("review_sunday")}</div>
                        {[
                            { key:"q1", label:tr("q1_lbl"), placeholder:tr("q1_ph") },
                            { key:"q2", label:tr("q2_lbl"), placeholder:tr("q2_ph") },
                            { key:"q3", label:tr("q3_lbl"), placeholder:tr("q3_ph") },
                            { key:"q4", label:tr("q4_lbl"), placeholder:tr("q4_ph") },
                        ].map(({ key, label, placeholder }) => (
                            <div key={key}>
                                <div style={{ fontSize:11, fontWeight:600, color:"#f97316", marginBottom:5 }}>{label}</div>
                                <textarea
                                    style={{ ...s.input, width:"100%", minHeight:72, resize:"vertical", lineHeight:1.6, fontSize:12 }}
                                    value={weekReview?.[key] || ""}
                                    onChange={e => onWeekReviewChange({ [key]: e.target.value })}
                                    onBlur={e => onWeekReviewChange({ [key]: e.target.value })}
                                    placeholder={placeholder}
                                />
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {meals && meals.length > 0 && (
                <div className="gc" style={{ ...s.card, marginTop:18 }}>
                    <div style={s.cardHead}><span style={s.cardTitle}>{tr("meals_today")}</span></div>
                    <div style={{ padding:"10px 14px", display:"flex", flexDirection:"column", gap:6 }}>
                        {meals.map(m => (
                            <div key={m.id} style={{ display:"flex", alignItems:"center", gap:10, padding:"8px 12px", borderRadius:10, background:"rgba(180,87,9,0.08)", border:"1px solid rgba(180,87,9,0.2)" }}>
                                <span style={{ fontSize:16 }}>{m.emoji||"🍽️"}</span>
                                {m.slot && <span style={{ fontSize:11, color:"#92400e", fontWeight:700 }}>{MEAL_SLOTS[m.slot]?.icon} {MEAL_SLOTS[m.slot]?.label()}</span>}
                                <span style={{ flex:1, fontSize:13, color:"#fdba74", fontWeight:600 }}>{m.name}</span>
                                {m.servings && <span style={{ fontSize:11, color:"#92400e" }}>👥 {m.servings}</span>}
                                {m.prepTime && <span style={{ fontSize:11, color:"#92400e" }}>⏱ {m.prepTime}min</span>}
                                <button onClick={()=>onRemoveMeal(m.id)} style={{ background:"none", border:"none", cursor:"pointer", color:"#92400e", fontSize:14, padding:"2px 4px" }}>✕</button>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            <div className="gc" style={{ ...s.card, marginTop:18 }}>
                <div style={s.cardHead}>
                    <span style={s.cardTitle}>{tr("journal_title")}</span>
                    <div style={{ display:"flex", alignItems:"center", gap:8 }}>
                        {/* Mood picker */}
                        <div style={{ display:"flex", gap:3 }}>
                            {["😫","🙁","😐","🙂","😄"].map((em,i) => {
                                const v = i+1;
                                return (
                                    <button key={v} onClick={()=>onMoodChange(mood===v?0:v)}
                                            title={tr("mood_labels")[i]}
                                            style={{ background:mood===v?"rgba(var(--acc),0.2)":"transparent", border:`1px solid ${mood===v?"rgba(var(--acc),0.5)":"transparent"}`, borderRadius:8, padding:"2px 4px", cursor:"pointer", fontSize:15, opacity:mood===0||mood===v?1:0.35, transition:"all 0.15s" }}>
                                        {em}
                                    </button>
                                );
                            })}
                        </div>
                        {journalDraft && <span style={{ fontSize:10, color:"#34d399" }}>{tr("journal_saved")}</span>}
                    </div>
                </div>
                <div style={{ padding:"14px 16px" }}>
          <textarea
              value={journalDraft}
              onChange={e=>setJournalDraft(e.target.value)}
              placeholder={tr("journal_ph")}

              style={{ ...s.input, width:"100%", minHeight:120, resize:"vertical", lineHeight:1.6, fontSize:13 }}
          />
                </div>
            </div>
        </div>
    );
}
