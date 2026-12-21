import { useState } from "react";
import { COURSE_COLORS, DAYS_FR, EXAM_TYPES, TIMETABLE_TYPES } from "../lib/constants.js";
import { courseGrade, gradeColor } from "../lib/courses.js";
import { L, _LANG, tr } from "../lib/i18n.js";
import { dateToKey, getTodayKey, localDate, relDayLabel, tSlot, toMonday, uid } from "../lib/utils.js";

// ── ChecklistAddItem ──────────────────────────────────────────────────────────

function ChecklistAddItem({ examId, checklist, onUpdateExam, s }) {
    const [text, setText] = useState("");
    return (
        <input
            style={{ ...s.input, width:"100%", fontSize:11, padding:"4px 8px", marginTop:4 }}
            value={text}
            onChange={e=>setText(e.target.value)}
            onKeyDown={e=>{ if(e.key==="Enter"&&text.trim()){ onUpdateExam(examId,{checklist:[...checklist,{id:uid(),text:text.trim(),done:false}]}); setText(""); } }}
            placeholder={tr("add_step_ph")}
        />
    );
}

function GradesSummary({ courses, exams, t, s }) {
    const graded = courses.map(c => ({ c, g:courseGrade(c, exams) })).filter(x => x.g != null);
    if (!graded.length) return null;
    const credits = x => Number(x.c.credits) || 0;
    const totalCred = graded.reduce((a,x)=>a+credits(x), 0);
    const avg = totalCred ? graded.reduce((a,x)=>a + x.g*credits(x), 0) / totalCred : null;
    const acquired = graded.filter(x => x.g >= 4).reduce((a,x)=>a+credits(x), 0);
    const allCred = courses.reduce((a,c)=>a + (Number(c.credits)||0), 0);
    return (
        <div className="gc" style={{ ...s.card, marginBottom:18, padding:"14px 18px", display:"flex", gap:22, alignItems:"center", flexWrap:"wrap" }}>
            <div>
                <div style={{ fontSize:10, color:t.textDim, fontWeight:700, textTransform:"uppercase", letterSpacing:"0.8px" }}>🎯 {L("Moyenne pondérée (ECTS)","Weighted average (ECTS)")}</div>
                <div style={{ fontSize:26, fontWeight:900, color:gradeColor(avg) }}>{avg != null ? avg.toFixed(2) : "—"}</div>
            </div>
            <div style={{ fontSize:12, color:t.textSub }}>
                <div>{L("ECTS réussis","ECTS passed")} : <strong style={{ color:t.text }}>{acquired}</strong> / {allCred}</div>
                <div>{L("Cours notés","Graded courses")} : <strong style={{ color:t.text }}>{graded.length}</strong> / {courses.length}</div>
            </div>
            <div style={{ display:"flex", gap:6, flexWrap:"wrap", flex:1, justifyContent:"flex-end" }}>
                {graded.sort((a,b)=>b.g-a.g).map(x => (
                    <span key={x.c.id} title={`${x.c.name} · ${x.c.credits} ECTS`} style={{ fontSize:11, padding:"3px 9px", borderRadius:20, background:gradeColor(x.g)+"18", color:gradeColor(x.g), border:`1px solid ${gradeColor(x.g)}40` }}>
                        {x.c.emoji} {x.c.name.length > 14 ? x.c.name.slice(0,13)+"…" : x.c.name} <strong>{x.g.toFixed(2)}</strong>
                    </span>
                ))}
            </div>
        </div>
    );
}

