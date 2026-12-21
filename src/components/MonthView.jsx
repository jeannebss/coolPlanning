import { useState } from "react";
import { Checkbox, StatCard } from "./common.jsx";
import { catCol } from "../lib/categories.js";
import { tr } from "../lib/i18n.js";

// ── MonthView ─────────────────────────────────────────────────────────────────

export function MonthView({ tasks, monthLabel, onAdd, onToggle, onRemove, s, t }) {
    const [text, setText] = useState("");
    const canAdd = tasks.length < 3;
    const done   = tasks.filter(x=>x.done).length;

    return (
        <div className="fi">
            <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fit,minmax(140px,1fr))", gap:12, marginBottom:22 }}>
                <StatCard label={tr("priorities_lbl")}  value={`${tasks.length}/3`} color={catCol("maison",t)} delay={0}    t={t} />
                <StatCard label={tr("accomplished")} value={done}                 color={catCol("sport",t)}  delay={0.05} t={t} />
            </div>
            <div className="gc" style={s.card}>
                <div style={s.cardHead}>
                    <span style={s.cardTitle}>{tr("month_card_title")} {monthLabel}</span>
                    <span style={{ fontSize:11, color:t.textDim }}>{done}/{tasks.length} {tr("month_accomplished")}</span>
                </div>
                <div style={{ padding:"16px", display:"flex", flexDirection:"column", gap:10 }}>
                    {[0,1,2].map(i=>{
                        const task=tasks[i];
                        return (
                            <div key={i} className="fu" style={{ display:"flex", alignItems:"center", gap:12, padding:"14px 16px", borderRadius:12, background:task?(task.done?"rgba(52,211,153,0.06)":t.monthSlot):t.monthEmpty, border:`1px solid ${task?(task.done?"rgba(52,211,153,0.2)":t.monthSlotBdr):t.monthEmptyBdr}`, minHeight:54, animationDelay:`${i*0.07}s` }}>
                                <div style={{ width:28, height:28, borderRadius:8, background:task?.done?"rgba(52,211,153,0.15)":"rgba(var(--acc),0.15)", display:"flex", alignItems:"center", justifyContent:"center", flexShrink:0 }}>
                                    <span style={{ fontSize:13, fontWeight:800, color:task?.done?"#34d399":"rgb(var(--acc-mid))" }}>{i+1}</span>
                                </div>
                                {task ? (
                                    <>
                                        <span style={{ flex:1, fontSize:14, fontWeight:600, color:task.done?t.textDim:t.text, textDecoration:task.done?"line-through":"none" }}>{task.text}</span>
                                        <Checkbox done={task.done} color="#34d399" t={t} onToggle={()=>onToggle(task.id)} />
                                        <button className="db" style={s.delBtn} onClick={()=>onRemove(task.id)}>✕</button>
                                    </>
                                ) : (
                                    <span style={{ fontSize:13, color:t.textTiny, fontStyle:"italic" }}>{tr("not_defined")}</span>
                                )}
                            </div>
                        );
                    })}
                </div>
                <div style={{ padding:"0 16px 16px" }}>
                    {canAdd ? (
                        <div style={{ display:"flex", gap:8 }}>
                            <input style={{ ...s.input, flex:1 }} value={text} onChange={e=>setText(e.target.value)}
                                   onKeyDown={e=>{ if(e.key==="Enter"){ onAdd(text); setText(""); } }}
                                   placeholder={tr("month_prio_ph").replace("{n}", tasks.length+1)} />
                            <button className="bg" style={s.addBtn} onClick={()=>{ onAdd(text); setText(""); }}>{tr("add")}</button>
                        </div>
                    ) : (
                        <div style={{ textAlign:"center", padding:"12px", borderRadius:10, background:"rgba(52,211,153,0.08)", border:"1px solid rgba(52,211,153,0.2)", fontSize:13, color:"#34d399" }}>{tr("month_done_msg")}</div>
                    )}
                </div>
            </div>
            <div className="gc" style={{ ...s.card, marginTop:14 }}>
                <div style={{ padding:"14px 20px" }}>
                    <div style={{ fontSize:12, fontWeight:600, color:t.textSub, marginBottom:10 }}>{tr("reminders_title")}</div>
                    {[tr("tip1"),tr("tip2"),tr("tip3")].map((tx,i)=>(
                        <div key={i} style={{ fontSize:12, color:t.textDim, padding:"6px 0", borderBottom:i<2?`1px solid ${t.divider}`:"none" }}>→ {tx}</div>
                    ))}
                </div>
            </div>
        </div>
    );
}
