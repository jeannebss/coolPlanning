import { useState } from "react";
import { gradeColor, gradePartsStats, partGrade6 } from "../lib/courses.js";
import { L } from "../lib/i18n.js";
import { uid } from "../lib/utils.js";

// ── GradeParts: what the final grade of a course is made of (in %) ────────────
// e.g. Midterm 30 % · Project 20 % · Final 50 %. Each part gets its grade when known.

export function GradeParts({ course, onUpdateCourse, s, t }) {
    const parts = course.gradeParts || [];
    const [name, setName] = useState(""); const [pct, setPct] = useState(""); const [grade, setGrade] = useState(""); const [outOf, setOutOf] = useState("6");
    const save = list => onUpdateCourse(course.id, { gradeParts:list });
    const patch = (id, p) => save(parts.map(x => x.id === id ? { ...x, ...p } : x));
    const num = (v, min, max) => v === "" ? null : Math.max(min, Math.min(max, Number(v)));
    const add = e => {
        e.preventDefault();
        if (!name.trim() || !(Number(pct) > 0)) return;
        const max = Number(outOf) > 0 ? Number(outOf) : 6;
        save([...parts, { id:uid(), name:name.trim(), pct:num(pct, 0, 100), outOf:max, grade:max === 6 ? num(grade, 1, 6) : num(grade, 0, max) }]);
        setName(""); setPct(""); setGrade(""); // keep "out of" for the next part
    };
    const total = parts.reduce((a, p) => a + (Number(p.pct) || 0), 0);
    const st = gradePartsStats(parts);
    const cell = { ...s.input, padding:"4px 8px", fontSize:12 };
    const max = p => Number(p.outOf) > 0 ? Number(p.outOf) : 6;

    return (
        <div style={{ padding:"10px 14px", borderBottom:`1px solid ${t.divider}`, fontSize:12, color:t.textSub }}>
            <div style={{ display:"flex", alignItems:"center", gap:8, flexWrap:"wrap", marginBottom:6 }}>
                <span style={{ fontWeight:600, color:t.text }}>📊 {L("Composition de la note", "Grade breakdown")}</span>
                {parts.length > 0 && <span style={{ fontSize:11, color: total === 100 ? t.textDim : "#fbbf24" }}>
                    {total} % {total !== 100 && L(total < 100 ? `· il manque ${100 - total} %` : "· plus de 100 %", total < 100 ? `· ${100 - total} % missing` : "· over 100 %")}
                </span>}
            </div>
            {parts.map(p => (
                <div key={p.id} style={{ display:"flex", alignItems:"center", gap:6, marginBottom:4 }}>
                    <input defaultValue={p.name} onBlur={e => e.target.value.trim() && e.target.value.trim() !== p.name && patch(p.id, { name:e.target.value.trim() })} aria-label={L("Nom", "Name")} style={{ ...cell, width:"auto", flex:"1 1 auto", minWidth:0 }} />
                    <input type="number" min="0" max="100" defaultValue={p.pct ?? ""} onBlur={e => { const v = num(e.target.value, 0, 100); if (v !== p.pct) patch(p.id, { pct:v }); }} aria-label={L(`% de ${p.name}`, `${p.name} %`)} style={{ ...cell, width:62, flex:"0 0 62px" }} />
                    <span>%</span>
                    <input type="number" min={max(p) === 6 ? 1 : 0} max={max(p)} step="any" defaultValue={p.grade ?? ""} placeholder={L("note", "grade")} onBlur={e => { const v = max(p) === 6 ? num(e.target.value, 1, 6) : num(e.target.value, 0, max(p)); if (v !== (p.grade ?? null)) patch(p.id, { grade:v }); }}
                           aria-label={L(`Note de ${p.name}`, `${p.name} grade`)} style={{ ...cell, width:70, flex:"0 0 70px", fontWeight:700, color: p.grade == null ? t.text : gradeColor(partGrade6(p)) }} />
                    <span>/</span>
                    <input type="number" min="1" step="any" defaultValue={max(p)} onBlur={e => { const v = Number(e.target.value) > 0 ? Number(e.target.value) : 6; if (v !== max(p)) patch(p.id, { outOf:v }); }}
                           aria-label={L(`${p.name} : note sur`, `${p.name}: out of`)} title={L("Note sur… (6 par défaut)", "Out of… (6 by default)")} style={{ ...cell, width:56, flex:"0 0 56px" }} />
                    <span style={{ width:40, flex:"0 0 40px", fontSize:11, color: p.grade != null && max(p) !== 6 ? gradeColor(partGrade6(p)) : "transparent" }}>{p.grade != null && max(p) !== 6 ? `= ${partGrade6(p).toFixed(2)}` : ""}</span>
                    <button type="button" className="db" onClick={() => save(parts.filter(x => x.id !== p.id))} title={L("Supprimer", "Delete")} style={{ ...s.delBtn, width:34, flex:"0 0 34px" }}>✕</button>
                </div>
            ))}
            <form onSubmit={add} style={{ display:"flex", alignItems:"center", gap:6, marginTop:4 }}>
                <input value={name} onChange={e => setName(e.target.value)} placeholder={L("Midterm, projet, final…", "Midterm, project, final…")} aria-label={L("Nouvelle partie de la note", "New grade part")} style={{ ...cell, width:"auto", flex:"1 1 auto", minWidth:0 }} />
                <input type="number" min="0" max="100" value={pct} onChange={e => setPct(e.target.value)} placeholder={parts.length && total < 100 ? String(100 - total) : "%"} aria-label="%" style={{ ...cell, width:62, flex:"0 0 62px" }} />
                <span>%</span>
                <input type="number" min="0" step="any" value={grade} onChange={e => setGrade(e.target.value)} placeholder={L("note", "grade")} aria-label={L("Note (facultatif)", "Grade (optional)")} style={{ ...cell, width:70, flex:"0 0 70px" }} />
                <span>/</span>
                <input type="number" min="1" step="any" value={outOf} onChange={e => setOutOf(e.target.value)} aria-label={L("Note sur", "Out of")} title={L("Note sur… (6 par défaut)", "Out of… (6 by default)")} style={{ ...cell, width:56, flex:"0 0 56px" }} />
                <span style={{ width:40, flex:"0 0 40px" }} />
                <button type="submit" aria-label={L("Ajouter la partie", "Add the part")} style={{ ...cell, width:34, flex:"0 0 34px", cursor:"pointer", color:t.text, opacity: name.trim() && Number(pct) > 0 ? 1 : 0.5 }}>+</button>
            </form>
            {st && (
                <div style={{ marginTop:8, display:"flex", gap:14, flexWrap:"wrap", fontSize:11 }}>
                    <span>{L("Note actuelle", "Current grade")} : <b style={{ color:gradeColor(st.current) }}>{st.current.toFixed(2)}</b> <span style={{ color:t.textDim }}>({L(`sur ${st.pctDone} % noté`, `over ${st.pctDone} % graded`)})</span></span>
                    {st.needed != null && (
                        <span>{L(`Pour avoir 4 : `, `To get a 4: `)}
                            <b style={{ color: st.needed > 6 ? "#f87171" : st.needed <= 1 ? "#34d399" : t.text }}>
                                {st.needed > 6 ? L("plus atteignable", "out of reach") : st.needed <= 1 ? L("déjà assuré", "already safe") : `${(Math.ceil(st.needed * 4) / 4).toFixed(2)}`}
                            </b> {st.needed > 1 && st.needed <= 6 && L(`de moyenne sur les ${st.pctLeft} % restants`, `average on the remaining ${st.pctLeft} %`)}
                        </span>
                    )}
                </div>
            )}
        </div>
    );
}
