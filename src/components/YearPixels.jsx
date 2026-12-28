import { useState } from "react";
import { MoodPicker } from "./JournalBook.jsx";
import { CAT_ICONS } from "../lib/categories.js";
import { MONTHS_FR } from "../lib/constants.js";
import { L, _LANG } from "../lib/i18n.js";
import { MOODS } from "../lib/journal.js";
import { FONT_EM } from "../lib/theme.js";
import { getTodayKey, localDate } from "../lib/utils.js";

// ── The year in pixels: one square per day, coloured by its mood ──────────────

const pad = n => String(n).padStart(2, "0");

export function YearPixels({ data, onOpen, onMood, t }) {
    const today = getTodayKey(), thisYear = +today.slice(0, 4);
    const [year, setYear] = useState(thisYear);
    const [sel, setSel] = useState(today);
    const moods = MOODS();
    const noted = Object.entries(data.moods || {}).filter(([dk, v]) => v && dk.startsWith(`${year}-`)).length;
    const goals = data.days?.[sel]?.goals || [], text = (data.journal?.[sel] || "").trim();
    const arrow = { width:34, height:34, borderRadius:"50%", border:`1px solid ${t.inpBdr}`, background:"transparent", color:t.text, cursor:"pointer", fontSize:16 };
    return (
        <div style={{ display:"flex", flexWrap:"wrap", gap:28 }}>
            <div style={{ flex:"3 1 560px", minWidth:0 }}>
                <div style={{ display:"flex", alignItems:"center", gap:10, marginBottom:12 }}>
                    <button type="button" onClick={() => setYear(y => y - 1)} aria-label={L("Année précédente", "Previous year")} style={arrow}>‹</button>
                    <span style={{ font:`400 22px ${FONT_EM}`, color:t.text }}>{year}</span>
                    <button type="button" onClick={() => setYear(y => y + 1)} disabled={year >= thisYear} aria-label={L("Année suivante", "Next year")} style={{ ...arrow, opacity: year >= thisYear ? 0.35 : 1 }}>›</button>
                    <span style={{ marginLeft:"auto", fontSize:13, color:t.textSub }}>{noted} {noted > 1 ? L("jours colorés", "coloured days") : L("jour coloré", "coloured day")}</span>
                </div>
                <div style={{ display:"grid", gap:4 }}>
                    {MONTHS_FR.map((name, m) => (
                        <div key={name} style={{ display:"grid", gridTemplateColumns:"44px repeat(31,minmax(0,1fr))", gap:4, alignItems:"center" }}>
                            <span style={{ fontSize:12, color:t.textSub }}>{new Date(year, m, 1).toLocaleDateString(_LANG === "fr" ? "fr-FR" : "en-US", { month:"short" })}</span>
                            {Array.from({ length:new Date(year, m + 1, 0).getDate() }, (_, i) => {
                                const dk = `${year}-${pad(m + 1)}-${pad(i + 1)}`, mood = data.moods?.[dk] || 0, wrote = !!(data.journal?.[dk] || "").trim(), future = dk > today;
                                return <button key={dk} type="button" className="px" disabled={future} onClick={() => setSel(dk)} title={`${i + 1} ${name}${mood ? ` · ${moods[mood][1]}` : ""}`}
                                               aria-label={`${i + 1} ${name}${mood ? `, ${moods[mood][1]}` : ""}${wrote ? L(", journal écrit", ", journal written") : ""}`} aria-pressed={sel === dk}
                                               style={{ position:"relative", aspectRatio:"1", padding:0, border:"none", borderRadius:4, cursor: future ? "default" : "pointer", background: mood ? moods[mood][2] : t.progressBg, opacity: future ? 0.35 : 1,
                                                   outline: sel === dk ? `2px solid ${t.text}` : "none", outlineOffset:1, display:"grid", placeItems:"center" }}>
                                    {wrote && <span style={{ width:"28%", height:"28%", borderRadius:"50%", background: mood ? "rgba(74,24,48,0.6)" : `rgb(${t.accMid})` }} />}
                                </button>;
                            })}
                        </div>
                    ))}
                </div>
                <div style={{ display:"flex", gap:14, marginTop:14, flexWrap:"wrap", fontSize:12, color:t.textSub }}>
                    {moods.map((x, v) => x && <span key={v} style={{ display:"inline-flex", gap:6, alignItems:"center" }}><i style={{ width:13, height:13, borderRadius:3, background:x[2] }} />{x[1]}</span>)}
                    <span style={{ display:"inline-flex", gap:6, alignItems:"center" }}><i style={{ width:6, height:6, borderRadius:"50%", background:`rgb(${t.accMid})` }} />{L("journal écrit", "journal written")}</span>
                </div>
            </div>
            <section aria-label={L("Le jour choisi", "Selected day")} style={{ flex:"1 1 260px", minWidth:0, display:"grid", gap:12, alignContent:"start" }}>
                <h3 style={{ margin:0, font:`400 22px/1.2 ${FONT_EM}`, color:t.text }}>{localDate(sel).toLocaleDateString(_LANG === "fr" ? "fr-FR" : "en-US", { weekday:"long", day:"numeric", month:"long" })}</h3>
                <MoodPicker value={data.moods?.[sel] || 0} onChange={v => onMood(sel, v)} size={38} />
                {text && <p style={{ margin:0, fontSize:14, lineHeight:1.6, color:t.text, whiteSpace:"pre-wrap", display:"-webkit-box", WebkitLineClamp:5, WebkitBoxOrient:"vertical", overflow:"hidden" }}>{text}</p>}
                <button type="button" onClick={() => onOpen(sel)} style={{ justifySelf:"start", minHeight:38, padding:"0 16px", borderRadius:999, border:`1px solid ${t.inpBdr}`, background:t.inp, color:t.text, fontSize:13, fontWeight:600, cursor:"pointer" }}>{text ? L("Ouvrir la page", "Open the page") : L("Écrire cette page", "Write this page")}</button>
                {goals.length > 0 && <ul style={{ listStyle:"none", margin:0, padding:0, display:"grid", gap:5, fontSize:13, color:t.textSub, maxHeight:170, overflowY:"auto" }}>
                    {goals.map(g => <li key={g.id} style={{ textDecoration: g.done ? "line-through" : "none" }}>{g.done ? "✓" : "○"} {CAT_ICONS[g.cat] || ""} {g.text}</li>)}
                </ul>}
            </section>
        </div>
    );
}
