import { useId, useState } from "react";
import { CATEGORIES, catCol } from "../lib/categories.js";
import { dayPoints, dowOf, eventsOn } from "../lib/agenda.js";
import { L, _LANG } from "../lib/i18n.js";
import { FONT_HEAD } from "../lib/theme.js";
import { localDate } from "../lib/utils.js";

// ── Small building blocks for the Day view (liquid glass cards) ───────────────

const loc = () => _LANG === "fr" ? "fr-FR" : "en-US";
const DOW_SHORT = () => L("lun,mar,mer,jeu,ven,sam,dim", "Mon,Tue,Wed,Thu,Fri,Sat,Sun").split(",");

export function GlassCard({ children, delay = 0, style, s, label }) {
    return (
        <section aria-label={label} className="glass up" style={{ ...s.card, padding:"18px 20px", animationDelay:`${delay}ms`, ...style }}>
            {children}
        </section>
    );
}

export function CardTitle({ main, accent, right, t }) {
    return (
        <div style={{ display:"flex", alignItems:"baseline", justifyContent:"space-between", gap:10, marginBottom:12, flexWrap:"wrap" }}>
            <h2 style={{ margin:0, fontFamily:FONT_HEAD, fontWeight:500, fontSize:18, letterSpacing:"-0.02em", color:t.text }}>
                {main}{accent && <> <span className="em">{accent}</span></>}
            </h2>
            {right && <span style={{ fontSize:12, color:t.textSub }}>{right}</span>}
        </div>
    );
}

const roundBtn = (t, filled) => ({ width:44, height:44, borderRadius:"50%", border: filled ? "none" : `1px solid ${t.inpBdr}`, background: filled ? t.btn : t.inp, color: filled ? t.btnInk : t.text, fontSize:22, lineHeight:1, cursor:"pointer", display:"grid", placeItems:"center" });

// ── Greeting + one-line quick add ─────────────────────────────────────────────

const EXAMPLES = () => _LANG === "fr"
    ? ["dentiste mar 16h", "yoga tous les jeudis 19h", "2 verres d'eau", "dormi 7h30", "acheter lait et œufs", "resto 25 chf", "note : idée cadeau", "film Dune 2", "vitamines prises", "je suis crevée"]
    : ["dentist Tue 4pm", "yoga every Thu 7pm", "2 glasses of water", "slept 7.5 hours", "buy milk and eggs", "lunch 15 chf", "note: gift idea", "movie Dune 2", "vitamins done", "I'm exhausted"];

