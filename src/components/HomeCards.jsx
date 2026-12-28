import { useState } from "react";
import { CardTitle, GlassCard } from "./DayExtras.jsx";
import { L, _LANG } from "../lib/i18n.js";
import { MOODS } from "../lib/journal.js";
import { FONT_EM } from "../lib/theme.js";
import { localDate } from "../lib/utils.js";

// ── Small home cards: supplements ─────────────────────────────────────────────

// Supplements are daily habits marked 💊 in Habits: ticking one here ticks the habit,
// so streaks, weekdays (B12 on Wednesdays…) and history keep working.
export function SupplementsCard({ supps, hasAny, done, onToggle, onAdd, onManage, s, t, delay }) {
    const [text, setText] = useState("");
    const n = supps.filter(h => done.includes(h.id)).length;
    return (
        <GlassCard s={s} delay={delay} label={L("Compléments", "Supplements")}
                   style={{ background:`linear-gradient(150deg, rgba(${t.accMid},${t.isDark ? 0.20 : 0.32}), rgba(${t.accDeep},${t.isDark ? 0.10 : 0.10}))`, border:`1px solid rgba(${t.accMid},0.32)` }}>
            <CardTitle main="💊" accent={L("Compléments", "Supplements")} right={supps.length ? `${n}/${supps.length}` : ""} t={t} />
            {supps.length > 0 ? (
                <div style={{ display:"flex", gap:8, flexWrap:"wrap" }}>
                    {supps.map(h => {
                        const on = done.includes(h.id);
                        return (
                            <button key={h.id} type="button" className={`pill${on ? " pop" : ""}`} aria-pressed={on} onClick={() => onToggle(h.id)}
                                    style={{ position:"relative", display:"grid", justifyItems:"center", gap:6, padding:"12px 10px 10px", minWidth:84, flex:"0 1 96px", borderRadius:18, cursor:"pointer",
                                        border:`1px solid ${on ? "transparent" : t.inpBdr}`, background: on ? `linear-gradient(160deg, rgba(${t.accMid},0.55), rgba(${t.accDeep},0.45))` : t.inp,
                                        boxShadow: on ? `0 10px 22px -14px ${t.shadow}` : "none", color:t.text }}>
                                <span aria-hidden="true" style={{ width:42, height:42, borderRadius:"50%", display:"grid", placeItems:"center", fontSize:22,
                                    background:`radial-gradient(circle at 35% 30%, rgba(255,255,255,0.85), rgba(255,255,255,0.18) 60%, transparent 72%), rgba(${t.accHi},0.16)`, filter: on ? "none" : "saturate(0.8)" }}>{h.icon}</span>
                                <span style={{ fontSize:12, fontWeight:600, lineHeight:1.2, textAlign:"center", overflowWrap:"anywhere" }}>{h.text}</span>
                                {on && <span aria-hidden="true" style={{ position:"absolute", top:6, right:8, fontSize:11, fontWeight:900, color:t.text }}>✓</span>}
                            </button>
                        );
                    })}
                </div>
            ) : hasAny ? (
                <p style={{ margin:0, fontSize:13, color:t.textSub }}>{L("Rien à prendre aujourd'hui.", "Nothing to take today.")}</p>
            ) : (
                <>
                    <p style={{ margin:"0 0 10px", fontSize:13, color:t.textSub }}>{L("Ajoute tes compléments : ils deviennent des habitudes (tu peux choisir les jours dans Habitudes).", "Add your supplements: they become habits (you can pick the days in Habits).")}</p>
                    <form onSubmit={e => { e.preventDefault(); if (!text.trim()) return; onAdd(text.trim()); setText(""); }} style={{ display:"flex", gap:6 }}>
                        <input value={text} onChange={e => setText(e.target.value)} placeholder={L("Vitamine D, magnésium…", "Vitamin D, magnesium…")} aria-label={L("Nouveau complément", "New supplement")} style={{ ...s.input, flex:1 }} />
                        <button type="submit" className="bg" style={s.addBtn}>{L("Ajouter", "Add")}</button>
                    </form>
                </>
            )}
            {hasAny && <button type="button" onClick={onManage} style={{ marginTop:10, border:"none", background:"none", padding:0, color:t.textSub, cursor:"pointer", fontSize:12 }}>{L("Gérer dans Habitudes →", "Manage in Habits →")}</button>}
        </GlassCard>
    );
}

// "A month ago…": an old page of the journal that comes back
export function MemoryCard({ memory, onOpen, s, t, delay }) {
    if (!memory) return null;
    const mood = MOODS()[memory.mood];
    return (
        <GlassCard s={s} delay={delay} label={memory.label}>
            <CardTitle main={memory.label} accent="…" right={localDate(memory.dk).toLocaleDateString(_LANG === "fr" ? "fr-FR" : "en-US", { weekday:"long", day:"numeric", month:"long" })} t={t} />
            <blockquote style={{ margin:0, padding:"2px 0 2px 16px", borderLeft:`4px solid ${mood?.[2] || `rgb(${t.accMid})`}`, font:`italic 400 17px/1.5 ${FONT_EM}`, color:t.text, whiteSpace:"pre-wrap", overflowWrap:"anywhere", display:"-webkit-box", WebkitLineClamp:5, WebkitBoxOrient:"vertical", overflow:"hidden" }}>{memory.text}</blockquote>
            <button type="button" onClick={() => onOpen(memory.dk)} style={{ marginTop:12, border:"none", background:"none", padding:0, color:`rgb(${t.accHi})`, cursor:"pointer", fontSize:13 }}>{L("Relire cette page →", "Read this page →")}</button>
        </GlassCard>
    );
}
