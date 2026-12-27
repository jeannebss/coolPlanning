import { useState } from "react";
import { CardTitle, GlassCard } from "./DayExtras.jsx";
import { HORIZONS, THEMES, datesFor, daysLeft, goalCover, nextStep, paceOf, progressOf, shrinkPhoto, themeOf } from "../lib/goals.js";
import { YearFilmBanner } from "./YearFilm.jsx";
import { hasPhotoRoom } from "../lib/yearFilm.js";
import { L, _LANG } from "../lib/i18n.js";
import { FONT_EM } from "../lib/theme.js";
import { getTodayKey, localDate, uid } from "../lib/utils.js";

// ── Long-term goals: where I'm going and how far I've come ────────────────────

const fmt = dk => localDate(dk).toLocaleDateString(_LANG === "fr" ? "fr-FR" : "en-US", { day:"numeric", month:"short", year:"numeric" });
const GOLD = "#c9a050";

export function Ring({ pct, size = 58, dark, t }) {
    const r = size / 2 - 4, C = 2 * Math.PI * r;
    return (
        <span role="img" aria-label={`${pct} %`} style={{ position:"relative", width:size, height:size, flexShrink:0, borderRadius:"50%", background: dark ? "transparent" : "rgba(255,252,248,0.94)", display:"grid", placeItems:"center" }}>
            <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} style={{ position:"absolute", inset:0, transform:"rotate(-90deg)" }} aria-hidden="true">
                <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={dark ? t.progressBg : "rgba(80,30,50,0.12)"} strokeWidth="4" />
                {pct > 0 && <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={GOLD} strokeWidth="4" strokeLinecap="round" strokeDasharray={C} strokeDashoffset={C * (1 - pct / 100)} style={{ transition:"stroke-dashoffset .6s" }} />}
            </svg>
            <span style={{ fontFamily:FONT_EM, fontSize:size * 0.27, color: dark ? t.text : "#4a1830", fontVariantNumeric:"tabular-nums" }}>{pct}%</span>
        </span>
    );
}

function GoalCard({ goal, data, today, isCap, onOpen }) {
    const p = progressOf(goal, data), left = daysLeft(goal, today), step = nextStep(goal), pace = paceOf(goal, p.pct, today);
    const badge = { width:58, height:58, borderRadius:"50%", background:"rgba(255,252,248,0.94)", display:"grid", placeContent:"center", textAlign:"center", color:"#4a1830", fontFamily:FONT_EM, fontSize:16, lineHeight:1.05 };
    return (
        <button type="button" onClick={onOpen} className="fu pill" aria-label={goal.title}
                style={{ position:"relative", display:"flex", flexDirection:"column", justifyContent:"space-between", minHeight:290, padding:14, border:"none", borderRadius:22, cursor:"pointer", textAlign:"left", background:goalCover(goal), boxShadow:"0 22px 44px -26px rgba(0,0,0,0.75)", overflow:"hidden" }}>
            <span style={{ display:"flex", gap:8, alignItems:"center", width:"100%" }}>
                {goal.doneAt ? <span style={{ ...badge, fontSize:24 }}>✦</span> : <Ring pct={p.pct} />}
                {!goal.doneAt && left != null && left >= 0 && <span style={badge}>{left}<span style={{ fontSize:10, fontFamily:"inherit" }}>{L("jours", "days")}</span></span>}
                {isCap && <span style={{ marginLeft:"auto", padding:"5px 12px", borderRadius:99, background:GOLD, color:"#2a1a08", fontSize:12, fontWeight:700 }}>{L("Mon cap", "Main goal")}</span>}
            </span>
            <span style={{ display:"grid", gap:4, width:"100%", boxSizing:"border-box", padding:"12px 14px", borderRadius:16, background:"rgba(255,252,248,0.94)", color:"#2b1a20" }}>
                <span style={{ fontSize:12, color:"#7c6870" }}>{themeOf(goal.theme)[2]} · {HORIZONS().find(h => h[0] === goal.horizon)?.[1]}</span>
                <span style={{ fontFamily:FONT_EM, fontSize:19, lineHeight:1.2, color:"#5a1a38", overflowWrap:"anywhere" }}>{goal.title}</span>
                <span style={{ fontSize:13, overflowWrap:"anywhere" }}>
                    {goal.doneAt ? `${L("Réussi le", "Achieved")} ${fmt(goal.doneAt)}` : step ? `${L("Ensuite :", "Next:")} ${step.text}` : p.label}
                </span>
                {pace && <span style={{ fontSize:12, color: pace.kind === "ahead" ? "#3f7a5c" : "#7c6870" }}>{pace.text}</span>}
            </span>
        </button>
    );
}

