import { EmptyState } from "./common.jsx";
import { CAT_ICONS, catCol } from "../lib/categories.js";
import { tr } from "../lib/i18n.js";
import { MEAL_SLOTS } from "../lib/recipes.js";
import { getTodayKey, tSlot } from "../lib/utils.js";

// ── TimelineView ──────────────────────────────────────────────────────────────

export function TimelineView({ goals, courseSessions, projects, meals = [], dayKey, onToggleGoal, t }) {
    const HOUR_H = 60, START_H = 7, END_H = 22, TOTAL_H = END_H - START_H;
    const timeToY   = ts => { if (!ts) return 0; const [h,m]=ts.split(":").map(Number); return ((h-START_H)+m/60)*HOUR_H; };
    const timeDiffM = (a,b) => { const [ah,am]=a.split(":").map(Number), [bh,bm]=b.split(":").map(Number); return (bh*60+bm)-(ah*60+am); };

    const scheduled   = goals.filter(g=>g.startTime);
    const unscheduled = goals.filter(g=>!g.startTime);

    return (
        <div>
            {/* Timeline grid */}
            <div style={{ display:"flex", gap:0, position:"relative", marginBottom:16 }}>
                {/* Hour labels */}
                <div style={{ width:38, flexShrink:0, position:"relative", height:TOTAL_H*HOUR_H }}>
                    {Array.from({length:TOTAL_H+1},(_,i)=>(
                        <div key={i} style={{ position:"absolute", top:i*HOUR_H-7, right:6, fontSize:9, color:t.textDim, lineHeight:1, fontVariantNumeric:"tabular-nums" }}>
                            {String(START_H+i).padStart(2,"0")}h
                        </div>
                    ))}
                </div>
                {/* Content area */}
                <div style={{ flex:1, position:"relative", height:TOTAL_H*HOUR_H, borderLeft:`1px solid ${t.divider}`, overflow:"hidden" }}>
                    {/* Hour lines */}
                    {Array.from({length:TOTAL_H+1},(_,i)=>(
                        <div key={i} style={{ position:"absolute", top:i*HOUR_H, left:0, right:0, height:1, background:t.divider, opacity: i%2===0?1:0.4 }} />
                    ))}
                    {/* Half-hour lines */}
                    {Array.from({length:TOTAL_H},(_,i)=>(
                        <div key={`hh${i}`} style={{ position:"absolute", top:i*HOUR_H+HOUR_H/2, left:0, right:0, height:1, background:t.divider, opacity:0.2 }} />
                    ))}
                    {/* Course session blocks */}
                    {courseSessions.map((sess,i)=>{
                        const top = timeToY(sess.startTime);
                        const h   = Math.max(22, timeDiffM(sess.startTime,sess.endTime)/60*HOUR_H);
                        return (
                            <div key={`cs${i}`} style={{ position:"absolute", top, left:0, right:0, height:h, background:sess.courseColor+"1e", borderLeft:`3px solid ${sess.courseColor}`, borderRadius:"0 6px 6px 0", padding:"3px 8px", overflow:"hidden", display:"flex", alignItems:"center", gap:6, pointerEvents:"none" }}>
                                <span style={{ fontSize:11 }}>{sess.courseEmoji}</span>
                                <span style={{ fontSize:10, color:sess.courseColor, fontWeight:600, overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap" }}>{sess.courseName} · {tSlot(sess.type)}</span>
                                {sess.done && <span style={{ fontSize:10, color:"#34d399", marginLeft:"auto", flexShrink:0 }}>✓</span>}
                            </div>
                        );
                    })}
                    {/* Meal blocks (lunch / dinner), on the right */}
                    {Object.entries(MEAL_SLOTS).map(([id, sl]) => {
                        const list = meals.filter(m => m.slot === id);
                        if (!list.length) return null;
                        return (
                            <div key={id} title={list.map(m=>m.name).join(", ")}
                                 style={{ position:"absolute", top:timeToY(sl.time), right:0, width:"38%", height:sl.duration/60*HOUR_H, background:"rgba(249,115,22,0.12)", borderLeft:"3px solid #f97316", borderRadius:"0 8px 8px 0", padding:"3px 8px", overflow:"hidden", boxSizing:"border-box" }}>
                                <div style={{ fontSize:10, color:"#f97316", fontWeight:700 }}>{sl.icon} {sl.label()}</div>
                                {list.map(m => <div key={m.id} style={{ fontSize:10, color:t.textSub, overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap" }}>{m.emoji} {m.name}</div>)}
                            </div>
                        );
                    })}
                    {/* Task blocks */}
                    {scheduled.map((goal)=>{
                        const top  = timeToY(goal.startTime);
                        const durM = goal.duration || 30;
                        const h    = Math.max(26, durM/60*HOUR_H);
                        const col  = catCol(goal.cat, t);
                        const proj = projects?.find(p=>p.id===goal.projectId);
                        return (
                            <div key={goal.id} onClick={()=>onToggleGoal(goal.id)}
                                 style={{ position:"absolute", top, left:8, right:0, height:h, background:goal.done?"rgba(52,211,153,0.12)":col+"22", borderLeft:`3px solid ${goal.done?"#34d399":col}`, borderRadius:"0 8px 8px 0", padding:"3px 8px", overflow:"hidden", display:"flex", alignItems:"center", gap:6, cursor:"pointer", zIndex:2, transition:"opacity 0.15s", opacity:goal.done?0.6:1 }}
                                 title={`${goal.done?"✓ ":""}${goal.text} (${goal.startTime}${goal.duration?`, ${goal.duration}min`:""})`}>
                <span style={{ fontSize:10, color:goal.done?"#34d399":col, fontWeight:600, overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap", flex:1 }}>
                  {goal.done?"✓ ":""}{CAT_ICONS[goal.cat]} {goal.text}
                </span>
                                {proj && <span style={{ fontSize:9, color:proj.color, flexShrink:0 }}>{proj.emoji}</span>}
                                <span style={{ fontSize:9, color:t.textDim, flexShrink:0 }}>{goal.startTime}</span>
                            </div>
                        );
                    })}
                    {/* Now indicator */}
                    {(()=>{
                        const now = new Date(); const td = getTodayKey();
                        if (dayKey!==td) return null;
                        const ts = `${String(now.getHours()).padStart(2,"0")}:${String(now.getMinutes()).padStart(2,"0")}`;
                        const top = timeToY(ts);
                        if (top<0||top>TOTAL_H*HOUR_H) return null;
                        return <div style={{ position:"absolute", top, left:0, right:0, height:2, background:"#f87171", zIndex:10 }}><div style={{ width:8,height:8,borderRadius:"50%",background:"#f87171",marginLeft:-4,marginTop:-3 }}/></div>;
                    })()}
                </div>
            </div>
            {/* Unscheduled tasks */}
            {unscheduled.length>0 && (
                <div>
                    <div style={{ fontSize:10, color:t.textDim, fontWeight:700, textTransform:"uppercase", letterSpacing:"0.8px", marginBottom:8, paddingLeft:2 }}>{tr("unscheduled_lbl")} ({unscheduled.length})</div>
                    {unscheduled.map(g=>{
                        const col = catCol(g.cat,t);
                        const proj = projects?.find(p=>p.id===g.projectId);
                        return (
                            <div key={g.id} onClick={()=>onToggleGoal(g.id)} style={{ display:"flex", alignItems:"center", gap:8, padding:"6px 10px", borderRadius:8, background:g.done?"rgba(52,211,153,0.06)":"rgba(255,255,255,0.02)", border:`1px solid ${g.done?"rgba(52,211,153,0.2)":t.cardBdr}`, marginBottom:4, cursor:"pointer", transition:"background 0.15s" }}
                                 onMouseEnter={e=>e.currentTarget.style.background=g.done?"rgba(52,211,153,0.1)":"rgba(var(--acc),0.06)"} onMouseLeave={e=>e.currentTarget.style.background=g.done?"rgba(52,211,153,0.06)":"rgba(255,255,255,0.02)"}>
                                <div style={{ width:10, height:10, borderRadius:2, border:`2px solid ${g.done?"#34d399":col}`, background:g.done?"#34d399":"transparent", flexShrink:0 }} />
                                <span style={{ flex:1, fontSize:12, color:g.done?t.textDim:t.text, textDecoration:g.done?"line-through":"none" }}>{CAT_ICONS[g.cat]} {g.text}</span>
                                {proj && <span style={{ fontSize:9, color:proj.color }}>{proj.emoji} {proj.name.slice(0,12)}</span>}
                                {g.doing&&!g.done && <span style={{ fontSize:9, color:"#f97316", fontWeight:700 }}>▶</span>}
                            </div>
                        );
                    })}
                </div>
            )}
            {scheduled.length===0&&unscheduled.length===0&&courseSessions.length===0&&(
                <EmptyState t={t} padding={40} fontSize={13}>{tr("no_tasks_timeline")}</EmptyState>
            )}
        </div>
    );
}
