import { useState } from "react";
import { CardTitle, GlassCard } from "./DayExtras.jsx";
import { StarRating } from "./common.jsx";
import { addDaysKey } from "../lib/agenda.js";
import { COVERS, PAGES_GOAL, coverOf, currentBook } from "../lib/books.js";
import { L, _LANG } from "../lib/i18n.js";
import { FONT_EM } from "../lib/theme.js";
import { localDate, uid } from "../lib/utils.js";

// ── Books: what I'm reading, what's next, what I thought of it ────────────────

const loc = () => (_LANG === "fr" ? "fr-FR" : "en-US");
// champagne: the gold of the notebook ribbon, softened so it sits with the pinks
export const CHAMPAGNE = "224,192,122";

export function Cover({ book, w = 64, h = 92, big }) {
    const c = coverOf(book);
    return (
        <div aria-hidden="true" style={{ width:w, height:h, flexShrink:0, borderRadius:"4px 8px 8px 4px", position:"relative", overflow:"hidden",
            background:`linear-gradient(135deg, color-mix(in srgb, ${c} 78%, #fff) 0%, ${c} 45%, color-mix(in srgb, ${c} 70%, #000) 100%)`,
            boxShadow:`inset 4px 0 6px -3px rgba(0,0,0,0.45), 0 10px 22px -12px rgba(0,0,0,0.55)` }}>
            <div style={{ position:"absolute", left:5, top:0, bottom:0, width:1.5, background:"rgba(255,255,255,0.22)" }} />
            <div style={{ position:"absolute", inset: big ? "14px 10px 10px 14px" : "8px 6px 6px 10px", display:"flex", flexDirection:"column", justifyContent:"space-between" }}>
                <span style={{ fontFamily:FONT_EM, fontSize: big ? 15 : 9, lineHeight:1.15, color:"rgba(255,246,240,0.95)", overflow:"hidden", display:"-webkit-box", WebkitLineClamp: big ? 4 : 3, WebkitBoxOrient:"vertical", overflowWrap:"anywhere" }}>{book.title}</span>
                {big && book.author && <span style={{ fontSize:10, color:"rgba(255,240,232,0.75)", textTransform:"uppercase", letterSpacing:"0.08em" }}>{book.author}</span>}
            </div>
        </div>
    );
}

const pageBtn = (t, strong) => ({ minWidth:44, height:36, padding:"0 10px", borderRadius:999, border: strong ? "none" : `1px solid rgba(${CHAMPAGNE},0.45)`, background: strong ? `rgb(${CHAMPAGNE})` : `rgba(${CHAMPAGNE},0.10)`, color: strong ? "#2a1a08" : t.text, fontWeight:700, fontSize:13, cursor:"pointer", fontVariantNumeric:"tabular-nums" });

function Progress({ book, t, h = 6 }) {
    const pct = book.total > 0 ? Math.min(100, Math.round((book.page || 0) / book.total * 100)) : 0;
    return (
        <div style={{ height:h, borderRadius:99, background:t.progressBg, overflow:"hidden" }}>
            <div style={{ width:`${pct}%`, height:"100%", borderRadius:99, background:`linear-gradient(90deg, rgb(${t.accMid}), rgb(${CHAMPAGNE}))`, transition:"width .5s cubic-bezier(.2,.8,.2,1)" }} />
        </div>
    );
}

// ── Home card: the book of the moment ─────────────────────────────────────────