// ── Create / edit ─────────────────────────────────────────────────────────────

const blank = () => ({ title:"", why:"", theme:"self", horizon:"year", ...datesFor("year"), mode:"steps", steps:[], from:"", current:"", target:"", unit:"", link:"books", photo:"" });

function GoalForm({ initial, data, habits, onSave, onCancel, s, t }) {
    const [g, setG] = useState(() => initial ? { ...blank(), ...initial } : blank());
    const [stepsTxt, setStepsTxt] = useState("");
    const [err, setErr] = useState("");
    const set = patch => setG(x => ({ ...x, ...patch }));
    const lbl = { display:"grid", gap:5, fontSize:12, color:t.textSub };
    const chip = on => ({ padding:"8px 14px", borderRadius:999, border:`1px solid ${on ? "transparent" : t.inpBdr}`, background: on ? t.btn : "transparent", color: on ? t.btnInk : t.textSub, fontSize:13, fontWeight:600, cursor:"pointer" });
    const pickPhoto = async e => {
        const f = e.target.files?.[0]; e.target.value = ""; if (!f) return;
        try {
            const photo = await shrinkPhoto(f);
            if (!hasPhotoRoom({ data, photo })) { setErr(L("Il n'y a plus assez de place pour cette photo. Retires-en une autre d'abord.", "There is no room left for this photo. Remove another one first.")); return; }
            set({ photo }); setErr("");
        } catch { setErr(L("Cette image ne s'ouvre pas. Essaie un JPG ou un PNG.", "This image can't be opened. Try a JPG or PNG.")); }
    };
    const submit = e => {
        e.preventDefault();
        if (!g.title.trim()) return;
        const target = +g.target, from = +g.from || 0;
        if (g.mode === "number" && (g.target === "" || target === from)) { setErr(L("Indique le nombre à atteindre.", "Enter the number to reach.")); return; }
        if (g.mode === "auto" && !(target > 0)) { setErr(L("Indique le nombre à atteindre.", "Enter the number to reach.")); return; }
        const extra = stepsTxt.split("\n").map(x => x.trim()).filter(Boolean).map(text => ({ id:uid(), text, done:false }));
        onSave({ ...g, title:g.title.trim(), why:g.why.trim(), steps:[...(g.steps || []), ...extra], from, target, current: g.current === "" || g.current == null ? from : +g.current, id:g.id || uid() });
    };
    return (
        <form onSubmit={submit} style={{ display:"grid", gap:16 }}>
            <label style={lbl}>{L("Mon objectif", "My goal")}
                <input autoFocus value={g.title} onChange={e => set({ title:e.target.value })} placeholder={L("Courir un semi-marathon, parler espagnol…", "Run a half marathon, speak Spanish…")} style={{ ...s.input, fontSize:16, padding:"12px 14px" }} />
            </label>
            <label style={lbl}>{L("Pourquoi c'est important pour moi", "Why it matters to me")}
                <input value={g.why} onChange={e => set({ why:e.target.value })} style={s.input} />
            </label>
            <div style={{ display:"flex", gap:6, flexWrap:"wrap" }}>{HORIZONS().map(([id, name]) => <button key={id} type="button" aria-pressed={g.horizon === id} onClick={() => set({ horizon:id, ...datesFor(id) })} style={chip(g.horizon === id)}>{name}</button>)}</div>
            <div style={{ display:"flex", gap:6, flexWrap:"wrap" }}>{THEMES().map(([id, ico, name]) => <button key={id} type="button" aria-pressed={g.theme === id} onClick={() => set({ theme:id })} style={chip(g.theme === id)}>{ico} {name}</button>)}</div>
            <div style={{ display:"grid", gap:8 }}>
                <span style={{ fontSize:13, fontWeight:600, color:t.text }}>{L("Comment suivre ma progression ?", "How do I track it?")}</span>
                <div style={{ display:"flex", gap:6, flexWrap:"wrap" }}>
                    {[["steps", L("Des étapes à cocher", "Steps to tick")], ["number", L("Un nombre à atteindre", "A number to reach")], ["auto", L("Compté par l'app", "Counted by the app")]].map(([id, name]) => <button key={id} type="button" aria-pressed={g.mode === id} onClick={() => { set({ mode:id }); setErr(""); }} style={chip(g.mode === id)}>{name}</button>)}
                </div>
                {g.mode === "steps" && <textarea value={stepsTxt} onChange={e => setStepsTxt(e.target.value)} rows={3} aria-label={L("Étapes", "Steps")} placeholder={g.steps.length ? L("Ajouter des étapes, une par ligne", "Add steps, one per line") : L("Une étape par ligne\nCourir 5 km\nCourir 10 km", "One step per line\nRun 5k\nRun 10k")} style={{ ...s.input, resize:"vertical", fontFamily:"inherit", lineHeight:1.5 }} />}
                {g.mode === "number" && <div style={{ display:"grid", gridTemplateColumns:"repeat(4,minmax(0,1fr))", gap:8 }}>
                    {[["from", L("Départ", "Start"), "0"], ["current", L("Maintenant", "Now"), "0"], ["target", L("Arrivée", "Target"), "1000"]].map(([k, name, ph]) => <label key={k} style={lbl}>{name}<input type="number" step="any" value={g[k]} onChange={e => set({ [k]:e.target.value })} placeholder={ph} style={s.input} /></label>)}
                    <label style={lbl}>{L("Unité", "Unit")}<input value={g.unit} onChange={e => set({ unit:e.target.value })} placeholder="CHF, km…" style={s.input} /></label>
                </div>}
                {g.mode === "auto" && <div style={{ display:"grid", gridTemplateColumns:"2fr 1fr", gap:8 }}>
                    <label style={lbl}>{L("Quoi compter", "What to count")}
                        <select value={g.link} onChange={e => set({ link:e.target.value })} style={{ ...s.input, colorScheme: t.isDark ? "dark" : "light" }}>
                            <option value="books">{L("Livres terminés", "Books finished")}</option>
                            <option value="focus">{L("Heures de focus", "Hours of focus")}</option>
                            {habits.map(h => <option key={h.id} value={`habit:${h.id}`}>{L("Habitude :", "Habit:")} {h.text}</option>)}
                        </select>
                    </label>
                    <label style={lbl}>{L("Combien", "How many")}<input type="number" min="1" value={g.target} onChange={e => set({ target:e.target.value })} placeholder="24" style={s.input} /></label>
                </div>}
            </div>
            <div style={{ display:"flex", gap:10, flexWrap:"wrap", alignItems:"flex-end" }}>
                <label style={lbl}>{L("Du", "From")}<input type="date" value={g.start} onChange={e => set({ start:e.target.value })} style={{ ...s.input, colorScheme: t.isDark ? "dark" : "light" }} /></label>
                <label style={lbl}>{L("Au (facultatif)", "To (optional)")}<input type="date" value={g.due} min={g.start || undefined} onChange={e => set({ due:e.target.value })} style={{ ...s.input, colorScheme: t.isDark ? "dark" : "light" }} /></label>
                <span style={{ width:72, height:42, borderRadius:12, background:goalCover(g) }} aria-hidden="true" />
                <label style={{ ...chip(false), display:"inline-block", position:"relative" }}>{g.photo ? L("Changer la photo", "Change photo") : L("Mettre une photo", "Add a photo")}<input type="file" accept="image/*" onChange={pickPhoto} style={{ position:"absolute", width:1, height:1, opacity:0 }} /></label>
                {g.photo && <button type="button" onClick={() => set({ photo:"" })} style={{ ...chip(false), border:"none" }}>{L("Retirer", "Remove")}</button>}
            </div>
            {err && <p role="alert" style={{ margin:0, fontSize:13, color: t.isDark ? "#ff9aa8" : "#b23a48" }}>{err}</p>}
            <div style={{ display:"flex", gap:8, justifyContent:"flex-end" }}>
                <button type="button" onClick={onCancel} style={{ ...chip(false), border:"none" }}>{L("Annuler", "Cancel")}</button>
                <button type="submit" className="bg" disabled={!g.title.trim()} style={{ ...s.addBtn, opacity: g.title.trim() ? 1 : 0.5 }}>{initial ? L("Enregistrer", "Save") : L("Créer l'objectif", "Create goal")}</button>
            </div>
        </form>
    );
}

