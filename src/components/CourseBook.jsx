import { useState } from "react";
import { GradeParts } from "./GradeParts.jsx";
import { DAYS_FR, EXAM_TYPES } from "../lib/constants.js";
import { courseGrade, courseOutlook, fmtGrade, gradeInk } from "../lib/courses.js";
import { L, _LANG, tr } from "../lib/i18n.js";
import { INK, LINE, PAPER, SERIF, SUB } from "../lib/notebook.js";
import { getTodayKey, localDate, relDayLabel, tSlot, toMonday, uid } from "../lib/utils.js";

// ── A course as a school notebook: its cover on the shelf, then open on the desk ──

const loc = () => (_LANG === "fr" ? "fr-FR" : "en-US");
const WINE = "#6e1f42";
// colours of the small forms once they sit on paper
const PAPER_T = { text:INK, textSub:SUB, textDim:"#806a73", divider:"transparent", inpBdr:"rgba(80,30,50,0.2)" };
const PAPER_S = { input:{ background:"#fff", border:"1px solid rgba(80,30,50,0.18)", borderRadius:8, padding:"8px 11px", color:INK, fontSize:14, width:"100%", boxSizing:"border-box" }, delBtn:{ background:"none", border:"none", color:"#a4485c", cursor:"pointer", fontSize:13 } };
const action = main => ({ minHeight:36, padding:"0 14px", borderRadius:999, border: main ? "none" : "1px solid rgba(74,24,48,0.3)", background: main ? WINE : "transparent", color: main ? "#fff" : INK, fontSize:13, fontWeight:600, cursor:"pointer" });
const h3 = { margin:0, font:`400 22px ${SERIF}`, color:"#8c2855" };

// "Il te faut 4,5 au final pour valider"
function sentence(o) {
    const n = fmtGrade(o.need);
    if (o.state === "need") return o.on ? L(`Il te faut ${n} à « ${o.on} » pour valider.`, `You need ${n} in “${o.on}” to pass.`) : L(`Il te faut ${n} de moyenne sur les ${o.pctLeft} % restants pour valider.`, `You need an average of ${n} on the remaining ${o.pctLeft} % to pass.`);
    if (o.state === "safe") return L("C'est déjà validé, quoi qu'il arrive.", "Already passed, whatever happens.");
    if (o.state === "lost") return L("Avec ces notes, le 4 n'est plus atteignable.", "With these grades, a 4 is out of reach.");
    if (o.state === "done") return o.avg >= 4 ? L("Validé, bravo !", "Passed, well done!") : L("Sous 4 pour ce cours.", "Below 4 for this course.");
    return L("Entre tes notes ici et leur poids : je calcule ce qu'il te faut au final.", "Enter your grades and their weight here: I'll work out what you need in the end.");
}