export function ReadingCard({ books, today, goal, current, onPages, onOpen, s, t, delay }) {
    const b = current ? books.find(x => x.id === current.id) : null;
    const g = goal || PAGES_GOAL;
    return (
        <GlassCard s={s} delay={delay} label={L("Lecture", "Reading")}
                   style={{ background:`linear-gradient(150deg, rgba(${CHAMPAGNE},${t.isDark ? 0.16 : 0.26}), rgba(${t.accHi},${t.isDark ? 0.05 : 0.2}))`, border:`1px solid rgba(${CHAMPAGNE},0.32)` }}>
            <CardTitle main="📖" accent={L("Lecture", "Reading")} right={<button type="button" onClick={onOpen} style={{ border:"none", background:"none", color:t.textSub, cursor:"pointer", fontSize:12, padding:0 }}>{L("Mes livres →", "My books →")}</button>} t={t} />
            {!b ? (
                <p style={{ margin:0, fontSize:13, color:t.textSub }}>{L("Aucun livre en cours.", "No book on the go.")} <button type="button" onClick={onOpen} style={{ border:"none", background:"none", padding:0, color: t.isDark ? `rgb(${CHAMPAGNE})` : "#8a6420", cursor:"pointer", fontSize:13 }}>{L("En choisir un →", "Pick one →")}</button></p>
            ) : (
                <>
                    <div style={{ display:"flex", gap:14, alignItems:"center" }}>
                        <Cover book={b} w={52} h={74} />
                        <div style={{ minWidth:0 }}>
                            <div style={{ fontSize:15, fontWeight:600, color:t.text, overflowWrap:"anywhere" }}>{b.title}</div>
                            <div style={{ fontSize:12, color:t.textSub }}>{b.author ? `${b.author} · ` : ""}p. {b.page || 0}{b.total ? ` / ${b.total}` : ""}</div>
                        </div>
                    </div>
                    <div style={{ display:"flex", alignItems:"baseline", gap:6, margin:"14px 0 8px" }}>
                        <span style={{ fontFamily:FONT_EM, fontSize:38, lineHeight:1, color:t.text }}>{today}</span>
                        <span style={{ fontSize:13, color:t.textSub }}>/ {g} {L("pages aujourd'hui", "pages today")}</span>
                        {today >= g && <span className="pop" style={{ marginLeft:"auto", fontSize:12, color: t.isDark ? `rgb(${CHAMPAGNE})` : "#8a6420", fontWeight:700 }}>✦ {L("objectif atteint", "goal reached")}</span>}
                    </div>
                    <div style={{ height:7, borderRadius:99, background:t.progressBg, overflow:"hidden", marginBottom:12 }}>
                        <div style={{ width:`${Math.min(100, today / g * 100)}%`, height:"100%", borderRadius:99, background:`linear-gradient(90deg, rgb(${t.accMid}), rgb(${CHAMPAGNE}))`, transition:"width .5s cubic-bezier(.2,.8,.2,1)" }} />
                    </div>
                    <div style={{ display:"flex", gap:6, flexWrap:"wrap" }}>
                        {[1, 5, 10].map(n => <button key={n} type="button" className="pill" onClick={() => onPages(b.id, n)} style={pageBtn(t, n === 1)} aria-label={L(`${n} page${n > 1 ? "s" : ""} de plus`, `${n} more page${n > 1 ? "s" : ""}`)}>+{n}</button>)}
                        <button type="button" className="pill" onClick={() => onPages(b.id, -1)} style={{ ...pageBtn(t), minWidth:36, marginLeft:"auto", opacity:0.7 }} aria-label={L("Une page de moins", "One page less")}>−1</button>
                    </div>
                </>
            )}
        </GlassCard>
    );
}

// ── One book in the shelf ─────────────────────────────────────────────────────

