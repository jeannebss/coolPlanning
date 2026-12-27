import { useState } from "react";
import { COURSE_COLORS } from "../lib/constants.js";
import { _LANG, tr } from "../lib/i18n.js";
import { getTodayKey, uid } from "../lib/utils.js";

// ── ProjectsView ──────────────────────────────────────────────────────────────

export function ProjectsView({ projects, data, onAddProject, onUpdateProject, onDeleteProject, s, t }) {
    const [showAdd,  setShowAdd]  = useState(false);
    const [selId,    setSelId]    = useState(null);
    const [editProj, setEditProj] = useState(null);
    const [pName,setPName]=useState(""); const [pColor,setPColor]=useState(COURSE_COLORS[0]);
    const [pEmoji,setPEmoji]=useState("📁"); const [pDeadline,setPDL]=useState(""); const [pDesc,setPDesc]=useState("");

    const today = getTodayKey();
    const getLinked = (pid) => {
        const tasks=[];
        Object.entries(data.days||{}).forEach(([dk,dv])=>(dv.goals||[]).forEach(g=>{ if(g.projectId===pid) tasks.push({...g,sourceType:"day",sourceKey:dk}); }));
        (data.todo||[]).forEach(g=>{ if(g.projectId===pid) tasks.push({...g,sourceType:"todo"}); });
        (data.todoDone||[]).forEach(g=>{ if(g.projectId===pid) tasks.push({...g,done:true,sourceType:"todo"}); });
        return tasks;
    };

    const active   = projects.filter(p=>!p.archived);
    const archived = projects.filter(p=>p.archived);

    const [showArchived, setShowArchived] = useState(false);

    const openAdd = (proj=null)=>{
        setEditProj(proj);
        if(proj){ setPName(proj.name); setPColor(proj.color); setPEmoji(proj.emoji); setPDL(proj.deadline||""); setPDesc(proj.description||""); }
        else { setPName(""); setPColor(COURSE_COLORS[0]); setPEmoji("📁"); setPDL(""); setPDesc(""); }
        setShowAdd(true);
    };
    const save = ()=>{
        if(!pName.trim()) return;
        const pd={name:pName.trim(),color:pColor,emoji:pEmoji,deadline:pDeadline,description:pDesc};
        if(editProj){ onUpdateProject(editProj.id,pd); }
        else { const np={...pd,id:uid(),archived:false,createdAt:today}; onAddProject(np); }
        setShowAdd(false); setEditProj(null);
    };

    return (
        <div className="fi">
            <div style={{ display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:18 }}>
                <div style={{ fontSize:13,color:t.textDim }}>{active.length} {active.length!==1?tr("proj_active_pl"):tr("proj_active_sg")}</div>
                <button className="bg" onClick={()=>openAdd()} style={s.addBtn}>{tr("new_project_btn")}</button>
            </div>

            {!active.length&&(
                <div style={{ textAlign:"center",padding:"60px 20px",color:t.textDim }}>
                    <div style={{ fontSize:32,marginBottom:12 }}>📁</div>
                    <div style={{ fontSize:14,fontWeight:600,marginBottom:6 }}>{tr("no_active_title")}</div>
                    <div style={{ fontSize:12 }}>{tr("no_active_desc")}</div>
                </div>
            )}

            <div style={{ display:"grid",gridTemplateColumns:"repeat(auto-fill,minmax(280px,1fr))",gap:16 }}>
                {active.map(proj=>{
                    const tasks=getLinked(proj.id), done=tasks.filter(t2=>t2.done).length;
                    const p=tasks.length?Math.round(done/tasks.length*100):0;
                    const ddiff=proj.deadline?Math.round((new Date(proj.deadline+"T12:00:00")-new Date(today+"T12:00:00"))/86400000):null;
                    const isExp=selId===proj.id;
                    return (
                        <div key={proj.id} className="gc" style={{ ...s.card,overflow:"hidden",border:`1px solid ${isExp?proj.color+"55":t.cardBdr}` }}>
                            <div style={{ height:4,background:proj.color }}/>
                            <div style={{ padding:"14px 16px" }}>
                                <div style={{ display:"flex",alignItems:"flex-start",gap:10,marginBottom:8 }}>
                                    <span style={{ fontSize:24 }}>{proj.emoji}</span>
                                    <div style={{ flex:1,minWidth:0 }}>
                                        <div style={{ fontSize:14,fontWeight:700,color:t.text,marginBottom:2 }}>{proj.name}</div>
                                        {proj.description&&<div style={{ fontSize:11,color:t.textDim,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap" }}>{proj.description}</div>}
                                    </div>
                                    <div style={{ display:"flex",gap:2,flexShrink:0 }}>
                                        <button onClick={()=>openAdd(proj)} style={{ background:"none",border:"none",cursor:"pointer",fontSize:13,color:t.textSub,padding:"2px 4px",opacity:0.5,transition:"opacity 0.15s" }} onMouseEnter={e=>e.currentTarget.style.opacity="1"} onMouseLeave={e=>e.currentTarget.style.opacity="0.5"}>✏️</button>
                                        <button onClick={()=>onUpdateProject(proj.id,{archived:true})} title={tr("archive_btn")} style={{ background:"none",border:"none",cursor:"pointer",fontSize:12,color:t.textSub,padding:"2px 4px",opacity:0.5,transition:"opacity 0.15s" }} onMouseEnter={e=>e.currentTarget.style.opacity="1"} onMouseLeave={e=>e.currentTarget.style.opacity="0.5"}>📦</button>
                                    </div>
                                </div>
                                {ddiff!==null&&(
                                    <div style={{ fontSize:11,color:ddiff<0?"#f87171":ddiff<=7?"#f97316":"#34d399",marginBottom:8,fontWeight:600 }}>
                                        {ddiff<0?`${tr("proj_overdue")} ${-ddiff}${tr("proj_overdue_unit")}`:ddiff===0?tr("proj_today"):ddiff===1?tr("proj_tomorrow"):`${tr("proj_in")} ${ddiff}${tr("proj_days_unit")} ${tr("proj_dot_date")} ${new Date(proj.deadline+"T12:00:00").toLocaleDateString(_LANG==="fr"?"fr-FR":"en-US",{day:"2-digit",month:"short"})}`}
                                    </div>
                                )}
                                <div style={{ display:"flex",alignItems:"center",gap:8,marginBottom:8 }}>
                                    <div style={{ flex:1,height:6,borderRadius:3,background:t.progressBg,overflow:"hidden" }}><div className="pb" style={{ height:"100%",width:`${p}%`,background:proj.color,borderRadius:3 }}/></div>
                                    <span style={{ fontSize:11,color:t.textDim,whiteSpace:"nowrap" }}>{done}/{tasks.length} {tasks.length!==1?tr("proj_tasks"):tr("proj_task")}</span>
                                </div>
                                <button onClick={()=>setSelId(isExp?null:proj.id)} style={{ width:"100%",padding:"5px",borderRadius:8,border:`1px solid ${t.cardBdr}`,background:"transparent",color:t.textDim,fontSize:11,cursor:"pointer" }}>
                                    {isExp?tr("proj_hide"):`${tr("proj_show")} ${tasks.length} ${tasks.length!==1?tr("proj_tasks"):tr("proj_task")}`}
                                </button>
                                {isExp&&(
                                    <div style={{ marginTop:8,display:"flex",flexDirection:"column",gap:4 }}>
                                        {!tasks.length&&<div style={{ fontSize:11,color:t.textTiny,textAlign:"center",padding:"10px 0" }}>{tr("link_tasks_hint")}</div>}
                                        {tasks.map(task=>(
                                            <div key={task.id} style={{ display:"flex",alignItems:"center",gap:8,padding:"5px 8px",borderRadius:7,background:task.done?t.tagDone:t.card,border:`1px solid ${task.done?t.tagDoneBdr:t.cardBdr}` }}>
                                                <span style={{ fontSize:11,color:task.done?"#34d399":t.textDim }}>{task.done?"✓":"○"}</span>
                                                <span style={{ flex:1,fontSize:11,color:task.done?t.textDim:t.text,textDecoration:task.done?"line-through":"none",overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap" }}>{task.text}</span>
                                                {task.sourceKey&&<span style={{ fontSize:9,color:t.textTiny }}>{task.sourceKey}</span>}
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                        </div>
                    );
                })}
            </div>

            {archived.length>0&&(
                <div style={{ marginTop:24 }}>
                    <button type="button" onClick={()=>setShowArchived(v=>!v)} aria-expanded={showArchived}
                            style={{ display:"inline-flex",alignItems:"center",gap:8,padding:"8px 14px",marginBottom:10,borderRadius:999,border:`1px solid ${t.inpBdr}`,background:"transparent",color:t.textSub,fontSize:12,cursor:"pointer" }}>
                        📦 {tr("archived_lbl")} ({archived.length})
                        <span aria-hidden="true" style={{ transform:showArchived?"rotate(90deg)":"none",transition:"transform .2s" }}>›</span>
                    </button>
                    {showArchived && archived.map(p=>(
                        <div key={p.id} style={{ display:"flex",alignItems:"center",gap:10,padding:"8px 14px",borderRadius:10,border:`1px solid ${t.cardBdr}`,background:t.card,opacity:0.6,marginBottom:5 }}>
                            <span>{p.emoji}</span><span style={{ flex:1,fontSize:12,color:t.textSub }}>{p.name}</span>
                            <button onClick={()=>onUpdateProject(p.id,{archived:false})} style={{ fontSize:11,color:"rgb(var(--acc))",background:"none",border:"1px solid rgba(var(--acc),0.3)",borderRadius:6,padding:"2px 8px",cursor:"pointer" }}>{tr("restore_btn")}</button>
                            <button onClick={()=>onDeleteProject(p.id)} className="db" style={s.delBtn}>✕</button>
                        </div>
                    ))}
                </div>
            )}

            {showAdd&&(
                <div onClick={e=>{ if(e.target===e.currentTarget){ setShowAdd(false); setEditProj(null); } }} style={{ position:"fixed",inset:0,zIndex:998,background:"rgba(0,0,0,0.55)",backdropFilter:"blur(8px)",WebkitBackdropFilter:"blur(8px)",display:"flex",alignItems:"center",justifyContent:"center",padding:20 }}>
                    <div style={{ width:"100%",maxWidth:440,background:t.glass,border:`1px solid ${t.glassBdr}`,borderRadius:18,backdropFilter:"blur(24px)",WebkitBackdropFilter:"blur(24px)",boxShadow:"0 24px 80px rgba(0,0,0,0.5)",overflow:"hidden" }}>
                        <div style={{ padding:"14px 18px",borderBottom:`1px solid ${t.divider}`,display:"flex",alignItems:"center",justifyContent:"space-between" }}>
                            <span style={{ fontSize:15,fontWeight:700,color:t.text }}>{editProj?tr("edit_proj_title"):tr("new_proj_title")}</span>
                            <button onClick={()=>{ setShowAdd(false); setEditProj(null); }} style={{ background:"none",border:"none",color:t.textSub,cursor:"pointer",fontSize:16 }}>✕</button>
                        </div>
                        <div style={{ padding:"16px 18px",display:"flex",flexDirection:"column",gap:10 }}>
                            <div style={{ display:"flex",gap:8 }}>
                                <input value={pEmoji} onChange={e=>setPEmoji(e.target.value)} style={{ ...s.input,width:56,textAlign:"center",fontSize:18,padding:"8px" }}/>
                                <input value={pName} onChange={e=>setPName(e.target.value)} style={{ ...s.input,flex:1 }} placeholder={tr("proj_name_ph")} autoFocus/>
                            </div>
                            <div><div style={{ fontSize:11,color:t.textDim,marginBottom:6 }}>{tr("color_lbl")}</div><div style={{ display:"flex",gap:5,flexWrap:"wrap" }}>{COURSE_COLORS.map(col=><button key={col} onClick={()=>setPColor(col)} style={{ width:22,height:22,borderRadius:"50%",background:col,border:`3px solid ${pColor===col?"white":"transparent"}`,cursor:"pointer" }}/>)}</div></div>
                            <div><div style={{ fontSize:11,color:t.textDim,marginBottom:4 }}>{tr("deadline_opt")}</div><input type="date" value={pDeadline} onChange={e=>setPDL(e.target.value)} style={s.input}/></div>
                            <textarea value={pDesc} onChange={e=>setPDesc(e.target.value)} style={{ ...s.input,resize:"vertical",minHeight:55 }} placeholder={tr("desc_ph")}/>
                        </div>
                        <div style={{ padding:"12px 18px",borderTop:`1px solid ${t.divider}`,display:"flex",gap:8,justifyContent:"flex-end" }}>
                            <button onClick={()=>{ setShowAdd(false); setEditProj(null); }} style={{ padding:"9px 16px",borderRadius:10,border:`1px solid ${t.inpBdr}`,background:"transparent",color:t.textSub,cursor:"pointer",fontSize:13 }}>{tr("cancel")}</button>
                            <button className="bg" onClick={save} style={s.addBtn}>{editProj?tr("edit_course_btn"):tr("create_btn")}</button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
