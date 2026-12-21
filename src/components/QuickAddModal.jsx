import { useEffect, useRef, useState } from "react";
import { CATEGORIES, CAT_ICONS, PRIORITIES, defaultCatId } from "../lib/categories.js";
import { tr } from "../lib/i18n.js";

// ── QuickAddModal ─────────────────────────────────────────────────────────────

export function QuickAddModal({ tab, setTab, onClose, onAddDay, onAddTodo, s, t }) {
    const [text, setText] = useState("");
    const [cat,  setCat]  = useState(defaultCatId);
    const [pri,  setPri]  = useState("mid");
    const inputRef = useRef(null);

    useEffect(() => { setTimeout(() => inputRef.current?.focus(), 50); }, []);

    const qaTabDefs = [
        { id:"day",  label:tr("today_tab") },
        { id:"todo", label:tr("todo_tab") },
    ];

    const handleAdd = () => {
        if (!text.trim()) return;
        if (tab === "day")  onAddDay(text, cat, pri);
        if (tab === "todo") onAddTodo(text, cat, pri);
        setText("");
        onClose();
    };

    return (
        <div onClick={e=>{ if(e.target===e.currentTarget) onClose(); }}
             style={{ position:"fixed", inset:0, zIndex:998, background:"rgba(0,0,0,0.55)", backdropFilter:"blur(8px)", WebkitBackdropFilter:"blur(8px)", display:"flex", alignItems:"flex-start", justifyContent:"center", paddingTop:100, animation:"fadeIn 0.15s ease" }}>
            <div style={{ width:"100%", maxWidth:500, background:t.glass, border:`1px solid ${t.glassBdr}`, borderRadius:18, backdropFilter:"blur(24px)", WebkitBackdropFilter:"blur(24px)", overflow:"hidden", boxShadow:"0 24px 80px rgba(0,0,0,0.5)", animation:"slideUp 0.2s ease" }}>
                <div style={{ padding:"14px 18px", borderBottom:`1px solid ${t.divider}`, display:"flex", alignItems:"center", justifyContent:"space-between" }}>
                    <span style={{ fontSize:15, fontWeight:700, color:t.text }}>{tr("quick_add_title")}</span>
                    <button onClick={onClose} style={{ background:"none", border:"none", color:t.textSub, cursor:"pointer", fontSize:16 }}>✕</button>
                </div>
                {/* Tabs */}
                <div style={{ display:"flex", gap:4, padding:"10px 14px", borderBottom:`1px solid ${t.divider}` }}>
                    {qaTabDefs.map(({id,label}) => (
                        <button key={id} onClick={() => setTab(id)}
                                style={{ padding:"6px 14px", borderRadius:20, border:`1px solid ${tab===id?"rgba(var(--acc),0.5)":t.filterBdr}`, background:tab===id?t.filterActive:"transparent", color:tab===id?"rgb(var(--acc-hi))":t.textSub, fontSize:12, cursor:"pointer", fontWeight:tab===id?600:400 }}>
                            {label}
                        </button>
                    ))}
                </div>
                {/* Input area */}
                <div style={{ padding:"16px 18px", display:"flex", flexDirection:"column", gap:10 }}>
                    <input ref={inputRef}
                           style={{ ...s.input, fontSize:14 }}
                           value={text}
                           onChange={e => setText(e.target.value)}
                           onKeyDown={e => { if (e.key==="Enter") handleAdd(); if (e.key==="Escape") onClose(); }}
                           placeholder={tab==="day"?tr("day_task_ph"):tr("todo_ph")} />
                    <div style={{ display:"flex", gap:8 }}>
                        <select style={{ ...s.sel, flex:1 }} value={cat} onChange={e=>setCat(e.target.value)}>
                            {CATEGORIES.map(c=><option key={c.id} value={c.id}>{CAT_ICONS[c.id]} {c.label}</option>)}
                        </select>
                        <select style={{ ...s.sel, flex:1 }} value={pri} onChange={e=>setPri(e.target.value)}>
                            {PRIORITIES.map(p=><option key={p.id} value={p.id}>{p.label}</option>)}
                        </select>
                        <button className="bg" style={s.addBtn} onClick={handleAdd}>{tr("add")}</button>
                    </div>
                </div>
                <div style={{ padding:"8px 18px 12px", display:"flex", gap:16, color:t.textTiny, fontSize:10 }}>
                    <span>{tr("shortcut_add")}</span><span>{tr("shortcut_close")}</span><span style={{ marginLeft:"auto" }}>{tr("shortcut_n")}</span>
                </div>
            </div>
        </div>
    );
}
