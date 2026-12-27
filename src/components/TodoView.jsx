import { useState } from "react";
import { addDaysKey, dowOf } from "../lib/agenda.js";
import { CATEGORIES, PRIORITIES, catCol, catIcon, catLabelOf, defaultCatId } from "../lib/categories.js";
import { DAYS_FR } from "../lib/constants.js";
import { L, _LANG } from "../lib/i18n.js";
import { reduced } from "../lib/notebook.js";
import { FONT_EM } from "../lib/theme.js";
import { dueInfo, getTodayKey, localDate, randomItem } from "../lib/utils.js";

// ── To-Do: a wall of sticky notes, a jar to draw one from, and a pile of done ─

const INK = "#4a1830", INK_SOFT = "#74505f";
// each category keeps its own colour, softened into the pink paper of the app
const paper = cat => `color-mix(in srgb, ${catCol(cat)} 34%, #fff1ea)`;
const TILT = [-2, 1.4, -0.9, 2.1, -1.5, 0.7, 1.8, -2.4];
const tiltOf = id => TILT[[...String(id)].reduce((n, c) => n + c.charCodeAt(0), 0) % TILT.length];
const SIZE = { high:{ width:250, fontSize:21, minHeight:128 }, mid:{ width:200, fontSize:17, minHeight:104 }, low:{ width:172, fontSize:15, minHeight:84 } };
const RANK = { high:0, mid:1, low:2 };
const dayName = dk => { const n = Math.round((localDate(dk) - localDate(getTodayKey())) / 86400000); return n === 0 ? L("Aujourd'hui", "Today") : n === 1 ? L("Demain", "Tomorrow") : DAYS_FR[dowOf(dk)]; };
const nextDays = () => Array.from({ length:7 }, (_, i) => addDaysKey(getTodayKey(), i));

const chipOn = on => ({ padding:"6px 12px", borderRadius:999, border:`1px solid ${on ? INK : "rgba(74,24,48,0.35)"}`, background: on ? INK : "transparent", color: on ? "#fff6f0" : INK, fontSize:13, cursor:"pointer" });

function Tape() {
    return <span aria-hidden="true" style={{ position:"absolute", top:-9, left:"50%", width:62, height:18, marginLeft:-31, background:"rgba(236,211,160,0.85)", rotate:"-2deg" }} />;
}

function Note({ item, i, leaving, project, onCheck, onOpen, onDrag }) {
    const due = dueInfo(item.dueDate), size = SIZE[item.priority] || SIZE.mid;
    return (
        <div draggable onDragStart={e => { e.dataTransfer.setData("todoId", item.id); e.dataTransfer.effectAllowed = "move"; onDrag(true); }} onDragEnd={() => onDrag(false)}
             className={leaving ? "note-off" : "note-in"}
             style={{ position:"relative", display:"flex", flexDirection:"column", boxSizing:"border-box", width:size.width, maxWidth:"100%", minHeight:size.minHeight, padding:"18px 14px 10px", borderRadius:3, background:paper(item.cat), color:INK, rotate:`${tiltOf(item.id)}deg`, boxShadow:"0 16px 28px -16px rgba(0,0,0,0.6)", cursor:"grab", animationDelay: leaving ? "0s" : `${Math.min(i, 12) * 0.03}s` }}>
            <Tape />
            <div style={{ display:"flex", gap:8, alignItems:"flex-start", flex:1 }}>
                <button type="button" role="checkbox" aria-checked={leaving} aria-label={L(`Fait : ${item.text}`, `Done: ${item.text}`)} onClick={() => onCheck(item.id)} className="note-check"
                        style={{ width:22, height:22, marginTop:2, flexShrink:0, borderRadius:"50%", border:`2px solid ${INK}`, background: leaving ? INK : "transparent", color:"#fff6f0", fontSize:12, lineHeight:1, padding:0, cursor:"pointer" }}>{leaving ? "✓" : ""}</button>
                <button type="button" onClick={() => onOpen(item.id)} style={{ flex:1, minWidth:0, border:"none", background:"none", padding:0, textAlign:"left", fontFamily:FONT_EM, fontSize:size.fontSize, lineHeight:1.25, color:INK, cursor:"pointer", overflowWrap:"anywhere" }}>{item.text}</button>
            </div>
            <div style={{ display:"flex", gap:8, marginTop:10, fontSize:12, color:INK_SOFT, flexWrap:"wrap" }}>
                <span>{catIcon(item.cat)} {catLabelOf(item.cat)}</span>
                {project && <span>{project.emoji || "📁"} {project.name}</span>}
                {due && <span style={{ marginLeft:"auto", fontWeight:700, color: due.diff <= 2 ? "#a3203f" : INK_SOFT }}>{due.label}</span>}
            </div>
        </div>
    );
}