// ── One goal, opened ──────────────────────────────────────────────────────────

function GoalDetail({ goal, data, today, isCap, inDay, onUpdate, onEdit, onDelete, onCap, onStepToDay, s, t }) {
    const [txt, setTxt] = useState("");
    const p = progressOf(goal, data), pace = paceOf(goal, p.pct, today), left = daysLeft(goal, today);
    const pill = { padding:"8px 14px", borderRadius:999, border:`1px solid ${t.inpBdr}`, background:"transparent", color:t.text, fontSize:13, cursor:"pointer" };
    const steps = goal.steps || [];
    const setCur = v => onUpdate({ current:Math.round(v * 100) / 100 });
    const span = Math.abs(goal.target - (goal.from || 0)), dir = goal.target < (goal.from || 0) ? -1 : 1;
    const bumps = span >= 1000 ? [10, 50, 100] : span >= 100 ? [1, 5, 10] : [1, 5];
    return (
        <div style={{ display:"grid", gap:18 }}>
            <div style={{ height:170, borderRadius:18, background:goalCover(goal) }} aria-hidden="true" />
            <div style={{ display:"flex", gap:16, alignItems:"center" }}>
                <Ring pct={p.pct} size={86} dark t={t} />
                <div style={{ minWidth:0 }}>
                    <div style={{ fontFamily:FONT_EM, fontSize:26, lineHeight:1.15, color:t.text, overflowWrap:"anywhere" }}>{goal.title}</div>
                    <div style={{ fontSize:13, color:t.textSub, marginTop:4 }}>{p.label}{goal.doneAt ? ` · ${L("réussi le", "achieved")} ${fmt(goal.doneAt)}` : left != null && left >= 0 ? ` · ${left} ${L("jours restants", "days left")}` : ""}{pace ? ` · ${pace.text}` : ""}</div>
                </div>
            </div>
            {goal.why && <p style={{ margin:0, fontFamily:FONT_EM, fontStyle:"italic", fontSize:17, lineHeight:1.5, color:t.textSub }}>{goal.why}</p>}

            {goal.mode === "steps" && (
                <div>
                    {steps.map(x => (
                        <div key={x.id} style={{ display:"flex", alignItems:"center", gap:10, borderBottom:`1px solid ${t.divider}` }}>
                            <button type="button" role="checkbox" aria-checked={x.done} onClick={() => onUpdate({ steps:steps.map(y => y.id === x.id ? { ...y, done:!y.done } : y) })}
                                    style={{ display:"flex", alignItems:"center", gap:10, flex:1, minWidth:0, padding:"10px 0", border:"none", background:"none", textAlign:"left", cursor:"pointer", color: x.done ? t.textDim : t.text, fontSize:14, textDecoration: x.done ? "line-through" : "none" }}>
                                <span style={{ width:20, height:20, flexShrink:0, borderRadius:"50%", display:"grid", placeItems:"center", border: x.done ? "none" : `2px solid ${t.checkboxBdr}`, boxSizing:"border-box", background: x.done ? t.btn : "transparent", color:t.btnInk, fontSize:11, fontWeight:900 }}>{x.done ? "✓" : ""}</span>
                                <span style={{ overflowWrap:"anywhere" }}>{x.text}</span>
                            </button>
                            {!x.done && !goal.doneAt && (inDay(x.id) ? <span style={{ fontSize:12, color:t.textSub, whiteSpace:"nowrap" }}>{L("dans ma journée", "in my day")}</span>
                                : <button type="button" onClick={() => onStepToDay(goal, x)} style={{ ...pill, padding:"5px 11px", fontSize:12, whiteSpace:"nowrap" }}>{L("Faire aujourd'hui", "Do today")}</button>)}
                            <button type="button" onClick={() => onUpdate({ steps:steps.filter(y => y.id !== x.id) })} aria-label={L(`Supprimer l'étape ${x.text}`, `Delete step ${x.text}`)} style={{ border:"none", background:"none", color:t.textDim, cursor:"pointer", padding:6 }}>✕</button>
                        </div>
                    ))}
                    <form onSubmit={e => { e.preventDefault(); if (!txt.trim()) return; onUpdate({ steps:[...steps, { id:uid(), text:txt.trim(), done:false }] }); setTxt(""); }} style={{ display:"flex", gap:6, marginTop:10 }}>
                        <input value={txt} onChange={e => setTxt(e.target.value)} placeholder={L("Prochaine étape…", "Next step…")} aria-label={L("Nouvelle étape", "New step")} style={{ ...s.input, flex:1 }} />
                        <button type="submit" className="bg" style={s.addBtn}>{L("Ajouter", "Add")}</button>
                    </form>
                </div>
            )}
            {goal.mode === "number" && (
                <div style={{ display:"flex", gap:8, flexWrap:"wrap", alignItems:"center" }}>
                    {bumps.map(n => <button key={n} type="button" className="pill" onClick={() => setCur(p.cur + n * dir)} style={{ ...pill, fontWeight:700 }}>{dir > 0 ? "+" : "−"}{n}</button>)}
                    <form onSubmit={e => { e.preventDefault(); if (txt === "") return; setCur(+txt); setTxt(""); }} style={{ display:"flex", gap:6, alignItems:"center", marginLeft:"auto", fontSize:13, color:t.textSub }}>
                        {L("J'en suis à", "I'm at")}<input type="number" step="any" value={txt} onChange={e => setTxt(e.target.value)} placeholder={String(p.cur)} aria-label={L("Valeur actuelle", "Current value")} style={{ ...s.input, width:100 }} />
                        <button type="submit" style={pill}>OK</button>
                    </form>
                </div>
            )}
            {goal.mode === "auto" && <p style={{ margin:0, fontSize:13, color:t.textSub }}>{L(`Se met à jour toute seule, depuis le ${fmt(goal.start)}.`, `Updates by itself, since ${fmt(goal.start)}.`)}</p>}

            <div style={{ display:"flex", gap:8, flexWrap:"wrap", paddingTop:14, borderTop:`1px solid ${t.divider}` }}>
                {goal.doneAt
                    ? <button type="button" onClick={() => onUpdate({ doneAt:null })} style={pill}>{L("Remettre en cours", "Reopen")}</button>
                    : <button type="button" className={p.pct >= 100 ? "bg" : "pill"} onClick={() => onUpdate({ doneAt:today })} style={p.pct >= 100 ? s.addBtn : pill}>✦ {L("C'est réussi", "Achieved")}</button>}
                {!goal.doneAt && !isCap && <button type="button" className="pill" onClick={onCap} style={pill}>{L("En faire mon cap", "Make it my main goal")}</button>}
                <button type="button" className="pill" onClick={onEdit} style={pill}>{L("Modifier", "Edit")}</button>
                <button type="button" onClick={onDelete} style={{ ...pill, marginLeft:"auto", border:"none", color: t.isDark ? "#ff9aa8" : "#b23a48" }}>{L("Supprimer", "Delete")}</button>
            </div>
        </div>
    );
}

