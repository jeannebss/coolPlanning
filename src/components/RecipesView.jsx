import { useRef, useState } from "react";
import { CookingMode } from "./CookingMode.jsx";
import { CardTitle, GlassCard } from "./DayExtras.jsx";
import { Dish } from "./Dish.jsx";
import { FridgeSheet } from "./FridgeSheet.jsx";
import { PaperSheet } from "./PaperSheet.jsx";
import { PhotoPick } from "./PhotoPick.jsx";
import { RecipeBook } from "./RecipeBook.jsx";
import { EmptyState } from "./common.jsx";
import { L, _LANG, tr } from "../lib/i18n.js";
import { MEAL_SLOTS, RECIPE_EMOJIS, RECIPE_KINDS, RECIPE_TAGS, UNSORTED, buildShoppingList, kindOf, scaleIngredient, shoppingItemLabel, sortByKind } from "../lib/recipes.js";
import { FONT_EM } from "../lib/theme.js";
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
                ? <div style={{ fontSize:12, color:t.textDim }}>{L("Aucun repas planifié sur cette période — remplis le menu de la semaine.","No meals planned in this period — fill in the week's menu.")}</div>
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

// One click sorts the recipe; a second click on the same one takes it out
function KindPicker({ value, onChange, ink = "#4a1830" }) {
    return (
        <div role="group" aria-label={L("Catégorie","Category")} style={{ display:"flex", gap:6, flexWrap:"wrap" }}>
            {RECIPE_KINDS().map(([id, icon, label, color]) => { const on = value === id; return <button key={id} type="button" aria-pressed={on} onClick={()=>onChange(on ? "" : id)} style={{ minHeight:34, padding:"0 12px", borderRadius:6, border:`1px solid ${on ? "transparent" : `color-mix(in srgb, ${ink} 30%, transparent)`}`, background: on ? color : "transparent", color: on ? "#4a1830" : ink, fontSize:13, fontWeight:600, cursor:"pointer" }}>{icon} {label}</button>; })}
        </div>
    );
}

// The next seven days: click a square or drop a recipe on it. The shopping list reads the same meals.
function WeekMenu({ days, meals, recipes, onPick, onDrop, onOpen, onRemove, s, t }) {
    const [over, setOver] = useState("");
    return (
        <GlassCard s={s} label={L("Le menu de la semaine","This week's menu")}>
            <CardTitle main={L("Le menu","The menu")} accent={L("de la semaine","of the week")} right={L("Il remplit la liste de courses","It fills the shopping list")} t={t} />
            <div style={{ display:"grid", gridTemplateColumns:"repeat(7,minmax(0,1fr))", gap:8 }}>
                {days.map(({ dk, label }) => (
                    <div key={dk} style={{ display:"grid", gap:6, alignContent:"start", minWidth:0 }}>
                        <span style={{ fontSize:13, fontWeight:600, color:t.text, whiteSpace:"nowrap", overflow:"hidden", textOverflow:"ellipsis" }}>{label}</span>
                        {Object.entries(MEAL_SLOTS).map(([slot, x]) => {
                            const list = (meals[dk] || []).filter(m => (m.slot || "dinner") === slot), key = dk + slot;
                            return (
                                <div key={slot} onDragOver={e=>{ if (e.dataTransfer.types.includes("recipe")) { e.preventDefault(); setOver(key); } }} onDragLeave={()=>setOver("")} onDrop={e=>{ e.preventDefault(); setOver(""); onDrop(e.dataTransfer.getData("recipe"), dk, slot); }}
                                     style={{ minHeight:74, borderRadius:10, display:"grid", gap:4, padding: list.length ? 5 : 0, boxSizing:"border-box", border:`1px ${list.length ? "solid" : "dashed"} ${over === key ? `rgb(${t.accMid})` : t.inpBdr}`, background: over === key ? `rgba(${t.accMid},0.2)` : t.inp }}>
                                    {list.map(m => (
                                        <span key={m.id} style={{ position:"relative", display:"flex", borderRadius:7, background:"#fff1ea", color:"#4a1830", minWidth:0 }}>
                                            <button type="button" onClick={()=>recipes.some(r=>r.id===m.recipeId) && onOpen(m.recipeId)} style={{ flex:1, minWidth:0, padding:"7px 20px 7px 8px", border:"none", background:"none", color:"inherit", fontSize:12, fontWeight:600, textAlign:"left", cursor:"pointer", overflowWrap:"anywhere" }}>{m.emoji} {m.name}</button>
                                            <button type="button" onClick={()=>onRemove(dk, m.id)} aria-label={L(`Retirer ${m.name}`,`Remove ${m.name}`)} style={{ position:"absolute", top:0, right:0, width:22, height:26, border:"none", background:"none", color:"#7c4a60", fontSize:11, cursor:"pointer" }}>✕</button>
                                        </span>
                                    ))}
                                    {list.length === 0 && <button type="button" onClick={()=>onPick(dk, slot)} aria-label={`${label}, ${x.label()}`} style={{ border:"none", background:"none", color:t.textSub, fontSize:12, cursor:"pointer", borderRadius:10 }}>{x.icon} {x.label()}</button>}
                                </div>
                            );
                        })}
                    </div>
                ))}
            </div>
        </GlassCard>
    );
}

