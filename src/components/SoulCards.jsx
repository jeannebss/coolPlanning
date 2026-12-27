import { useState } from "react";
import { CardTitle, GlassCard } from "./DayExtras.jsx";
import { appendSpoken, useDictation } from "../lib/dictation.js";
import { L, _LANG } from "../lib/i18n.js";
import { FONT_EM } from "../lib/theme.js";
import { getMonthKey } from "../lib/utils.js";

// ── Cards for the softer side of life: alive moments, gentle reminders ────────

const remCard = { position:"absolute", inset:0, borderRadius:20, boxShadow:"0 10px 24px -16px rgba(90,10,40,0.6)" };
const reducedMotion = () => typeof matchMedia !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches;
const loc = () => _LANG === "fr" ? "fr-FR" : "en-US";
const fmtDay = dk => new Date(dk + "T12:00:00").toLocaleDateString(loc(), { day:"numeric", month:"long", year:"numeric" });

// ── Microphone button: speak and it writes ────────────────────────────────────

export function MicButton({ onText, t, size = 36 }) {
    const d = useDictation(onText);
    if (!d.supported) return null;
    const label = d.listening ? L("Arrêter et écrire", "Stop and write") : L("Dicter à voix haute (reste sur ton ordi)", "Speak to write (stays on your computer)");
    return (
        <span style={{ display:"inline-flex", alignItems:"center", gap:6 }}>
            <button type="button" onClick={d.toggle} disabled={d.working} title={label} aria-label={label} aria-pressed={d.listening}
                    className={d.listening ? "mic-on" : ""}
                    style={{ width:size, height:size, flexShrink:0, borderRadius:"50%", border: d.listening ? "none" : `1px solid ${t.inpBdr}`,
                        background: d.listening ? "#ef4444" : t.inp, color: d.listening ? "#fff" : t.textSub, cursor: d.working ? "wait" : "pointer", opacity: d.working ? 0.6 : 1, display:"grid", placeItems:"center", fontSize:size * 0.45 }}>
                {d.listening ? "■" : d.working ? "…" : "🎙"}
            </button>
            {d.status && <span aria-live="polite" style={{ fontSize:11, color:t.textSub, fontStyle:"italic", whiteSpace:"nowrap" }}>{d.status}</span>}
            {d.error && <span style={{ fontSize:11, color:"#ef4444" }}>{d.error === "mic" ? L("Micro refusé : autorise-le dans le navigateur.", "Mic blocked: allow it in the browser.") : L("La dictée n'a pas marché (npm run setup:voice ?).", "Dictation failed (npm run setup:voice?).")}</span>}
        </span>
    );
}

// ── Things that made me feel alive ────────────────────────────────────────────

export function AliveCard({ moments, dayKey, onAdd, onOpenAll, s, t, delay }) {
    const [text, setText] = useState("");
    const [pick, setPick] = useState(null);
    const sorted = [...moments].sort((a, b) => (b.date + b.id).localeCompare(a.date + a.id));
    const recent = sorted.slice(0, 3);
    const older = sorted.slice(3);
    const shuffle = () => { if (older.length) setPick(older[Math.floor(Math.random() * older.length)]); };
    const submit = e => { e.preventDefault(); if (!text.trim()) return; onAdd(text.trim(), dayKey); setText(""); };
    return (
        <GlassCard s={s} delay={delay} label={L("Ce qui m'a fait me sentir vivante", "Things that made me feel alive")}>
            <CardTitle main={L("Ce qui m'a fait me sentir", "Things that made me feel")} accent={L("vivante", "alive")} right={moments.length ? `${moments.length} ✦` : ""} t={t} />
            <form onSubmit={submit} style={{ display:"flex", gap:6, alignItems:"center", marginBottom:12 }}>
                <input value={text} onChange={e => setText(e.target.value)} aria-label={L("Nouveau moment", "New moment")}
                       placeholder={L("Le coucher de soleil sur le lac, ce fou rire…", "Sunset over the lake, that laughing fit…")} style={{ ...s.input, flex:1, minWidth:0 }} />
                <MicButton onText={c => setText(v => appendSpoken(v, c))} t={t} />
                <button type="submit" className="bg" style={s.addBtn}>✦</button>
            </form>
            {moments.length === 0
                ? <p style={{ margin:0, fontSize:13, color:t.textSub }}>{L("Note ici les petits moments random que tu as vraiment kiffés. Un jour de pluie, tu pourras les relire.", "Jot down the random little moments you loved. On a grey day, you can read them again.")}</p>
                : <ul style={{ listStyle:"none", margin:0, padding:0, display:"grid", gap:8 }}>
                    {recent.map(m => (
                        <li key={m.id} style={{ fontSize:14, color:t.text, lineHeight:1.45 }}>
                            <span style={{ color:`rgb(${t.accMid})` }}>✦ </span>{m.text}
                            <span style={{ fontSize:11, color:t.textDim, marginLeft:6 }}>{fmtDay(m.date)}</span>
                        </li>
                    ))}
                </ul>}
            {pick && (
                <div className="fu" style={{ marginTop:12, padding:"10px 14px", borderRadius:14, background:`linear-gradient(100deg,rgba(${t.accHi},0.14),rgba(${t.accMid},0.16))`, fontSize:13, color:t.text }}>
                    <div style={{ fontSize:11, color:t.textSub, marginBottom:2 }}>{L("Souviens-toi,", "Remember,")} {fmtDay(pick.date)}</div>
                    {pick.text}
                </div>
            )}
            {moments.length > 0 && (
                <div style={{ display:"flex", gap:12, marginTop:12 }}>
                    {older.length > 0 && <button type="button" onClick={shuffle} style={{ border:"none", background:"none", padding:0, color:`rgb(${t.accHi})`, cursor:"pointer", fontSize:12 }}>{L("↻ Un souvenir au hasard", "↻ A random memory")}</button>}
                    <button type="button" onClick={onOpenAll} style={{ border:"none", background:"none", padding:0, color:t.textSub, cursor:"pointer", fontSize:12 }}>{L("Tout voir →", "See all →")}</button>
                </div>
            )}
        </GlassCard>
    );
}

