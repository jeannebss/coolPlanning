import { useState } from "react";
import { L } from "../lib/i18n.js";
import { FONT_HEAD } from "../lib/theme.js";

// ── Notes: loose thoughts and ideas, next to the to-do backlog ────────────────

export function NotesPanel({ notes, onAdd, onToggle, onRemove, onClearDone, s, t }) {
    const [text, setText] = useState("");
    const sorted = [...notes].sort((a, b) => (a.done - b.done) || (b.at || 0) - (a.at || 0));
    const add = e => { e.preventDefault(); if (!text.trim()) return; onAdd(text.trim()); setText(""); };
    return (
        <section className="glass up" aria-label="Notes" style={{ ...s.card, padding:"16px 18px", marginBottom:18 }}>
            <div style={{ display:"flex", alignItems:"baseline", justifyContent:"space-between", marginBottom:10 }}>
                <h2 style={{ margin:0, fontFamily:FONT_HEAD, fontWeight:500, fontSize:18, color:t.text }}>{L("Mes", "My")} <span className="em">notes</span></h2>
                <span style={{ fontSize:12, color:t.textSub }}>{notes.filter(n => !n.done).length}</span>
            </div>
            {sorted.length === 0
                ? <p style={{ margin:"0 0 10px", fontSize:13, color:t.textSub }}>{L("Écris « note : … » dans l'ajout rapide du Jour et elle arrive ici.", "Type “note: …” in the Day quick add and it lands here.")}</p>
                : <ul style={{ listStyle:"none", margin:"0 0 10px", padding:0, display:"grid", gap:2 }}>
                    {sorted.map(n => (
                        <li key={n.id} className="ir fu" style={{ display:"flex", alignItems:"center", gap:8, padding:"4px 6px" }}>
                            <input type="checkbox" checked={!!n.done} onChange={() => onToggle(n.id)} aria-label={n.text} style={{ width:18, height:18, accentColor:`rgb(${t.accMid})`, cursor:"pointer" }} />
                            <span style={{ flex:1, fontSize:13, color: n.done ? t.textDim : t.text, textDecoration: n.done ? "line-through" : "none", overflowWrap:"anywhere" }}>{n.text}</span>
                            <button type="button" className="db" onClick={() => onRemove(n.id)} aria-label={L("Supprimer", "Delete")} style={s.delBtn}>✕</button>
                        </li>
                    ))}
                </ul>}
            <form onSubmit={add} style={{ display:"flex", gap:8 }}>
                <input value={text} onChange={e => setText(e.target.value)} placeholder={L("Une idée pour plus tard", "A thought for later")} aria-label={L("Nouvelle note", "New note")} style={{ ...s.input, flex:1 }} />
                <button type="submit" className="bg" style={s.addBtn}>{L("Ajouter", "Add")}</button>
                {notes.some(n => n.done) && <button type="button" onClick={onClearDone} style={{ padding:"0 12px", borderRadius:999, border:`1px solid ${t.inpBdr}`, background:"transparent", color:t.textSub, fontSize:12, cursor:"pointer" }}>{L("Vider les cochées", "Clear ticked")}</button>}
            </form>
        </section>
    );
}