// ── Vision board: the pictures of my goals, pinned like polaroids ─────────────

const TILT = [-2.4, 1.6, -1, 2.2, -1.8, 0.9];
const RATIO = ["4 / 5", "1 / 1", "4 / 3", "3 / 4", "1 / 1", "5 / 4"];

function VisionBoard({ goals, data, onOpen, onAddPhoto, t }) {
    return (
        <div style={{ padding:"20px 28px 14px", borderRadius:26, background:`rgba(${t.accMid},0.1)`, border:`1px solid ${t.cardBdr}`, columnWidth:230, columnGap:26 }}>
            {goals.map((g, i) => (
                <div key={g.id} style={{ breakInside:"avoid", padding:"14px 0" }}><figure className="vb-card" style={{ position:"relative", margin:0, padding:"10px 10px 14px", background:"#fffaf5", borderRadius:6, boxShadow:"0 18px 34px -18px rgba(0,0,0,0.6)", rotate:`${TILT[i % TILT.length]}deg` }}>
                    <span aria-hidden="true" style={{ position:"absolute", top:-10, left:"50%", width:76, height:20, marginLeft:-38, background:"rgba(236,211,160,0.8)", rotate:`${-TILT[(i + 2) % TILT.length]}deg` }} />
                    <button type="button" onClick={() => onOpen(g.id)} aria-label={g.title} style={{ display:"block", width:"100%", border:"none", padding:0, background:"none", cursor:"pointer", textAlign:"center" }}>
                        <span style={{ display:"block", aspectRatio:RATIO[i % RATIO.length], borderRadius:3, background:goalCover(g) }} />
                        <span style={{ display:"block", marginTop:12, fontFamily:FONT_EM, fontStyle:"italic", fontSize:18, lineHeight:1.25, color:"#5a1a38", overflowWrap:"anywhere" }}>{g.title}</span>
                        <span style={{ display:"block", marginTop:3, fontSize:12, color:"#7c6870" }}>{g.doneAt ? `✦ ${L("réussi", "achieved")}` : `${progressOf(g, data).pct} %`}</span>
                    </button>
                    {!g.photo && <button type="button" onClick={() => onAddPhoto(g)} style={{ display:"block", margin:"8px auto 0", padding:"5px 12px", border:"1px solid rgba(90,26,56,0.35)", borderRadius:99, background:"none", color:"#5a1a38", fontSize:12, cursor:"pointer" }}>{L("Choisir une photo", "Choose a photo")}</button>}
                </figure></div>
            ))}
        </div>
    );
}