// Full list, in the History tab.
export function AliveList({ moments, query, onRemove, t }) {
    const q = (query || "").trim().toLowerCase();
    const list = [...moments].filter(m => !q || m.text.toLowerCase().includes(q) || m.date.includes(q))
        .sort((a, b) => (b.date + b.id).localeCompare(a.date + a.id));
    if (!list.length) return <p style={{ margin:0, padding:"14px 4px", fontSize:12, color:t.textDim, textAlign:"center" }}>{L("Aucun moment pour l'instant. Ajoute-en depuis l'accueil.", "No moments yet. Add some from Home.")}</p>;
    return (
        <ul style={{ listStyle:"none", margin:0, padding:0, display:"grid", gap:6 }}>
            {list.map(m => (
                <li key={m.id} style={{ display:"flex", alignItems:"baseline", gap:10, padding:"8px 12px", borderRadius:10, border:`1px solid ${t.cardBdr}` }}>
                    <span style={{ fontSize:11, color:t.textDim, flexShrink:0, minWidth:90 }}>{fmtDay(m.date)}</span>
                    <span style={{ flex:1, fontSize:13, color:t.text, lineHeight:1.5, overflowWrap:"anywhere" }}>{m.text}</span>
                    <button type="button" onClick={() => { if (confirm(L("Supprimer ce moment ?", "Delete this moment?"))) onRemove(m.id); }} aria-label={L("Supprimer", "Delete")}
                            style={{ border:"none", background:"none", color:t.textDim, cursor:"pointer", fontSize:12 }}>✕</button>
                </li>
            ))}
        </ul>
    );
}

// ── Gentle reminders + theme of the month ─────────────────────────────────────

export const DEFAULT_REMINDERS = () => [
    { id:"third-place", icon:"☕", text:L("Avoir un troisième lieu, ni la maison ni l'école : un café, une bibliothèque, un club…", "Have a third place that isn't home or school: a café, a library, a club…") },
    { id:"romanticize", icon:"🌷", text:L("Romantiser les petits moments : le café du matin, la lumière, le trajet en musique.", "Romanticize small moments: the morning coffee, the light, the commute with music.") },
    { id:"memorize", icon:"🧠", text:L("Retenir les choses par cœur au lieu de tout googler.", "Memorize things instead of googling everything.") },
    { id:"nothing", icon:"🌙", text:L("S'entraîner à ne rien faire, absolument rien.", "Practice doing absolutely nothing.") },
    { id:"books", icon:"📚", text:L("Lire des livres qui te challengent.", "Read books that challenge you.") },
    { id:"cook", icon:"🍳", text:L("Apprendre à cuisiner des recettes compliquées.", "Learn to cook complicated recipes.") },
    { id:"long-skill", icon:"🎻", text:L("Apprendre un skill qui prend des mois à maîtriser.", "Learn a skill that takes months to master.") },
];