function BookCard({ b, isCurrent, onUpdate, onDelete, onPages, onMakeCurrent, s, t }) {
    const [open, setOpen] = useState(false);
    const [pageTxt, setPageTxt] = useState("");
    const setStatus = status => onUpdate(b.id, {
        status,
        startedAt: status === "reading" ? (b.startedAt || today()) : b.startedAt,
        finishedAt: status === "read" ? (b.finishedAt || today()) : null,
        page: status === "read" && b.total ? b.total : b.page,
    });
    const small = { padding:"5px 11px", borderRadius:999, border:`1px solid ${t.inpBdr}`, background:"transparent", color:t.textSub, fontSize:12, cursor:"pointer" };
    return (
        <div className="fu" style={{ ...s.card, borderRadius:18, padding:14, display:"grid", gap:10, alignContent:"start", outline: isCurrent ? `1.5px solid rgba(${CHAMPAGNE},0.6)` : "none" }}>
            <div style={{ display:"flex", gap:12 }}>
                <Cover book={b} />
                <div style={{ minWidth:0, flex:1, display:"grid", gap:4, alignContent:"start" }}>
                    <div style={{ fontSize:14, fontWeight:600, color:t.text, overflowWrap:"anywhere" }}>{b.title}</div>
                    {b.author && <div style={{ fontSize:12, color:t.textSub }}>{b.author}</div>}
                    {b.status === "reading" && <>
                        <div style={{ fontSize:12, color:t.textSub, fontVariantNumeric:"tabular-nums" }}>p. {b.page || 0}{b.total ? ` / ${b.total}` : ""}{b.total ? ` · ${Math.round((b.page || 0) / b.total * 100)} %` : ""}</div>
                        <Progress book={b} t={t} />
                    </>}
                    {b.status === "read" && b.finishedAt && <div style={{ fontSize:12, color:t.textDim }}>{L("Fini le", "Finished")} {localDate(b.finishedAt).toLocaleDateString(loc(), { day:"numeric", month:"short", year:"numeric" })}</div>}
                    {b.status !== "toread" && <StarRating value={b.rating} onChange={v => onUpdate(b.id, { rating:v })} size={20} color={`rgb(${CHAMPAGNE})`} empty={t.inpBdr} />}
                </div>
            </div>
            {b.review && !open && <p onClick={() => setOpen(true)} style={{ margin:0, fontFamily:FONT_EM, fontStyle:"italic", fontSize:13, color:t.textSub, lineHeight:1.5, cursor:"pointer", display:"-webkit-box", WebkitLineClamp:3, WebkitBoxOrient:"vertical", overflow:"hidden" }}>“{b.review}”</p>}
            <div style={{ display:"flex", gap:6, flexWrap:"wrap" }}>
                {b.status === "toread" && <button type="button" className="pill" onClick={() => { setStatus("reading"); onMakeCurrent(b.id); }} style={{ ...small, border:`1px solid rgba(${CHAMPAGNE},0.5)`, color:t.text }}>▶ {L("Commencer", "Start")}</button>}
                {b.status === "reading" && <>
                    {[1, 5, 10].map(n => <button key={n} type="button" className="pill" onClick={() => onPages(b.id, n)} style={{ ...small, color:t.text }}>+{n}</button>)}
                    {!isCurrent && <button type="button" className="pill" onClick={() => onMakeCurrent(b.id)} style={small} title={L("Afficher sur l'accueil", "Show on the home page")}>★ {L("Du moment", "Current")}</button>}
                    <button type="button" className="pill" onClick={() => setStatus("read")} style={small}>✓ {L("Terminé", "Finished")}</button>
                </>}
                {b.status === "read" && <button type="button" className="pill" onClick={() => onUpdate(b.id, { status:"reading", page:0, finishedAt:null })} style={small}>↺ {L("Relire", "Read again")}</button>}
                <button type="button" onClick={() => setOpen(v => !v)} aria-expanded={open} style={{ ...small, marginLeft:"auto", border:"none" }}>{open ? L("Fermer", "Close") : b.status === "toread" ? "✎" : L("✎ Avis", "✎ Review")}</button>
            </div>
            {open && (
                <div className="fu" style={{ display:"grid", gap:8, paddingTop:8, borderTop:`1px solid ${t.divider}` }}>
                    {b.status !== "toread" && <label style={{ display:"grid", gap:4, fontSize:12, color:t.textSub }}>{L("Ton avis", "Your review")}
                        <textarea defaultValue={b.review || ""} onBlur={e => e.target.value !== (b.review || "") && onUpdate(b.id, { review:e.target.value })} rows={4}
                                  placeholder={L("Ce que j'en ai pensé, une phrase qui m'a marquée…", "What I thought, a line that stayed with me…")} style={{ ...s.input, resize:"vertical", fontFamily:"inherit", lineHeight:1.5 }} />
                    </label>}
                    {b.status === "reading" && (
                        <form onSubmit={e => { e.preventDefault(); const p = parseInt(pageTxt, 10); if (p >= 0) { onPages(b.id, p - (b.page || 0)); setPageTxt(""); } }} style={{ display:"flex", gap:6, alignItems:"center", fontSize:12, color:t.textSub }}>
                            {L("Je suis à la page", "I'm on page")}
                            <input type="number" min="0" max={b.total || undefined} value={pageTxt} onChange={e => setPageTxt(e.target.value)} placeholder={String(b.page || 0)} style={{ ...s.input, width:80 }} />
                            <button type="submit" style={small}>OK</button>
                        </form>
                    )}
                    <div style={{ display:"flex", gap:8, flexWrap:"wrap" }}>
                        <label style={{ display:"grid", gap:4, fontSize:12, color:t.textSub, flex:"2 1 140px" }}>{L("Titre", "Title")}<input defaultValue={b.title} onBlur={e => e.target.value.trim() && e.target.value !== b.title && onUpdate(b.id, { title:e.target.value.trim() })} style={s.input} /></label>
                        <label style={{ display:"grid", gap:4, fontSize:12, color:t.textSub, flex:"2 1 120px" }}>{L("Auteur·ice", "Author")}<input defaultValue={b.author || ""} onBlur={e => e.target.value !== (b.author || "") && onUpdate(b.id, { author:e.target.value.trim() })} style={s.input} /></label>
                        <label style={{ display:"grid", gap:4, fontSize:12, color:t.textSub, flex:"1 1 70px" }}>{L("Pages", "Pages")}<input type="number" min="0" defaultValue={b.total || ""} onBlur={e => { const n = parseInt(e.target.value, 10) || 0; if (n !== (b.total || 0)) onUpdate(b.id, { total:n }); }} style={s.input} /></label>
                    </div>
                    <div style={{ display:"flex", gap:6, alignItems:"center", flexWrap:"wrap" }}>
                        <span style={{ fontSize:12, color:t.textSub }}>{L("Couverture", "Cover")}</span>
                        {COVERS.map(c => <button key={c} type="button" onClick={() => onUpdate(b.id, { color:c })} aria-label={c} aria-pressed={coverOf(b) === c}
                                                 style={{ width:22, height:22, borderRadius:"50%", border:"none", background:c, cursor:"pointer", outline: coverOf(b) === c ? `2px solid ${t.text}` : "none", outlineOffset:2 }} />)}
                        <button type="button" onClick={() => onDelete(b.id)} style={{ ...small, marginLeft:"auto", color:"#e0707e", border:"1px solid rgba(224,112,126,0.4)" }}>🗑 {L("Supprimer", "Delete")}</button>
                    </div>
                </div>
            )}
        </div>
    );
}
const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };

