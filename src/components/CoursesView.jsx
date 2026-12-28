import { useState } from "react";
import { COURSE_COLORS, DAYS_FR, EXAM_TYPES, TIMETABLE_TYPES } from "../lib/constants.js";
import { CourseCover, CourseNotebook } from "./CourseBook.jsx";
import { SemestersPanel } from "./SemestersPanel.jsx";
import { L, _LANG, tr } from "../lib/i18n.js";
import { FONT_EM } from "../lib/theme.js";
import { dateToKey, getTodayKey, localDate, toMonday, uid } from "../lib/utils.js";

// ── Courses: a shelf of notebooks, one of them open ───────────────────────────

export function CoursesView({ courses, courseProgress, exams, onAddCourse, onUpdateCourse, onDeleteCourse, onToggleSession, onAddExam, onPlanRevisions, onUpdateExam, onDeleteExam, data, semesters, sem, s, t }) {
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
    const openNewExam = courseId => { resetExamForm(); setECid(courseId || ""); setShowExam(true); };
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
        <>
        <div className="fi" style={{ display:"grid", gap:22 }}>
            {/* what is coming, as calendar leaves */}
            <section aria-label={L("Échéances à venir","Coming up")} style={{ display:"flex", gap:12, flexWrap:"wrap", alignItems:"stretch" }}>
                {upcoming.map(exam => {
                    const course = courses.find(c=>c.id===exam.courseId), d = localDate(exam.date), diff = Math.round((d - localDate(today)) / 86400000);
                    const when = diff===0 ? tr("course_today") : diff===1 ? tr("course_tomorrow") : `${tr("course_in")} ${diff} ${L("jours","days")}`;
                    return (
                        <div key={exam.id} style={{ position:"relative", display:"flex", borderRadius:6, overflow:"hidden", background:"#fffaf4", color:"#4a1830", boxShadow:"0 16px 26px -18px rgba(0,0,0,0.75)" }}>
                            <button type="button" onClick={()=>openEditExam(exam)} title={L("Modifier","Edit")} style={{ display:"flex", padding:0, border:"none", background:"none", color:"inherit", fontFamily:"inherit", textAlign:"left", cursor:"pointer" }}>
                                <span style={{ width:64, display:"grid", alignContent:"center", justifyItems:"center", padding:"10px 0", background: diff<=3 ? "#c2455f" : course ? `color-mix(in srgb, ${course.color} 45%, #6e1f42)` : "#6e1f42", color:"#fff" }}>
                                    <span style={{ font:`400 30px/1 ${FONT_EM}` }}>{d.getDate()}</span><span style={{ fontSize:12 }}>{d.toLocaleDateString(_LANG==="fr"?"fr-FR":"en-US",{ month:"short" })}</span>
                                </span>
                                <span style={{ display:"grid", gap:3, alignContent:"center", padding:"12px 40px 12px 14px", maxWidth:240 }}>
                                    <span style={{ fontSize:15, fontWeight:600, overflowWrap:"anywhere" }}>{exam.name}</span>
                                    <span style={{ fontSize:12, color:"#7c4a60" }}>{[course?.name, when, exam.time, exam.location].filter(Boolean).join(" · ")}</span>
                                </span>
                            </button>
                            <button type="button" onClick={()=>onDeleteExam(exam.id)} aria-label={L(`Supprimer ${exam.name}`,`Delete ${exam.name}`)} style={{ position:"absolute", top:4, right:4, width:28, height:28, border:"none", background:"none", color:"#7c4a60", fontSize:13, cursor:"pointer" }}>✕</button>
                        </div>
                    );
                })}
                <button type="button" onClick={()=>openNewExam()} style={{ minHeight:62, padding:"0 18px", borderRadius:6, border:`1.5px dashed ${t.inpBdr}`, background:"transparent", color:t.text, fontSize:14, cursor:"pointer" }}>+ {L("Examen ou rendu","Exam or deadline")}</button>
            </section>

            {/* the shelf */}
            {(() => {
                const over = c => isCourseEnded(c) && !hasFutureExam(c.id), active = courses.filter(c=>!over(c)), past = courses.filter(over);
                const cover = c => <CourseCover key={c.id} course={c} exams={exams} pct={pct(c)} upToDate={isUpToDate(c)} study={studyMinsByCourse[c.id] ? fmtStudy(studyMinsByCourse[c.id]) : ""} faded={over(c)} open={c.id===selId} onOpen={()=>setSelId(c.id===selId ? null : c.id)} />;
                return (
                    <section aria-label={L("Mes cahiers","My notebooks")} style={{ display:"flex", gap:20, flexWrap:"wrap", alignItems:"flex-end" }}>
                        {active.map(cover)}
                        <button type="button" onClick={()=>{ resetCourse(); setShowCourse(true); }} style={{ width:168, height:214, borderRadius:"5px 12px 12px 5px", border:`1.5px dashed ${t.inpBdr}`, background:"transparent", color:t.text, fontSize:15, cursor:"pointer", display:"grid", placeContent:"center", gap:8 }}><span aria-hidden="true" style={{ fontSize:30, fontWeight:300 }}>+</span>{L("Nouveau cahier","New notebook")}</button>
                        {past.map(cover)}
                    </section>
                );
            })()}

            {sel && <CourseNotebook key={sel.id} course={sel} exams={exams} progress={courseProgress?.[sel.id]} study={studyMinsByCourse[sel.id] ? fmtStudy(studyMinsByCourse[sel.id]) : ""} onUpdateCourse={onUpdateCourse} onToggleSession={onToggleSession}
                onEdit={()=>{ setEditCourse(sel); setCName(sel.name); setCColor(sel.color); setCEmoji(sel.emoji); setCCreds(sel.credits); setCStart(sel.semesterStart||""); setCWeeks(sel.totalWeeks); setCSlots([...(sel.timetable||[])]); setShowCourse(true); }}
                onDelete={()=>{ onDeleteCourse(sel.id); setSelId(null); }} onNewExam={()=>openNewExam(sel.id)} onEditExam={openEditExam} onUpdateExam={onUpdateExam} onPlanRevisions={onPlanRevisions} />}

            <SemestersPanel semesters={semesters} current={sem.current} courses={courses} exams={exams} onEndSemester={sem.onEnd} onUpdateCurrent={sem.onUpdateCurrent}
                            onUpdateArchivedCourse={sem.onUpdateArchivedCourse} onDeleteSemester={sem.onDelete} onUpdateSemester={sem.onUpdate} s={s} t={t} />
        </div>

            {/* Add/edit course modal */}
            {showAddCourse&&(
                <div onClick={e=>{ if(e.target===e.currentTarget){ setShowCourse(false); resetCourse(); } }} role="dialog" aria-modal="true" style={{ position:"fixed",inset:0,zIndex:998,background:"rgba(0,0,0,0.55)",backdropFilter:"blur(8px)",WebkitBackdropFilter:"blur(8px)",display:"flex",alignItems:"flex-start",justifyContent:"center",paddingTop:50,overflow:"auto" }}>
                    <div style={{ width:"100%",maxWidth:560,background:t.pane,border:`1px solid ${t.glassBdr}`,borderRadius:18,backdropFilter:"blur(24px)",WebkitBackdropFilter:"blur(24px)",boxShadow:"0 24px 80px rgba(0,0,0,0.5)",margin:"0 16px 60px",overflow:"hidden" }}>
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
                <div onClick={e=>{ if(e.target===e.currentTarget) resetExamForm(); }} role="dialog" aria-modal="true" style={{ position:"fixed",inset:0,zIndex:998,background:"rgba(0,0,0,0.55)",backdropFilter:"blur(8px)",WebkitBackdropFilter:"blur(8px)",display:"flex",alignItems:"center",justifyContent:"center",padding:20 }}>
                    <div style={{ width:"100%",maxWidth:460,background:t.pane,border:`1px solid ${t.glassBdr}`,borderRadius:18,backdropFilter:"blur(24px)",WebkitBackdropFilter:"blur(24px)",boxShadow:"0 24px 80px rgba(0,0,0,0.5)",overflow:"hidden" }}>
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
        </>
    );
}
