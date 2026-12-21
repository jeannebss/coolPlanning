import { useState } from "react";
import { courseGrade, gradeColor, semesterStats } from "../lib/courses.js";
import { L } from "../lib/i18n.js";
import { FONT_HEAD } from "../lib/theme.js";

// ── SemestersPanel: degree average across semesters + "end the semester" ─────
// Past semesters are archived in data.semesters (courses, exams, progress kept as-is).

const fmt = g => g == null ? "—" : g.toFixed(2);

export function SemestersPanel({ semesters, current: cur, courses, exams, onEndSemester, onUpdateCurrent, onUpdateArchivedCourse, onDeleteSemester, onUpdateSemester, s, t }) {
    const current = { ...cur, program: cur.program || "Master" };
    const programs = [...new Set([current.program, ...semesters.map(x => x.program)].filter(Boolean))];
    const [program, setProgram] = useState(current.program || programs[0] || "Master");
    const [open, setOpen] = useState(null);       // expanded archived semester id
    const [ending, setEnding] = useState(false);
    const [showLoose, setShowLoose] = useState(false); // history not tied to a degree
    const [form, setForm] = useState({ name:"", program:"", nextName:"", nextProgram:"" });

    const curStats = semesterStats(courses, exams);
    const rows = [
        ...semesters.map(x => ({ ...x, stats:semesterStats(x.courses, x.exams || []), archived:true })),
        { id:"current", name:current.name || L("Semestre en cours", "Current semester"), program:current.program, stats:curStats, archived:false },
    ];
    const inProgram = rows.filter(r => (r.program || "") === program);
    const loose = rows.filter(r => r.archived && !r.program);
    // degree average = every graded course of the degree, weighted by ECTS
    const all = inProgram.flatMap(r => r.stats.graded);
    const credits = all.reduce((a, x) => a + x.credits, 0);
    const avg = credits ? all.reduce((a, x) => a + x.g * x.credits, 0) / credits : null;
    const passed = all.filter(x => x.g >= 4).reduce((a, x) => a + x.credits, 0);

    const renderRow = r => {
        const isOpen = open === r.id;
        return (
            <div key={r.id} style={{ borderRadius:14, background:t.inp, overflow:"hidden" }}>
                <div style={{ display:"flex", alignItems:"center", gap:10, padding:"8px 12px", flexWrap:"wrap" }}>
                    {r.archived
                        ? <button type="button" onClick={() => setOpen(isOpen ? null : r.id)} aria-expanded={isOpen} style={{ border:"none", background:"none", color:t.text, fontWeight:600, fontSize:13, cursor:"pointer", padding:0 }}>{isOpen ? "▾" : "▸"} {r.name}</button>
                        : <span style={{ display:"flex", alignItems:"center", gap:6 }}>
                            <input value={current.name || ""} onChange={e => onUpdateCurrent({ name:e.target.value })} placeholder={L("Nom du semestre (MA1…)", "Semester name (MA1…)")} aria-label={L("Nom du semestre en cours", "Current semester name")}
                                   style={{ ...s.input, width:170, padding:"4px 10px", fontSize:13, fontWeight:600 }} />
                            <input value={cur.program ?? ""} onChange={e => { onUpdateCurrent({ program:e.target.value }); if (e.target.value.trim()) setProgram(e.target.value.trim()); }} placeholder="Master" list="programs-list" aria-label={L("Cursus du semestre en cours", "Current semester degree")}
                                   style={{ ...s.input, width:110, padding:"4px 10px", fontSize:12 }} />
                            <span style={{ fontSize:10, padding:"2px 8px", borderRadius:999, background:`rgba(${t.acc},0.16)`, color:`rgb(${t.accHi})` }}>{L("en cours", "current")}</span>
                          </span>}
                    <span style={{ fontSize:11, color:t.textDim }}>{r.stats.graded.length}/{r.stats.count} {L("notés", "graded")} · {r.stats.credits} ECTS</span>
                    <span style={{ marginLeft:"auto", fontFamily:FONT_HEAD, fontSize:16, color: r.stats.avg == null ? t.textDim : gradeColor(r.stats.avg) }}>{fmt(r.stats.avg)}</span>
                    {r.archived && <button type="button" className="db" title={L("Supprimer ce semestre", "Delete this semester")} onClick={() => onDeleteSemester(r.id)} style={s.delBtn}>✕</button>}
                </div>
                {r.archived && isOpen && (
                    <div className="fu" style={{ padding:"4px 12px 10px", display:"grid", gap:4 }}>
                        <label style={{ display:"flex", alignItems:"center", gap:8, fontSize:11, color:t.textSub, marginBottom:4 }}>{L("Cursus", "Degree")}
                            <input defaultValue={r.program || ""} list="programs-list" placeholder={L("aucun", "none")} aria-label={L(`Cursus de ${r.name}`, `${r.name} degree`)}
                                   onBlur={e => { const v = e.target.value.trim(); if (v !== (r.program || "")) onUpdateSemester(r.id, { program:v }); }}
                                   style={{ ...s.input, width:130, padding:"3px 8px", fontSize:12 }} />
                        </label>
                        {r.courses.length === 0 && <span style={{ fontSize:12, color:t.textDim }}>{L("Aucun cours", "No courses")}</span>}
                        {r.courses.map(c => {
                            const g = courseGrade(c, r.exams || []);
                            return (
                                <div key={c.id} style={{ display:"flex", alignItems:"center", gap:8, fontSize:12, color:t.text }}>
                                    <span>{c.emoji}</span><span style={{ flex:1, minWidth:0 }}>{c.name}</span>
                                    <span style={{ color:t.textDim }}>{c.credits || 0} ECTS</span>
                                    <input type="number" min="1" max="6" step="0.25" defaultValue={c.grade ?? (g != null ? +g.toFixed(2) : "")} aria-label={L(`Note de ${c.name}`, `${c.name} grade`)}
                                           onBlur={e => { const v = e.target.value === "" ? null : Math.max(1, Math.min(6, +e.target.value)); if (v !== (c.grade ?? null)) onUpdateArchivedCourse(r.id, c.id, { grade:v }); }}
                                           style={{ ...s.input, width:72, padding:"3px 8px", fontSize:12, color: g == null ? t.text : gradeColor(g) }} />
                                </div>
                            );
                        })}
                    </div>
                )}
            </div>
        );
    };

    const startEnding = () => {
        setForm({ name: current.name || "", program: current.program || "Master", nextName:"", nextProgram: current.program || "Master" });
        setEnding(true);
    };
    const confirmEnd = e => {
        e.preventDefault();
        if (!form.name.trim()) return;
        onEndSemester({ name:form.name.trim(), program:form.program.trim(), nextName:form.nextName.trim(), nextProgram:form.nextProgram.trim() || form.program.trim() || "Master" });
        setProgram(form.nextProgram.trim() || form.program.trim() || "Master");
        setEnding(false);
    };
    const field = (key, label, ph, list) => (
        <label style={{ display:"grid", gap:4, fontSize:11, color:t.textSub, flex:"1 1 150px" }}>{label}
            <input value={form[key]} onChange={e => setForm({ ...form, [key]:e.target.value })} placeholder={ph} list={list} style={s.input} />
        </label>
    );

    return (
        <section className="glass up" aria-label={L("Parcours", "Degree")} style={{ ...s.card, padding:"16px 20px", marginBottom:18 }}>
            <datalist id="programs-list">{["Bachelor", "Master", ...programs].filter((v, i, a) => a.indexOf(v) === i).map(p => <option key={p} value={p} />)}</datalist>
            <div style={{ display:"flex", alignItems:"center", gap:10, flexWrap:"wrap", marginBottom:12 }}>
                <h2 style={{ margin:0, fontFamily:FONT_HEAD, fontWeight:500, fontSize:18, color:t.text }}>{L("Mon", "My")} <span className="em">{L("parcours", "degree")}</span></h2>
                <div style={{ display:"flex", gap:6, flexWrap:"wrap" }}>
                    {(programs.length ? programs : [program]).map(p => (
                        <button key={p} type="button" className="pill" aria-pressed={p === program} onClick={() => setProgram(p)}
                                style={{ padding:"4px 12px", borderRadius:999, fontSize:12, cursor:"pointer", border:`1px solid ${p === program ? "transparent" : t.inpBdr}`, background: p === program ? t.btn : "transparent", color: p === program ? t.btnInk : t.textSub, fontWeight:600 }}>{p}</button>
                    ))}
                </div>
                <button type="button" className="pill" onClick={startEnding} style={{ marginLeft:"auto", padding:"6px 14px", borderRadius:999, border:`1px solid ${t.inpBdr}`, background:t.inp, color:t.text, fontSize:12, cursor:"pointer" }}>
                    🎓 {L("Terminer le semestre…", "End the semester…")}
                </button>
            </div>

            {ending && (
                <form onSubmit={confirmEnd} className="fu" style={{ display:"grid", gap:10, padding:14, borderRadius:16, background:t.inp, marginBottom:14 }}>
                    <div style={{ fontSize:12, color:t.textSub }}>
                        {L(`Les ${courses.length} cours et ${exams.length} échéances actuels passent dans l'historique, avec leurs notes. La liste repart à zéro pour le nouveau semestre.`,
                           `The current ${courses.length} courses and ${exams.length} deadlines move to the history with their grades. The list starts empty for the new semester.`)}
                    </div>
                    <div style={{ display:"flex", gap:10, flexWrap:"wrap" }}>
                        {field("name", L("Semestre terminé", "Finished semester"), "BA6", null)}
                        {field("program", L("Cursus", "Degree"), "Bachelor", "programs-list")}
                    </div>
                    <div style={{ display:"flex", gap:10, flexWrap:"wrap" }}>
                        {field("nextName", L("Nouveau semestre", "New semester"), "MA1", null)}
                        {field("nextProgram", L("Cursus", "Degree"), "Master", "programs-list")}
                    </div>
                    <div style={{ display:"flex", gap:8, justifyContent:"flex-end" }}>
                        <button type="button" onClick={() => setEnding(false)} style={{ padding:"7px 14px", borderRadius:999, border:`1px solid ${t.inpBdr}`, background:"transparent", color:t.textSub, fontSize:12, cursor:"pointer" }}>{L("Annuler", "Cancel")}</button>
                        <button type="submit" className="bg" disabled={!form.name.trim()} style={{ ...s.addBtn, opacity: form.name.trim() ? 1 : 0.5 }}>{L("Archiver et commencer", "Archive and start")}</button>
                    </div>
                </form>
            )}

            <div style={{ display:"flex", gap:28, flexWrap:"wrap", alignItems:"flex-end", marginBottom:12 }}>
                <div>
                    <div style={{ fontSize:11, color:t.textSub }}>{L(`Moyenne ${program}`, `${program} average`)}</div>
                    <div style={{ fontFamily:FONT_HEAD, fontSize:38, fontWeight:300, letterSpacing:"-0.03em", lineHeight:1.05, color: avg == null ? t.textDim : gradeColor(avg) }}>{fmt(avg)}</div>
                </div>
                <div style={{ fontSize:12, color:t.textSub, display:"grid", gap:2 }}>
                    <span>{L("ECTS réussis", "ECTS passed")} : <b style={{ color:t.text }}>{passed}</b></span>
                    <span>{L("Cours notés", "Graded courses")} : <b style={{ color:t.text }}>{all.length}</b> · {inProgram.length} {L("semestre(s)", "semester(s)")}</span>
                </div>
            </div>

            <div style={{ display:"grid", gap:6 }}>
                {inProgram.map(renderRow)}
            </div>
            {loose.length > 0 && (
                <div style={{ marginTop:10 }}>
                    <button type="button" onClick={() => setShowLoose(v => !v)} aria-expanded={showLoose}
                            style={{ border:"none", background:"none", padding:"4px 0", color:t.textSub, fontSize:12, cursor:"pointer" }}>
                        {showLoose ? "▾" : "▸"} {L(`Historique sans cursus (${loose.length})`, `History with no degree (${loose.length})`)}
                    </button>
                    {showLoose && <div className="fu" style={{ display:"grid", gap:6, marginTop:4 }}>{loose.map(renderRow)}</div>}
                </div>
            )}
            <p style={{ margin:"10px 0 0", fontSize:11, color:t.textDim }}>
                {L("Moyenne pondérée par les crédits ECTS, sur tous les semestres du cursus (en cours compris). Une note ≥ 4 valide les crédits. Les notes des semestres archivés restent modifiables.",
                   "Average weighted by ECTS credits over every semester of the degree (current one included). A grade ≥ 4 passes the credits. Archived grades stay editable.")}
            </p>
        </section>
    );
}