// One line to add; the details only show once something is typed.
function AddLine({ onAdd, s, t }) {
    const [text, setText] = useState("");
    const [cat, setCat] = useState(defaultCatId);
    const [pri, setPri] = useState("mid");
    const [due, setDue] = useState("");
    const pill = on => ({ padding:"6px 12px", borderRadius:999, border:`1px solid ${on ? "transparent" : t.inpBdr}`, background: on ? t.btn : "transparent", color: on ? t.btnInk : t.textSub, fontSize:13, fontWeight: on ? 600 : 400, cursor:"pointer" });
    const submit = e => { e.preventDefault(); if (!text.trim()) return; onAdd(text, cat, pri, due ? { dueDate:due } : {}); setText(""); setDue(""); setPri("mid"); };
    return (
        <form onSubmit={submit} style={{ display:"grid", gap:10, maxWidth:760 }}>
            <div style={{ display:"flex", gap:8 }}>
                <input value={text} onChange={e => setText(e.target.value)} placeholder={L("Une idée à coller au mur…", "An idea to stick on the wall…")} aria-label={L("Nouvelle idée", "New idea")} style={{ ...s.input, flex:1, fontSize:16, padding:"13px 18px", borderRadius:999 }} />
                <button type="submit" className="bg" style={{ ...s.addBtn, borderRadius:999, padding:"0 22px" }}>{L("Coller", "Stick")}</button>
            </div>
            {text.trim() && (
                <div className="fu" style={{ display:"flex", gap:6, flexWrap:"wrap", alignItems:"center" }}>
                    {CATEGORIES.map(c => <button key={c.id} type="button" aria-pressed={cat === c.id} onClick={() => setCat(c.id)} style={pill(cat === c.id)}>{c.icon} {c.label}</button>)}
                    <span style={{ width:1, height:20, background:t.divider, margin:"0 4px" }} />
                    {PRIORITIES.map(p => <button key={p.id} type="button" aria-pressed={pri === p.id} onClick={() => setPri(p.id)} style={pill(pri === p.id)}>{p.label}</button>)}
                    <input type="date" value={due} onChange={e => setDue(e.target.value)} aria-label={L("Échéance (facultatif)", "Due date (optional)")} style={{ ...s.input, width:"auto", padding:"6px 10px", fontSize:13, colorScheme: t.isDark ? "dark" : "light" }} />
                </div>
            )}
        </form>
    );
}

function Sheet({ label, onClose, background, width = 480, children }) {
    return (
        <div role="dialog" aria-modal="true" aria-label={label} tabIndex={-1} ref={el => { if (el && !el.contains(document.activeElement)) el.focus(); }}
             onMouseDown={e => { if (e.target === e.currentTarget) onClose(); }} onKeyDown={e => { if (e.key === "Escape") { e.stopPropagation(); onClose(); } }}
             style={{ position:"fixed", inset:0, zIndex:998, background:"rgba(10,2,6,0.6)", display:"grid", placeItems:"center", padding:20, outline:"none" }}>
            <div className="note-open" style={{ position:"relative", width:"100%", maxWidth:width, maxHeight:"calc(100vh - 60px)", overflowY:"auto", boxSizing:"border-box", padding:"30px 26px 22px", borderRadius:5, background, color:INK, boxShadow:"0 40px 80px -30px #000" }}>
                <button type="button" onClick={onClose} aria-label={L("Fermer", "Close")} style={{ position:"absolute", top:10, right:10, width:34, height:34, border:"none", borderRadius:"50%", background:"none", color:INK, fontSize:15, cursor:"pointer" }}>✕</button>
                {children}
            </div>
        </div>
    );
}