function RecipeSheet({ recipe:r, servings, onServings, cooked, last, days, meals, hasRoom, onKind, onPhoto, onCook, onCooked, onPlan, onEdit, onDelete, onClose }) {
    const [slot, setSlot] = useState("dinner");
    const btn = main => ({ minHeight:38, display:"inline-flex", alignItems:"center", padding:"0 15px", borderRadius:999, border:`1px solid ${main ? "transparent" : "rgba(74,24,48,0.32)"}`, background: main ? "#6e1f42" : "transparent", color: main ? "#fff" : "#4a1830", fontSize:13, fontWeight:600, cursor:"pointer" });
    const h3 = { margin:"0 0 8px", font:`400 20px ${FONT_EM}`, color:"#8c2855" };
    return (
        <PaperSheet label={r.name} onClose={onClose} background="#fff8f1" width={760}>
            <div style={{ margin:"-30px -26px 18px" }}><Dish recipe={r} height={210} /></div>
            <div style={{ display:"grid", gap:18 }}>
                <div style={{ display:"flex", gap:14, alignItems:"flex-start", flexWrap:"wrap" }}>
                    <div style={{ flex:"1 1 260px" }}>
                        <h2 style={{ margin:0, font:`400 30px/1.15 ${FONT_EM}`, overflowWrap:"anywhere" }}>{r.name}</h2>
                        <p style={{ margin:"6px 0 0", fontSize:13, color:"#7c4a60" }}>{[r.prepTime && `${r.prepTime} min`, ...(r.tags||[]), cooked > 0 && L(`cuisinée ${cooked} ×`,`cooked ${cooked} ×`), last && L(`dernière fois le ${last.slice(8)}.${last.slice(5,7)}`,`last on ${last.slice(5)}`)].filter(Boolean).join(" · ")}</p>
                    </div>
                    {r.steps.length > 0 && <button type="button" onClick={onCook} style={{ ...btn(true), minHeight:46, padding:"0 22px", fontSize:15 }}>{L("Cuisiner","Cook")}</button>}
                </div>
                <KindPicker value={r.kind} onChange={onKind} />
                <div style={{ display:"flex", gap:32, flexWrap:"wrap" }}>
                    <section style={{ flex:"1 1 220px" }}>
                        <h3 style={h3}>{tr("ingredients_lbl")}</h3>
                        {r.servings ? <div style={{ display:"flex", alignItems:"center", gap:8, marginBottom:10, fontSize:14 }}>
                            <button type="button" onClick={()=>onServings(Math.max(1, servings - 1))} aria-label={L("Une portion de moins","One serving less")} style={{ ...btn(false), width:38, padding:0, justifyContent:"center" }}>−</button>
                            <span aria-live="polite">{servings} {servings > 1 ? L("portions","servings") : L("portion","serving")}</span>
                            <button type="button" onClick={()=>onServings(servings + 1)} aria-label={L("Une portion de plus","One serving more")} style={{ ...btn(false), width:38, padding:0, justifyContent:"center" }}>+</button>
                        </div> : <p style={{ margin:"0 0 10px", fontSize:12, color:"#7c4a60" }}>{L("Indique le nombre de portions dans Modifier pour pouvoir l'ajuster.","Set the number of servings in Edit to be able to adjust it.")}</p>}
                        <ul style={{ margin:0, paddingLeft:18, display:"grid", gap:5, fontSize:14 }}>{r.ingredients.map((x, i) => <li key={i}>{r.servings ? scaleIngredient(x, servings / r.servings) : x}</li>)}</ul>
                    </section>
                    {r.steps.length > 0 && <section style={{ flex:"2 1 320px" }}><h3 style={h3}>{tr("steps_lbl")}</h3><ol style={{ margin:0, paddingLeft:20, display:"grid", gap:8, fontSize:14, lineHeight:1.55 }}>{r.steps.map((x, i) => <li key={i}>{x}</li>)}</ol></section>}
                </div>
                {r.note && <p style={{ margin:0, font:`italic 400 16px/1.5 ${FONT_EM}`, color:"#7c4a60" }}>{r.note}</p>}
                <section>
                    <h3 style={h3}>{L("La mettre au menu","Put it on the menu")}</h3>
                    <div style={{ display:"flex", gap:6, flexWrap:"wrap" }}>
                        {Object.entries(MEAL_SLOTS).map(([id, x]) => <button key={id} type="button" aria-pressed={slot===id} onClick={()=>setSlot(id)} style={btn(slot===id)}>{x.icon} {x.label()}</button>)}
                        <span style={{ width:12 }} />
                        {days.map(({ dk, label }) => { const on = (meals[dk]||[]).some(m => m.recipeId===r.id && (m.slot||"dinner")===slot); return <button key={dk} type="button" disabled={on} onClick={()=>onPlan(dk, slot)} style={{ ...btn(false), background: on ? "#cfe6d8" : "transparent", cursor: on ? "default" : "pointer" }}>{label}{on ? " ✓" : ""}</button>; })}
                    </div>
                </section>
                <div style={{ display:"flex", gap:8, flexWrap:"wrap", alignItems:"center", paddingTop:14, borderTop:"1px solid rgba(74,24,48,0.14)" }}>
                    <PhotoPick photo={r.photo} onPick={onPhoto} hasRoom={hasRoom} style={btn(false)} />
                    <button type="button" onClick={onCooked} style={btn(false)}>{L("Je l'ai cuisinée","I cooked it")}</button>
                    <button type="button" onClick={onEdit} style={btn(false)}>{L("Modifier","Edit")}</button>
                    <button type="button" onClick={onDelete} style={{ marginLeft:"auto", border:"none", background:"none", color:"#b23a48", fontSize:13, cursor:"pointer", padding:"8px 4px" }}>{L("Supprimer","Delete")}</button>
                </div>
            </div>
        </PaperSheet>
    );
}