export function CoursesView({ courses, courseProgress, exams, onAddCourse, onUpdateCourse, onDeleteCourse, onToggleSession, onAddExam, onPlanRevisions, onUpdateExam, onDeleteExam, data, s, t }) {
    const [editingExam, setEditingExam] = useState(null);
    const [ePlanRev, setEPlanRev] = useState(true);
    const [eGrade, setEGrade] = useState(""); const [eWeight, setEWeight] = useState("");
    const [selId,          setSelId]        = useState(courses[0]?.id||null);
    const [showAddCourse,  setShowCourse]   = useState(false);
    const [showAddExam,    setShowExam]     = useState(false);
    const [editingCourse,  setEditCourse]   = useState(null);
    const [cName, setCName]   = useState(""); const [cColor, setCColor] = useState(COURSE_COLORS[0]);
    const [cEmoji,setCEmoji]  = useState("📚"); const [cCreds, setCCreds] = useState(3);
    const [cSemStart,setCStart] = useState(()=>{ const d=new Date(); d.setDate(d.getDate()-((d.getDay()+6)%7)); return dateToKey(d); });
    const [cWeeks,  setCWeeks] = useState(14); const [cSlots, setCSlots] = useState([]);
    const [eName,setEName]=useState(""); const [eCourseId,setECid]=useState(""); const [eDate,setEDate]=useState("");
    const [eTime,setETime]=useState("08:00"); const [eType,setEType]=useState("exam"); const [eLoc,setELoc]=useState(""); const [eNote,setENote]=useState("");

    const today    = getTodayKey();
    const upcoming = exams.filter(e=>e.date>=today).sort((a,b)=>a.date.localeCompare(b.date)).slice(0,12);

    // ── Study hours from Pomodoro on tasks linked to courses ──
    const studyMinsByCourse = {};
    Object.values(data.days||{}).forEach(dv=>{
        (dv?.goals||[]).forEach(g=>{ if(g.courseId&&g.pomodoroMins>0) studyMinsByCourse[g.courseId]=(studyMinsByCourse[g.courseId]||0)+g.pomodoroMins; });
    });
    const fmtStudy = mins => mins>=60 ? `${Math.floor(mins/60)}h${mins%60>0?String(mins%60).padStart(2,"0"):""}` : `${mins}min`;
    const sel      = courses.find(c=>c.id===selId);

    const resetCourse = ()=>{ setCName(""); setCColor(COURSE_COLORS[0]); setCEmoji("📚"); setCCreds(3); setCWeeks(14); setCSlots([]); setEditCourse(null); };
    const pct = (course) => {
        const total = (course.timetable?.length||0)*(course.totalWeeks||14); if(!total) return 0;
        let done=0;
        for(let w=1;w<=(course.totalWeeks||14);w++){ const p=courseProgress?.[course.id]?.[String(w)]||{}; for(const slot of (course.timetable||[])) if(p[slot.id]) done++; }
        return Math.round(done/total*100);
    };
    const isUpToDate = (course) => {
        if (!course.semesterStart || !course.timetable?.length) return false;
        const now = new Date();
        const start = toMonday(localDate(course.semesterStart));
        let hasPast = false;
        for (let w = 1; w <= (course.totalWeeks||14); w++) {
            for (let si = 0; si < course.timetable.length; si++) {
                const slot = course.timetable[si];
                const sessDate = new Date(start.getTime());
                sessDate.setDate(start.getDate() + (w-1)*7 + slot.day);
                // utilise l'heure de fin réelle si disponible, sinon fin de journée
                if (slot.endTime) {
                    const [h, m] = slot.endTime.split(":").map(Number);
                    sessDate.setHours(h, m, 0, 0);
                } else {
                    sessDate.setHours(23, 59, 59, 999);
                }
                if (sessDate > now) continue;
                hasPast = true;
                if (!(courseProgress?.[course.id]?.[String(w)]?.[slot.id])) return false;
            }
        }
        return hasPast;
    };
    const isCourseEnded = (course) => {
        if (!course.semesterStart || !course.timetable?.length) return false;
        const now = new Date();
        const start = toMonday(localDate(course.semesterStart));
        const lastDay = Math.max(...course.timetable.map(s=>s.day));
        const lastDate = new Date(start.getTime());
        lastDate.setDate(start.getDate() + ((course.totalWeeks||14)-1)*7 + lastDay);
        lastDate.setHours(23, 59, 59, 999);
        return now > lastDate;
    };
    const hasFutureExam = (courseId) => exams.some(e=>e.courseId===courseId && e.date>=today);

    const saveCourse = ()=>{
        if(!cName.trim()) return;
        const cd={name:cName.trim(),color:cColor,emoji:cEmoji,credits:+cCreds,semesterStart:cSemStart,totalWeeks:+cWeeks,timetable:cSlots};
        if(editingCourse){ onUpdateCourse(editingCourse.id,cd); } else { const nc={...cd,id:uid()}; onAddCourse(nc); setSelId(nc.id); }
        setShowCourse(false); resetCourse();
    };
    const resetExamForm = () => { setShowExam(false); setEditingExam(null); setEName(""); setEDate(""); setELoc(""); setENote(""); setECid(""); setEGrade(""); setEWeight(""); setEPlanRev(true); };
    const openNewExam = () => { resetExamForm(); setShowExam(true); };
    const openEditExam = exam => {
        setEditingExam(exam); setEName(exam.name); setECid(exam.courseId||""); setEDate(exam.date); setETime(exam.time||"08:00");
        setEType(exam.type||"exam"); setELoc(exam.location||""); setENote(exam.note||"");
        setEGrade(exam.grade ?? ""); setEWeight(exam.weight ?? ""); setShowExam(true);
    };
    const saveExam = ()=>{
        if(!eName.trim()||!eDate) return;
        const fields = { name:eName.trim(), courseId:eCourseId, date:eDate, time:eTime, type:eType, location:eLoc, note:eNote,
            grade: eGrade === "" ? null : Number(eGrade), weight: eWeight === "" ? null : Number(eWeight) };
        if (editingExam) onUpdateExam(editingExam.id, fields);
        else onAddExam({ id:uid(), ...fields }, ePlanRev && eDate > today);
        resetExamForm();
    };

    return (
        <div className="fi">
            {/* Upcoming exams */}
            {upcoming.length>0 && (
                <div className="gc" style={{ ...s.card, marginBottom:18 }}>
                    <div style={s.cardHead}>
                        <span style={s.cardTitle}>{tr("upcoming_dl")}</span>
                        <button onClick={openNewExam} style={{ fontSize:11, padding:"4px 12px", borderRadius:8, border:"1px solid rgba(var(--acc),0.4)", background:"rgba(var(--acc),0.1)", color:"rgb(var(--acc-hi))", cursor:"pointer" }}>{tr("add_exam_btn")}</button>
                    </div>
                    <div style={{ padding:"10px 14px", display:"flex", flexDirection:"column", gap:6 }}>
                        {upcoming.map(exam=>{
                            const et=EXAM_TYPES.find(e=>e.id===exam.type), course=courses.find(c=>c.id===exam.courseId);
                            const diff=Math.round((new Date(exam.date+"T12:00:00")-new Date(today+"T12:00:00"))/86400000);
                            const urg=diff===0?"#f87171":diff<=3?"#f97316":diff<=7?"#fbbf24":"#34d399";
                            return (
                                <div key={exam.id} style={{ display:"flex", alignItems:"center", gap:10, padding:"8px 12px", borderRadius:10, background:urg+"0e", border:`1px solid ${urg}33` }}>
                                    <span style={{ fontSize:15 }}>{et?.emoji||"📋"}</span>
                                    <div style={{ flex:1, minWidth:0 }}>
                                        <div style={{ fontSize:12, fontWeight:700, color:t.text }}>{exam.name}</div>
                                        {course&&<div style={{ fontSize:10, color:course.color }}>{course.emoji} {course.name}</div>}
                                        {exam.location&&<div style={{ fontSize:10, color:t.textDim }}>📍 {exam.location}</div>}
                                    </div>
                                    <div style={{ textAlign:"right", flexShrink:0 }}>
                                        <div style={{ fontSize:11, fontWeight:700, color:urg }}>{diff===0?tr("course_today"):diff===1?tr("course_tomorrow"):`${tr("course_in")} ${diff}${tr("course_days")}`}</div>
                                        <div style={{ fontSize:10, color:t.textDim }}>{new Date(exam.date+"T12:00:00").toLocaleDateString(_LANG==="fr"?"fr-FR":"en-US",{day:"2-digit",month:"short"})}{exam.time&&` · ${exam.time}`}</div>
                                        {(exam.checklist||[]).length>0 && (
                                            <div style={{ fontSize:9, color:t.textDim, marginTop:2 }}>
                                                {exam.checklist.filter(i=>i.done).length}/{exam.checklist.length} {tr("steps_lbl").toLowerCase()}
                                            </div>
                                        )}
                                    </div>
                                    <button onClick={()=>openEditExam(exam)} title={L("Modifier","Edit")} style={{ ...s.delBtn, color:t.textSub, opacity:0.5 }}>✏️</button>
                                    <button onClick={()=>onDeleteExam(exam.id)} className="db" style={{ ...s.delBtn, opacity:0.3 }}>✕</button>
                                </div>
                            );
                        })}
                    </div>
                </div>
            )}

            <GradesSummary courses={courses} exams={exams} t={t} s={s} />

            <div style={{ display:"grid", gridTemplateColumns:"220px 1fr", gap:18, alignItems:"start" }}>
                {/* Left: course list */}
                <div style={{ display:"flex", flexDirection:"column", gap:6 }}>
                    <button className="bg" onClick={()=>{ resetCourse(); setShowCourse(true); }} style={{ ...s.addBtn, width:"100%", fontSize:12, marginBottom:2 }}>{tr("new_course")}</button>
                    {!upcoming.length&&<button onClick={openNewExam} style={{ width:"100%",padding:"7px",borderRadius:10,border:"1px dashed rgba(var(--acc),0.3)",background:"transparent",color:"rgb(var(--acc))",fontSize:11,cursor:"pointer" }}>{tr("add_deadline")}</button>}
                    {(() => {
                        const active = courses.filter(c=>!isCourseEnded(c)||hasFutureExam(c.id));
                        const hist   = courses.filter(c=>isCourseEnded(c)&&!hasFutureExam(c.id));
                        const renderCard = (course) => {
                            const p=pct(course), isSel=course.id===selId, upToDate=isUpToDate(course), ended=isCourseEnded(course);
                            return (
                                <button key={course.id} onClick={()=>setSelId(course.id)} style={{ padding:"10px 12px", borderRadius:10, border:`1px solid ${isSel?course.color+"55":upToDate?"rgba(52,211,153,0.3)":t.cardBdr}`, background:isSel?course.color+"18":ended?"transparent":t.card, cursor:"pointer", textAlign:"left", transition:"all 0.15s", opacity:ended?0.7:1 }}>
                                    <div style={{ display:"flex", alignItems:"center", gap:8 }}>
                                        <span style={{ fontSize:16 }}>{course.emoji}</span>
                                        <div style={{ flex:1, minWidth:0 }}>
                                            <div style={{ fontSize:12, fontWeight:600, color:isSel?course.color:ended?t.textSub:t.text, overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap" }}>{course.name}</div>
                                            <div style={{ fontSize:10, color:t.textDim }}>{course.credits} {tr("ects_lbl")} · {p}%{studyMinsByCourse[course.id]?` · 🍅 ${fmtStudy(studyMinsByCourse[course.id])}`:""}</div>
                                        </div>
                                        {upToDate && <span title={tr("up_to_date")} style={{ fontSize:13, color:"#34d399", flexShrink:0 }}>✓</span>}
                                    </div>
                                    <div style={{ marginTop:6, height:3, borderRadius:2, background:t.progressBg }}><div className="pb" style={{ height:"100%", width:`${p}%`, background:upToDate?"#34d399":course.color, borderRadius:2 }}/></div>
                                </button>
                            );
                        };
                        return (
                            <>
                                {active.map(renderCard)}
                                {!active.length&&!hist.length&&<div style={{ textAlign:"center", color:t.textDim, fontSize:12, padding:"20px 10px" }}>{tr("add_subjects")}</div>}
                                {hist.length>0&&(
                                    <div style={{ marginTop:6 }}>
                                        <div style={{ fontSize:9, color:t.textTiny, fontWeight:700, textTransform:"uppercase", letterSpacing:"0.8px", padding:"8px 4px 4px" }}>{tr("hdr_history")} ({hist.length})</div>
                                        {hist.map(renderCard)}
                                    </div>
                                )}
                            </>
                        );
                    })()}
                </div>

                {/* Right: selected course */}
                {sel ? (
                    <div className="gc" style={s.card}>
                        <div style={{ ...s.cardHead, gap:8 }}>
                            <span style={{ fontSize:20 }}>{sel.emoji}</span>
                            <span style={{ ...s.cardTitle, flex:1, fontSize:14, fontWeight:700, color:sel.color }}>{sel.name}</span>
                            <span style={{ fontSize:11, color:t.textDim }}>{sel.credits} {tr("ects_lbl")} · {sel.totalWeeks} {tr("weeks_short")}</span>
                            {studyMinsByCourse[sel.id]>0 && <span style={{ fontSize:11, padding:"2px 8px", borderRadius:20, background:"rgba(168,139,250,0.12)", color:"rgb(var(--acc-mid))", border:"1px solid rgba(168,139,250,0.3)" }}>🍅 {fmtStudy(studyMinsByCourse[sel.id])}</span>}
                            <button onClick={()=>{ setEditCourse(sel); setCName(sel.name); setCColor(sel.color); setCEmoji(sel.emoji); setCCreds(sel.credits); setCStart(sel.semesterStart||""); setCWeeks(sel.totalWeeks); setCSlots([...(sel.timetable||[])]);  setShowCourse(true); }}
                                    style={{ fontSize:11, padding:"3px 9px", borderRadius:7, border:`1px solid ${t.inpBdr}`, background:"transparent", color:t.textSub, cursor:"pointer" }}>✏️</button>
                            <button onClick={()=>{ onDeleteCourse(sel.id); setSelId(courses.find(c=>c.id!==sel.id)?.id||null); }} className="db" style={{ ...s.delBtn, opacity:0.4, fontSize:14 }}>🗑</button>
                        </div>
                        {(()=>{
                            const computed = courseGrade({ ...sel, grade:null }, exams);
                            const g = courseGrade(sel, exams);
                            return (
                                <div style={{ padding:"8px 14px", borderBottom:`1px solid ${t.divider}`, display:"flex", alignItems:"center", gap:10, flexWrap:"wrap", fontSize:12, color:t.textSub }}>
                                    🎯 {L("Note finale","Final grade")}
                                    <input key={sel.id} type="number" min="1" max="6" step="0.25" defaultValue={sel.grade ?? ""} placeholder={computed != null ? computed.toFixed(2) : "—"}
                                           onBlur={e=>onUpdateCourse(sel.id,{ grade: e.target.value==="" ? null : Number(e.target.value) })}
                                           style={{ ...s.input, width:80, padding:"4px 8px", fontSize:13, fontWeight:700, color:gradeColor(g) }} />
                                    <span style={{ fontSize:11, color:t.textDim }}>
                                        {sel.grade == null && computed != null ? L("calculée à partir des notes d'examens","computed from exam grades") : L("sur 6 — laisse vide pour la calculer depuis les examens","out of 6 — leave empty to compute it from exams")}
                                    </span>
                                </div>
                            );
                        })()}
                        {(sel.timetable?.length||0)>0&&(
                            <div style={{ padding:"8px 14px", borderBottom:`1px solid ${t.divider}`, display:"flex", flexWrap:"wrap", gap:5 }}>
                                {sel.timetable.map(slot=>(
                                    <span key={slot.id} style={{ fontSize:10, padding:"3px 9px", borderRadius:8, background:sel.color+"20", color:sel.color, border:`1px solid ${sel.color}40` }}>
                    {DAYS_FR[slot.day].slice(0,3)} {slot.startTime}–{slot.endTime} · {tSlot(slot.type)}
                  </span>
                                ))}
                            </div>
                        )}
                        <div style={{ overflowX:"auto" }}>
                            <table style={{ width:"100%", borderCollapse:"collapse", fontSize:11 }}>
                                <thead>
                                <tr>
                                    <th style={{ padding:"8px 12px", textAlign:"left", color:t.textDim, fontWeight:600, borderBottom:`1px solid ${t.divider}`, position:"sticky", top:0, background:t.glass, zIndex:1, whiteSpace:"nowrap" }}>{tr("timetable_week")}</th>
                                    <th style={{ padding:"8px 12px", textAlign:"left", color:t.textDim, fontWeight:600, borderBottom:`1px solid ${t.divider}`, position:"sticky", top:0, background:t.glass, zIndex:1 }}>{tr("timetable_date")}</th>
                                    {(sel.timetable||[]).map(slot=>(
                                        <th key={slot.id} style={{ padding:"8px 12px", textAlign:"center", color:sel.color, fontWeight:600, borderBottom:`1px solid ${t.divider}`, position:"sticky", top:0, background:t.glass, zIndex:1, whiteSpace:"nowrap" }}>
                                            {tSlot(slot.type)}<div style={{ fontSize:9, color:t.textDim, fontWeight:400 }}>{DAYS_FR[slot.day].slice(0,3)} {slot.startTime}</div>
                                        </th>
                                    ))}
                                </tr>
                                </thead>
                                <tbody>
                                {Array.from({length:sel.totalWeeks||14},(_,wi)=>{
                                    const wn=wi+1;
                                    const prog=courseProgress?.[sel.id]?.[String(wn)]||{};
                                    const wDate=sel.semesterStart?(()=>{ const d=toMonday(localDate(sel.semesterStart)); d.setDate(d.getDate()+wi*7); return d; })():null;
                                    const wLabel=wDate?wDate.toLocaleDateString(_LANG==="fr"?"fr-FR":"en-US",{day:"2-digit",month:"short"}):"";
                                    const now2=new Date();
                                    const isCur=wDate&&(()=>{ const end=new Date(wDate); end.setDate(end.getDate()+7); return now2>=wDate&&now2<end; })();
                                    return (
                                        <tr key={wn} style={{ background:isCur?sel.color+"0d":"transparent", borderBottom:`1px solid ${t.divider}` }}>
                                            <td style={{ padding:"7px 12px", color:isCur?sel.color:t.textSub, fontWeight:isCur?700:400, whiteSpace:"nowrap" }}>
                                                S{wn} {isCur&&<span style={{ fontSize:9 }}>{tr("today_indicator")}</span>}
                                            </td>
                                            <td style={{ padding:"7px 12px", color:t.textDim, fontSize:10 }}>{wLabel}</td>
                                            {(sel.timetable||[]).map(slot=>(
                                                <td key={slot.id} style={{ padding:"7px 12px", textAlign:"center" }}>
                                                    <input type="checkbox" checked={!!prog[slot.id]} onChange={()=>onToggleSession(sel.id,wn,slot.id)}
                                                           style={{ width:16, height:16, accentColor:sel.color, cursor:"pointer" }} />
                                                </td>
                                            ))}
                                        </tr>
                                    );
                                })}
                                </tbody>
                            </table>
                        </div>
                        {/* Exam checklists for this course */}
                        {exams.filter(e=>e.courseId===sel.id).length>0 && (
                            <div style={{ borderTop:`1px solid ${t.divider}`, padding:"14px 16px" }}>
                                <div style={{ fontSize:12, fontWeight:700, color:t.textSub, marginBottom:10 }}>{tr("exam_prep")}</div>
                                <div style={{ display:"flex", flexDirection:"column", gap:10 }}>
                                    {exams.filter(e=>e.courseId===sel.id).sort((a,b)=>a.date.localeCompare(b.date)).map(exam=>{
                                        const et=EXAM_TYPES.find(x=>x.id===exam.type);
                                        const diff=Math.round((new Date(exam.date+"T12:00:00")-new Date(today+"T12:00:00"))/86400000);
                                        const urg=diff<=0?"#f87171":diff<=3?"#f97316":diff<=7?"#fbbf24":t.textDim;
                                        const checklist=exam.checklist||[];
                                        const doneCount=checklist.filter(i=>i.done).length;
                                        const donePct=checklist.length?Math.round(doneCount/checklist.length*100):0;
                                        return (
                                            <div key={exam.id} style={{ borderRadius:10, border:`1px solid ${t.cardBdr}`, overflow:"hidden" }}>
                                                <div style={{ display:"flex", alignItems:"center", gap:8, padding:"8px 12px", background:t.progressBg }}>
                                                    <span style={{ fontSize:13 }}>{et?.emoji||"📋"}</span>
                                                    <span style={{ flex:1, fontSize:12, fontWeight:700, color:t.text }}>{exam.name}</span>
                                                    <span style={{ fontSize:10, fontWeight:700, color:urg }}>{relDayLabel(diff)}</span>
                                                    {checklist.length>0 && <span style={{ fontSize:10, color:t.textDim }}>{doneCount}/{checklist.length}</span>}
                                                    {exam.grade != null && <span style={{ fontSize:11, fontWeight:800, color:gradeColor(exam.grade) }}>{exam.grade}{exam.weight?<span style={{ fontWeight:400, color:t.textDim }}> ({exam.weight}%)</span>:null}</span>}
                                                    {diff>1 && !exam.revisionsPlanned && <button onClick={()=>onPlanRevisions(exam)} title={L("Ajoute des tâches de révision à J-7, J-5, J-3 et J-1","Adds review tasks on D-7, D-5, D-3 and D-1")} style={{ fontSize:10, padding:"2px 8px", borderRadius:7, border:"1px solid rgba(var(--acc),0.4)", background:"transparent", color:"rgb(var(--acc-mid))", cursor:"pointer" }}>📅 {L("Planifier les révisions","Plan reviews")}</button>}
                                                    {exam.revisionsPlanned && diff>=0 && <span style={{ fontSize:10, color:"rgb(var(--acc-mid))" }} title={L("Tâches de révision ajoutées","Review tasks added")}>📅✓</span>}
                                                    <button onClick={()=>openEditExam(exam)} title={diff<0?L("Ajouter la note","Add grade"):L("Modifier","Edit")} style={{ background:"none", border:"none", cursor:"pointer", fontSize:11, opacity:0.6 }}>{diff<0 && exam.grade==null ? "🎯" : "✏️"}</button>
                                                </div>
                                                {checklist.length>0 && (
                                                    <div style={{ height:3, background:t.progressBg }}>
                                                        <div style={{ height:"100%", width:`${donePct}%`, background:donePct===100?"#34d399":sel.color, transition:"width 0.3s" }}/>
                                                    </div>
                                                )}
                                                <div style={{ padding:"8px 12px" }}>
                                                    {checklist.map(item=>(
                                                        <div key={item.id} style={{ display:"flex", alignItems:"center", gap:7, marginBottom:4 }}>
                                                            <input type="checkbox" checked={item.done} onChange={()=>onUpdateExam(exam.id,{checklist:checklist.map(i=>i.id===item.id?{...i,done:!i.done}:i)})}
                                                                   style={{ width:13, height:13, accentColor:sel.color, cursor:"pointer", flexShrink:0 }}/>
                                                            <span style={{ flex:1, fontSize:11, color:item.done?t.textDim:t.text, textDecoration:item.done?"line-through":"none" }}>{item.text}</span>
                                                            <button onClick={()=>onUpdateExam(exam.id,{checklist:checklist.filter(i=>i.id!==item.id)})}
                                                                    style={{ background:"none", border:"none", color:t.delColor, cursor:"pointer", fontSize:11, opacity:0.35, padding:"1px 3px" }}
                                                                    onMouseEnter={e=>e.currentTarget.style.opacity="1"} onMouseLeave={e=>e.currentTarget.style.opacity="0.35"}>✕</button>
                                                        </div>
                                                    ))}
                                                    <ChecklistAddItem examId={exam.id} checklist={checklist} onUpdateExam={onUpdateExam} s={s}/>
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            </div>
                        )}
                    </div>
                ) : (
                    <div className="gc" style={{ ...s.card, display:"flex", alignItems:"center", justifyContent:"center", color:t.textDim, fontSize:13, minHeight:200 }}>
                        {tr("select_course")}
                    </div>
                )}
            </div>

            {/* Add/edit course modal */}
            {showAddCourse&&(
                <div onClick={e=>{ if(e.target===e.currentTarget){ setShowCourse(false); resetCourse(); } }} style={{ position:"fixed",inset:0,zIndex:998,background:"rgba(0,0,0,0.55)",backdropFilter:"blur(8px)",WebkitBackdropFilter:"blur(8px)",display:"flex",alignItems:"flex-start",justifyContent:"center",paddingTop:50,overflow:"auto" }}>
                    <div style={{ width:"100%",maxWidth:560,background:t.glass,border:`1px solid ${t.glassBdr}`,borderRadius:18,backdropFilter:"blur(24px)",WebkitBackdropFilter:"blur(24px)",boxShadow:"0 24px 80px rgba(0,0,0,0.5)",margin:"0 16px 60px",overflow:"hidden" }}>
                        <div style={{ padding:"14px 18px",borderBottom:`1px solid ${t.divider}`,display:"flex",alignItems:"center",justifyContent:"space-between" }}>
                            <span style={{ fontSize:15,fontWeight:700,color:t.text }}>{editingCourse?tr("edit_course_title"):tr("new_course_title")}</span>
                            <button onClick={()=>{ setShowCourse(false); resetCourse(); }} style={{ background:"none",border:"none",color:t.textSub,cursor:"pointer",fontSize:16 }}>✕</button>
                        </div>
                        <div style={{ padding:"16px 18px",display:"flex",flexDirection:"column",gap:12 }}>
                            <div style={{ display:"flex",gap:8 }}>
                                <input value={cEmoji} onChange={e=>setCEmoji(e.target.value)} style={{ ...s.input,width:56,textAlign:"center",fontSize:18,padding:"8px" }} />
                                <input value={cName} onChange={e=>setCName(e.target.value)} style={{ ...s.input,flex:1 }} placeholder={tr("course_name_ph")} autoFocus />
                            </div>
                            <div style={{ display:"flex",gap:8 }}>
                                <div style={{ flex:1 }}><div style={{ fontSize:11,color:t.textDim,marginBottom:4 }}>{tr("credits_lbl")}</div><input type="number" min="1" max="30" value={cCreds} onChange={e=>setCCreds(e.target.value)} style={s.input}/></div>
                                <div style={{ flex:1 }}><div style={{ fontSize:11,color:t.textDim,marginBottom:4 }}>{tr("weeks_lbl")}</div><input type="number" min="1" max="28" value={cWeeks} onChange={e=>setCWeeks(e.target.value)} style={s.input}/></div>
                            </div>
                            <div><div style={{ fontSize:11,color:t.textDim,marginBottom:4 }}>{tr("semester_start")}</div><input type="date" value={cSemStart} onChange={e=>setCStart(e.target.value)} style={s.input}/></div>
                            <div>
                                <div style={{ fontSize:11,color:t.textDim,marginBottom:6 }}>{tr("color_lbl")}</div>
                                <div style={{ display:"flex",gap:5,flexWrap:"wrap" }}>
                                    {COURSE_COLORS.map(col=><button key={col} onClick={()=>setCColor(col)} style={{ width:22,height:22,borderRadius:"50%",background:col,border:`3px solid ${cColor===col?"white":"transparent"}`,cursor:"pointer" }}/>)}
                                </div>
                            </div>
                            <div>
                                <div style={{ display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:6 }}>
                                    <div style={{ fontSize:11,color:t.textDim }}>{tr("course_schedule")}</div>
                                    <button onClick={()=>setCSlots(prev=>[...prev,{id:uid(),day:0,startTime:"08:15",endTime:"10:00",type:"Cours"}])} style={{ fontSize:11,padding:"3px 9px",borderRadius:7,border:"1px dashed rgba(var(--acc),0.4)",background:"transparent",color:"rgb(var(--acc))",cursor:"pointer" }}>{tr("add_slot")}</button>
                                </div>
                                {cSlots.map((slot,i)=>(
                                    <div key={slot.id} style={{ display:"flex",gap:5,marginBottom:5,alignItems:"center" }}>
                                        <select value={slot.day} onChange={e=>setCSlots(p=>p.map((ss,j)=>j===i?{...ss,day:+e.target.value}:ss))} style={{ ...s.sel,flex:1 }}>
                                            {DAYS_FR.map((d,di)=><option key={di} value={di}>{d}</option>)}
                                        </select>
                                        <input type="time" value={slot.startTime} onChange={e=>setCSlots(p=>p.map((ss,j)=>j===i?{...ss,startTime:e.target.value}:ss))} style={{ ...s.input,width:76,padding:"7px 5px",textAlign:"center" }}/>
                                        <span style={{ color:t.textDim,fontSize:11 }}>→</span>
                                        <input type="time" value={slot.endTime} onChange={e=>setCSlots(p=>p.map((ss,j)=>j===i?{...ss,endTime:e.target.value}:ss))} style={{ ...s.input,width:76,padding:"7px 5px",textAlign:"center" }}/>
                                        <select value={slot.type} onChange={e=>setCSlots(p=>p.map((ss,j)=>j===i?{...ss,type:e.target.value}:ss))} style={{ ...s.sel,flex:1 }}>
                                            {TIMETABLE_TYPES.map(tt=><option key={tt} value={tt}>{tt}</option>)}
                                        </select>
                                        <button onClick={()=>setCSlots(p=>p.filter((_,j)=>j!==i))} style={{ background:"none",border:"none",color:"#f87171",cursor:"pointer",fontSize:14,padding:"2px 4px" }}>✕</button>
                                    </div>
                                ))}
                                {!cSlots.length&&<div style={{ fontSize:11,color:t.textTiny,textAlign:"center",padding:"8px 0" }}>{tr("no_slots")}</div>}
                            </div>
                        </div>
                        <div style={{ padding:"12px 18px",borderTop:`1px solid ${t.divider}`,display:"flex",gap:8,justifyContent:"flex-end" }}>
                            <button onClick={()=>{ setShowCourse(false); resetCourse(); }} style={{ padding:"9px 16px",borderRadius:10,border:`1px solid ${t.inpBdr}`,background:"transparent",color:t.textSub,cursor:"pointer",fontSize:13 }}>{tr("cancel")}</button>
                            <button className="bg" onClick={saveCourse} style={s.addBtn}>{editingCourse?tr("edit_course_btn"):tr("save_course")}</button>
                        </div>
                    </div>
                </div>
            )}

            {/* Add exam modal */}
            {showAddExam&&(
                <div onClick={e=>{ if(e.target===e.currentTarget) resetExamForm(); }} style={{ position:"fixed",inset:0,zIndex:998,background:"rgba(0,0,0,0.55)",backdropFilter:"blur(8px)",WebkitBackdropFilter:"blur(8px)",display:"flex",alignItems:"center",justifyContent:"center",padding:20 }}>
                    <div style={{ width:"100%",maxWidth:460,background:t.glass,border:`1px solid ${t.glassBdr}`,borderRadius:18,backdropFilter:"blur(24px)",WebkitBackdropFilter:"blur(24px)",boxShadow:"0 24px 80px rgba(0,0,0,0.5)",overflow:"hidden" }}>
                        <div style={{ padding:"14px 18px",borderBottom:`1px solid ${t.divider}`,display:"flex",alignItems:"center",justifyContent:"space-between" }}>
                            <span style={{ fontSize:15,fontWeight:700,color:t.text }}>{editingExam ? L("Modifier l'échéance","Edit deadline") : tr("new_dl_title")}</span>
                            <button onClick={resetExamForm} style={{ background:"none",border:"none",color:t.textSub,cursor:"pointer",fontSize:16 }}>✕</button>
                        </div>
                        <div style={{ padding:"16px 18px",display:"flex",flexDirection:"column",gap:10 }}>
                            <input value={eName} onChange={e=>setEName(e.target.value)} style={s.input} placeholder={tr("dl_name_ph")} autoFocus/>
                            <div style={{ display:"flex",gap:8 }}>
                                <select value={eType} onChange={e=>setEType(e.target.value)} style={{ ...s.sel,flex:1 }}>
                                    {EXAM_TYPES.map(et=><option key={et.id} value={et.id}>{et.emoji} {et.label}</option>)}
                                </select>
                                <select value={eCourseId} onChange={e=>setECid(e.target.value)} style={{ ...s.sel,flex:1 }}>
                                    <option value="">{tr("course_opt")}</option>
                                    {courses.map(c=><option key={c.id} value={c.id}>{c.emoji} {c.name}</option>)}
                                </select>
                            </div>
                            <div style={{ display:"flex",gap:8 }}>
                                <div style={{ flex:2 }}><div style={{ fontSize:11,color:t.textDim,marginBottom:4 }}>{tr("date_lbl")}</div><input type="date" value={eDate} onChange={e=>setEDate(e.target.value)} style={s.input}/></div>
                                <div style={{ flex:1 }}><div style={{ fontSize:11,color:t.textDim,marginBottom:4 }}>{tr("time_field")}</div><input type="time" value={eTime} onChange={e=>setETime(e.target.value)} style={s.input}/></div>
                            </div>
                            <input value={eLoc} onChange={e=>setELoc(e.target.value)} style={s.input} placeholder={tr("location_ph")}/>
                            <textarea value={eNote} onChange={e=>setENote(e.target.value)} style={{ ...s.input,resize:"vertical",minHeight:55 }} placeholder={tr("note_ph")}/>
                            <div style={{ display:"flex",gap:8 }}>
                                <div style={{ flex:1 }}><div style={{ fontSize:11,color:t.textDim,marginBottom:4 }}>🎯 {L("Note obtenue (sur 6)","Grade (out of 6)")}</div><input type="number" min="1" max="6" step="0.25" value={eGrade} onChange={e=>setEGrade(e.target.value)} style={s.input} placeholder="—"/></div>
                                <div style={{ flex:1 }}><div style={{ fontSize:11,color:t.textDim,marginBottom:4 }}>{L("Poids dans le cours (%)","Weight in the course (%)")}</div><input type="number" min="0" max="100" value={eWeight} onChange={e=>setEWeight(e.target.value)} style={s.input} placeholder="—"/></div>
                            </div>
                            {!editingExam && (
                                <label style={{ display:"flex",alignItems:"center",gap:8,fontSize:12,color:t.textSub,cursor:"pointer" }}>
                                    <input type="checkbox" checked={ePlanRev} onChange={e=>setEPlanRev(e.target.checked)} style={{ accentColor:"rgb(var(--acc))" }} />
                                    📅 {L("Créer des tâches de révision (J-7, J-5, J-3, J-1)","Create review tasks (D-7, D-5, D-3, D-1)")}
                                </label>
                            )}
                        </div>
                        <div style={{ padding:"12px 18px",borderTop:`1px solid ${t.divider}`,display:"flex",gap:8,justifyContent:"flex-end" }}>
                            <button onClick={resetExamForm} style={{ padding:"9px 16px",borderRadius:10,border:`1px solid ${t.inpBdr}`,background:"transparent",color:t.textSub,cursor:"pointer",fontSize:13 }}>{tr("cancel")}</button>
                            <button className="bg" onClick={saveExam} style={s.addBtn}>{editingExam ? tr("save_lbl") : tr("exam_save")}</button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