export function DayHero({ name, onQuickAdd, t }) {
    const [text, setText] = useState("");
    const h = new Date().getHours();
    const hello = h < 5 ? L("Bonne nuit", "Good night") : h < 12 ? L("Bonjour", "Good morning") : h < 18 ? L("Bon après-midi", "Good afternoon") : L("Bonsoir", "Good evening");
    const submit = e => { e.preventDefault(); if (!text.trim()) return; if (onQuickAdd(text)) setText(""); };
    return (
        <div style={{ marginBottom:20 }}>
            <div className="up" style={{ fontSize:13, color:t.textSub }}>
                {new Date().toLocaleDateString(loc(), { weekday:"long", day:"numeric", month:"long" })}
            </div>
            <h1 className="up" style={{ margin:"4px 0 16px", fontFamily:FONT_HEAD, fontWeight:400, fontSize:"clamp(30px,4.4vw,50px)", letterSpacing:"-0.04em", lineHeight:1.05, color:t.text, animationDelay:"60ms" }}>
                {hello}, <span className="em">{name || L("toi", "you")}.</span>
            </h1>
            <form onSubmit={submit} className="glass up" style={{ display:"flex", alignItems:"center", gap:10, maxWidth:860, padding:"6px 6px 6px 16px", borderRadius:999, background:t.card, border:`1px solid ${t.cardBdr}`, boxShadow:`inset 0 1px 0 ${t.hi}, 0 20px 50px -24px ${t.shadow}`, backdropFilter:"blur(22px)", WebkitBackdropFilter:"blur(22px)", animationDelay:"120ms" }}>
                <span aria-hidden="true" style={{ color:`rgb(${t.accMid})`, fontSize:20, lineHeight:1 }}>+</span>
                <label htmlFor="quick-add" style={{ position:"absolute", width:1, height:1, overflow:"hidden", clip:"rect(0 0 0 0)" }}>{L("Ajout rapide", "Quick add")}</label>
                <input id="quick-add" value={text} onChange={e => setText(e.target.value)} autoComplete="off"
                       placeholder={L("dentiste mar 16h, 2 verres d'eau, acheter lait et œufs…", "dentist Tue 4pm, 2 glasses of water, buy milk and eggs…")}
                       style={{ flex:1, minWidth:0, minHeight:44, border:"none", background:"none", color:t.text, fontSize:15, boxShadow:"none", outline:"none" }} />
                <button type="submit" className="pill" style={{ minHeight:44, padding:"0 22px", border:"none", borderRadius:999, background:t.btn, color:t.btnInk, fontWeight:700, fontSize:14, cursor:"pointer" }}>{L("Ajouter", "Add")}</button>
            </form>
            <div className="up" style={{ display:"flex", flexWrap:"wrap", gap:6, marginTop:10, animationDelay:"180ms" }}>
                {EXAMPLES().map(ex => (
                    <button key={ex} type="button" className="pill" onClick={() => { setText(v => v ? `${v}, ${ex}` : ex); document.getElementById("quick-add")?.focus(); }}
                            style={{ padding:"5px 12px", borderRadius:999, border:`1px solid ${t.cardBdr}`, background:"transparent", color:t.textSub, fontSize:12, cursor:"pointer" }}>
                        « {ex} »
                    </button>
                ))}
            </div>
        </div>
    );
}

// ── Water: a glass that fills with a wave and bubbles ─────────────────────────

const CUP = "M14 10h72l-8 106a9 9 0 0 1-9 8H31a9 9 0 0 1-9-8z";