// ── The page ──────────────────────────────────────────────────────────────────

export function GoalsView({ film, goals, data, cap, openId, onOpenId, oldCap, onConvert, habits, onSave, onUpdate, onDelete, onCap, inDay, onStepToDay, s, t }) {
    const [tab, setTab] = useState("all");
    const [theme, setTheme] = useState("");
    const [board, setBoard] = useState(false);
    const [form, setForm] = useState(null);   // "new" or the goal being edited
    const today = getTodayKey();
    const open = goals.find(g => g.id === openId);
    const active = goals.filter(g => !g.doneAt);
    const shown = (tab === "done" ? goals.filter(g => g.doneAt) : active.filter(g => tab === "all" || g.horizon === tab)).filter(g => !theme || g.theme === theme)
        .sort((a, b) => (b.id === cap?.id) - (a.id === cap?.id) || (a.due || "9").localeCompare(b.due || "9"));
    const close = () => { setForm(null); onOpenId(null); };
    const modal = form || open;
    return (
        <div>
            <div className="fi" style={{ display:"grid", gap:18 }}>
                <YearFilmBanner data={data} film={film} s={s} t={t} />
                <div style={{ display:"flex", gap:10, alignItems:"center", flexWrap:"wrap" }}>
                    <div role="tablist" style={{ display:"flex", flexWrap:"wrap", gap:4, padding:3, borderRadius:22, border:`1px solid ${t.inpBdr}`, background:t.card }}>
                        {[["all", L("Tous", "All")], ...HORIZONS(), ["done", L("Réussis ✦", "Achieved ✦")]].map(([id, name]) => <button key={id} type="button" role="tab" aria-selected={tab === id} onClick={() => setTab(id)} style={{ padding:"8px 15px", borderRadius:999, border:"none", background: tab === id ? t.btn : "transparent", color: tab === id ? t.btnInk : t.textSub, fontWeight:600, fontSize:13, cursor:"pointer" }}>{name}</button>)}
                    </div>
                    <select value={theme} onChange={e => setTheme(e.target.value)} aria-label={L("Catégorie", "Category")} style={{ ...s.input, width:"auto", colorScheme: t.isDark ? "dark" : "light" }}>
                        <option value="">{L("Toutes les catégories", "Every category")}</option>
                        {THEMES().map(([id, ico, name]) => <option key={id} value={id}>{ico} {name}</option>)}
                    </select>
                    <button type="button" className="pill" aria-pressed={board} onClick={() => setBoard(v => !v)} style={{ padding:"9px 16px", borderRadius:999, border:`1px solid ${board ? "transparent" : t.inpBdr}`, background: board ? t.btn : "transparent", color: board ? t.btnInk : t.text, fontWeight:600, fontSize:13, cursor:"pointer" }}>{L("Vision board", "Vision board")}</button>
                    <button type="button" className="bg" onClick={() => setForm("new")} style={{ ...s.addBtn, marginLeft:"auto" }}>＋ {L("Nouvel objectif", "New goal")}</button>
                </div>
                {oldCap && <ConvertBanner text={oldCap} onConvert={onConvert} s={s} t={t} />}
                {shown.length === 0
                    ? <p style={{ margin:0, padding:"44px 20px", textAlign:"center", fontSize:14, color:t.textSub, border:`1px dashed ${t.cardBdr}`, borderRadius:22 }}>{tab === "done" ? L("Tes objectifs réussis arriveront ici.", "The goals you achieve will land here.") : goals.length ? L("Rien ici pour l'instant.", "Nothing here yet.") : L("Où as-tu envie d'être dans un an ? Commence par un seul objectif.", "Where would you like to be in a year? Start with just one goal.")}</p>
                    : board ? <VisionBoard goals={shown} data={data} onOpen={onOpenId} onAddPhoto={setForm} t={t} />
                    : <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fill,minmax(270px,1fr))", gap:18 }}>{shown.map(g => <GoalCard key={g.id} goal={g} data={data} today={today} isCap={cap?.id === g.id} onOpen={() => onOpenId(g.id)} />)}</div>}
            </div>
            {modal && (
                <div role="dialog" aria-modal="true" aria-label={form ? L("Objectif", "Goal") : open.title} onMouseDown={e => { if (e.target === e.currentTarget) close(); }} onKeyDown={e => { if (e.key === "Escape") close(); }}
                     style={{ position:"fixed", inset:0, zIndex:998, background:"rgba(10,2,6,0.6)", display:"grid", placeItems:"center", padding:20 }}>
                    <div className="fu" style={{ position:"relative", width:"100%", maxWidth:600, maxHeight:"calc(100vh - 40px)", boxSizing:"border-box", overflowY:"auto", padding:22, borderRadius:26, background:t.pane, border:`1px solid ${t.cardBdr}`, boxShadow:`0 30px 80px -20px ${t.shadow}` }}>
                        <button type="button" autoFocus={!form} onClick={close} aria-label={L("Fermer", "Close")} style={{ position:"absolute", top:30, right:30, zIndex:2, width:36, height:36, borderRadius:"50%", border:"none", background: form ? "transparent" : "rgba(255,252,248,0.92)", color: form ? t.textSub : "#4a1830", cursor:"pointer", fontSize:14 }}>✕</button>
                        {form
                            ? <><h2 style={{ margin:"0 0 18px", fontFamily:FONT_EM, fontWeight:400, fontSize:26, color:t.text }}>{form === "new" ? L("Nouvel objectif", "New goal") : L("Modifier l'objectif", "Edit goal")}</h2>
                                <GoalForm initial={form === "new" ? null : form} data={data} habits={habits} onCancel={() => setForm(null)} onSave={g => { onSave(g); setForm(null); }} s={s} t={t} /></>
                            : <GoalDetail key={open.id} goal={open} data={data} today={today} isCap={cap?.id === open.id} inDay={inDay} onUpdate={patch => onUpdate(open.id, patch)} onEdit={() => setForm(open)} onDelete={() => { onDelete(open.id); close(); }} onCap={() => onCap(open.id)} onStepToDay={onStepToDay} s={s} t={t} />}
                    </div>
                </div>
            )}
        </div>
    );
}

