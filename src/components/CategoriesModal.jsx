import { useState } from "react";
import { BUDGET_CATS_DATA, CATEGORIES, DEFAULT_BUDGET_CATS, defaultCatLabel } from "../lib/categories.js";
import { L, _LANG, tr } from "../lib/i18n.js";
import { uid } from "../lib/utils.js";

// ── CategoriesModal ───────────────────────────────────────────────────────────

function CategoryListEditor({ title, items, setItems, usage, s, t }) {
    const upd = (i, patch) => setItems(items.map((c, j) => j === i ? { ...c, ...patch } : c));
    const move = (i, d) => { const j = i + d; if (j < 0 || j >= items.length) return; const a = [...items]; [a[i], a[j]] = [a[j], a[i]]; setItems(a); };
    return (
        <div style={{ display:"grid", gap:6 }}>
            <div style={{ fontSize:11, fontWeight:800, color:t.textDim, textTransform:"uppercase", letterSpacing:"0.8px" }}>{title}</div>
            {items.map((c, i) => (
                <div key={c.id} style={{ display:"flex", gap:6, alignItems:"center" }}>
                    <input value={c.icon} onChange={e=>upd(i,{ icon:e.target.value })} style={{ ...s.input, width:46, textAlign:"center", fontSize:16, padding:"5px" }} />
                    <input value={c.label} onChange={e=>upd(i,{ label:e.target.value })} style={{ ...s.input, flex:1, padding:"6px 10px", fontSize:13 }} />
                    <input type="color" value={c.color} onChange={e=>upd(i,{ color:e.target.value })}
                           style={{ width:34, height:30, border:`1px solid ${t.inpBdr}`, borderRadius:8, background:"transparent", padding:2, cursor:"pointer" }} />
                    <span style={{ fontSize:10, color:t.textTiny, width:34, textAlign:"right" }} title={L("Éléments utilisant cette catégorie","Items using this category")}>{usage[c.id] || 0}</span>
                    <button onClick={()=>move(i,-1)} style={{ background:"none", border:"none", color:t.textSub, cursor:"pointer", fontSize:11 }}>▲</button>
                    <button onClick={()=>move(i,1)} style={{ background:"none", border:"none", color:t.textSub, cursor:"pointer", fontSize:11 }}>▼</button>
                    <button disabled={items.length <= 1} onClick={()=>setItems(items.filter((_,j)=>j!==i))}
                            style={{ background:"none", border:"none", color:t.delColor, cursor:items.length<=1?"default":"pointer", fontSize:13, opacity:items.length<=1?0.2:0.7 }}>✕</button>
                </div>
            ))}
            <button onClick={()=>setItems([...items, { id:"c_" + uid(), icon:"🏷️", label:L("Nouvelle catégorie","New category"), color:"#94a3b8" }])}
                    style={{ justifySelf:"start", fontSize:12, color:"rgb(var(--acc-mid))", background:"none", border:"1px dashed rgba(167,139,250,0.5)", borderRadius:8, padding:"5px 12px", cursor:"pointer" }}>
                + {L("Ajouter","Add")}
            </button>
        </div>
    );
}

export function CategoriesModal({ taskUsage, budgetUsage, onSave, onClose, s, t }) {
    const [tasks, setTasks]   = useState(() => CATEGORIES.map(c => ({ id:c.id, icon:c.icon, label:c.label, color:c.color })));
    const [budget, setBudget] = useState(() => BUDGET_CATS_DATA.map(c => ({ id:c.id, icon:c.icon, label:_LANG==="fr"?c.fr:c.en, color:c.color })));
    const removedTask   = CATEGORIES.filter(c => !tasks.some(x => x.id === c.id));
    const removedBudget = BUDGET_CATS_DATA.filter(c => !budget.some(x => x.id === c.id));
    const handleSave = () => {
        const used = [...removedTask.filter(c=>taskUsage[c.id]), ...removedBudget.filter(c=>budgetUsage[c.id])];
        if (used.length && !window.confirm(L(
            `Les éléments des catégories supprimées (${used.map(c=>c.label||c.fr).join(", ")}) seront déplacés dans la première catégorie de la liste. Continuer ?`,
            `Items in deleted categories (${used.map(c=>c.label||c.en).join(", ")}) will move to the first category of the list. Continue?`))) return;
        // A default category whose label wasn't changed keeps an empty label, so it stays translated.
        const clean = (list, defLabel) => list.map(c => ({ ...c, label: c.label.trim() === defLabel(c.id) ? "" : c.label.trim() }));
        onSave({
            tasks: clean(tasks, defaultCatLabel),
            budget: clean(budget, id => { const d = DEFAULT_BUDGET_CATS.find(x=>x.id===id); return d ? (_LANG==="fr"?d.fr:d.en) : null; }),
            removedTask: removedTask.map(c=>c.id), removedBudget: removedBudget.map(c=>c.id),
        });
    };
    return (
        <div onClick={e=>{ if (e.target===e.currentTarget) onClose(); }}
             style={{ position:"fixed", inset:0, zIndex:1000, background:"rgba(0,0,0,0.6)", backdropFilter:"blur(8px)", display:"flex", alignItems:"center", justifyContent:"center", padding:20 }}>
            <div style={{ background:t.card, border:`1px solid ${t.cardBdr}`, borderRadius:20, padding:"22px 24px", width:"100%", maxWidth:560, maxHeight:"85vh", overflowY:"auto", display:"grid", gap:18 }}>
                <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center" }}>
                    <span style={{ fontSize:15, fontWeight:700, color:t.text }}>🏷️ {L("Catégories","Categories")}</span>
                    <button onClick={onClose} style={{ background:"none", border:"none", cursor:"pointer", color:t.textDim, fontSize:18 }}>✕</button>
                </div>
                <CategoryListEditor title={L("Tâches & To-Do","Tasks & To-Do")} items={tasks} setItems={setTasks} usage={taskUsage} s={s} t={t} />
                <CategoryListEditor title={L("Budget (dépenses)","Budget (expenses)")} items={budget} setItems={setBudget} usage={budgetUsage} s={s} t={t} />
                <div style={{ display:"flex", gap:10, justifyContent:"space-between", alignItems:"center" }}>
                    <button onClick={()=>{ if (window.confirm(L("Revenir aux catégories par défaut ? Les éléments de tes catégories personnalisées iront dans la première catégorie par défaut.","Reset to default categories? Items in your custom categories will move to the first default category."))) onSave({ tasks:null, budget:null, removedTask:[], removedBudget:[] }); }}
                            style={{ fontSize:11, color:t.textDim, background:"none", border:"none", cursor:"pointer" }}>↺ {L("Par défaut","Defaults")}</button>
                    <div style={{ display:"flex", gap:10 }}>
                        <button onClick={onClose} style={{ padding:"8px 18px", borderRadius:10, border:`1px solid ${t.inpBdr}`, background:"transparent", color:t.textSub, fontSize:13, cursor:"pointer" }}>{tr("cancel")}</button>
                        <button className="bg" onClick={handleSave} style={s.addBtn}>{tr("save_lbl")}</button>
                    </div>
                </div>
            </div>
        </div>
    );
}