export function CourseCover({ course, exams, pct, upToDate, study, faded, open, onOpen }) {
    const o = courseOutlook(course, exams), c = course.color;
    return (
        <button type="button" onClick={onOpen} aria-pressed={open} aria-label={course.name} className="vb-card"
                style={{ position:"relative", width:168, height:214, padding:0, border:"none", borderRadius:"5px 12px 12px 5px", cursor:"pointer", textAlign:"left", color:INK, opacity: faded ? 0.72 : 1,
                    background:`linear-gradient(90deg, color-mix(in srgb, ${c} 45%, #3a0c20) 0 15px, color-mix(in srgb, ${c} 72%, #fff) 15px)`, boxShadow: open ? "0 0 0 3px #fff6ef, 0 22px 34px -16px rgba(0,0,0,0.8)" : "0 18px 28px -16px rgba(0,0,0,0.75)" }}>
            <span style={{ position:"absolute", left:29, right:14, top:20, minHeight:92, boxSizing:"border-box", padding:"11px 12px", borderRadius:3, background:"#fffaf4", display:"grid", gap:5, alignContent:"start" }}>
                <span aria-hidden="true" style={{ fontSize:20, lineHeight:1 }}>{course.emoji}</span>
                <span style={{ font:`400 ${course.name.length > 26 ? 15 : 18}px/1.15 ${SERIF}`, display:"-webkit-box", WebkitLineClamp:3, WebkitBoxOrient:"vertical", overflow:"hidden", overflowWrap:"anywhere" }}>{course.name}</span>
            </span>
            <span style={{ position:"absolute", left:29, right:14, bottom:14, display:"grid", gap:6, fontSize:12, color:"#2f0d1d" }}>
                <span style={{ display:"flex", alignItems:"baseline", justifyContent:"space-between" }}>
                    <span style={{ font:`400 28px/1 ${SERIF}` }}>{o.avg == null ? "–" : fmtGrade(o.avg)}</span>
                    <span>{o.state === "need" ? L(`vise ${fmtGrade(o.need)}`, `aim ${fmtGrade(o.need)}`) : o.state === "safe" || (o.state === "done" && o.avg >= 4) ? L("validé ✓", "passed ✓") : `${course.credits} ECTS`}</span>
                </span>
                <span style={{ height:5, borderRadius:9, background:"rgba(47,13,29,0.18)", overflow:"hidden" }}><span style={{ display:"block", height:"100%", width:`${pct}%`, background:"#2f0d1d" }} /></span>
                <span>{upToDate ? L("à jour ✓", "up to date ✓") : L(`${pct} % suivi`, `${pct} % attended`)}{study ? ` · ${study}` : ""}</span>
            </span>
        </button>
    );
}

function Exam({ exam, today, onUpdate, onEdit, onPlan }) {
    const [text, setText] = useState("");
    const list = exam.checklist || [], done = list.filter(x => x.done).length, type = EXAM_TYPES.find(x => x.id === exam.type);
    const diff = Math.round((localDate(exam.date) - localDate(today)) / 86400000);
    const setList = checklist => onUpdate(exam.id, { checklist });
    return (
        <li style={{ padding:"12px 0", borderBottom:`1px solid ${LINE}` }}>
            <div style={{ display:"flex", gap:10, alignItems:"baseline", flexWrap:"wrap" }}>
                <span style={{ flex:1, minWidth:140, fontSize:16, fontWeight:600, overflowWrap:"anywhere" }}>{type?.emoji} {exam.name}</span>
                {exam.grade != null && <span style={{ font:`400 24px/1 ${SERIF}`, color:gradeInk(exam.grade) }}>{fmtGrade(exam.grade)}</span>}
                <span style={{ fontSize:13, color: diff >= 0 && diff <= 7 ? "#a52f42" : SUB }}>{localDate(exam.date).toLocaleDateString(loc(), { day:"numeric", month:"long" })} · {relDayLabel(diff)}</span>
            </div>
            <div style={{ display:"flex", gap:6, flexWrap:"wrap", margin:"8px 0" }}>
                <button type="button" onClick={() => onEdit(exam)} style={action(diff < 0 && exam.grade == null)}>{diff < 0 && exam.grade == null ? L("Ajouter la note", "Add the grade") : L("Modifier", "Edit")}</button>
                {diff > 1 && !exam.revisionsPlanned && <button type="button" onClick={() => onPlan(exam)} title={L("Ajoute des tâches de révision à J-7, J-5, J-3 et J-1", "Adds review tasks on D-7, D-5, D-3 and D-1")} style={action(false)}>{L("Planifier les révisions", "Plan the revision")}</button>}
                {exam.revisionsPlanned && diff >= 0 && <span style={{ alignSelf:"center", fontSize:13, color:"#2f6b45" }}>{L("Révisions planifiées ✓", "Revision planned ✓")}</span>}
                {list.length > 0 && <span style={{ alignSelf:"center", marginLeft:"auto", fontSize:13, color:SUB }}>{done}/{list.length}</span>}
            </div>
            {list.map(x => (
                <div key={x.id} style={{ display:"flex", alignItems:"center", gap:9, minHeight:32 }}>
                    <label style={{ flex:1, minWidth:0, display:"flex", alignItems:"center", gap:9, fontSize:14, cursor:"pointer", color: x.done ? SUB : INK, textDecoration: x.done ? "line-through" : "none" }}><input type="checkbox" checked={!!x.done} onChange={() => setList(list.map(y => y.id === x.id ? { ...y, done:!y.done } : y))} style={{ width:17, height:17, accentColor:WINE }} /><span style={{ minWidth:0, overflowWrap:"anywhere" }}>{x.text}</span></label>
                    <button type="button" onClick={() => setList(list.filter(y => y.id !== x.id))} aria-label={L(`Retirer ${x.text}`, `Remove ${x.text}`)} style={{ ...PAPER_S.delBtn, width:28, height:28 }}>✕</button>
                </div>
            ))}
            {diff >= 0 && <form onSubmit={e => { e.preventDefault(); if (!text.trim()) return; setList([...list, { id:uid(), text:text.trim(), done:false }]); setText(""); }}>
                <input value={text} onChange={e => setText(e.target.value)} placeholder={L("+ Un chapitre, une série à refaire…", "+ A chapter, a problem set to redo…")} aria-label={L(`Préparer ${exam.name}`, `Prepare ${exam.name}`)} style={{ ...PAPER_S.input, border:"none", borderBottom:`1px solid ${LINE}`, borderRadius:0, background:"transparent", padding:"7px 0" }} />
            </form>}
        </li>
    );
}