function ConvertBanner({ text, onConvert, s, t }) {
    return (
        <div style={{ display:"flex", gap:12, alignItems:"center", flexWrap:"wrap", padding:"12px 16px", borderRadius:16, background:`rgba(${t.accMid},0.12)`, fontSize:13, color:t.text }}>
            <span style={{ flex:"1 1 200px" }}>{L(`Tu avais noté « ${text} » dans ton cap.`, `You had “${text}” as your main goal.`)}</span>
            <button type="button" className="bg" onClick={onConvert} style={s.addBtn}>{L("En faire un objectif suivi", "Track it as a goal")}</button>
        </div>
    );
}

// ── Home card: the main goal, its next step, and the others at a glance ───────

export function CapCard({ goals, cap, data, oldCap, onConvert, onOpen, onOpenAll, inDay, onStepToDay, s, t, delay }) {
    const now = new Date(), year = now.getFullYear() + (now.getMonth() === 11 ? 1 : 0);   // in December we already look ahead
    const today = getTodayKey();
    const others = goals.filter(g => !g.doneAt && g.id !== cap?.id).slice(0, 3);
    const p = cap && progressOf(cap, data), step = cap && nextStep(cap), left = cap && daysLeft(cap, today), pace = cap && paceOf(cap, p.pct, today);
    const link = { border:"none", background:"none", padding:0, color:t.textSub, fontSize:12, cursor:"pointer" };
    return (
        <GlassCard s={s} delay={delay} label={L(`Cap ${year}`, `${year} goal`)}>
            <CardTitle main={L("Cap", "Goal")} accent={String(year)} right={<button type="button" onClick={onOpenAll} style={link}>{L("Mes objectifs →", "My goals →")}</button>} t={t} />
            {oldCap && <ConvertBanner text={oldCap} onConvert={onConvert} s={s} t={t} />}
            {!cap ? !oldCap && (
                <div style={{ display:"grid", gap:12, justifyItems:"start" }}>
                    <p style={{ margin:0, fontSize:13, color:t.textSub }}>{L("Choisis un objectif : tu verras ici ta progression et la prochaine étape.", "Pick a goal: your progress and next step will show here.")}</p>
                    <button type="button" className="bg" onClick={onOpenAll} style={s.addBtn}>{L("Créer mon premier objectif", "Create my first goal")}</button>
                </div>
            ) : (
                <div style={{ display:"grid", gap:14, marginTop: oldCap ? 14 : 0 }}>
                    <button type="button" onClick={() => onOpen(cap.id)} style={{ display:"flex", gap:14, alignItems:"center", border:"none", background:"none", padding:0, textAlign:"left", cursor:"pointer" }}>
                        <span aria-hidden="true" style={{ width:84, height:84, flexShrink:0, borderRadius:18, background:goalCover(cap) }} />
                        <span style={{ flex:1, minWidth:0 }}>
                            <span style={{ display:"block", fontFamily:FONT_EM, fontSize:20, lineHeight:1.2, color:t.text, overflowWrap:"anywhere" }}>{cap.title}</span>
                            <span style={{ display:"block", fontSize:12, color:t.textSub, marginTop:4 }}>{p.label}{left != null && left >= 0 ? ` · ${left} ${L("jours", "days")}` : ""}{pace ? ` · ${pace.text}` : ""}</span>
                        </span>
                        <Ring pct={p.pct} size={62} dark t={t} />
                    </button>
                    {step && (
                        <div style={{ display:"flex", gap:10, alignItems:"center", padding:"10px 12px", borderRadius:14, background:t.inp }}>
                            <span style={{ flex:1, minWidth:0, fontSize:13, color:t.text, overflowWrap:"anywhere" }}><span style={{ color:t.textSub }}>{L("Ensuite :", "Next:")}</span> {step.text}</span>
                            {inDay(step.id) ? <span style={{ fontSize:12, color:t.textSub }}>{L("dans ma journée", "in my day")}</span>
                                : <button type="button" className="pill" onClick={() => onStepToDay(cap, step)} style={{ padding:"7px 12px", borderRadius:999, border:"none", background:t.btn, color:t.btnInk, fontWeight:700, fontSize:12, cursor:"pointer", whiteSpace:"nowrap" }}>{L("Faire aujourd'hui", "Do today")}</button>}
                        </div>
                    )}
                    {others.map(g => { const q = progressOf(g, data).pct; return (
                        <button key={g.id} type="button" onClick={() => onOpen(g.id)} style={{ display:"grid", gridTemplateColumns:"minmax(0,1fr) 90px 36px", gap:10, alignItems:"center", border:"none", background:"none", padding:0, textAlign:"left", cursor:"pointer", color:t.text, fontSize:13 }}>
                            <span style={{ overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap" }}>{g.title}</span>
                            <span style={{ height:5, borderRadius:99, background:t.progressBg, overflow:"hidden" }}><span style={{ display:"block", width:`${q}%`, height:"100%", background:GOLD, borderRadius:99 }} /></span>
                            <span style={{ fontSize:12, color:t.textSub, textAlign:"right" }}>{q}%</span>
                        </button>); })}
                </div>
            )}
        </GlassCard>
    );
}
