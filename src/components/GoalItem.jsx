import { useState } from "react";
import { Checkbox } from "./common.jsx";
import { CATEGORIES, CAT_ICONS, PRIORITIES, catCol, priCol } from "../lib/categories.js";
import { LEVEL_COLORS } from "../lib/constants.js";
import { useDragReorder } from "../lib/hooks.js";
import { tr } from "../lib/i18n.js";
import { getTodayKey } from "../lib/utils.js";

// ── GoalItem ──────────────────────────────────────────────────────────────────

export function GoalItem({ goal, idx, onToggle, onRemove, onUpdate, onReorder, showPendingBadge, isDay, onPostpone, onAddSubtask, onToggleSubtask, onRemoveSubtask, projects, courses, t, s }) {
    const [editing,     setEditing]     = useState(false);
    const [editText,    setEditText]    = useState(goal.text);
    const [showNote,    setShowNote]    = useState(false);
    const [noteText,    setNoteText]    = useState(goal.note || "");
    const { dragOver, dragProps } = useDragReorder(idx, onReorder);
    const [showSubs,    setShowSubs]    = useState(false);
    const [subText,     setSubText]     = useState("");
    const [addingSub,   setAddingSub]   = useState(false);
    const [showTime,    setShowTime]    = useState(false);
    const [editTime,    setEditTime]    = useState(goal.startTime || "");
    const [editDur,     setEditDur]     = useState(String(goal.duration || 30));
    const [showProj,    setShowProj]    = useState(false);
    const [showCourse,    setShowCourse]    = useState(false);


    const c = CATEGORIES.find(x => x.id === goal.cat);
    const p = PRIORITIES.find(x => x.id === goal.priority);
    const pendingDays = showPendingBadge && goal.createdAt && !goal.done && !goal.doing
        ? Math.round((new Date(getTodayKey()+"T12:00:00") - new Date(goal.createdAt+"T12:00:00")) / 86400000)
        : 0;
    const elapsedMin = goal.doing && !goal.done ? (goal.pomodoroMins || 0) : 0;

    const commitEdit = () => { if (editText.trim()) onUpdate({ text: editText.trim() }); setEditing(false); };

    return (
        <div
            {...dragProps}
            className="fu"
            style={{ ...s.goalItem(goal.done), background: goal.doing&&!goal.done?"rgba(249,115,22,0.05)":"", border: goal.doing&&!goal.done?"1px solid rgba(249,115,22,0.18)":"", borderRadius: goal.doing&&!goal.done?10:undefined, outline: dragOver ? "2px dashed rgba(var(--acc),0.5)" : "none", animationDelay:`${idx*0.03}s`, opacity: goal.isBonus&&!goal.done ? 0.78 : 1 }}
        >
            <div style={{ display:"flex", alignItems:"center", gap:8, padding:"7px 10px" }}>
                <span style={{ cursor:"grab", color:t.textTiny, fontSize:13, flexShrink:0, userSelect:"none" }}>⠿</span>
                <Checkbox done={goal.done} doing={goal.doing} color={catCol(goal.cat,t)} t={t} onToggle={onToggle} />
                {editing
                    ? <input style={{ ...s.input, flex:1, padding:"4px 8px", fontSize:13, height:28 }}
                             value={editText}
                             onChange={e => setEditText(e.target.value)}
                             onKeyDown={e => { if (e.key==="Enter"||e.key==="Escape") commitEdit(); }}
                             onBlur={commitEdit}
                             autoFocus />
                    : <span
                        onDoubleClick={() => { setEditing(true); setEditText(goal.text); }}
                        title={goal.text}
                        style={{ flex:1, minWidth:0, fontSize:13, color:goal.done?t.textDim:t.text, textDecoration:goal.done?"line-through":"none", cursor:"text", userSelect:"none", overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap" }}>
              {goal.text}
            </span>
                }
                <button
                    onClick={() => onUpdate({ level: goal.level >= 3 ? null : (goal.level || 0) + 1 })}
                    title={goal.level ? tr("coef_change").replace("{n}",goal.level) : tr("coef_set")}
                    style={{ background: goal.level ? LEVEL_COLORS[goal.level]+"22" : "transparent", border:`1px solid ${goal.level ? LEVEL_COLORS[goal.level]+"55" : "transparent"}`, borderRadius:6, cursor:"pointer", fontSize:10, fontWeight:800, color: goal.level ? LEVEL_COLORS[goal.level] : t.textTiny, padding:"1px 5px", flexShrink:0, opacity: goal.level ? 1 : 0.3, transition:"all 0.15s", minWidth:22 }}
                    onMouseEnter={e=>{ e.currentTarget.style.opacity="1"; if(!goal.level) e.currentTarget.style.border="1px solid rgba(255,255,255,0.15)"; }}
                    onMouseLeave={e=>{ e.currentTarget.style.opacity=goal.level?"1":"0.3"; if(!goal.level) e.currentTarget.style.border="1px solid transparent"; }}>
                    {goal.level ? `×${goal.level}` : "—"}
                </button>
                <button
                    onClick={() => onUpdate({ isBonus: !goal.isBonus })}
                    title={goal.isBonus ? tr("bonus_on_tip") : tr("bonus_off_tip")}
                    style={{ background:"none", border:"none", cursor:"pointer", fontSize:11, opacity:goal.isBonus ? 0.9 : 0.22, padding:"1px 3px", flexShrink:0, transition:"opacity 0.15s" }}
                    onMouseEnter={e=>e.currentTarget.style.opacity="1"}
                    onMouseLeave={e=>e.currentTarget.style.opacity=goal.isBonus?"0.9":"0.22"}>⭐</button>
                <button title={goal.recurring ? tr("recurring_on_tip") : tr("recurring_off_tip")}
                        onClick={() => onUpdate({ recurring: !goal.recurring })}
                        style={{ background:"none", border:"none", cursor:"pointer", fontSize:12, opacity:goal.recurring?0.9:0.2, transition:"opacity 0.15s", padding:"1px 3px", color:"rgb(var(--acc-mid))", flexShrink:0 }}>🔄</button>
                <button title={tr("note_tip")}
                        onClick={() => setShowNote(v => !v)}
                        style={{ background:"none", border:"none", cursor:"pointer", fontSize:12, opacity:(goal.note||showNote)?0.9:0.25, transition:"opacity 0.15s", padding:"1px 3px", color:showNote?"#f97316":t.textSub, flexShrink:0 }}>📝</button>
                {isDay && (
                    <button title={tr("tip_subtasks")} onClick={() => setShowSubs(v=>!v)}
                            style={{ background:"none", border:"none", cursor:"pointer", fontSize:14, opacity:showSubs||goal.subtasks?.length>0?0.9:0.25, color:showSubs?"#38bdf8":t.textSub, padding:"1px 3px", flexShrink:0 }}>⊕</button>
                )}
                {/* ⏱ Time scheduling (day tasks only) */}
                {isDay && (
                    <button onClick={() => { setEditTime(goal.startTime||""); setEditDur(String(goal.duration||30)); setShowTime(v=>!v); }} title={tr("tip_schedule")}
                            style={{ background:"none", border:"none", cursor:"pointer", fontSize:12, opacity:showTime||goal.startTime?0.9:0.22, color:goal.startTime?"#38bdf8":t.textSub, padding:"1px 3px", transition:"opacity 0.15s", flexShrink:0 }}
                            onMouseEnter={e=>e.currentTarget.style.opacity="1"} onMouseLeave={e=>e.currentTarget.style.opacity=showTime||goal.startTime?"0.9":"0.22"}>⏱</button>
                )}
                {/* 📁 Project link (day tasks only) */}
                {isDay && projects && projects.length > 0 && (
                    <button onClick={()=>setShowProj(v=>!v)} title={tr("tip_link_project")}
                            style={{ background:"none", border:"none", cursor:"pointer", fontSize:13, opacity:showProj||goal.projectId?0.9:0.22, color:goal.projectId?(projects.find(p=>p.id===goal.projectId)?.color||t.textSub):t.textSub, padding:"1px 3px", transition:"opacity 0.15s", flexShrink:0 }}
                            onMouseEnter={e=>e.currentTarget.style.opacity="1"} onMouseLeave={e=>e.currentTarget.style.opacity=showProj||goal.projectId?"0.9":"0.22"}>📁</button>
                )}
                {/* 🎓 Course link (day tasks only) */}
                {isDay && (() => {
                    const linkedCrs = goal.courseId ? courses?.find(c=>c.id===goal.courseId) : null;
                    return (
                        <button onClick={()=>setShowCourse(v=>!v)} title={tr("tip_link_course")}
                                style={{ background:"none", border:"none", cursor:"pointer", fontSize:12, opacity:showCourse||goal.courseId?0.9:0.4, color:linkedCrs?linkedCrs.color:t.textSub, padding:"1px 3px", transition:"opacity 0.15s", flexShrink:0 }}
                                onMouseEnter={e=>e.currentTarget.style.opacity="1"} onMouseLeave={e=>{ if(!showCourse&&!goal.courseId) e.currentTarget.style.opacity="0.4"; }}>🎓</button>
                    );
                })()}
                {c && <span onClick={() => { const ids=CATEGORIES.map(x=>x.id); const next=ids[(ids.indexOf(goal.cat)+1)%ids.length]; onUpdate({cat:next}); }} title={tr("tip_change_cat")} style={{ ...s.badge(catCol(c.id,t)), cursor:"pointer" }}>{CAT_ICONS[goal.cat]}</span>}
                {p && <span onClick={() => { const ids=PRIORITIES.map(x=>x.id); const next=ids[(ids.indexOf(goal.priority)+1)%ids.length]; onUpdate({priority:next}); }} title={tr("tip_change_pri")} style={{ ...s.badge(priCol(p.id,t)), cursor:"pointer" }}>{p.label}</span>}
                {goal.doing && !goal.done && (
                    <span className="doing-ring" style={{ fontSize:10, padding:"2px 8px", borderRadius:20, background:"rgba(249,115,22,0.15)", color:"#f97316", border:"1px solid rgba(249,115,22,0.35)", fontWeight:700, whiteSpace:"nowrap", flexShrink:0 }}>
            ▶ {elapsedMin > 0 ? `${elapsedMin} min` : tr("in_progress_lbl")}
          </span>
                )}
                {goal.done && goal.elapsedMins > 0 && (
                    <span style={{ fontSize:10, padding:"2px 7px", borderRadius:20, background:"rgba(52,211,153,0.12)", color:"#34d399", border:"1px solid rgba(52,211,153,0.3)", fontWeight:600, whiteSpace:"nowrap", flexShrink:0 }}>
            ✓ {goal.elapsedMins} min
          </span>
                )}
                {pendingDays >= 2 && (
                    <span title={tr("pending_since").replace("{n}",pendingDays).replace("{s}",pendingDays>1?"s":"")} style={{ fontSize:9, padding:"2px 6px", borderRadius:20, background:"rgba(249,115,22,0.12)", color:"#f97316", border:"1px solid rgba(249,115,22,0.25)", fontWeight:600, whiteSpace:"nowrap", flexShrink:0 }}>
            {pendingDays}{tr("course_days")}
          </span>
                )}
                {goal.carriedFrom && (
                    <span title={tr("tip_carried")} style={{ fontSize:9, padding:"1px 6px", borderRadius:20, background:"rgba(56,189,248,0.12)", color:"#38bdf8", border:"1px solid rgba(56,189,248,0.25)", whiteSpace:"nowrap", flexShrink:0 }}>↩</span>
                )}
                {onPostpone && !goal.done && (
                    <button onClick={onPostpone} title={tr("tip_postpone")} aria-label={tr("tip_postpone")}
                            style={{ background:"none", border:"none", cursor:"pointer", fontSize:13, color:t.textSub, opacity:0.45, padding:"1px 4px", flexShrink:0, transition:"opacity 0.15s" }}
                            onMouseEnter={e=>e.currentTarget.style.opacity="1"} onMouseLeave={e=>e.currentTarget.style.opacity="0.45"}>→</button>
                )}
                <button className="db" style={s.delBtn} onClick={onRemove}>✕</button>
            </div>
            {showTime && (
                <div style={{ display:"flex", gap:8, alignItems:"center", padding:"7px 10px 8px", borderTop:`1px solid ${t.divider}`, flexWrap:"wrap" }}>
                    <span style={{ fontSize:10, color:"#38bdf8", fontWeight:600, whiteSpace:"nowrap" }}>⏱ {tr("time_lbl")}</span>
                    <input type="time" value={editTime} onChange={e=>setEditTime(e.target.value)}
                           style={{ ...s.input, padding:"3px 7px", fontSize:12, width:110 }} />
                    <span style={{ fontSize:10, color:t.textDim, whiteSpace:"nowrap" }}>{tr("duration_lbl")}</span>
                    <input type="number" min="5" step="5" value={editDur} onChange={e=>setEditDur(e.target.value)}
                           style={{ ...s.input, padding:"3px 6px", fontSize:12, width:60 }} />
                    <button onClick={() => { if (editTime) onUpdate({ startTime:editTime, duration:+editDur }); setShowTime(false); }}
                            style={{ padding:"3px 10px", borderRadius:7, border:"none", background:"rgba(56,189,248,0.2)", color:"#38bdf8", cursor:"pointer", fontSize:11, fontWeight:600 }}>✓</button>
                    {goal.startTime && (
                        <button onClick={() => { onUpdate({ startTime:null, duration:null }); setShowTime(false); }}
                                style={{ padding:"3px 8px", borderRadius:7, border:"none", background:"rgba(248,113,113,0.12)", color:"#f87171", cursor:"pointer", fontSize:11 }}>{tr("clear_btn")}</button>
                    )}
                </div>
            )}
            {showProj && (
                <div style={{ display:"flex", gap:5, padding:"6px 10px 10px", flexWrap:"wrap", borderTop:`1px solid ${t.divider}`, alignItems:"center" }}>
                    <span style={{ fontSize:10, color:t.textDim, fontWeight:600 }}>📁 {tr("link_to")}</span>
                    {goal.projectId && (
                        <button onClick={()=>{ onUpdate({projectId:null}); setShowProj(false); }}
                                style={{ display:"flex", flexDirection:"column", alignItems:"center", padding:"5px 9px", borderRadius:8, border:"1px solid rgba(248,113,113,0.4)", background:"rgba(248,113,113,0.1)", cursor:"pointer", color:"#f87171", fontSize:11, gap:1 }}>
                            <span style={{ fontWeight:700 }}>✕</span>
                            <span style={{ fontSize:9, color:"#f87171" }}>{tr("unlink")}</span>
                        </button>
                    )}
                    {projects?.map(proj => (
                        <button key={proj.id} onClick={()=>{ onUpdate({projectId:proj.id}); setShowProj(false); }}
                                style={{ display:"flex", flexDirection:"column", alignItems:"center", padding:"5px 9px", borderRadius:8, border:`1px solid ${proj.id===goal.projectId?proj.color+"80":t.cardBdr}`, background:proj.id===goal.projectId?proj.color+"20":t.inp, cursor:"pointer", color:proj.id===goal.projectId?proj.color:t.text, fontSize:11, gap:1 }}
                                onMouseEnter={e=>{ e.currentTarget.style.background=proj.color+"18"; e.currentTarget.style.borderColor=proj.color+"60"; e.currentTarget.style.color=proj.color; }}
                                onMouseLeave={e=>{ e.currentTarget.style.background=proj.id===goal.projectId?proj.color+"20":t.inp; e.currentTarget.style.borderColor=proj.id===goal.projectId?proj.color+"80":t.cardBdr; e.currentTarget.style.color=proj.id===goal.projectId?proj.color:t.text; }}>
                            <span style={{ fontWeight:700 }}>{proj.emoji}</span>
                            <span style={{ fontSize:9 }}>{proj.name.slice(0,12)}</span>
                        </button>
                    ))}
                </div>
            )}
            {/* Active link badges — inline list below task row */}
            {isDay && (goal.startTime || (goal.projectId && projects?.find(p=>p.id===goal.projectId)) || (goal.courseId && courses?.find(c=>c.id===goal.courseId))) && (
                <div style={{ display:"flex", gap:5, paddingLeft:34, paddingRight:10, paddingBottom:4, flexWrap:"wrap" }}>
                    {goal.startTime && (
                        <span onClick={()=>{ setEditTime(goal.startTime||""); setEditDur(String(goal.duration||30)); setShowTime(v=>!v); }}
                              style={{ fontSize:10, padding:"2px 8px", borderRadius:8, background:"rgba(56,189,248,0.14)", color:"#38bdf8", border:"1px solid rgba(56,189,248,0.3)", fontWeight:600, cursor:"pointer", whiteSpace:"nowrap" }}>
              ⏱ {goal.startTime}{goal.duration?` · ${goal.duration}min`:""}
            </span>
                    )}
                    {goal.projectId && (() => { const proj = projects?.find(p=>p.id===goal.projectId); return proj ? (
                        <span onClick={()=>setShowProj(v=>!v)}
                              style={{ fontSize:10, padding:"2px 8px", borderRadius:8, background:proj.color+"20", color:proj.color, border:`1px solid ${proj.color}40`, cursor:"pointer", whiteSpace:"nowrap" }}>
              {proj.emoji} {proj.name.slice(0,14)}
            </span>
                    ) : null; })()}
                    {goal.courseId && (() => { const crs = courses?.find(c=>c.id===goal.courseId); return crs ? (
                        <span onClick={()=>setShowCourse(v=>!v)}
                              style={{ fontSize:10, padding:"2px 8px", borderRadius:8, background:crs.color+"20", color:crs.color, border:`1px solid ${crs.color}40`, cursor:"pointer", whiteSpace:"nowrap" }}>
              {crs.emoji} {crs.name.slice(0,14)}
            </span>
                    ) : null; })()}
                </div>
            )}
            {isDay && showCourse && (
                <div style={{ display:"flex", gap:5, padding:"6px 10px 10px", flexWrap:"wrap", borderTop:`1px solid ${t.divider}`, alignItems:"center" }}>
                    <span style={{ fontSize:10, color:t.textDim, fontWeight:600 }}>🎓 {tr("link_to")}</span>
                    {goal.courseId && (
                        <button onClick={()=>{ onUpdate({courseId:null}); setShowCourse(false); }}
                                style={{ display:"flex", flexDirection:"column", alignItems:"center", padding:"5px 9px", borderRadius:8, border:"1px solid rgba(248,113,113,0.4)", background:"rgba(248,113,113,0.1)", cursor:"pointer", color:"#f87171", fontSize:11, gap:1 }}>
                            <span style={{ fontWeight:700 }}>✕</span>
                            <span style={{ fontSize:9, color:"#f87171" }}>{tr("unlink")}</span>
                        </button>
                    )}
                    {courses?.length > 0 ? courses.map(crs => (
                        <button key={crs.id} onClick={()=>{ onUpdate({courseId:crs.id}); setShowCourse(false); }}
                                style={{ display:"flex", flexDirection:"column", alignItems:"center", padding:"5px 9px", borderRadius:8, border:`1px solid ${crs.id===goal.courseId?crs.color+"80":t.cardBdr}`, background:crs.id===goal.courseId?crs.color+"20":t.inp, cursor:"pointer", color:crs.id===goal.courseId?crs.color:t.text, fontSize:11, gap:1 }}
                                onMouseEnter={e=>{ e.currentTarget.style.background=crs.color+"18"; e.currentTarget.style.borderColor=crs.color+"60"; e.currentTarget.style.color=crs.color; }}
                                onMouseLeave={e=>{ e.currentTarget.style.background=crs.id===goal.courseId?crs.color+"20":t.inp; e.currentTarget.style.borderColor=crs.id===goal.courseId?crs.color+"80":t.cardBdr; e.currentTarget.style.color=crs.id===goal.courseId?crs.color:t.text; }}>
                            <span style={{ fontWeight:700 }}>{crs.emoji}</span>
                            <span style={{ fontSize:9 }}>{crs.name.slice(0,12)}</span>
                        </button>
                    )) : (
                        <span style={{ fontSize:11, color:t.textDim, fontStyle:"italic" }}>{tr("no_courses_hint")}</span>
                    )}
                </div>
            )}
            {showNote && (
                <div style={{ paddingLeft:44, paddingRight:10, paddingBottom:8 }}>
          <textarea
              style={{ ...s.input, fontSize:12, resize:"vertical", minHeight:50, padding:"7px 10px" }}
              value={noteText}
              onChange={e => setNoteText(e.target.value)}
              onBlur={() => onUpdate({ note: noteText })}
              placeholder={tr("add_note_ph")}
          />
                </div>
            )}
            {isDay && showSubs && (
                <div style={{ paddingLeft:44, paddingRight:10, paddingBottom:10 }}>
                    {(goal.subtasks||[]).map(sub => (
                        <div key={sub.id} style={{ display:"flex", alignItems:"center", gap:7, marginBottom:5 }}>
                            <input type="checkbox" checked={sub.done} onChange={() => onToggleSubtask(sub.id)}
                                   style={{ width:14, height:14, accentColor:"rgb(var(--acc))", cursor:"pointer", flexShrink:0 }} />
                            <span style={{ flex:1, fontSize:12, color:sub.done?t.textDim:t.text, textDecoration:sub.done?"line-through":"none" }}>{sub.text}</span>
                            <button onClick={() => onRemoveSubtask(sub.id)} style={{ background:"none", border:"none", color:t.delColor, cursor:"pointer", fontSize:12, opacity:0.4, padding:"1px 3px" }}
                                    onMouseEnter={e=>e.currentTarget.style.opacity="1"} onMouseLeave={e=>e.currentTarget.style.opacity="0.4"}>✕</button>
                        </div>
                    ))}
                    <div style={{ marginTop:4 }}>
                        {addingSub
                            ? <input
                                autoFocus
                                style={{ ...s.input, fontSize:12, padding:"4px 9px", width:"100%" }}
                                value={subText}
                                onChange={e=>setSubText(e.target.value)}
                                onKeyDown={e=>{ if(e.key==="Enter"){ if(subText.trim()){ onAddSubtask(subText); setSubText(""); } setAddingSub(false); } if(e.key==="Escape"){ setSubText(""); setAddingSub(false); } }}
                                onBlur={()=>{ if(subText.trim()) onAddSubtask(subText); setSubText(""); setAddingSub(false); }}
                                placeholder={tr("new_subtask_ph")} />
                            : <button onClick={()=>setAddingSub(true)}
                                      style={{ background:"none", border:"1px dashed rgba(var(--acc),0.25)", borderRadius:7, color:"rgb(var(--acc))", cursor:"pointer", fontSize:12, padding:"3px 10px", opacity:0.6, transition:"opacity 0.15s" }}
                                      onMouseEnter={e=>e.currentTarget.style.opacity="1"} onMouseLeave={e=>e.currentTarget.style.opacity="0.6"}>
                                {tr("add_subtask")}
                            </button>
                        }
                    </div>
                </div>
            )}
        </div>
    );
}