function NoteEditor({ item, projects, onUpdate, onSchedule, onRemove, onClose }) {
    const [text, setText] = useState(item.text);
    const save = () => { if (text.trim() && text.trim() !== item.text) onUpdate(item.id, { text:text.trim() }); };
    const field = { padding:"8px 10px", borderRadius:8, border:"1px solid rgba(74,24,48,0.35)", background:"rgba(255,255,255,0.55)", color:INK, fontSize:13, colorScheme:"light", fontFamily:"inherit" };
    const row = { display:"flex", gap:6, flexWrap:"wrap", alignItems:"center" };
    return (
        <Sheet label={item.text} background={paper(item.cat)} onClose={() => { save(); onClose(); }}>
            <div style={{ display:"grid", gap:16 }}>
                <textarea value={text} onChange={e => setText(e.target.value)} onBlur={save} rows={2} aria-label={L("Texte", "Text")}
                          onKeyDown={e => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); save(); onClose(); } }}
                          style={{ width:"calc(100% - 30px)", boxSizing:"border-box", border:"none", background:"none", padding:0, resize:"vertical", fontFamily:FONT_EM, fontSize:25, lineHeight:1.25, color:INK, boxShadow:"none" }} />
                <div style={{ display:"grid", gap:8 }}>
                    <span style={{ fontSize:13, fontWeight:700 }}>{L("Mettre dans ma journée", "Put it in my day")}</span>
                    <div style={row}>{nextDays().map(dk => <button key={dk} type="button" onClick={() => { save(); onSchedule(item.id, dk); onClose(); }} style={chipOn(false)}>{dayName(dk)}</button>)}</div>
                </div>
                <div style={row}>{CATEGORIES.map(c => <button key={c.id} type="button" aria-pressed={item.cat === c.id} onClick={() => onUpdate(item.id, { cat:c.id })} style={chipOn(item.cat === c.id)}>{c.icon} {c.label}</button>)}</div>
                <div style={row}>{PRIORITIES.map(p => <button key={p.id} type="button" aria-pressed={item.priority === p.id} onClick={() => onUpdate(item.id, { priority:p.id })} style={chipOn(item.priority === p.id)}>{p.label}</button>)}</div>
                <div style={{ ...row, gap:12, fontSize:13 }}>
                    <label style={row}>{L("Pour le", "Due")}<input type="date" value={item.dueDate || ""} onChange={e => onUpdate(item.id, { dueDate:e.target.value || null })} style={field} /></label>
                    {projects.length > 0 && <label style={row}>{L("Projet", "Project")}
                        <select value={item.projectId || ""} onChange={e => onUpdate(item.id, { projectId:e.target.value || null })} style={field}>
                            <option value="">{L("Aucun", "None")}</option>
                            {projects.map(p => <option key={p.id} value={p.id}>{p.emoji || "📁"} {p.name}</option>)}
                        </select></label>}
                    <button type="button" onClick={() => { onRemove(item.id); onClose(); }} style={{ marginLeft:"auto", border:"none", background:"none", color:"#a3203f", fontSize:13, cursor:"pointer" }}>{L("Jeter", "Throw away")}</button>
                </div>
            </div>
        </Sheet>
    );
}

const SCRAPS = [[30, 74, -10], [58, 78, 8], [40, 60, 16], [66, 62, -14], [24, 58, 22], [52, 46, -6], [70, 47, 12], [34, 44, -18]];

function Jar({ items }) {
    return (
        <svg width="62" height="72" viewBox="0 0 110 122" aria-hidden="true">
            <path d="M30 20h50v8c13 6 18 14 18 26v48c0 9-6 15-15 15H27c-9 0-15-6-15-15V54c0-12 5-20 18-26z" fill="rgba(255,240,244,0.14)" stroke="#e9b7c6" strokeWidth="2.5" />
            {items.slice(0, SCRAPS.length).map((x, i) => { const [cx, cy, r] = SCRAPS[i]; return <rect key={x.id} x={cx - 12} y={cy + 12} width="26" height="17" rx="2" style={{ fill:paper(x.cat) }} stroke="rgba(74,24,48,0.25)" transform={`rotate(${r} ${cx} ${cy + 20})`} />; })}
            <rect x="26" y="7" width="58" height="13" rx="4" fill="#c9a050" />
        </svg>
    );
}