// ── The page ──────────────────────────────────────────────────────────────────

export function BooksView({ books, log, settings, dayKey, onBooks, onSettings, onPages, onDelete, s, t }) {
    const [tab, setTab] = useState(() => books.some(b => b.status === "reading") ? "reading" : "toread");
    const [adding, setAdding] = useState(books.length === 0);
    const [form, setForm] = useState({ title:"", author:"", total:"", page:"", status:"toread" });
    const cur = currentBook(books, settings);
    const goal = settings?.pagesGoal || PAGES_GOAL;
    const todayPages = log?.[dayKey] || 0;
    const week = Array.from({ length:7 }, (_, i) => addDaysKey(dayKey, i - 6));
    const weekMax = Math.max(goal, ...week.map(dk => log?.[dk] || 0));
    const year = dayKey.slice(0, 4);
    const readThisYear = books.filter(b => b.status === "read" && (b.finishedAt || "").startsWith(year)).length;
    const counts = { reading:0, toread:0, read:0 }; books.forEach(b => { counts[b.status] = (counts[b.status] || 0) + 1; });
    const shelf = books.filter(b => b.status === tab).sort((a, b) => tab === "read" ? (b.finishedAt || "").localeCompare(a.finishedAt || "") : 0);

    const toStart = books.filter(b => b.status === "toread").slice(0, 4);
    const showPages = !!cur || week.some(dk => log?.[dk] > 0);      // nothing to count without a book

    const update = (id, patch) => onBooks(books.map(b => b.id === id ? { ...b, ...patch } : b));
    const add = e => {
        e.preventDefault();
        if (!form.title.trim()) return;
        const total = Math.max(0, parseInt(form.total, 10) || 0);
        const b = { id:uid(), title:form.title.trim(), author:form.author.trim(), total, page: form.status === "read" ? total : form.status === "reading" ? Math.min(total || Infinity, Math.max(0, parseInt(form.page, 10) || 0)) : 0, status:form.status, rating:0, review:"", addedAt:dayKey, ...(form.status === "reading" ? { startedAt:dayKey } : {}), ...(form.status === "read" ? { finishedAt:dayKey } : {}) };
        onBooks([b, ...books]);
        if (form.status === "reading" && !cur) onSettings({ currentBook:b.id });
        setForm({ title:"", author:"", total:"", page:"", status:form.status }); setTab(form.status);
    };
    const tabBtn = (id, label) => (
        <button key={id} type="button" role="tab" aria-selected={tab === id} onClick={() => setTab(id)}
                style={{ padding:"8px 16px", borderRadius:999, border:"none", background: tab === id ? t.btn : "transparent", color: tab === id ? t.btnInk : t.textSub, fontWeight:600, fontSize:13, cursor:"pointer" }}>{label} <span style={{ opacity:0.7, fontWeight:500 }}>{counts[id] || 0}</span></button>
    );

    return (
        <div className="fi" style={{ display:"grid", gap:18 }}>
            {/* the book of the moment + today */}
            <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fit,minmax(320px,1fr))", gap:16 }}>
                <GlassCard s={s} label={L("Le livre du moment", "Current book")} style={{ background:`linear-gradient(150deg, rgba(${CHAMPAGNE},${t.isDark ? 0.14 : 0.24}), rgba(${t.accHi},${t.isDark ? 0.04 : 0.18}))`, border:`1px solid rgba(${CHAMPAGNE},0.3)` }}>
                    <CardTitle main={L("Le livre", "The book")} accent={L("du moment", "of the moment")} t={t} />
                    {cur ? (
                        <div style={{ display:"flex", gap:18, alignItems:"center", flexWrap:"wrap" }}>
                            <Cover book={cur} w={112} h={160} big />
                            <div style={{ flex:"1 1 180px", minWidth:0, display:"grid", gap:8 }}>
                                <div style={{ fontFamily:FONT_EM, fontSize:24, lineHeight:1.15, color:t.text, overflowWrap:"anywhere" }}>{cur.title}</div>
                                {cur.author && <div style={{ fontSize:13, color:t.textSub }}>{cur.author}</div>}
                                <div style={{ fontSize:13, color:t.textSub, fontVariantNumeric:"tabular-nums" }}>{L("Page", "Page")} <b style={{ color:t.text }}>{cur.page || 0}</b>{cur.total ? ` / ${cur.total} · ${Math.round((cur.page || 0) / cur.total * 100)} %` : ""}</div>
                                <Progress book={cur} t={t} h={8} />
                                <div style={{ display:"flex", gap:6, flexWrap:"wrap", marginTop:4 }}>
                                    {[1, 5, 10].map(n => <button key={n} type="button" className="pill" onClick={() => onPages(cur.id, n)} style={pageBtn(t, n === 1)}>+{n}</button>)}
                                    <button type="button" className="pill" onClick={() => onPages(cur.id, -1)} style={{ ...pageBtn(t), opacity:0.7 }} aria-label={L("Une page de moins", "One page less")}>−1</button>
                                </div>
                                {books.filter(b => b.status === "reading" && b.id !== cur.id).length > 0 && (
                                    <div style={{ display:"flex", gap:6, flexWrap:"wrap", alignItems:"center", fontSize:12, color:t.textDim }}>
                                        {L("Aussi en cours :", "Also reading:")}
                                        {books.filter(b => b.status === "reading" && b.id !== cur.id).map(b => (
                                            <button key={b.id} type="button" onClick={() => onSettings({ currentBook:b.id })} style={{ padding:"3px 10px", borderRadius:999, border:`1px solid ${t.inpBdr}`, background:"transparent", color:t.textSub, fontSize:12, cursor:"pointer" }}>{b.title}</button>
                                        ))}
                                    </div>
                                )}
                            </div>
                        </div>
                    ) : toStart.length > 0 ? (
                        <div style={{ display:"flex", gap:22, alignItems:"center", flexWrap:"wrap" }}>
                            <p style={{ margin:0, flex:"1 1 160px", fontFamily:FONT_EM, fontSize:22, lineHeight:1.25, color:t.text }}>{L("Par lequel tu commences ?", "Which one first?")}</p>
                            {toStart.map(b => <button key={b.id} type="button" className="pill" onClick={() => { update(b.id, { status:"reading", startedAt:b.startedAt || dayKey }); onSettings({ currentBook:b.id }); setTab("reading"); }} aria-label={L(`Commencer ${b.title}`, `Start ${b.title}`)} title={b.title} style={{ padding:0, border:"none", background:"none", cursor:"pointer", textAlign:"left" }}><Cover book={b} w={78} h={112} /></button>)}
                        </div>
                    ) : <p style={{ margin:0, fontSize:14, color:t.textSub }}>{L("Ajoute un livre ci-dessous : il s'affichera ici pendant que tu le lis.", "Add a book below: it shows here while you read it.")}</p>}
                </GlassCard>

                {showPages && <GlassCard s={s} label={L("Pages lues", "Pages read")}>
                    <CardTitle main={L("Pages", "Pages")} accent={L("lues", "read")} right={`${readThisYear} ${L(readThisYear > 1 ? "livres lus en" : "livre lu en", readThisYear > 1 ? "books read in" : "book read in")} ${year}`} t={t} />
                    <div style={{ display:"flex", alignItems:"baseline", gap:6 }}>
                        <span style={{ fontFamily:FONT_EM, fontSize:44, lineHeight:1, color:t.text }}>{todayPages}</span>
                        <span style={{ fontSize:13, color:t.textSub }}>/ {goal} {L("aujourd'hui", "today")}</span>
                    </div>
                    <div role="img" aria-label={L("Pages lues ces 7 derniers jours", "Pages read over the last 7 days")} style={{ display:"flex", alignItems:"flex-end", gap:8, height:96, margin:"16px 0 6px" }}>
                        {week.map(dk => {
                            const n = log?.[dk] || 0;
                            return (
                                <div key={dk} title={`${n} p.`} style={{ flex:1, display:"grid", justifyItems:"center", gap:4, alignSelf:"stretch", alignContent:"end" }}>
                                    <span style={{ fontSize:10, color:t.textDim, fontVariantNumeric:"tabular-nums" }}>{n || ""}</span>
                                    <div style={{ width:"100%", maxWidth:26, height:`${Math.max(4, n / weekMax * 64)}px`, borderRadius:8, background: n >= goal ? `rgb(${CHAMPAGNE})` : n ? `rgba(${t.accMid},0.7)` : t.progressBg }} />
                                    <span style={{ fontSize:10, color: dk === dayKey ? t.text : t.textDim, textTransform:"capitalize" }}>{localDate(dk).toLocaleDateString(loc(), { weekday:"narrow" })}</span>
                                </div>
                            );
                        })}
                    </div>
                    <label style={{ display:"flex", alignItems:"center", gap:8, fontSize:12, color:t.textSub, marginTop:8 }}>
                        {L("Objectif par jour", "Daily goal")}
                        <input type="number" min="1" max="500" defaultValue={goal} onBlur={e => { const n = Math.max(1, Math.min(500, parseInt(e.target.value, 10) || PAGES_GOAL)); if (n !== goal) onSettings({ pagesGoal:n }); }} style={{ ...s.input, width:70 }} />
                        {L("pages", "pages")}
                    </label>
                </GlassCard>}
            </div>

            {/* shelf */}
            <div style={{ display:"flex", alignItems:"center", gap:8, flexWrap:"wrap" }}>
                <div role="tablist" style={{ display:"inline-flex", padding:3, borderRadius:999, border:`1px solid ${t.inpBdr}`, background:t.card }}>
                    {tabBtn("reading", L("En cours", "Reading"))}{tabBtn("toread", L("À lire", "To read"))}{tabBtn("read", L("Lus", "Read"))}
                </div>
                <button type="button" onClick={() => setAdding(v => !v)} className="bg" style={{ ...s.addBtn, marginLeft:"auto" }}>{adding ? L("Fermer", "Close") : `＋ ${L("Ajouter un livre", "Add a book")}`}</button>
            </div>
            {adding && (
                <form onSubmit={add} className="fu" style={{ ...s.card, borderRadius:18, padding:14, display:"flex", gap:8, flexWrap:"wrap", alignItems:"center" }}>
                    <input autoFocus value={form.title} onChange={e => setForm({ ...form, title:e.target.value })} placeholder={L("Titre", "Title")} aria-label={L("Titre", "Title")} style={{ ...s.input, flex:"2 1 200px", width:"auto" }} />
                    <input value={form.author} onChange={e => setForm({ ...form, author:e.target.value })} placeholder={L("Auteur·ice", "Author")} aria-label={L("Auteur·ice", "Author")} style={{ ...s.input, flex:"2 1 150px", width:"auto" }} />
                    <input type="number" min="0" value={form.total} onChange={e => setForm({ ...form, total:e.target.value })} placeholder={L("Nb de pages", "Pages")} aria-label={L("Nombre de pages", "Number of pages")} style={{ ...s.input, flex:"0 1 110px", width:"auto" }} />
                    <select value={form.status} onChange={e => setForm({ ...form, status:e.target.value })} aria-label={L("Statut", "Status")} style={{ ...s.input, flex:"0 1 130px", width:"auto", colorScheme: t.isDark ? "dark" : "light" }}>
                        <option value="toread">{L("À lire", "To read")}</option><option value="reading">{L("En cours", "Reading")}</option><option value="read">{L("Lu", "Read")}</option>
                    </select>
                    {form.status === "reading" && <input type="number" min="0" value={form.page} onChange={e => setForm({ ...form, page:e.target.value })} placeholder={L("Déjà à la page…", "Already on page…")} aria-label={L("Page actuelle", "Current page")} style={{ ...s.input, flex:"0 1 150px", width:"auto" }} />}
                    <button type="submit" className="bg" style={s.addBtn} disabled={!form.title.trim()}>{L("Ajouter", "Add")}</button>
                </form>
            )}
            {shelf.length === 0
                ? <p style={{ textAlign:"center", color:t.textDim, fontSize:13, padding:"28px 0", border:`1px dashed ${t.divider}`, borderRadius:18, margin:0 }}>
                    {tab === "reading" ? L("Rien en cours pour l'instant.", "Nothing on the go right now.") : tab === "toread" ? L("Ta pile à lire est vide. Ajoute les livres qu'on te conseille ici.", "Your to-read pile is empty. Add the books people recommend here.") : L("Les livres finis arriveront ici, avec ta note et ton avis.", "Finished books land here, with your rating and review.")}
                </p>
                : <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fill,minmax(280px,1fr))", gap:14, alignItems:"start" }}>
                    {shelf.map(b => <BookCard key={b.id} b={b} isCurrent={cur?.id === b.id} onUpdate={update} onDelete={onDelete} onPages={onPages} onMakeCurrent={id => onSettings({ currentBook:id })} s={s} t={t} />)}
                </div>}
        </div>
    );
}
