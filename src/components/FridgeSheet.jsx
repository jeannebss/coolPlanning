import { useState } from "react";
import { PaperSheet } from "./PaperSheet.jsx";
import { L } from "../lib/i18n.js";
import { cookFrom, knownIngredients, sameFood } from "../lib/recipes.js";
import { FONT_EM } from "../lib/theme.js";

// ── "What can I cook?": tick what is in the fridge, get the closest recipes ───

const INK = "#4a1830", SUB = "#7c4a60";

export function FridgeSheet({ recipes, fridge, onFridge, onOpen, onClose }) {
    const [text, setText] = useState("");
    const known = knownIngredients(recipes), has = name => fridge.some(x => sameFood(x, name));
    const mine = fridge.filter(x => !known.some(k => sameFood(k, x)));      // typed by hand, in no recipe
    const toggle = name => onFridge(has(name) ? fridge.filter(x => !sameFood(x, name)) : [...fridge, name]);
    const found = cookFrom(recipes, fridge);
    const chip = name => { const on = has(name); return <button key={name} type="button" aria-pressed={on} onClick={() => toggle(name)} style={{ minHeight:36, padding:"0 14px", borderRadius:999, border:`1px solid ${on ? "transparent" : "rgba(74,24,48,0.3)"}`, background: on ? "#6e1f42" : "transparent", color: on ? "#fff" : INK, fontSize:14, cursor:"pointer" }}>{name}</button>; };
    return (
        <PaperSheet label={L("Qu'est-ce que je cuisine ?", "What can I cook?")} onClose={onClose} width={760}>
            <h2 style={{ margin:"0 34px 6px 0", font:`400 30px/1.15 ${FONT_EM}`, color:"#6e1f42" }}>{L("Qu'est-ce que je cuisine ?", "What can I cook?")}</h2>
            <p style={{ margin:"0 0 16px", fontSize:14, color:SUB }}>{L("Coche ce que tu as. Sel, poivre, huile et eau comptent comme déjà là.", "Tick what you have. Salt, pepper, oil and water count as already there.")}</p>
            <form onSubmit={e => { e.preventDefault(); const v = text.trim(); if (v && !has(v)) onFridge([...fridge, known.find(k => sameFood(k, v)) || v]); setText(""); }} style={{ display:"flex", gap:8, marginBottom:12 }}>
                <input value={text} onChange={e => setText(e.target.value)} placeholder={L("Autre chose dans le frigo…", "Something else in the fridge…")} aria-label={L("Ajouter un ingrédient", "Add an ingredient")} style={{ flex:1, minWidth:0, padding:"10px 13px", borderRadius:8, border:"1px solid rgba(74,24,48,0.3)", background:"#fff", color:INK, fontSize:14, fontFamily:"inherit" }} />
                <button type="submit" style={{ padding:"0 16px", border:"none", borderRadius:8, background:"#6e1f42", color:"#fff", fontSize:14, fontWeight:600, cursor:"pointer" }}>{L("Ajouter", "Add")}</button>
            </form>
            <div role="group" aria-label={L("Dans mon frigo", "In my fridge")} style={{ display:"flex", gap:7, flexWrap:"wrap", maxHeight:210, overflowY:"auto" }}>{[...mine, ...known].map(chip)}</div>
            {fridge.length > 0 && <button type="button" onClick={() => onFridge([])} style={{ marginTop:10, padding:0, border:"none", background:"none", color:SUB, fontSize:13, textDecoration:"underline", cursor:"pointer" }}>{L("Vider le frigo", "Empty the fridge")}</button>}
            <div aria-live="polite" style={{ marginTop:18, paddingTop:16, borderTop:"1px solid rgba(74,24,48,0.15)" }}>
                {!found.length ? <p style={{ margin:0, fontSize:14, color:SUB }}>{fridge.length ? L("Aucune de tes recettes n'utilise ça pour l'instant.", "None of your recipes uses that yet.") : L("Tes recettes les plus proches s'afficheront ici.", "Your closest recipes will show here.")}</p>
                    : <ul style={{ listStyle:"none", margin:0, padding:0, display:"grid", gap:4 }}>{found.slice(0, 8).map(({ recipe:r, missing, have }) => (
                        <li key={r.id}><button type="button" onClick={() => onOpen(r.id)} style={{ width:"100%", display:"flex", gap:14, alignItems:"center", padding:"10px 12px", border:"none", borderRadius:8, background: missing.length ? "transparent" : "#e3eedb", color:INK, textAlign:"left", cursor:"pointer", fontFamily:"inherit" }}>
                            <span aria-hidden="true" style={{ fontSize:28 }}>{r.emoji || "🍽️"}</span>
                            <span style={{ flex:1, minWidth:0 }}><span style={{ display:"block", font:`400 19px/1.25 ${FONT_EM}`, overflowWrap:"anywhere" }}>{r.name}</span>
                                <span style={{ fontSize:13, color: missing.length ? SUB : "#2f6b45", fontWeight: missing.length ? 400 : 600 }}>{missing.length ? `${L("Il manque", "Missing")} : ${missing.join(", ")}` : L("Tu as tout !", "You have everything!")}</span></span>
                            <span style={{ fontSize:13, color:SUB, whiteSpace:"nowrap" }}>{have}/{have + missing.length}{r.prepTime ? ` · ${r.prepTime} min` : ""}</span>
                        </button></li>
                    ))}</ul>}
            </div>
        </PaperSheet>
    );
}