export function RecipesView({ hasRoom, recipes, meals, shopping, onAdd, onUpdate, onDelete, onAddMeal, onRemoveMeal, onUpdateShopping, s, t }) {
    const [showShopping, setShowShopping] = useState(false);
    const [portions, setPortions] = useState({}); // recipeId → servings shown
    const [openId, setOpenId] = useState(null);
    const [mode, setMode] = useState(() => localStorage.getItem("recipesMode") === "book" ? "book" : "cards");
    const [kindFilter, setKindFilter] = useState(null);
    const [bookAt, setBookAt] = useState(null);     // recipe the notebook is open at (null: contents)
    const [cooking, setCooking] = useState(null);
    const [slotFor, setSlotFor] = useState(null);   // { dk, slot }: the menu square being filled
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
    const [showFridge, setShowFridge] = useState(false);
    const [showForm, setShowForm] = useState(false);
    const [editId, setEditId]     = useState(null);

    const emptyForm = { name:"", emoji:"🍽️", kind:"", tags:[], prepTime:"", servings:"", ingredients:[""], steps:[""], note:"" };
    const [form, setForm] = useState(emptyForm);

    const q = query.trim().toLowerCase();
    const filtered = sortByKind(recipes
        .filter(r => !q || r.name.toLowerCase().includes(q)
            || kindOf(r)[2].toLowerCase().includes(q)
            || (r.tags||[]).some(tg=>tg.toLowerCase().includes(q))
            || (r.ingredients||[]).some(i=>i.toLowerCase().includes(q))));
    const kinds = [...RECIPE_KINDS(), UNSORTED()].map(k => [...k, filtered.filter(r => kindOf(r)[0] === k[0]).length]).filter(k => k[4]);
    const shownKind = kinds.some(k => k[0] === kindFilter) ? kindFilter : null;   // null: all of them
    const cards = shownKind === null ? filtered : filtered.filter(r => kindOf(r)[0] === shownKind);
    const changeMode = m => { setMode(m); localStorage.setItem("recipesMode", m); };

    const openEdit = r => {
        setForm({ name:r.name, emoji:r.emoji||"🍽️", kind:r.kind||"", tags:r.tags||[], prepTime:r.prepTime||"", servings:r.servings||"", ingredients:r.ingredients.length?r.ingredients:[""], steps:r.steps.length?r.steps:[""], note:r.note||"" });
        setEditId(r.id); setShowForm(true);
    };

    const handleSave = () => {
        if (!form.name.trim()) return;
        const r = { id:editId||uid(), name:form.name.trim(), emoji:form.emoji, kind:form.kind, tags:form.tags, prepTime:form.prepTime?Number(form.prepTime):null, servings:form.servings?Number(form.servings):null, ingredients:form.ingredients.filter(i=>i.trim()), steps:form.steps.filter(s=>s.trim()), note:form.note, createdAt:editId?(recipes.find(r=>r.id===editId)?.createdAt||getTodayKey()):getTodayKey() };
        editId ? onUpdate(editId, r) : onAdd(r);
        setShowForm(false); setEditId(null); setForm(emptyForm);
    };

    const opened = recipes.find(r => r.id === openId), cook = recipes.find(r => r.id === cooking);
    const planMeal = (r, dk, slot) => onAddMeal(dk, { id:uid(), recipeId:r.id, name:r.name, emoji:r.emoji||"🍽️", prepTime:r.prepTime, slot, servings:shownServings(r) });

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

    const weekMenu = <WeekMenu days={planDays} meals={meals} recipes={recipes} onPick={(dk, slot) => setSlotFor({ dk, slot })} onDrop={(id, dk, slot) => { const r = recipes.find(x => x.id === id); if (r) planMeal(r, dk, slot); }} onOpen={setOpenId} onRemove={onRemoveMeal} s={s} t={t} />;

    return (
        <>
        <div className="fi" style={{ display:"grid", gap:18 }}>
            {/* Header bar */}
            <div style={{ display:"flex", gap:10, alignItems:"center" }}>
                <div style={{ position:"relative", flex:1 }}>
                    <span style={{ position:"absolute", left:12, top:"50%", transform:"translateY(-50%)", fontSize:14, color:t.textDim, pointerEvents:"none" }}>🔍</span>
                    <input value={query} onChange={e=>setQuery(e.target.value)} placeholder={tr("search_recipe")} style={{ ...s.input, paddingLeft:36, fontSize:13 }} />
                </div>
                <button title={L("Recette au hasard","Random recipe")} onClick={()=>{
                            if (!filtered.length) return;
                            const id = randomItem(filtered).id; if (mode === "book") setBookAt(id); else setOpenId(id);
                        }}
                        style={{ padding:"9px 12px", borderRadius:10, border:`1px solid ${t.inpBdr}`, background:"transparent", color:t.textSub, fontSize:14, cursor:"pointer" }}>🎲</button>
                <button type="button" onClick={()=>setShowFridge(true)} style={{ padding:"9px 14px", borderRadius:10, border:`1px solid ${t.inpBdr}`, background:"transparent", color:t.textSub, fontSize:13, fontWeight:700, cursor:"pointer", whiteSpace:"nowrap" }}>🧊 {L("Mon frigo","My fridge")}</button>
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

            {mode === "cards" && weekMenu}

            <div style={{ display:"flex", gap:8, flexWrap:"wrap", alignItems:"center" }}>
                {mode === "cards" && kinds.length > 1 && [[null, "", L("Tout","All"), "", filtered.length], ...kinds].map(([id, icon, label, , n]) => (
                    <button key={String(id)} type="button" aria-pressed={shownKind===id} onClick={()=>setKindFilter(id)} style={{ minHeight:36, padding:"0 14px", borderRadius:999, border:`1px solid ${shownKind===id ? "transparent" : t.inpBdr}`, background: shownKind===id ? t.btn : "transparent", color: shownKind===id ? t.btnInk : t.text, fontSize:13, fontWeight:600, cursor:"pointer" }}>{icon} {label} <span style={{ opacity:0.7 }}>{n}</span></button>
                ))}
                <div role="group" aria-label={L("Affichage des recettes","Recipe layout")} style={{ marginLeft:"auto", display:"inline-flex", padding:3, borderRadius:999, border:`1px solid ${t.inpBdr}`, background:t.card }}>
                    {[["cards", L("Cartes","Cards")], ["book", L("Carnet","Notebook")]].map(([id, label]) => <button key={id} type="button" aria-pressed={mode===id} onClick={()=>changeMode(id)} style={{ padding:"7px 16px", borderRadius:999, border:"none", background: mode===id ? t.btn : "transparent", color: mode===id ? t.btnInk : t.textSub, fontSize:13, fontWeight:600, cursor:"pointer" }}>{label}</button>)}
                </div>
            </div>

            {/* Recipe cards */}
            {filtered.length === 0
                ? <EmptyState t={t} padding={40} fontSize={13}>{q?tr("no_recipe_found"):tr("no_recipes")}</EmptyState>
                : mode === "book"
                ? <RecipeBook recipes={filtered} kinds={kinds} at={bookAt} onAt={setBookAt} servings={shownServings} onServings={(id, n)=>setPortions(p=>({ ...p, [id]:n }))} onOpen={setOpenId} onCook={setCooking} onKind={(id, kind)=>onUpdate(id,{ kind })} t={t} />
                : <ul style={{ listStyle:"none", margin:0, padding:0, display:"grid", gridTemplateColumns:"repeat(auto-fill,minmax(210px,1fr))", gap:20 }}>
                    {cards.map(r => (
                        <li key={r.id} draggable onDragStart={e=>e.dataTransfer.setData("recipe", r.id)}>
                            <button type="button" className="vb-card" onClick={()=>setOpenId(r.id)} aria-label={r.name}
                                    style={{ display:"flex", flexDirection:"column", alignItems:"stretch", width:"100%", height:"100%", padding:0, overflow:"hidden", border:"none", borderRadius:8, background:"#fff8f1", color:"#4a1830", textAlign:"left", cursor:"pointer", boxShadow:"0 16px 28px -18px rgba(0,0,0,0.7)" }}>
                                <Dish recipe={r} height={140} />
                                <span style={{ display:"grid", gap:5, padding:"12px 14px 16px" }}>
                                    <span style={{ justifySelf:"start", padding:"2px 9px", borderRadius:4, background:kindOf(r)[3], fontSize:12 }}>{kindOf(r)[1]} {kindOf(r)[2]}</span>
                                    <span style={{ font:`400 19px/1.2 ${FONT_EM}`, overflowWrap:"anywhere" }}>{r.name}</span>
                                    <span style={{ fontSize:12, color:"#7c4a60" }}>{[r.prepTime && `${r.prepTime} min`, r.servings && `${r.servings} ${L("pers.","serv.")}`, cookedCount(r) > 0 && L(`cuisinée ${cookedCount(r)} ×`,`cooked ${cookedCount(r)} ×`)].filter(Boolean).join(" · ")}</span>
                                    {r.tags?.length > 0 && <span style={{ fontSize:12, color:"#a8506a" }}>{r.tags.join(", ")}</span>}
                                </span>
                            </button>
                        </li>
                    ))}
                </ul>}
            {mode === "book" && weekMenu}
        </div>

            {showFridge && !opened && <FridgeSheet recipes={recipes} fridge={shopping.fridge||[]} onFridge={fridge=>onUpdateShopping({ fridge })} onOpen={setOpenId} onClose={()=>setShowFridge(false)} />}
            {opened && <RecipeSheet recipe={opened} servings={shownServings(opened)} onServings={n=>setPortions(p=>({ ...p, [opened.id]:n }))} cooked={cookedCount(opened)} last={lastCooked(opened)} days={planDays} meals={meals} hasRoom={hasRoom}
                                    onKind={kind=>onUpdate(opened.id,{ kind })} onPhoto={photo=>onUpdate(opened.id,{ photo })} onCook={()=>{ setOpenId(null); setCooking(opened.id); }} onCooked={()=>onUpdate(opened.id,{ cookedExtra:(opened.cookedExtra||0)+1, lastCooked:today })}
                                    onPlan={(dk, slot)=>planMeal(opened, dk, slot)} onEdit={()=>{ setOpenId(null); openEdit(opened); }} onDelete={()=>{ setOpenId(null); onDelete(opened.id); }} onClose={()=>setOpenId(null)} />}
            {cook && <CookingMode recipe={cook} servings={shownServings(cook)} onDone={()=>{ onUpdate(cook.id,{ cookedExtra:(cook.cookedExtra||0)+1, lastCooked:today }); setCooking(null); }} onClose={()=>setCooking(null)} />}
            {slotFor && (
                <PaperSheet label={L("Choisir une recette","Pick a recipe")} onClose={()=>setSlotFor(null)} width={440}>
                    <h2 style={{ margin:"0 0 14px", font:`400 24px ${FONT_EM}` }}>{localDate(slotFor.dk).toLocaleDateString(_LANG==="fr"?"fr-FR":"en-US",{ weekday:"long" })}, {MEAL_SLOTS[slotFor.slot].label().toLowerCase()}</h2>
                    {recipes.length === 0 && <p style={{ margin:0 }}>{L("Ajoute d'abord une recette.","Add a recipe first.")}</p>}
                    <ul style={{ listStyle:"none", margin:0, padding:0 }}>
                        {[...recipes].sort((a,b)=>a.name.localeCompare(b.name,"fr")).map(r => <li key={r.id}><button type="button" onClick={()=>{ planMeal(r, slotFor.dk, slotFor.slot); setSlotFor(null); }} style={{ width:"100%", display:"flex", gap:12, padding:"11px 4px", border:"none", borderBottom:"1px solid rgba(74,24,48,0.12)", background:"none", color:"#4a1830", fontSize:15, textAlign:"left", cursor:"pointer" }}><span aria-hidden="true">{r.emoji||"🍽️"}</span>{r.name}</button></li>)}
                    </ul>
                </PaperSheet>
            )}

            {/* Add/Edit form modal */}
            {showForm && (
                <div role="dialog" aria-modal="true" aria-label={L("Recette","Recipe")} style={{ position:"fixed", inset:0, zIndex:1000, background:"rgba(0,0,0,0.6)", backdropFilter:"blur(8px)", display:"flex", alignItems:"center", justifyContent:"center", padding:20 }}
                     onClick={e=>{ if(e.target===e.currentTarget){setShowForm(false);setEditId(null);} }}>
                    <div style={{ background:t.pane, border:`1px solid ${t.cardBdr}`, borderRadius:20, padding:"24px 26px", width:"100%", maxWidth:520, maxHeight:"85vh", overflowY:"auto", display:"grid", gap:14 }}>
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

                        <div>
                            <div style={{ fontSize:11, color:t.textDim, marginBottom:6 }}>{L("Catégorie du carnet","Notebook section")}</div>
                            <KindPicker value={form.kind} onChange={kind=>setForm(f=>({ ...f, kind }))} ink={t.text} />
                        </div>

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
        </>
    );
}
