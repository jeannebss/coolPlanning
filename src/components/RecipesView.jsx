import { useRef, useState } from "react";
import { EmptyState } from "./common.jsx";
import { L, _LANG, tr } from "../lib/i18n.js";
import { MEAL_SLOTS, RECIPE_EMOJIS, RECIPE_TAGS, buildShoppingList, scaleIngredient, shoppingItemLabel } from "../lib/recipes.js";
import { dateToKey, getTodayKey, localDate, randomItem, uid } from "../lib/utils.js";

function ShoppingListPanel({ meals, recipes, shopping, onUpdateShopping, onRemoveMeal, s, t }) {
    const [days, setDays] = useState(7);
    const [extra, setExtra] = useState("");
    const today = getTodayKey();
    const range = Array.from({ length:days }, (_, i) => { const d = localDate(today); d.setDate(d.getDate() + i); return dateToKey(d); });
    const planned = range.flatMap(dk => (meals[dk] || []).map(m => ({ ...m, dk })));
    const items = buildShoppingList(planned, recipes);
    const checked = shopping.checked || {};
    const extras = shopping.extras || [];
    const toggle = key => onUpdateShopping({ checked:{ ...checked, [key]:!checked[key] } });
    const addExtra = () => { if (!extra.trim()) return; onUpdateShopping({ extras:[...extras, { id:uid(), text:extra.trim(), done:false }] }); setExtra(""); };
    const remaining = items.filter(it => !checked[it.key]).length + extras.filter(x => !x.done).length;
    const copy = () => {
        const lines = [...items.filter(it => !checked[it.key]).map(shoppingItemLabel), ...extras.filter(x => !x.done).map(x => x.text)];
        navigator.clipboard?.writeText(lines.map(l => "• " + l).join("\n"));
    };
    const col = "#f97316";
    const dayLbl = dk => dk === today ? tr("today_lbl") : localDate(dk).toLocaleDateString(_LANG==="fr"?"fr-FR":"en-US", { weekday:"short", day:"numeric" });
    const row = (key, label, done, onToggle, sub, onDelete) => (
        <div key={key} onClick={onToggle} style={{ display:"flex", alignItems:"center", gap:9, padding:"6px 8px", borderRadius:8, cursor:"pointer" }}>
            <span style={{ width:15, height:15, borderRadius:4, border:`2px solid ${done?"#34d399":col}`, background:done?"#34d399":"transparent", flexShrink:0, display:"flex", alignItems:"center", justifyContent:"center", color:"#fff", fontSize:10 }}>{done?"✓":""}</span>
            <span style={{ flex:1, fontSize:13, color:done?t.textDim:t.text, textDecoration:done?"line-through":"none" }}>{label}</span>
            {sub && <span style={{ fontSize:10, color:t.textTiny, maxWidth:"40%", overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap" }}>{sub}</span>}
            {onDelete && <button onClick={e=>{ e.stopPropagation(); onDelete(); }} style={{ background:"none", border:"none", color:t.delColor, cursor:"pointer", fontSize:12, opacity:0.5 }}>✕</button>}
        </div>
    );
    return (
        <div className="gc fu" style={{ ...s.card, border:`1px solid ${col}44`, padding:"14px 16px", display:"grid", gap:12 }}>
            <div style={{ display:"flex", alignItems:"center", gap:8, flexWrap:"wrap" }}>
                <span style={{ fontSize:14, fontWeight:800, color:t.text }}>🛒 {L("Liste de courses","Shopping list")}</span>
                <span style={{ fontSize:11, color:t.textDim }}>{remaining} {L("à acheter","to buy")}</span>
                <select value={days} onChange={e=>setDays(Number(e.target.value))} style={{ ...s.sel, padding:"4px 8px", fontSize:11, marginLeft:"auto" }}>
                    {[3,7,14].map(n => <option key={n} value={n}>{L(`${n} prochains jours`,`next ${n} days`)}</option>)}
                </select>
                <button onClick={copy} style={{ padding:"4px 10px", borderRadius:8, border:`1px solid ${t.inpBdr}`, background:"transparent", color:t.textSub, fontSize:11, cursor:"pointer" }}>📋 {L("Copier","Copy")}</button>
                <button onClick={()=>onUpdateShopping({ checked:{}, extras:extras.filter(x=>!x.done) })} style={{ padding:"4px 10px", borderRadius:8, border:`1px solid ${t.inpBdr}`, background:"transparent", color:t.textSub, fontSize:11, cursor:"pointer" }}>↺ {L("Vider les cochés","Clear checked")}</button>
            </div>

            {planned.length === 0
                ? <div style={{ fontSize:12, color:t.textDim }}>{L("Aucun repas planifié sur cette période — utilise 📅 sur une recette.","No meals planned in this period — use 📅 on a recipe.")}</div>
                : (
                    <div style={{ display:"flex", flexWrap:"wrap", gap:6 }}>
                        {planned.map(m => (
                            <span key={m.dk + m.id} style={{ fontSize:11, padding:"3px 8px", borderRadius:20, background:col+"14", border:`1px solid ${col}33`, color:t.textSub, display:"inline-flex", gap:5, alignItems:"center" }}>
                                <strong style={{ color:col }}>{dayLbl(m.dk)}</strong>{m.slot ? MEAL_SLOTS[m.slot]?.icon : ""} {m.emoji} {m.name}{m.servings ? ` · ${m.servings}p` : ""}
                                <span onClick={()=>onRemoveMeal(m.dk, m.id)} style={{ cursor:"pointer", color:t.delColor, opacity:0.6 }}>✕</span>
                            </span>
                        ))}
                    </div>
                )}

            <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fill,minmax(230px,1fr))", gap:2 }}>
                {items.map(it => row(it.key, shoppingItemLabel(it), !!checked[it.key], ()=>toggle(it.key), [...it.recipes].join(", ")))}
                {extras.map(x => row(x.id, x.text, x.done, ()=>onUpdateShopping({ extras:extras.map(y=>y.id===x.id?{...y,done:!y.done}:y) }), L("ajouté","added"), ()=>onUpdateShopping({ extras:extras.filter(y=>y.id!==x.id) })))}
            </div>
            <div style={{ display:"flex", gap:8 }}>
                <input value={extra} onChange={e=>setExtra(e.target.value)} onKeyDown={e=>{ if (e.key==="Enter") addExtra(); }}
                       placeholder={L("Ajouter un article (lessive, café…)","Add an item (detergent, coffee…)")} style={{ ...s.input, padding:"6px 10px", fontSize:12 }} />
                <button onClick={addExtra} style={{ padding:"6px 14px", borderRadius:8, border:`1px solid ${col}66`, background:col+"18", color:col, fontSize:12, fontWeight:700, cursor:"pointer" }}>+</button>
            </div>
        </div>
    );
}

export function RecipesView({ recipes, meals, shopping, onAdd, onUpdate, onDelete, onAddMeal, onRemoveMeal, onUpdateShopping, s, t }) {
    const [showShopping, setShowShopping] = useState(false);
    const [portions, setPortions] = useState({}); // recipeId → servings shown
    const [planSlot, setPlanSlot] = useState("dinner");
    const today = getTodayKey();
    // how many times each recipe was cooked: planned meals up to today + manual "+1"
    const cookedStats = {};
    Object.entries(meals).forEach(([dk, list]) => { if (dk > today) return; (list||[]).forEach(m => {
        if (!m.recipeId) return;
        const st = cookedStats[m.recipeId] || (cookedStats[m.recipeId] = { n:0, last:null });
        st.n += 1; if (!st.last || dk > st.last) st.last = dk;
    }); });
    const cookedCount = r => (cookedStats[r.id]?.n || 0) + (r.cookedExtra || 0);
    const lastCooked  = r => [cookedStats[r.id]?.last, r.lastCooked].filter(Boolean).sort().pop();
    const shownServings = r => portions[r.id] || r.servings || null;
    const [query, setQuery]       = useState("");
    const [showForm, setShowForm] = useState(false);
    const [editId, setEditId]     = useState(null);
    const [expanded, setExpanded] = useState({});
    const [planning, setPlanning] = useState(null);

    const emptyForm = { name:"", emoji:"🍽️", tags:[], prepTime:"", servings:"", ingredients:[""], steps:[""], note:"" };
    const [form, setForm] = useState(emptyForm);

    const q = query.trim().toLowerCase();
    const filtered = recipes
        .filter(r => !q || r.name.toLowerCase().includes(q)
            || (r.tags||[]).some(tg=>tg.toLowerCase().includes(q))
            || (r.ingredients||[]).some(i=>i.toLowerCase().includes(q)))
        .sort((a, b) => a.name.localeCompare(b.name, "fr"));

    const openEdit = r => {
        setForm({ name:r.name, emoji:r.emoji||"🍽️", tags:r.tags||[], prepTime:r.prepTime||"", servings:r.servings||"", ingredients:r.ingredients.length?r.ingredients:[""], steps:r.steps.length?r.steps:[""], note:r.note||"" });
        setEditId(r.id); setShowForm(true);
    };

    const handleSave = () => {
        if (!form.name.trim()) return;
        const r = { id:editId||uid(), name:form.name.trim(), emoji:form.emoji, tags:form.tags, prepTime:form.prepTime?Number(form.prepTime):null, servings:form.servings?Number(form.servings):null, ingredients:form.ingredients.filter(i=>i.trim()), steps:form.steps.filter(s=>s.trim()), note:form.note, createdAt:editId?(recipes.find(r=>r.id===editId)?.createdAt||getTodayKey()):getTodayKey() };
        editId ? onUpdate(editId, r) : onAdd(r);
        setShowForm(false); setEditId(null); setForm(emptyForm);
    };

    const planDays = Array.from({length:7},(_,i)=>{ const d=new Date(); d.setDate(d.getDate()+i); return { dk:dateToKey(d), label:i===0?tr("today_lbl"):i===1?tr("tomorrow_lbl"):d.toLocaleDateString(_LANG==="fr"?"fr-FR":"en-US",{weekday:"short",day:"numeric"}) }; });

    const ingRefs  = useRef([]);
    const stepRefs = useRef([]);
    const setIngredient = (i,v) => setForm(f=>({ ...f, ingredients:f.ingredients.map((x,j)=>j===i?v:x) }));
    const addIngredient = (afterIdx) => { setForm(f=>({ ...f, ingredients:[...f.ingredients,""] })); setTimeout(()=>ingRefs.current[afterIdx+1]?.focus(), 30); };
    const delIngredient = i     => setForm(f=>({ ...f, ingredients:f.ingredients.filter((_,j)=>j!==i) }));
    const setStep       = (i,v) => setForm(f=>({ ...f, steps:f.steps.map((x,j)=>j===i?v:x) }));
    const addStep       = (afterIdx) => { setForm(f=>({ ...f, steps:[...f.steps,""] })); setTimeout(()=>stepRefs.current[afterIdx+1]?.focus(), 30); };
    const delStep       = i     => setForm(f=>({ ...f, steps:f.steps.filter((_,j)=>j!==i) }));
    const toggleTag     = tg    => setForm(f=>({ ...f, tags:f.tags.includes(tg)?f.tags.filter(x=>x!==tg):[...f.tags,tg] }));

    const col = "#f97316";

    return (
        <div className="fi" style={{ display:"grid", gap:14 }}>
            {/* Header bar */}
            <div style={{ display:"flex", gap:10, alignItems:"center" }}>
                <div style={{ position:"relative", flex:1 }}>
                    <span style={{ position:"absolute", left:12, top:"50%", transform:"translateY(-50%)", fontSize:14, color:t.textDim, pointerEvents:"none" }}>🔍</span>
                    <input value={query} onChange={e=>setQuery(e.target.value)} placeholder={tr("search_recipe")} style={{ ...s.input, paddingLeft:36, fontSize:13 }} />
                </div>
                <button title={L("Recette au hasard","Random recipe")} onClick={()=>{
                            if (!filtered.length) return;
                            const r = randomItem(filtered);
                            setExpanded({ [r.id]:true });
                            setTimeout(()=>document.getElementById("recipe-"+r.id)?.scrollIntoView({ behavior:"smooth", block:"center" }), 50);
                        }}
                        style={{ padding:"9px 12px", borderRadius:10, border:`1px solid ${t.inpBdr}`, background:"transparent", color:t.textSub, fontSize:14, cursor:"pointer" }}>🎲</button>
                <button onClick={()=>setShowShopping(v=>!v)}
                        style={{ padding:"9px 14px", borderRadius:10, border:`1px solid ${showShopping?"rgba(249,115,22,0.5)":t.inpBdr}`, background:showShopping?"rgba(249,115,22,0.12)":"transparent", color:showShopping?col:t.textSub, fontSize:13, fontWeight:700, cursor:"pointer", whiteSpace:"nowrap" }}>
                    🛒 {L("Courses","Shopping")}
                </button>
                <button onClick={()=>{ setForm(emptyForm); setEditId(null); setShowForm(true); }}
                        style={{ padding:"9px 18px", borderRadius:10, border:"1px solid rgba(249,115,22,0.4)", background:"rgba(249,115,22,0.12)", color:col, fontSize:13, fontWeight:700, cursor:"pointer", whiteSpace:"nowrap" }}>
                    {tr("add_recipe_btn")}
                </button>
            </div>

            {showShopping && <ShoppingListPanel meals={meals} recipes={recipes} shopping={shopping} onUpdateShopping={onUpdateShopping} onRemoveMeal={onRemoveMeal} s={s} t={t} />}

            {/* Recipe cards */}
            {filtered.length === 0
                ? <EmptyState t={t} padding={40} fontSize={13}>{q?tr("no_recipe_found"):tr("no_recipes")}</EmptyState>
                : filtered.map(r => {
                    const isOpen = !!expanded[r.id];
                    const isPlanning = planning === r.id;
                    return (
                        <div key={r.id} id={"recipe-"+r.id} className="gc" style={{ ...s.card, border:`1px solid ${isOpen?"rgba(249,115,22,0.3)":t.cardBdr}`, transition:"border-color 0.2s" }}>
                            {/* Card header */}
                            <div style={{ display:"flex", alignItems:"center", gap:12, padding:"14px 16px", cursor:"pointer" }} onClick={()=>setExpanded(e=>({...e,[r.id]:!e[r.id]}))}>
                                <span style={{ fontSize:28, flexShrink:0 }}>{r.emoji||"🍽️"}</span>
                                <div style={{ flex:1, minWidth:0 }}>
                                    <div style={{ fontSize:14, fontWeight:700, color:t.text }}>{r.name}</div>
                                    <div style={{ display:"flex", flexWrap:"wrap", gap:4, marginTop:4 }}>
                                        {(r.tags||[]).map(tg=><span key={tg} style={{ fontSize:10, padding:"1px 7px", borderRadius:20, background:"rgba(249,115,22,0.1)", color:col, border:"1px solid rgba(249,115,22,0.2)" }}>{tg}</span>)}
                                        {r.prepTime && <span style={{ fontSize:10, color:t.textDim }}>⏱ {r.prepTime} min</span>}
                                        {r.servings && <span style={{ fontSize:10, color:t.textDim }}>👥 {r.servings}</span>}
                                        {cookedCount(r) > 0 && <span style={{ fontSize:10, color:t.textDim }} title={lastCooked(r) ? L("Dernière fois : ","Last time: ") + lastCooked(r) : ""}>👨‍🍳 {L(`cuisinée ${cookedCount(r)} fois`, `cooked ${cookedCount(r)}×`)}</span>}
                                    </div>
                                </div>
                                <div style={{ display:"flex", gap:6, alignItems:"center" }}>
                                    <button onClick={e=>{e.stopPropagation();setPlanning(isPlanning?null:r.id);}} title={tr("plan_btn")}
                                            style={{ padding:"5px 11px", borderRadius:8, border:`1px solid ${isPlanning?"rgba(249,115,22,0.5)":t.inpBdr}`, background:isPlanning?"rgba(249,115,22,0.12)":"transparent", color:isPlanning?col:t.textSub, fontSize:12, cursor:"pointer", fontWeight:600 }}>
                                        📅
                                    </button>
                                    <button onClick={e=>{e.stopPropagation();openEdit(r);}} style={{ background:"none", border:"none", cursor:"pointer", fontSize:13, color:t.textDim, padding:"4px" }}>✏️</button>
                                    <button onClick={e=>{e.stopPropagation();onDelete(r.id);}} style={{ background:"none", border:"none", cursor:"pointer", fontSize:13, color:t.delColor, padding:"4px" }}>✕</button>
                                    <span style={{ fontSize:11, color:t.textDim }}>{isOpen?"▲":"▼"}</span>
                                </div>
                            </div>

                            {/* Plan day picker */}
                            {isPlanning && (
                                <div style={{ padding:"8px 16px 12px", borderTop:`1px solid ${t.divider}`, display:"flex", flexWrap:"wrap", gap:6 }}>
                                    <div style={{ width:"100%", display:"flex", alignItems:"center", gap:6, marginBottom:2 }}>
                                        <span style={{ fontSize:11, color:t.textDim }}>{tr("schedule_for")}</span>
                                        {Object.entries(MEAL_SLOTS).map(([id,sl]) => (
                                            <button key={id} onClick={()=>setPlanSlot(id)}
                                                    style={{ padding:"2px 9px", borderRadius:20, fontSize:11, cursor:"pointer", border:`1px solid ${planSlot===id?"rgba(249,115,22,0.5)":t.inpBdr}`, background:planSlot===id?"rgba(249,115,22,0.12)":"transparent", color:planSlot===id?col:t.textSub }}>
                                                {sl.icon} {sl.label()}
                                            </button>
                                        ))}
                                        {shownServings(r) && <span style={{ fontSize:11, color:t.textDim, marginLeft:"auto" }}>👥 {shownServings(r)}</span>}
                                    </div>
                                    {planDays.map(({dk,label})=>{
                                        const already = (meals[dk]||[]).some(m=>m.recipeId===r.id && (m.slot||"dinner")===planSlot);
                                        return (
                                            <button key={dk} onClick={()=>{ if(!already){ onAddMeal(dk,{id:uid(),recipeId:r.id,name:r.name,emoji:r.emoji||"🍽️",prepTime:r.prepTime,slot:planSlot,servings:shownServings(r)}); } setPlanning(null); }}
                                                    style={{ padding:"5px 12px", borderRadius:8, fontSize:11, cursor:already?"default":"pointer", fontWeight:600,
                                                        border:`1px solid ${already?"rgba(52,211,153,0.3)":"rgba(249,115,22,0.3)"}`,
                                                        background:already?"rgba(52,211,153,0.08)":"rgba(249,115,22,0.08)",
                                                        color:already?"#34d399":col }}>
                                                {label}{already?" ✓":""}
                                            </button>
                                        );
                                    })}
                                </div>
                            )}

                            {/* Expanded content */}
                            {isOpen && (
                                <div style={{ padding:"12px 18px 16px", borderTop:`1px solid ${t.divider}`, display:"grid", gap:14 }}>
                                    <div style={{ display:"flex", alignItems:"center", gap:10, flexWrap:"wrap" }}>
                                        {r.servings ? (
                                            <div style={{ display:"flex", alignItems:"center", gap:6, fontSize:12, color:t.textSub }}>
                                                👥 {L("Portions","Servings")}
                                                <button onClick={()=>setPortions(p=>({ ...p, [r.id]:Math.max(1,(shownServings(r)||1)-1) }))} style={{ width:24, height:24, borderRadius:6, border:`1px solid ${t.inpBdr}`, background:"transparent", color:t.text, cursor:"pointer" }}>−</button>
                                                <strong style={{ color:t.text, minWidth:16, textAlign:"center" }}>{shownServings(r)}</strong>
                                                <button onClick={()=>setPortions(p=>({ ...p, [r.id]:(shownServings(r)||1)+1 }))} style={{ width:24, height:24, borderRadius:6, border:`1px solid ${t.inpBdr}`, background:"transparent", color:t.text, cursor:"pointer" }}>+</button>
                                                {shownServings(r)!==r.servings && <span style={{ fontSize:10, color:t.textTiny }}>({L("recette pour","recipe for")} {r.servings})</span>}
                                            </div>
                                        ) : <span style={{ fontSize:11, color:t.textTiny }}>{L("Ajoute un nombre de portions (✏️) pour pouvoir les ajuster.","Add a number of servings (✏️) to scale it.")}</span>}
                                        <button onClick={()=>onUpdate(r.id,{ cookedExtra:(r.cookedExtra||0)+1, lastCooked:today })}
                                                style={{ marginLeft:"auto", padding:"4px 10px", borderRadius:8, border:`1px solid ${col}55`, background:"transparent", color:col, fontSize:11, cursor:"pointer", fontWeight:600 }}>
                                            👨‍🍳 {L("Je l'ai cuisinée","I cooked it")} ({cookedCount(r)})
                                        </button>
                                    </div>
                                    {r.ingredients.length > 0 && (
                                        <div>
                                            <div style={{ fontSize:11, fontWeight:700, color:col, marginBottom:8, textTransform:"uppercase", letterSpacing:"0.7px" }}>{tr("ingredients_lbl")}</div>
                                            <ul style={{ margin:0, padding:"0 0 0 18px", display:"grid", gap:4 }}>
                                                {r.ingredients.map((ing,i)=><li key={i} style={{ fontSize:13, color:t.text }}>{r.servings ? scaleIngredient(ing, shownServings(r)/r.servings) : ing}</li>)}
                                            </ul>
                                        </div>
                                    )}
                                    {r.steps.length > 0 && (
                                        <div>
                                            <div style={{ fontSize:11, fontWeight:700, color:col, marginBottom:8, textTransform:"uppercase", letterSpacing:"0.7px" }}>{tr("steps_lbl")}</div>
                                            <ol style={{ margin:0, padding:"0 0 0 18px", display:"grid", gap:6 }}>
                                                {r.steps.map((st,i)=><li key={i} style={{ fontSize:13, color:t.text, lineHeight:1.5 }}>{st}</li>)}
                                            </ol>
                                        </div>
                                    )}
                                    {r.note && <div style={{ fontSize:12, color:t.textDim, fontStyle:"italic", borderLeft:`2px solid ${col}44`, paddingLeft:10 }}>{r.note}</div>}
                                </div>
                            )}
                        </div>
                    );
                })
            }

            {/* Add/Edit form modal */}
            {showForm && (
                <div style={{ position:"fixed", inset:0, zIndex:1000, background:"rgba(0,0,0,0.6)", backdropFilter:"blur(8px)", display:"flex", alignItems:"center", justifyContent:"center", padding:20 }}
                     onClick={e=>{ if(e.target===e.currentTarget){setShowForm(false);setEditId(null);} }}>
                    <div style={{ background:t.card, border:`1px solid ${t.cardBdr}`, borderRadius:20, padding:"24px 26px", width:"100%", maxWidth:520, maxHeight:"85vh", overflowY:"auto", display:"grid", gap:14 }}>
                        <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center" }}>
                            <span style={{ fontSize:15, fontWeight:700, color:t.text }}>{editId?tr("edit_recipe"):tr("recipe_new_title")}</span>
                            <button onClick={()=>{setShowForm(false);setEditId(null);}} style={{ background:"none",border:"none",cursor:"pointer",color:t.textDim,fontSize:18 }}>✕</button>
                        </div>

                        {/* Emoji picker */}
                        <div>
                            <div style={{ fontSize:11, color:t.textDim, marginBottom:6 }}>{tr("icon_lbl")}</div>
                            <div style={{ display:"flex", flexWrap:"wrap", gap:6, marginBottom:8 }}>
                                {RECIPE_EMOJIS.map(em=>(
                                    <button key={em} onClick={()=>setForm(f=>({...f,emoji:em}))}
                                            style={{ fontSize:20, padding:"4px 6px", borderRadius:8, border:`1px solid ${form.emoji===em?"rgba(249,115,22,0.5)":t.cardBdr}`, background:form.emoji===em?"rgba(249,115,22,0.12)":"transparent", cursor:"pointer" }}>{em}</button>
                                ))}
                            </div>
                            <div style={{ display:"flex", alignItems:"center", gap:8 }}>
                                <span style={{ fontSize:11, color:t.textDim, whiteSpace:"nowrap" }}>{tr("or_enter")}</span>
                                <input value={form.emoji} onChange={e=>setForm(f=>({...f,emoji:e.target.value}))} placeholder={tr("emoji_paste_ph")} style={{ ...s.input, width:90, fontSize:20, textAlign:"center", padding:"4px 8px" }} />
                                <span style={{ fontSize:24 }}>{form.emoji}</span>
                            </div>
                        </div>

                        <input value={form.name} onChange={e=>setForm(f=>({...f,name:e.target.value}))} placeholder={tr("recipe_name_ph")} style={{ ...s.input, fontSize:14, fontWeight:600 }} />

                        {/* Tags */}
                        <div>
                            <div style={{ fontSize:11, color:t.textDim, marginBottom:6 }}>{tr("tags_lbl")}</div>
                            <div style={{ display:"flex", flexWrap:"wrap", gap:6 }}>
                                {RECIPE_TAGS.map(([em,lbl])=>{
                                    const active = form.tags.includes(lbl);
                                    return <button key={lbl} onClick={()=>toggleTag(lbl)} style={{ padding:"4px 10px", borderRadius:20, fontSize:11, cursor:"pointer", fontWeight:600, border:`1px solid ${active?"rgba(249,115,22,0.4)":t.inpBdr}`, background:active?"rgba(249,115,22,0.12)":"transparent", color:active?col:t.textSub }}>{em} {lbl}</button>;
                                })}
                            </div>
                        </div>

                        <div style={{ display:"flex", alignItems:"center", gap:8 }}>
                            <span style={{ fontSize:12, color:t.textSub, whiteSpace:"nowrap" }}>{tr("prep_time")}</span>
                            <input type="number" min="1" value={form.prepTime} onChange={e=>setForm(f=>({...f,prepTime:e.target.value}))} placeholder={tr("prep_ph")} style={{ ...s.input, width:80 }} />
                            <span style={{ fontSize:12, color:t.textSub, whiteSpace:"nowrap", marginLeft:10 }}>👥 {L("Portions","Servings")}</span>
                            <input type="number" min="1" value={form.servings} onChange={e=>setForm(f=>({...f,servings:e.target.value}))} placeholder="2" style={{ ...s.input, width:70 }} />
                        </div>

                        {/* Ingredients */}
                        <div>
                            <div style={{ fontSize:11, color:t.textDim, marginBottom:6 }}>{tr("ingredients_lbl")}</div>
                            {form.ingredients.map((ing,i)=>(
                                <div key={i} style={{ display:"flex", gap:6, marginBottom:5 }}>
                                    <input ref={el=>ingRefs.current[i]=el} value={ing} onChange={e=>setIngredient(i,e.target.value)}
                                           onKeyDown={e=>{ if(e.key==="Enter"){ e.preventDefault(); addIngredient(i); } }}
                                           placeholder={`${tr("ingredient_ph")} ${i+1}`} style={{ ...s.input, flex:1, fontSize:12 }} />
                                    {form.ingredients.length>1 && <button onClick={()=>delIngredient(i)} style={{ background:"none",border:"none",cursor:"pointer",color:t.delColor,fontSize:16,padding:"0 4px" }}>−</button>}
                                </div>
                            ))}
                            <button onClick={()=>addIngredient(form.ingredients.length-1)} style={{ fontSize:12, color:col, background:"none", border:`1px dashed ${col}55`, borderRadius:8, padding:"4px 12px", cursor:"pointer", marginTop:2 }}>{tr("add_ingredient")}</button>
                        </div>

                        {/* Steps */}
                        <div>
                            <div style={{ fontSize:11, color:t.textDim, marginBottom:6 }}>{tr("steps_lbl")}</div>
                            {form.steps.map((st,i)=>(
                                <div key={i} style={{ display:"flex", gap:6, marginBottom:5, alignItems:"flex-start" }}>
                                    <span style={{ fontSize:11, color:col, fontWeight:700, marginTop:10, minWidth:18 }}>{i+1}.</span>
                                    <textarea ref={el=>stepRefs.current[i]=el} value={st} onChange={e=>setStep(i,e.target.value)}
                                              onKeyDown={e=>{ if(e.key==="Enter"&&!e.shiftKey){ e.preventDefault(); addStep(i); } }}
                                              placeholder={`${tr("step_ph")} ${i+1}…`} style={{ ...s.input, flex:1, fontSize:12, resize:"vertical", minHeight:44, padding:"8px 10px" }} />
                                    {form.steps.length>1 && <button onClick={()=>delStep(i)} style={{ background:"none",border:"none",cursor:"pointer",color:t.delColor,fontSize:16,padding:"0 4px",marginTop:4 }}>−</button>}
                                </div>
                            ))}
                            <button onClick={()=>addStep(form.steps.length-1)} style={{ fontSize:12, color:col, background:"none", border:`1px dashed ${col}55`, borderRadius:8, padding:"4px 12px", cursor:"pointer", marginTop:2 }}>{tr("add_step_btn")}</button>
                        </div>

                        <textarea value={form.note} onChange={e=>setForm(f=>({...f,note:e.target.value}))} placeholder={tr("note_optional_ph")} style={{ ...s.input, minHeight:60, fontSize:12, resize:"vertical" }} />

                        <div style={{ display:"flex", gap:10, justifyContent:"flex-end" }}>
                            <button onClick={()=>{setShowForm(false);setEditId(null);}} style={{ padding:"9px 20px", borderRadius:10, border:`1px solid ${t.inpBdr}`, background:"transparent", color:t.textSub, fontSize:13, cursor:"pointer" }}>{tr("cancel")}</button>
                            <button onClick={handleSave} style={{ padding:"9px 24px", borderRadius:10, border:"1px solid rgba(249,115,22,0.4)", background:"rgba(249,115,22,0.15)", color:col, fontSize:13, fontWeight:700, cursor:"pointer" }}>
                                {editId?tr("save_lbl"):tr("create_recipe")}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