export function CourseNotebook({ course, exams, progress, study, onUpdateCourse, onToggleSession, onEdit, onDelete, onNewExam, onEditExam, onUpdateExam, onPlanRevisions }) {
    const today = getTodayKey(), o = courseOutlook(course, exams), computed = courseGrade({ ...course, grade:null }, exams);
    const mine = exams.filter(e => e.courseId === course.id).sort((a, b) => a.date.localeCompare(b.date)), slots = course.timetable || [];
    const weekStart = w => { if (!course.semesterStart) return null; const d = toMonday(localDate(course.semesterStart)); d.setDate(d.getDate() + (w - 1) * 7); return d; };
    const now = localDate(today), isNow = w => { const d = weekStart(w); return !!d && now >= d && now - d < 7 * 86400000; };
    const page = side => ({ minWidth:0, boxSizing:"border-box", padding: side === "left" ? "28px 40px 28px 30px" : "28px 30px 28px 40px", background:PAPER, color:INK, display:"grid", gap:22, alignContent:"start",
        boxShadow: side === "left" ? "inset -46px 0 50px -44px rgba(70,20,40,0.35)" : "inset 46px 0 50px -44px rgba(70,20,40,0.35)" });
    return (
        <section aria-label={course.name} className="fu" style={{ padding:"10px 12px 14px", borderRadius:14, background:`linear-gradient(120deg, color-mix(in srgb, ${course.color} 55%, #3a0c20), color-mix(in srgb, ${course.color} 30%, #3a0c20))`, boxShadow:"0 34px 60px -30px rgba(0,0,0,0.8)" }}>
            <div style={{ display:"grid", gridTemplateColumns:"minmax(0,1fr) minmax(0,1fr)", borderRadius:6, overflow:"hidden", minHeight:520 }}>
                <div style={page("left")}>
                    <header>
                        <h2 style={{ margin:0, font:`400 32px/1.1 ${SERIF}`, color:WINE, overflowWrap:"anywhere" }}>{course.emoji} {course.name}</h2>
                        <p style={{ margin:"6px 0 0", fontSize:13, color:SUB }}>{[`${course.credits} ECTS`, `${course.totalWeeks || 14} ${L("semaines", "weeks")}`, study && L(`${study} de travail`, `${study} of work`)].filter(Boolean).join(" · ")}</p>
                    </header>
                    <div style={{ display:"flex", gap:20, alignItems:"center" }}>
                        <span aria-label={L("Moyenne", "Average")} style={{ font:`400 68px/0.95 ${SERIF}`, color: o.avg == null ? "#c9b8bf" : gradeInk(o.avg) }}>{o.avg == null ? "–" : fmtGrade(o.avg)}</span>
                        <p style={{ margin:0, font:`400 20px/1.3 ${SERIF}` }}>{sentence(o)}</p>
                    </div>
                    <GradeParts key={course.id} course={course} onUpdateCourse={onUpdateCourse} s={PAPER_S} t={PAPER_T} />
                    <label style={{ display:"flex", alignItems:"center", gap:10, fontSize:14, flexWrap:"wrap" }}>{L("Note finale officielle", "Official final grade")}
                        <input key={`${course.id}${course.grade ?? ""}`} type="number" min="1" max="6" step="0.25" defaultValue={course.grade ?? ""} placeholder={computed != null ? computed.toFixed(2) : "—"}
                               onBlur={e => { const v = e.target.value === "" ? null : Math.max(1, Math.min(6, Number(e.target.value))); if (v !== (course.grade ?? null)) onUpdateCourse(course.id, { grade:v }); }} style={{ ...PAPER_S.input, width:88, fontWeight:700 }} />
                        <span style={{ fontSize:13, color:SUB }}>{L("quand elle est tombée", "once it's out")}</span>
                    </label>
                    <div style={{ display:"flex", gap:8 }}>
                        <button type="button" onClick={onEdit} style={action(false)}>{L("Modifier le cours", "Edit the course")}</button>
                        <button type="button" onClick={onDelete} style={{ ...action(false), border:"none", color:"#a52f42" }}>{L("Supprimer", "Delete")}</button>
                    </div>
                </div>
                <div style={page("right")}>
                    <div>
                        <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", gap:10 }}><h3 style={h3}>{L("Examens et rendus", "Exams and deadlines")}</h3><button type="button" onClick={onNewExam} style={action(true)}>+ {L("Échéance", "Deadline")}</button></div>
                        {mine.length ? <ul style={{ listStyle:"none", margin:0, padding:0 }}>{mine.map(e => <Exam key={e.id} exam={e} today={today} onUpdate={onUpdateExam} onEdit={onEditExam} onPlan={onPlanRevisions} />)}</ul>
                            : <p style={{ margin:"10px 0 0", fontSize:14, color:SUB }}>{L("Rien de prévu pour ce cours.", "Nothing planned for this course.")}</p>}
                    </div>
                    <div>
                        <h3 style={{ ...h3, marginBottom:10 }}>{L("Ce que j'ai suivi", "What I attended")}</h3>
                        {!slots.length ? <p style={{ margin:0, fontSize:14, color:SUB }}>{L("Ajoute l'horaire avec « Modifier le cours » pour cocher tes séances.", "Add the timetable with “Edit the course” to tick your sessions.")}</p>
                            : slots.map(slot => (
                                <div key={slot.id} style={{ marginBottom:12 }}>
                                    <div style={{ fontSize:13, marginBottom:5 }}><b>{tSlot(slot.type)}</b> <span style={{ color:SUB }}>{DAYS_FR[slot.day]} {slot.startTime}–{slot.endTime}</span></div>
                                    <div style={{ display:"flex", gap:4, flexWrap:"wrap" }}>
                                        {Array.from({ length:course.totalWeeks || 14 }, (_, i) => { const w = i + 1, on = !!progress?.[String(w)]?.[slot.id], d = weekStart(w), date = d ? d.toLocaleDateString(loc(), { day:"numeric", month:"short" }) : "";
                                            return <button key={w} type="button" role="checkbox" aria-checked={on} aria-label={`${tSlot(slot.type)}, ${tr("timetable_week")} ${w}${date ? `, ${date}` : ""}`} title={date} onClick={() => onToggleSession(course.id, w, slot.id)}
                                                           style={{ width:28, height:28, padding:0, borderRadius:6, border:`1px solid ${isNow(w) ? WINE : "rgba(74,24,48,0.25)"}`, outline: isNow(w) ? `1px solid ${WINE}` : "none", background: on ? `color-mix(in srgb, ${course.color} 60%, #fff)` : "#fff", color:INK, fontSize:12, fontWeight: on || isNow(w) ? 700 : 400, cursor:"pointer" }}>{on ? "✓" : w}</button>; })}
                                    </div>
                                </div>
                            ))}
                    </div>
                </div>
            </div>
        </section>
    );
}