export function WaterCard({ water, goal, onAdd, s, t, delay }) {
    const id = useId().replace(/:/g, "");
    const level = water > 0 ? 122 - Math.min(1, water / goal) * 108 : 140;
    const hint = water >= goal ? L("Objectif atteint. Ça compte pour ta journée.", "Goal reached. That counts toward your day.")
        : water > 0 ? L(`Encore ${goal - water}. Garde une gourde à portée de main.`, `${goal - water} to go. Keep a bottle within reach.`)
            : L("Commence par un verre maintenant.", "Start with one glass now.");
    const [c1, c2] = t.water;
    return (
        <GlassCard s={s} delay={delay} label={L("Hydratation", "Water")}>
            <CardTitle main={L("Hydratation", "Water")} right={`${L("objectif", "goal")} ${goal}`} t={t} />
            <div style={{ display:"flex", alignItems:"center", gap:16 }}>
                <svg width="88" height="114" viewBox="0 0 100 130" aria-hidden="true" style={{ flexShrink:0, overflow:"visible" }}>
                    <defs>
                        <clipPath id={`cup${id}`}><path d={CUP} /></clipPath>
                        <linearGradient id={`wg${id}`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={c1} /><stop offset="1" stopColor={c2} /></linearGradient>
                    </defs>
                    <path d={CUP} fill={t.inp} />
                    <g clipPath={`url(#cup${id})`}>
                        <g style={{ transform:`translateY(${level}px)`, transition:"transform 1.1s cubic-bezier(.2,.8,.2,1)" }}>
                            <g className="wave"><path d="M-100 0q12.5-6 25 0t25 0t25 0t25 0t25 0t25 0t25 0t25 0t25 0t25 0V140H-100z" fill={`url(#wg${id})`} fillOpacity=".55" /></g>
                            <g className="wave2"><path d="M-100 4q12.5-5 25 0t25 0t25 0t25 0t25 0t25 0t25 0t25 0t25 0t25 0V140H-100z" fill={`url(#wg${id})`} /></g>
                            {water > 0 && [[36,100,2.5,0],[58,110,1.8,-1.2],[70,96,2.2,-2.1],[46,114,1.5,-0.6]].map(([cx,cy,r,d]) => (
                                <circle key={cx} className="bubble" cx={cx} cy={cy} r={r} fill="#fff" fillOpacity=".7" style={{ animationDelay:`${d}s` }} />
                            ))}
                        </g>
                    </g>
                    <path d={CUP} fill="none" stroke={t.text} strokeOpacity=".22" strokeWidth="2" />
                    <path d="M24 20l6 88" stroke="#fff" strokeOpacity=".5" strokeWidth="4" strokeLinecap="round" />
                </svg>
                <div>
                    <div style={{ fontFamily:FONT_HEAD, fontSize:40, fontWeight:300, letterSpacing:"-0.04em", lineHeight:1, color:t.text }}>
                        {water}<span style={{ fontSize:14, letterSpacing:0, color:t.textSub }}> / {goal} {L("verres", "glasses")}</span>
                    </div>
                    <div style={{ display:"flex", gap:8, marginTop:12 }}>
                        <button type="button" className="pill" onClick={() => onAdd(-1)} disabled={water <= 0} aria-label={L("Un verre de moins", "One glass less")} style={{ ...roundBtn(t, false), opacity: water <= 0 ? 0.4 : 1 }}>−</button>
                        <button type="button" className="pill" onClick={() => onAdd(1)} aria-label={L("Un verre de plus", "One more glass")} style={roundBtn(t, true)}>+</button>
                    </div>
                </div>
            </div>
            <p style={{ margin:"12px 0 0", fontSize:13, color:t.textSub }}>{hint}</p>
        </GlassCard>
    );
}

// ── Sleep: one bar per hour of the night ──────────────────────────────────────

export function SleepCard({ sleep, onChange, s, t, delay }) {
    const [draft, setDraft] = useState(sleep ?? 0);
    const [seen, setSeen] = useState(sleep);
    if (sleep !== seen) { setSeen(sleep); setDraft(sleep ?? 0); } // day changed or value saved elsewhere
    const h = draft;
    const hint = sleep == null ? L("Combien d'heures cette nuit ? Glisse pour noter.", "How long did you sleep? Slide to log it.")
        : h < 6 ? L("Nuit courte : ce soir, écrans coupés une demi-heure plus tôt.", "Short night: screens off half an hour earlier tonight.")
            : h < 7 ? L("Presque. Vise 20 minutes plus tôt ce soir.", "Close. Aim 20 minutes earlier tonight.")
                : h <= 9 ? L("Belle nuit. Même heure ce soir.", "Good night. Same bedtime tonight.")
                    : L("Longue nuit : un peu de lumière du jour aide à se réveiller.", "Long night: some daylight helps you wake up.");
    const commit = () => { if (draft !== sleep) onChange(draft); };
    return (
        <GlassCard s={s} delay={delay} label={L("Sommeil", "Sleep")}>
            <CardTitle main={L("Nuit", "Sleep")} right={L("la nuit dernière", "last night")} t={t} />
            <div style={{ fontFamily:FONT_HEAD, fontSize:40, fontWeight:300, letterSpacing:"-0.04em", lineHeight:1, color:t.text, marginBottom:12 }}>
                {sleep == null && draft === 0 ? "–" : h}<span style={{ fontSize:14, letterSpacing:0, color:t.textSub }}> {L("heures", "hours")}</span>
            </div>
            <div aria-hidden="true" style={{ display:"flex", alignItems:"flex-end", gap:4, height:44 }}>
                {Array.from({ length:12 }, (_, i) => {
                    const on = i < h, half = on && i + 1 > h;
                    return <span key={i} style={{ flex:1, borderRadius:6, height: on ? 16 + (Math.sin(i * 1.3) + 1) * 13 : 9, background: on ? (half ? `rgba(${t.accMid},0.6)` : t.btn) : t.inp, transition:"height .5s cubic-bezier(.2,.8,.2,1), background .4s" }} />;
                })}
            </div>
            <input type="range" min="0" max="12" step="0.5" value={draft} aria-label={L("Heures dormies", "Hours slept")}
                   onChange={e => setDraft(+e.target.value)} onMouseUp={commit} onTouchEnd={commit} onKeyUp={commit} onBlur={commit}
                   style={{ width:"100%", minHeight:40, accentColor:`rgb(${t.accMid})`, boxShadow:"none", border:"none" }} />
            <p style={{ margin:"2px 0 0", fontSize:13, color:t.textSub }}>{hint}</p>
        </GlassCard>
    );
}

// ── The month in stars: a day lights up when 3 small things are done ─────────

export function StarsCard({ data, dayKey, todayKey, onPickDay, s, t, delay }) {
    const d = localDate(dayKey), y = d.getFullYear(), mo = d.getMonth();
    const n = new Date(y, mo + 1, 0).getDate();
    const first = `${y}-${String(mo + 1).padStart(2, "0")}-01`;
    const offset = dowOf(first);
    const days = Array.from({ length:n }, (_, i) => {
        const dk = `${y}-${String(mo + 1).padStart(2, "0")}-${String(i + 1).padStart(2, "0")}`;
        return { dk, n:i + 1, lit: dk <= todayKey && dayPoints(data, dk) >= 3, future: dk > todayKey };
    });
    const lit = days.filter(x => x.lit).length;
    const monthName = d.toLocaleDateString(loc(), { month:"long" });
    return (
        <GlassCard s={s} delay={delay} label={L("Le mois en étoiles", "The month in stars")}>
            <CardTitle main={monthName.charAt(0).toUpperCase() + monthName.slice(1)} accent={L("en étoiles", "in stars")} right={`${lit} ${lit > 1 ? L("jours qui brillent", "shining days") : L("jour qui brille", "shining day")}`} t={t} />
            <div style={{ display:"grid", gridTemplateColumns:"repeat(7,minmax(0,1fr))", gap:5, maxWidth:380, margin:"0 auto" }}>
                {DOW_SHORT().map(x => <span key={x} style={{ fontSize:10, color:t.textDim, textAlign:"center" }}>{x}</span>)}
                {Array.from({ length:offset }, (_, i) => <span key={`e${i}`} />)}
                {days.map((x, i) => (
                    <button key={x.dk} type="button" onClick={() => onPickDay(x.dk)} title={localDate(x.dk).toLocaleDateString(loc(), { day:"numeric", month:"long" })}
                            aria-label={`${x.n}${x.lit ? " ★" : ""}`}
                            style={{ aspectRatio:"1", minHeight:28, borderRadius:"50%", display:"grid", placeItems:"center", fontSize:11, cursor:"pointer", padding:0,
                                border: x.lit ? "none" : `1px solid ${t.cardBdr}`,
                                background: x.lit ? `radial-gradient(circle at 32% 28%,rgba(255,255,255,.85),transparent 42%),${t.btn}` : t.inp,
                                boxShadow: x.lit ? `0 0 16px -4px rgb(${t.accMid})` : "none",
                                color: x.lit ? t.btnInk : t.textSub, opacity: x.future ? 0.4 : 1,
                                outline: x.dk === todayKey ? `2px solid rgb(${t.accMid})` : x.dk === dayKey ? `1px dashed rgb(${t.accMid})` : "none", outlineOffset:2 }}>
                        {x.lit
                            ? <svg className="twinkle" width="14" height="14" viewBox="0 0 24 24" aria-hidden="true" style={{ animationDelay:`${-((i * 0.37) % 2.6)}s` }}><path d="M12 2l2.4 7.6L22 12l-7.6 2.4L12 22l-2.4-7.6L2 12l7.6-2.4z" fill={t.btnInk} fillOpacity=".85" /></svg>
                            : x.n}
                    </button>
                ))}
            </div>
            <p style={{ margin:"12px 0 0", fontSize:12, color:t.textSub }}>
                {L("Un jour s'allume dès que 3 petites choses sont faites : tâches, habitudes ou ton objectif d'eau. Rien ne se remet à zéro.", "A day lights up once three small things are done: tasks, habits or your water goal. Nothing resets.")}
            </p>
        </GlassCard>
    );
}

// ── Agenda: timed and repeating events ────────────────────────────────────────

export function AgendaCard({ events, sessions = [], dayKey, onAdd, onSkip, onDelete, s, t, delay }) {
    const list = eventsOn(events, dayKey);
    const [title, setTitle] = useState("");
    const [time, setTime] = useState("");
    const [repeat, setRepeat] = useState("");
    const [cat, setCat] = useState(CATEGORIES[0]?.id || "");
    const add = e => {
        e.preventDefault(); if (!title.trim()) return;
        const dow = dowOf(dayKey);
        onAdd({ title:title.trim(), date:dayKey, time, cat, repeat: repeat === "w" ? [dow] : repeat === "d" ? [0,1,2,3,4,5,6] : repeat === "wd" ? [0,1,2,3,4] : null });
        setTitle(""); setTime(""); setRepeat("");
    };
    const repLabel = e => !e.repeat ? "" : e.repeat.length === 7 ? L("tous les jours", "every day") : (L("chaque ", "every ") + e.repeat.map(i => DOW_SHORT()[i]).join(" · "));
    return (
        <GlassCard s={s} delay={delay} label={L("Agenda", "Calendar")}>
            <CardTitle main={L("Agenda", "Calendar")} right={list.length + sessions.length ? `${list.length + sessions.length}` : ""} t={t} />
            {sessions.length > 0 && (
                <div style={{ display:"grid", gap:6, marginBottom:6 }}>
                    {sessions.map(cs => (
                        <div key={cs.courseId + cs.slotId} style={{ display:"flex", alignItems:"center", gap:10, padding:"8px 12px", borderRadius:14, background:t.inp, opacity: cs.done ? 0.6 : 1 }}>
                            <span style={{ minWidth:42, fontSize:13, color:t.textSub, fontVariantNumeric:"tabular-nums" }}>{cs.startTime}</span>
                            <span style={{ width:9, height:9, borderRadius:"50%", flexShrink:0, background:cs.courseColor || "#60a5fa" }} />
                            <span style={{ flex:1, minWidth:0, fontSize:13, color:t.text, textDecoration: cs.done ? "line-through" : "none" }}>{cs.courseEmoji} {cs.courseName} <span style={{ fontSize:11, color:t.textDim }}>· {cs.type} · {cs.endTime}</span></span>
                        </div>
                    ))}
                </div>
            )}
            {list.length === 0 && sessions.length === 0
                ? <p style={{ margin:"0 0 10px", fontSize:13, color:t.textSub }}>{L("Rien de prévu. Essaie « yoga jeu 19h » dans l'ajout rapide.", "Nothing booked. Try “yoga Thu 7pm” in quick add.")}</p>
                : <div style={{ display:"grid", gap:6, marginBottom:10 }}>
                    {list.map(e => (
                        <div key={e.id} className="fu" style={{ display:"flex", alignItems:"center", gap:10, padding:"6px 6px 6px 12px", borderRadius:14, background:t.inp }}>
                            <span style={{ minWidth:42, fontSize:13, color:t.textSub, fontVariantNumeric:"tabular-nums" }}>{e.time ? (e.endTime ? `${e.time}–${e.endTime}` : e.time) : "—"}</span>
                            <span style={{ width:9, height:9, borderRadius:"50%", flexShrink:0, background:catCol(e.cat, t) }} />
                            <span style={{ flex:1, minWidth:0, fontSize:13, color:t.text }}>{e.title} {e.repeat && <span style={{ fontSize:11, color:t.textDim }}>· {repLabel(e)}</span>}</span>
                            {e.repeat && <button type="button" onClick={() => onSkip(e.id, dayKey)} style={{ minHeight:32, padding:"0 8px", border:"none", borderRadius:10, background:"transparent", color:t.textSub, fontSize:11, cursor:"pointer" }}>{L("Passer ce jour", "Skip this day")}</button>}
                            <button type="button" onClick={() => onDelete(e.id)} aria-label={L("Supprimer", "Delete")} style={{ ...s.delBtn, minWidth:32, minHeight:32 }}>✕</button>
                        </div>
                    ))}
                </div>}
            <form onSubmit={add} style={{ display:"flex", flexWrap:"wrap", gap:6 }}>
                <input value={title} onChange={e => setTitle(e.target.value)} placeholder={L("Pilates, dentiste…", "Pilates, dentist…")} aria-label={L("Événement", "Event")} style={{ ...s.input, flex:"1 1 140px", width:"auto" }} />
                <input type="time" value={time} onChange={e => setTime(e.target.value)} aria-label={L("Heure", "Time")} style={{ ...s.input, width:104 }} />
                <select value={cat} onChange={e => setCat(e.target.value)} aria-label={L("Catégorie", "Category")} style={s.sel}>
                    {CATEGORIES.map(c => <option key={c.id} value={c.id}>{c.label}</option>)}
                </select>
                <select value={repeat} onChange={e => setRepeat(e.target.value)} aria-label={L("Répétition", "Repeat")} style={s.sel}>
                    <option value="">{L("Une fois", "Once")}</option>
                    <option value="w">{L("Chaque semaine", "Weekly")}</option>
                    <option value="wd">{L("En semaine", "Weekdays")}</option>
                    <option value="d">{L("Tous les jours", "Daily")}</option>
                </select>
                <button type="submit" className="bg" style={s.addBtn}>{L("Ajouter", "Add")}</button>
            </form>
        </GlassCard>
    );
}

// ── Year → week → small step ──────────────────────────────────────────────────

export function YearGoalCard({ goals, onChange, onAddStep, s, t, delay }) {
    const [g, setG] = useState(goals);
    const key = JSON.stringify(goals);
    const [seen, setSeen] = useState(key);
    if (key !== seen) { setSeen(key); setG(goals); }
    // from December on, the goals are already about next year
    const now = new Date(), year = now.getFullYear() + (now.getMonth() === 11 ? 1 : 0);
    const field = (key, label, ph) => (
        <label style={{ display:"grid", gap:4, fontSize:12, color:t.textSub }}>
            {label}
            <input value={g[key] || ""} onChange={e => setG({ ...g, [key]:e.target.value })} onBlur={() => { if ((g[key] || "") !== (goals[key] || "")) onChange({ [key]:g[key] }); }}
                   placeholder={ph} style={s.input} />
        </label>
    );
    const step = (g.step || g.week || "").trim();
    return (
        <GlassCard s={s} delay={delay} label={L(`Cap ${year}`, `${year} goal`)}>
            <CardTitle main={L("Cap", "Goal")} accent={String(year)} t={t} />
            <div style={{ display:"grid", gap:10 }}>
                {field("year", L("Le grand objectif de l'année", "The big thing this year"), L("Réussir mes examens, courir un 10 km…", "Pass my exams, run a 10k…"))}
                {field("week", L("Cette semaine", "This week"), L("Une étape pour la semaine", "One milestone for this week"))}
                {field("step", L("Le petit pas d'aujourd'hui", "Today's small step"), L("Quelque chose de 20 minutes", "Something 20 minutes long"))}
                <button type="button" className="bg" disabled={!step} onClick={() => onAddStep(step)} style={{ ...s.addBtn, opacity: step ? 1 : 0.5, justifySelf:"start" }}>
                    {L("Ajouter le petit pas à ma journée", "Put the step in my day")}
                </button>
            </div>
        </GlassCard>
    );
}

// ── "Noted" card after a quick add, with undo ─────────────────────────────────

export function NotedCard({ lines, onUndo, onClose, t }) {
    return (
        <div role="status" style={{ position:"fixed", left:"50%", bottom:24, zIndex:1001, width:"min(420px,calc(100vw - 32px))", padding:"14px 14px 12px 18px", borderRadius:22, background:t.pane, border:`1px solid ${t.cardBdr}`, boxShadow:`0 24px 60px -20px ${t.shadow}`, backdropFilter:"blur(20px)", WebkitBackdropFilter:"blur(20px)", animation:"toastIn .45s cubic-bezier(.2,.9,.3,1.15) both", transform:"translateX(-50%)" }}>
            <div style={{ display:"flex", alignItems:"center", gap:8, marginBottom:6 }}>
                <b style={{ flex:1, fontFamily:FONT_HEAD, fontWeight:500, fontSize:15, color:t.text }}>{L("C'est noté", "Noted")}</b>
                {onUndo && <button type="button" className="pill" onClick={onUndo} style={{ minHeight:36, padding:"0 14px", border:"none", borderRadius:999, background:t.btn, color:t.btnInk, fontSize:12, fontWeight:700, cursor:"pointer" }}>{L("Annuler", "Undo")}</button>}
                <button type="button" onClick={onClose} aria-label={L("Fermer", "Close")} style={{ width:36, height:36, border:"none", background:"none", color:t.textSub, cursor:"pointer", fontSize:14 }}>✕</button>
            </div>
            <ul style={{ listStyle:"none", margin:0, padding:0, display:"grid", gap:3, maxHeight:"40vh", overflow:"auto" }}>
                {lines.map((l, i) => (
                    <li key={i} className="up" style={{ display:"flex", gap:10, fontSize:13, color:t.textSub, animationDelay:`${120 + i * 70}ms` }}>
                        <span aria-hidden="true" style={{ width:18, textAlign:"center", color:`rgb(${t.accMid})` }}>{l.icon}</span><span style={{ overflowWrap:"anywhere" }}>{l.text}</span>
                    </li>
                ))}
            </ul>
        </div>
    );
}

// ── Small celebration when today starts to shine ──────────────────────────────

export function StarCelebration({ count, onClose, t }) {
    return (
        <div onClick={onClose} style={{ position:"fixed", inset:0, zIndex:1002, display:"grid", placeItems:"center", background:"rgba(0,0,0,0.25)", cursor:"pointer" }}>
            <div role="status" style={{ display:"grid", justifyItems:"center", gap:6, padding:"28px 36px", borderRadius:30, background:t.pane, border:`1px solid ${t.cardBdr}`, textAlign:"center", animation:"celeIn .5s cubic-bezier(.2,.9,.3,1.2) both" }}>
                <svg className="star-in" width="96" height="96" viewBox="0 0 24 24" aria-hidden="true">
                    <defs><linearGradient id="celeg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor={t.water[0]} /><stop offset="1" stopColor={t.water[1]} /></linearGradient></defs>
                    <path d="M12 1.5l2.9 7.6 8.1.4-6.3 5.1 2.1 7.9L12 18l-6.8 4.5 2.1-7.9L1 9.5l8.1-.4z" fill="url(#celeg)" />
                </svg>
                <h3 style={{ margin:0, fontFamily:FONT_HEAD, fontWeight:400, fontSize:26, color:t.text }}>{L("Aujourd'hui", "Today")} <span className="em">{L("brille.", "shines.")}</span></h3>
                <p style={{ margin:0, color:t.textSub, fontSize:14 }}>{L(`${count} étoile${count > 1 ? "s" : ""} ce mois-ci.`, `${count} star${count > 1 ? "s" : ""} this month.`)}</p>
            </div>
        </div>
    );
}