const THEME_IDEAS = () => _LANG === "fr"
    ? ["Apprendre à cuisiner", "Lire plus", "Bouger chaque jour", "Moins d'écran", "Prendre des photos", "Voir mes ami·es", "Dormir tôt", "Explorer ma ville"]
    : ["Learning to cook", "Reading more", "Move every day", "Less screen time", "Taking photos", "Seeing friends", "Early nights", "Exploring my city"];

export function RemindersCard({ reminders, themes, onReminders, onTheme, s, t, delay }) {
    const list = reminders || DEFAULT_REMINDERS();
    const mk = getMonthKey();
    const theme = themes?.[mk] || "";
    const [draftTheme, setDraftTheme] = useState(theme);
    const [seenTheme, setSeenTheme] = useState(theme);
    if (theme !== seenTheme) { setSeenTheme(theme); setDraftTheme(theme); }
    const [editingTheme, setEditingTheme] = useState(!theme);
    const [editing, setEditing] = useState(false);
    const [newText, setNewText] = useState("");
    // one reminder in the spotlight each day, the user can flip through them
    const [dayIdx] = useState(() => Math.floor(Date.now() / 86400000));
    const [offset, setOffset] = useState(0);
    const [leaving, setLeaving] = useState(false);
    const nextReminder = () => { if (leaving) return; setLeaving(true); setTimeout(() => { setOffset(o => o + 1); setLeaving(false); }, reducedMotion() ? 0 : 380); };
    const cur = list.length ? list[((dayIdx + offset) % list.length + list.length) % list.length] : null;
    const monthName = new Date().toLocaleDateString(loc(), { month:"long" });

    const saveTheme = v => { onTheme(mk, v.trim()); setEditingTheme(!v.trim()); };
    const addReminder = e => { e.preventDefault(); if (!newText.trim()) return; onReminders([...list, { id:Date.now().toString(36), icon:"✦", text:newText.trim() }]); setNewText(""); };
    const pastThemes = Object.entries(themes || {}).filter(([k, v]) => k < mk && v).sort(([a], [b]) => b.localeCompare(a)).slice(0, 3);

    return (
        <GlassCard s={s} delay={delay} label={L("Rappels doux", "Gentle reminders")}>
            <CardTitle main={L("Rappels", "Gentle")} accent={L("doux", "reminders")} t={t} />

            {/* today's reminder: a little stack of cards, tap to flip to the next one */}
            {cur && !editing && (
                <div style={{ position:"relative", height:172, margin:"26px 12px 30px" }}>
                    {list.length > 2 && <div aria-hidden="true" className="rem-back" style={{ ...remCard, transform:"rotate(4.5deg) translate(6px,4px)", background:"linear-gradient(150deg,#f7e6d8,#efd2c4)" }} />}
                    {list.length > 1 && <div aria-hidden="true" className="rem-back" style={{ ...remCard, transform:"rotate(-3.5deg) translate(-4px,2px)", background:"linear-gradient(150deg,#f9d9e3,#f1bccd)" }} />}
                    <button key={offset} type="button" onClick={nextReminder} disabled={list.length < 2} className={leaving ? "rem-out" : "rem-in"}
                            aria-label={list.length > 1 ? L("Rappel suivant", "Next reminder") : cur.text}
                            style={{ ...remCard, cursor: list.length > 1 ? "pointer" : "default", border:"none", padding:"26px 22px 14px", display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center", gap:8,
                                background:"linear-gradient(150deg,#f8c3d3 0%,#ef93b2 60%,#e27ba0 100%)", boxShadow:"0 18px 34px -18px rgba(90,10,40,0.7), inset 0 1px 0 rgba(255,255,255,0.5)" }}>
                        <span aria-hidden="true" style={{ position:"absolute", top:-9, left:"50%", width:74, height:20, marginLeft:-37, transform:"rotate(-3deg)", background:"rgba(250,236,200,0.72)", boxShadow:"0 1px 2px rgba(0,0,0,0.12)" }} />
                        <span aria-hidden="true" style={{ position:"absolute", top:12, left:14, width:30, height:30, borderRadius:"50%", display:"grid", placeItems:"center", fontSize:16, background:"rgba(255,255,255,0.55)" }}>{cur.icon}</span>
                        <span aria-live="polite" style={{ fontFamily:FONT_EM, fontStyle:"italic", fontSize:17, lineHeight:1.4, color:"#3a0a1e", textAlign:"center", maxWidth:340 }}>{cur.text}</span>
                        {list.length > 1 && <span style={{ position:"absolute", bottom:9, right:14, fontSize:10, color:"rgba(58,10,30,0.6)", letterSpacing:"0.04em" }}>{L("touche pour la suivante", "tap for the next one")} ›</span>}
                    </button>
                </div>
            )}

            {/* theme of the month */}
            <div style={{ marginBottom:14, padding:"12px 14px", borderRadius:16, background:`linear-gradient(100deg,rgba(${t.accHi},0.14),rgba(${t.accMid},0.16))` }}>
                <div style={{ fontSize:11, color:t.textSub, textTransform:"uppercase", letterSpacing:"0.06em", marginBottom:4 }}>{L(`Le thème de ${monthName}`, `${monthName}'s theme`)}</div>
                {editingTheme ? (
                    <>
                        <form onSubmit={e => { e.preventDefault(); saveTheme(draftTheme); }} style={{ display:"flex", gap:6 }}>
                            <input value={draftTheme} onChange={e => setDraftTheme(e.target.value)} aria-label={L("Thème du mois", "Theme of the month")}
                                   placeholder={L("Un petit thème pour ce mois…", "A tiny theme for this month…")} style={{ ...s.input, flex:1, minWidth:0 }} />
                            <button type="submit" className="bg" style={s.addBtn}>OK</button>
                        </form>
                        <div style={{ display:"flex", flexWrap:"wrap", gap:6, marginTop:8 }}>
                            {THEME_IDEAS().map(idea => (
                                <button key={idea} type="button" className="pill" onClick={() => saveTheme(idea)}
                                        style={{ padding:"4px 10px", borderRadius:999, border:`1px solid ${t.cardBdr}`, background:"transparent", color:t.textSub, fontSize:11, cursor:"pointer" }}>{idea}</button>
                            ))}
                        </div>
                    </>
                ) : (
                    <div style={{ display:"flex", alignItems:"baseline", gap:10 }}>
                        <span style={{ flex:1, fontSize:17, color:t.text, fontWeight:500 }}>{theme}</span>
                        <button type="button" onClick={() => setEditingTheme(true)} style={{ border:"none", background:"none", color:t.textSub, cursor:"pointer", fontSize:12 }}>{L("Changer", "Change")}</button>
                    </div>
                )}
                {pastThemes.length > 0 && (
                    <div style={{ fontSize:11, color:t.textDim, marginTop:6 }}>
                        {L("Avant : ", "Before: ")}{pastThemes.map(([k, v]) => `${new Date(k + "-15").toLocaleDateString(loc(), { month:"short" })} · ${v}`).join("  —  ")}
                    </div>
                )}
            </div>


            {/* manage the list */}
            {editing && (
                <div style={{ display:"grid", gap:6 }}>
                    {list.map((r, i) => (
                        <div key={r.id} style={{ display:"flex", alignItems:"center", gap:6 }}>
                            <input value={r.icon} maxLength={2} aria-label={L("Icône", "Icon")} onChange={e => onReminders(list.map((x, j) => j === i ? { ...x, icon:e.target.value } : x))}
                                   style={{ ...s.input, width:44, textAlign:"center", padding:"6px 4px" }} />
                            <input value={r.text} aria-label={L("Rappel", "Reminder")} onChange={e => onReminders(list.map((x, j) => j === i ? { ...x, text:e.target.value } : x))}
                                   style={{ ...s.input, flex:1, minWidth:0, fontSize:13 }} />
                            <button type="button" onClick={() => onReminders(list.filter((_, j) => j !== i))} aria-label={L("Supprimer", "Delete")}
                                    style={{ border:"none", background:"none", color:t.textDim, cursor:"pointer", fontSize:13 }}>✕</button>
                        </div>
                    ))}
                    <form onSubmit={addReminder} style={{ display:"flex", gap:6, marginTop:4 }}>
                        <input value={newText} onChange={e => setNewText(e.target.value)} placeholder={L("Nouveau rappel…", "New reminder…")} aria-label={L("Nouveau rappel", "New reminder")} style={{ ...s.input, flex:1, minWidth:0 }} />
                        <button type="submit" className="bg" style={s.addBtn}>{L("Ajouter", "Add")}</button>
                    </form>
                </div>
            )}
            <button type="button" onClick={() => setEditing(v => !v)} style={{ marginTop:10, border:"none", background:"none", padding:0, color:t.textSub, cursor:"pointer", fontSize:12 }}>
                {editing ? L("✓ Terminé", "✓ Done") : `${L("Gérer les rappels", "Manage reminders")} (${list.length})`}
            </button>
        </GlassCard>
    );
}