export function TodoView({ items, done, projects = [], onAdd, onRemove, onUpdate, onScheduleToDay, onDone, onRestore, onForget, s, t }) {
    const [filter, setFilter] = useState("all");
    const [openId, setOpenId] = useState(null);
    const [drawn, setDrawn] = useState(null);     // id of the note taken out of the jar
    const [showDone, setShowDone] = useState(false);
    const [leaving, setLeaving] = useState([]);   // notes peeling off the wall
    const [dragging, setDragging] = useState(false);
    const [over, setOver] = useState("");

    const cats = CATEGORIES.filter(c => items.some(x => x.cat === c.id));
    const cur = cats.some(c => c.id === filter) ? filter : "all";
    const shown = items.filter(x => cur === "all" || x.cat === cur)
        .sort((a, b) => (RANK[a.priority] ?? 1) - (RANK[b.priority] ?? 1) || (a.dueDate || "9999").localeCompare(b.dueDate || "9999"));
    const open = items.find(x => x.id === openId), pick = items.find(x => x.id === drawn);

    const check = id => {
        if (leaving.includes(id)) return;
        if (reduced()) { onDone(id); return; }
        setLeaving(l => [...l, id]);
        setTimeout(() => { onDone(id); setLeaving(l => l.filter(x => x !== id)); }, 480);
    };
    const draw = () => { const pool = items.filter(x => x.id !== drawn); if (pool.length) setDrawn(randomItem(pool).id); };
    const drop = (e, fn) => { e.preventDefault(); setOver(""); setDragging(false); const id = e.dataTransfer.getData("todoId"); if (id) fn(id); };
    const target = id => ({ onDragOver:e => { e.preventDefault(); if (over !== id) setOver(id); }, onDragLeave:() => setOver("") });
    const pill = on => ({ padding:"6px 13px", borderRadius:999, border:`1px solid ${on ? "transparent" : t.inpBdr}`, background: on ? t.btn : "transparent", color: on ? t.btnInk : t.textSub, fontSize:13, fontWeight: on ? 600 : 400, cursor:"pointer" });
    const corner = { display:"flex", alignItems:"center", gap:10, border:"none", background:"none", padding:"4px 6px", borderRadius:14, color:t.text, fontSize:13, textAlign:"left", cursor:"pointer" };

    return (
        <div>
            <div className="fi" style={{ display:"flex", flexDirection:"column", gap:18, minHeight:"calc(100vh - 130px)" }}>
                <AddLine onAdd={onAdd} s={s} t={t} />
                {cats.length > 1 && <div style={{ display:"flex", gap:6, flexWrap:"wrap" }}>
                    <button type="button" aria-pressed={cur === "all"} onClick={() => setFilter("all")} style={pill(cur === "all")}>{L("Tout", "All")} {items.length}</button>
                    {cats.map(c => <button key={c.id} type="button" aria-pressed={cur === c.id} onClick={() => setFilter(c.id)} style={pill(cur === c.id)}>{c.icon} {c.label} {items.filter(x => x.cat === c.id).length}</button>)}
                </div>}

                {shown.length === 0
                    ? <p style={{ flex:1, display:"grid", placeItems:"center", margin:0, minHeight:220, fontFamily:FONT_EM, fontStyle:"italic", fontSize:20, color:t.textSub, textAlign:"center" }}>{done.length ? L("Le mur est vide. Profites-en.", "The wall is empty. Enjoy it.") : L("Colle ta première idée ici.", "Stick your first idea here.")}</p>
                    : <div style={{ flex:1, display:"flex", flexWrap:"wrap", gap:"28px 24px", alignItems:"flex-start", alignContent:"flex-start", padding:"16px 8px 20px" }}>
                        {shown.map((x, i) => <Note key={x.id} item={x} i={i} leaving={leaving.includes(x.id)} project={projects.find(p => p.id === x.projectId)} onCheck={check} onOpen={setOpenId} onDrag={setDragging} />)}
                    </div>}

                {/* the shelf: done pile, the coming days, the jar */}
                <div style={{ position:"sticky", bottom:-10, zIndex:5, display:"flex", gap:14, alignItems:"center", flexWrap:"wrap", padding:"10px 14px", borderRadius:22, background:t.pane, border:`1px solid ${t.cardBdr}`, boxShadow:`0 20px 50px -24px ${t.shadow}` }}>
                    <button type="button" onClick={() => setShowDone(true)} {...target("done")} onDrop={e => drop(e, check)} style={{ ...corner, outline: over === "done" ? `2px solid rgb(${t.accMid})` : "none" }}>
                        <span aria-hidden="true" style={{ position:"relative", width:46, height:46, flexShrink:0 }}>
                            {(done.length ? done.slice(0, 3) : [null]).map((x, i) => <span key={x?.id || "none"} style={{ position:"absolute", inset:5, borderRadius:3, rotate:`${[8, -7, 2][i]}deg`, background: x ? paper(x.cat) : "transparent", border: x ? "1px solid rgba(74,24,48,0.2)" : `1px dashed ${t.textSub}` }} />)}
                            <span style={{ position:"absolute", inset:0, display:"grid", placeItems:"center", color: done.length ? INK : t.textSub, fontSize:16 }}>✓</span>
                        </span>
                        <span><b style={{ display:"block", fontWeight:600 }}>{L("Fait", "Done")}</b><span style={{ color:t.textSub }}>{done.length}</span></span>
                    </button>
                    <div style={{ flex:"1 1 420px", display:"grid", gridTemplateColumns:"repeat(7,minmax(0,1fr))", gap:6 }}>
                        {nextDays().map(dk => (
                            <div key={dk} {...target(dk)} onDrop={e => drop(e, id => onScheduleToDay(id, dk))}
                                 style={{ padding:"8px 4px", borderRadius:12, textAlign:"center", border:`1px dashed ${dragging ? `rgb(${t.accMid})` : t.inpBdr}`, background: over === dk ? t.btn : "transparent", color: over === dk ? t.btnInk : t.text, fontSize:13, transition:"background .15s" }}>
                                <div style={{ overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap" }}>{dayName(dk)}</div>
                                <div style={{ fontSize:12, color: over === dk ? t.btnInk : t.textSub }}>{localDate(dk).getDate()}</div>
                            </div>
                        ))}
                    </div>
                    <button type="button" className="jar" disabled={!items.length} onClick={draw} style={{ ...corner, opacity: items.length ? 1 : 0.5 }}>
                        <Jar items={items} />
                        <span><b style={{ display:"block", fontWeight:600 }}>{L("Le bocal", "The jar")}</b><span style={{ color:t.textSub }}>{L("Pioche une idée", "Draw an idea")}</span></span>
                    </button>
                </div>
            </div>

            {open && <NoteEditor key={open.id} item={open} projects={projects} onUpdate={onUpdate} onSchedule={onScheduleToDay} onRemove={onRemove} onClose={() => setOpenId(null)} />}
            {pick && (
                <Sheet key={pick.id} label={L("Idée piochée", "Drawn idea")} background={paper(pick.cat)} width={420} onClose={() => setDrawn(null)}>
                    <div style={{ fontSize:13, color:INK_SOFT }}>{L("Le bocal te propose", "The jar suggests")}</div>
                    <div style={{ fontFamily:FONT_EM, fontSize:30, lineHeight:1.2, margin:"10px 0 24px", overflowWrap:"anywhere" }}>{pick.text}</div>
                    <div style={{ display:"flex", gap:8, flexWrap:"wrap" }}>
                        <button type="button" onClick={() => { onScheduleToDay(pick.id, getTodayKey()); setDrawn(null); }} style={{ ...chipOn(true), padding:"10px 16px", fontWeight:600 }}>{L("Je la fais aujourd'hui", "I'll do it today")}</button>
                        {items.length > 1 && <button type="button" onClick={draw} style={{ ...chipOn(false), padding:"10px 16px" }}>{L("En piocher une autre", "Draw another")}</button>}
                    </div>
                </Sheet>
            )}
            {showDone && (
                <Sheet label={L("Fait", "Done")} background="#fff6f0" onClose={() => setShowDone(false)}>
                    <div style={{ fontFamily:FONT_EM, fontSize:26, marginBottom:12 }}>{L("Fait", "Done")} ✓</div>
                    {done.length === 0 ? <p style={{ margin:0, fontSize:14, color:INK_SOFT }}>{L("Coche une idée : son post-it viendra se ranger ici.", "Tick an idea: its note will land here.")}</p>
                        : done.map(x => (
                            <div key={x.id} style={{ display:"flex", alignItems:"center", gap:10, padding:"8px 0", borderBottom:"1px solid rgba(74,24,48,0.12)", fontSize:14 }}>
                                <span aria-hidden="true" style={{ width:14, height:14, borderRadius:2, flexShrink:0, background:paper(x.cat), border:"1px solid rgba(74,24,48,0.25)" }} />
                                <span style={{ flex:1, minWidth:0, overflowWrap:"anywhere" }}>{x.text}</span>
                                <span style={{ fontSize:12, color:INK_SOFT, whiteSpace:"nowrap" }}>{x.doneAt && localDate(x.doneAt).toLocaleDateString(_LANG === "fr" ? "fr-FR" : "en-US", { day:"numeric", month:"short" })}</span>
                                <button type="button" onClick={() => onRestore(x.id)} style={{ ...chipOn(false), padding:"4px 10px", fontSize:12 }}>{L("Recoller", "Put back")}</button>
                                <button type="button" onClick={() => onForget(x.id)} aria-label={L(`Supprimer ${x.text}`, `Delete ${x.text}`)} style={{ border:"none", background:"none", color:INK_SOFT, cursor:"pointer", padding:6 }}>✕</button>
                            </div>
                        ))}
                </Sheet>
            )}
        </div>
    );
}
