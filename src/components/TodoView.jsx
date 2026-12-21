import { useState } from "react";
import { StatCard } from "./common.jsx";
import { CATEGORIES, CAT_ICONS, PRIORITIES, catCol, defaultCatId, priCol } from "../lib/categories.js";
import { DAYS_FR } from "../lib/constants.js";
import { L, _LANG, tr } from "../lib/i18n.js";
import { dateToKey, dueInfo } from "../lib/utils.js";

function TodoItemRow({ item, i, p, isEditing, editText, setEditing, setEditText, commitEdit, groupBy, projects, onRemove, onUpdate, onScheduleToDay, s, t }) {
    const [showPicker, setShowPicker] = useState(false);
    const [showMore, setShowMore] = useState(false);
    const due = dueInfo(item.dueDate);
    const proj = projects.find(x => x.id === item.projectId);

    const days7 = Array.from({length:7}, (_,n) => {
        const d = new Date(); d.setDate(d.getDate() + n);
        const dk = dateToKey(d);
        const label = n === 0 ? tr("today_lbl") : n === 1 ? tr("tomorrow_lbl") : DAYS_FR[(d.getDay()+6)%7].slice(0,3)+".";
        const dateStr = d.toLocaleDateString(_LANG==="fr"?"fr-FR":"en-US", {day:"2-digit", month:"2-digit"});
        return { dk, label, dateStr };
    });

    return (
        <div
            draggable
            onDragStart={e => { e.dataTransfer.setData("todoId", item.id); }}
            className="fu"
            style={{ borderRadius:10, marginBottom:4, background:t.card, border:`1px solid ${showPicker?"rgba(var(--acc),0.4)":t.cardBdr}`, animationDelay:`${i*0.03}s`, overflow:"visible" }}>
            <div style={{ display:"flex", alignItems:"center", gap:8, padding:"8px 10px" }}>
                <span style={{ cursor:"grab", color:t.textTiny, fontSize:12, flexShrink:0, userSelect:"none" }}>⠿</span>
                {!groupBy && <span style={{ fontSize:13 }}>{CAT_ICONS[item.cat]}</span>}
                {isEditing
                    ? <input
                        style={{ ...s.input, flex:1, padding:"4px 8px", fontSize:13, height:28 }}
                        value={editText}
                        onChange={e => setEditText(e.target.value)}
                        onKeyDown={e => { if (e.key==="Enter"||e.key==="Escape") commitEdit(item.id); }}
                        onBlur={() => commitEdit(item.id)}
                        autoFocus />
                    : <span
                        onDoubleClick={() => { setEditing(item.id); setEditText(item.text); }}
                        title={tr("double_click")}
                        style={{ flex:1, fontSize:13, color:t.text, cursor:"text", userSelect:"none" }}>
              {item.text}
            </span>
                }
                {proj && <span title={proj.name} style={{ fontSize:10, padding:"2px 7px", borderRadius:20, background:(proj.color||"#60a5fa")+"18", color:proj.color||"#60a5fa", whiteSpace:"nowrap" }}>{proj.emoji||"📁"} {proj.name.length>14?proj.name.slice(0,13)+"…":proj.name}</span>}
                {due && <span title={item.dueDate} style={{ fontSize:10, padding:"2px 7px", borderRadius:20, background:due.color+"18", color:due.color, border:`1px solid ${due.color}40`, whiteSpace:"nowrap", fontWeight:600 }}>⏰ {due.label}</span>}
                {p && <span style={s.badge(priCol(p.id,t))}>{p.label}</span>}
                <button title={L("Échéance & projet","Due date & project")} onClick={e => { e.stopPropagation(); setShowMore(v => !v); setShowPicker(false); }}
                        style={{ background:"none", border:"none", cursor:"pointer", fontSize:12, opacity:showMore||item.dueDate||item.projectId?0.9:0.3, padding:"2px 4px" }}>⚙️</button>
                <button
                    onClick={e => { e.stopPropagation(); setShowPicker(v => !v); setShowMore(false); }}
                    style={{ fontSize:11, padding:"3px 9px", borderRadius:8, border:`1px solid ${showPicker?"rgba(var(--acc),0.6)":"rgba(var(--acc),0.4)"}`, background:showPicker?"rgba(var(--acc),0.2)":"rgba(var(--acc),0.1)", color:"rgb(var(--acc-hi))", cursor:"pointer", fontWeight:600, whiteSpace:"nowrap", flexShrink:0 }}>
                    📅{showPicker ? " ▴" : " ▾"}
                </button>
                <button className="db" style={s.delBtn} onClick={() => onRemove(item.id)}>✕</button>
            </div>
            {showMore && (
                <div style={{ display:"flex", gap:10, padding:"8px 10px 10px", flexWrap:"wrap", alignItems:"center", borderTop:`1px solid ${t.divider}`, fontSize:11, color:t.textSub }}>
                    <label style={{ display:"flex", alignItems:"center", gap:6 }}>
                        ⏰ {L("Échéance","Due")}
                        <input type="date" value={item.dueDate||""} onChange={e=>onUpdate(item.id,{ dueDate:e.target.value||null })} style={{ ...s.input, width:"auto", padding:"4px 8px", fontSize:12 }} />
                    </label>
                    <label style={{ display:"flex", alignItems:"center", gap:6 }}>
                        📁 {L("Projet","Project")}
                        <select value={item.projectId||""} onChange={e=>onUpdate(item.id,{ projectId:e.target.value||null })} style={{ ...s.sel, padding:"4px 8px" }}>
                            <option value="">—</option>
                            {projects.map(pr => <option key={pr.id} value={pr.id}>{pr.emoji||"📁"} {pr.name}</option>)}
                        </select>
                    </label>
                </div>
            )}
            {showPicker && (
                <div style={{ display:"flex", gap:5, padding:"6px 10px 10px", flexWrap:"wrap", borderTop:`1px solid ${t.divider}` }}>
                    {days7.map(({dk, label, dateStr}) => (
                        <button key={dk} onClick={() => { onScheduleToDay(item.id, dk); setShowPicker(false); }}
                                style={{ display:"flex", flexDirection:"column", alignItems:"center", padding:"5px 9px", borderRadius:8, border:`1px solid ${t.cardBdr}`, background:t.inp, cursor:"pointer", color:t.text, fontSize:11, gap:1 }}
                                onMouseEnter={e=>{ e.currentTarget.style.background="rgba(var(--acc),0.15)"; e.currentTarget.style.borderColor="rgba(var(--acc),0.4)"; e.currentTarget.style.color="rgb(var(--acc-hi))"; }}
                                onMouseLeave={e=>{ e.currentTarget.style.background=t.inp; e.currentTarget.style.borderColor=t.cardBdr; e.currentTarget.style.color=t.text; }}>
                            <span style={{ fontWeight:700 }}>{label}</span>
                            <span style={{ fontSize:9, color:t.textDim }}>{dateStr}</span>
                        </button>
                    ))}
                </div>
            )}
        </div>
    );
}

// ── TodoView ──────────────────────────────────────────────────────────────────

export function TodoView({ items, projects = [], onAdd, onRemove, onUpdate, onScheduleToDay, s, t }) {
    const [sortDue, setSortDue] = useState(false);
    const [newDue, setNewDue] = useState("");
    const [text,    setText]    = useState("");
    const [cat,     setCat]     = useState(defaultCatId);
    const [pri,     setPri]     = useState("mid");
    const [groupBy, setGroupBy] = useState(true);
    const [editing, setEditing] = useState(null);
    const [editText, setEditText] = useState("");
    const [filterCat, setFC]    = useState("all");

    const byDue = (a, b) => (a.dueDate||"9999").localeCompare(b.dueDate||"9999");
    const visible0 = filterCat === "all" ? items : items.filter(x => x.cat === filterCat);
    const visible = sortDue ? [...visible0].sort(byDue) : visible0;
    const dueSoon = items.filter(x => { const d = dueInfo(x.dueDate); return d && d.diff <= 7; }).length;
    const addIdea = () => { onAdd(text, cat, pri, newDue ? { dueDate:newDue } : {}); setText(""); setNewDue(""); };

    const groups = groupBy
        ? CATEGORIES.map(c => ({ ...c, items: visible.filter(x => x.cat === c.id) })).filter(g => g.items.length > 0)
        : [{ id:"all", label:tr("all_lbl"), color:"#a78bfa", items: visible }];

    const commitEdit = (id) => {
        if (editText.trim()) onUpdate(id, { text: editText.trim() });
        setEditing(null);
    };

    return (
        <div className="fi">
            {/* Stats */}
            <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fit,minmax(140px,1fr))", gap:12, marginBottom:22 }}>
                <StatCard label={tr("pending_ideas")} value={items.length}                         color="rgb(var(--acc-mid))"          delay={0}    t={t} />
                <StatCard label={tr("categories_count")}       value={new Set(items.map(x=>x.cat)).size}    color={t.isDark===false?"#4338ca":"#818cf8"}  delay={0.05} t={t} />
                <StatCard label={tr("high_priority")}   value={items.filter(x=>x.priority==="high").length} color={priCol("high",t)} delay={0.1} t={t} />
                <StatCard label={L("Échéance ≤ 7 jours","Due within 7 days")} value={dueSoon} color="#f97316" delay={0.15} t={t} />
            </div>

            {/* Add bar */}
            <div className="gc" style={{ ...s.card, marginBottom:18 }}>
                <div style={{ padding:"14px 16px", display:"flex", gap:8, flexWrap:"wrap" }}>
                    <input
                        style={{ ...s.input, flex:1, minWidth:160 }}
                        value={text}
                        onChange={e => setText(e.target.value)}
                        onKeyDown={e => { if (e.key==="Enter") addIdea(); }}
                        placeholder={tr("new_idea_ph")}
                    />
                    <input type="date" title={L("Échéance (optionnel)","Due date (optional)")} value={newDue} onChange={e=>setNewDue(e.target.value)} style={{ ...s.input, width:"auto", padding:"8px 10px", fontSize:12 }} />
                    <select style={s.sel} value={cat} onChange={e => setCat(e.target.value)}>
                        {CATEGORIES.map(c => <option key={c.id} value={c.id}>{CAT_ICONS[c.id]} {c.label}</option>)}
                    </select>
                    <select style={s.sel} value={pri} onChange={e => setPri(e.target.value)}>
                        {PRIORITIES.map(p => <option key={p.id} value={p.id}>{p.label}</option>)}
                    </select>
                    <button className="bg" style={s.addBtn} onClick={addIdea}>{tr("add")}</button>
                </div>
            </div>

            {/* Filters + group toggle */}
            <div style={{ display:"flex", gap:5, flexWrap:"wrap", marginBottom:14, alignItems:"center" }}>
                <button className="fp" onClick={() => setGroupBy(v => !v)}
                        style={{ padding:"4px 12px", borderRadius:20, border:`1px solid ${groupBy?"rgba(var(--acc),0.5)":t.filterBdr}`, background:groupBy?t.filterActive:"transparent", color:groupBy?"rgb(var(--acc-hi))":t.textSub, fontSize:11, cursor:"pointer", fontWeight:500 }}>
                    {groupBy ? tr("by_category") : tr("list_view")}
                </button>
                <button className="fp" onClick={() => setSortDue(v => !v)}
                        style={{ padding:"4px 12px", borderRadius:20, border:`1px solid ${sortDue?"rgba(249,115,22,0.5)":t.filterBdr}`, background:sortDue?"rgba(249,115,22,0.12)":"transparent", color:sortDue?"#f97316":t.textSub, fontSize:11, cursor:"pointer", fontWeight:600 }}>
                    ⏰ {L("Trier par échéance","Sort by due date")}
                </button>
                <span style={{ color:t.divider, margin:"0 4px", lineHeight:"26px" }}>|</span>
                <button className="fp" onClick={() => setFC("all")}
                        style={{ padding:"4px 12px", borderRadius:20, border:`1px solid ${filterCat==="all"?"rgba(var(--acc),0.5)":t.filterBdr}`, background:filterCat==="all"?t.filterActive:"transparent", color:filterCat==="all"?"rgb(var(--acc-hi))":t.textSub, fontSize:11, cursor:"pointer" }}>
                    {tr("all_lbl")}
                </button>
                {CATEGORIES.map(c => {
                    const hasItems = items.some(x => x.cat === c.id);
                    if (!hasItems) return null;
                    const cc = catCol(c.id, t);
                    return (
                        <button key={c.id} className="fp"
                                onClick={() => setFC(c.id)}
                                style={{ padding:"4px 10px", borderRadius:20, border:`1px solid ${filterCat===c.id?cc+"bb":t.filterBdr}`, background:filterCat===c.id?cc+"22":"transparent", color:filterCat===c.id?cc:t.textSub, fontSize:11, cursor:"pointer" }}>
                            {CAT_ICONS[c.id]} {items.filter(x=>x.cat===c.id).length}
                        </button>
                    );
                })}
            </div>

            {/* Items */}
            {visible.length === 0 ? (
                <div style={{ textAlign:"center", color:t.textTiny, padding:"80px 0" }}>
                    <div style={{ fontSize:40, marginBottom:12 }}>📌</div>
                    <div style={{ fontSize:14 }}>{tr("no_todo")}</div>
                </div>
            ) : (
                <div style={{ display:"flex", flexDirection:"column", gap:18 }}>
                    {groups.map(g => (
                        <div key={g.id} className="gc" style={s.card}>
                            {groupBy && (
                                <div style={s.cardHead}>
                                    <span style={{ fontSize:13, fontWeight:700, color:catCol(g.id, t) }}>{CAT_ICONS[g.id]} {g.label}</span>
                                    <span style={{ fontSize:11, color:t.textDim }}>{g.items.length} {g.items.length!==1?tr("proj_tasks"):tr("proj_task")}</span>
                                </div>
                            )}
                            <div style={{ padding:"8px 10px" }}>
                                {g.items.map((item, i) => {
                                    const p = PRIORITIES.find(x => x.id === item.priority);
                                    const isEditing = editing === item.id;
                                    return (
                                        <TodoItemRow key={item.id} item={item} i={i} p={p} isEditing={isEditing} editText={editText}
                                                     setEditing={setEditing} setEditText={setEditText} commitEdit={commitEdit}
                                                     groupBy={groupBy} projects={projects} onRemove={onRemove} onUpdate={onUpdate} onScheduleToDay={onScheduleToDay} s={s} t={t} />
                                    );
                                })}
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}
