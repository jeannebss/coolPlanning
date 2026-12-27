import { useEffect, useRef, useState } from "react";
import { L, tr } from "../lib/i18n.js";
import { playTimerEnd } from "../lib/utils.js";
import { FONT_EM } from "../lib/theme.js";
import { FOCUS_GOAL, FOCUS_PRESETS } from "../lib/constants.js";

// ── PomodoroWidget: floating focus timer ──────────────────────────────────────
// workMins comes from the settings (15 / 25 / 45 / 60 or any length); the break
// is 5 min, 10 min after a long session.

export function PomodoroWidget({ soundOn, onClose, onWorkComplete, doingTasks, allTasks, elapsedRef, resetRef, workMins = 25, onWorkMins, todayMins = 0, focusGoal = FOCUS_GOAL, pinned, t }) {
    const NEXT_S = Math.max(1, workMins) * 60;            // length chosen in the settings
    const [WORK_S, setLen] = useState(NEXT_S);            // length of the session on screen (never changes mid-session)
    const BREAK_S = (WORK_S >= 45*60 ? 10 : 5) * 60;
    const [running,  setRunning]  = useState(false);
    const [mode,     setMode]     = useState("work");
    const [secs,     setSecs]     = useState(WORK_S);
    const [cycles,   setCycles]   = useState(0);
    const [mini,     setMini]     = useState(false);
    const [custom,   setCustom]   = useState(false);
    const [linkedId, setLinkedId] = useState(() => doingTasks?.[0]?.id || "");
    const intervalRef          = useRef(null);
    const modeRef              = useRef("work");
    const secsRef              = useRef(WORK_S);
    const soundRef             = useRef(soundOn);
    const linkedIdRef          = useRef(linkedId);
    const onWorkCompleteRef    = useRef(onWorkComplete);
    const workRef              = useRef(WORK_S);
    const nextRef              = useRef(NEXT_S);
    useEffect(()=>{ modeRef.current=mode; },[mode]);
    useEffect(()=>{ soundRef.current=soundOn; },[soundOn]);
    useEffect(()=>{ linkedIdRef.current=linkedId; },[linkedId]);
    useEffect(()=>{ onWorkCompleteRef.current=onWorkComplete; },[onWorkComplete]);
    useEffect(()=>{ workRef.current=WORK_S; },[WORK_S]);
    useEffect(()=>{ nextRef.current=NEXT_S; },[NEXT_S]);
    // Adjust state during render (not in an effect) when props change,
    // per React's "adjusting state when a prop changes" pattern.
    const [prevDoingId, setPrevDoingId] = useState(doingTasks?.[0]?.id);
    if (doingTasks?.[0]?.id !== prevDoingId) {
        setPrevDoingId(doingTasks?.[0]?.id);
        if (doingTasks?.[0]?.id) setLinkedId(doingTasks[0].id);
    }
    // a new length chosen while the timer waits → show it
    if (NEXT_S !== WORK_S && !running && mode === "work" && secs === WORK_S) { setLen(NEXT_S); setSecs(NEXT_S); }
    useEffect(()=>{
        secsRef.current=secs;
        if (elapsedRef) elapsedRef.current = modeRef.current==="work" ? Math.round((WORK_S-secs)/60) : 0;
    },[secs,running,WORK_S,elapsedRef]);

    useEffect(()=>{
        if (!running) { clearInterval(intervalRef.current); return; }
        // Count down from an absolute end time: browsers throttle timers in background tabs,
        // so decrementing a counter every second would make the pomodoro last longer.
        const endAt = Date.now() + secsRef.current * 1000;
        let finished = false;
        const tick = () => {
            if (finished) return;
            const left = Math.max(0, Math.round((endAt - Date.now()) / 1000));
            secsRef.current = left;
            setSecs(left);
            if (left > 0) return;
            finished = true;
            clearInterval(intervalRef.current);
            setRunning(false);
            playTimerEnd(soundRef.current);
            if ("Notification" in window && Notification.permission==="granted") {
                const iW = modeRef.current==="work";
                new Notification(iW?tr("pomo_notif_break_title"):tr("pomo_notif_work_title"),{ body:iW?tr("pomo_notif_break_body"):tr("pomo_notif_work_body") });
            }
            const wasWork = modeRef.current==="work";
            const next = wasWork?"break":"work";
            modeRef.current = next;
            setMode(next);
            if (wasWork) { setSecs(BREAK_S); setCycles(c=>c+1); onWorkCompleteRef.current?.(Math.round(workRef.current/60), linkedIdRef.current); }
            else { setLen(nextRef.current); setSecs(nextRef.current); }
        };
        intervalRef.current = setInterval(tick, 500);
        // Refresh immediately when the tab becomes visible again
        const onVis = () => { if (!document.hidden) tick(); };
        document.addEventListener("visibilitychange", onVis);
        return ()=>{ clearInterval(intervalRef.current); document.removeEventListener("visibilitychange", onVis); };
    },[running,BREAK_S]);

    // no timer on screen → no minutes pending
    useEffect(()=>()=>{ if (elapsedRef) elapsedRef.current=0; },[elapsedRef]);

    const logElapsed = () => {
        if (modeRef.current==="work") {
            const elapsed = Math.round((WORK_S - secsRef.current) / 60);
            if (elapsed > 0) onWorkComplete?.(elapsed, linkedId);
        }
    };
    const reset = ()=>{ setRunning(false); clearInterval(intervalRef.current); modeRef.current="work"; setMode("work"); setLen(NEXT_S); setSecs(NEXT_S); };
    useEffect(()=>{ if (resetRef) resetRef.current=reset; });
    const skip  = ()=>{
        // only log when skipping a work session (not after it ended by itself)
        if (modeRef.current==="work") logElapsed();
        setRunning(false); clearInterval(intervalRef.current);
        const next = modeRef.current==="work"?"break":"work";
        modeRef.current=next;
        setMode(next);
        if (next==="work") { setLen(NEXT_S); setSecs(NEXT_S); }
        else { setSecs(BREAK_S); setCycles(c=>c+1); }
    };
    // a task in progress keeps the timer around: ✕ folds it; otherwise it logs the minutes done and closes
    const close = () => { if (pinned) { setMini(true); return; } logElapsed(); onClose(); };

    const totalS = mode==="work"?WORK_S:BREAK_S;
    const pct    = (totalS-secs)/totalS;
    const mm     = String(Math.floor(secs/60)).padStart(2,"0");
    const ss     = String(secs%60).padStart(2,"0");
    const ring   = mode==="work" ? `rgb(${t.accMid})` : "#8fd3b6";
    const R=66, C=2*Math.PI*R;
    const fresh  = !running && mode==="work" && secs===WORK_S;   // waiting for a length / a start
    const doing  = doingTasks?.find(x => x.id === linkedId) || doingTasks?.[0];
    const goalPct = Math.min(1, todayMins / (focusGoal || FOCUS_GOAL));
    const status = running ? (mode==="work" ? L("Concentration…", "Focusing…") : L("Pause, respire", "Break, breathe")) : fresh ? L("Appuie pour lancer", "Tap to start") : L("En pause", "Paused");
    const shell  = { position:"fixed", bottom:24, right:24, zIndex:990, background:t.pane, border:`1px solid ${t.cardBdr}`, backdropFilter:"blur(24px)", WebkitBackdropFilter:"blur(24px)", boxShadow:`0 24px 60px -20px ${t.shadow}` };
    const ghost  = { padding:"6px 12px", borderRadius:999, border:`1px solid ${t.inpBdr}`, background:"transparent", color:t.textSub, fontSize:12, cursor:"pointer" };

    if (mini) return (
        <button type="button" onClick={()=>setMini(false)} aria-label={L("Ouvrir le minuteur", "Open the timer")}
             style={{ ...shell, display:"flex", alignItems:"center", gap:10, borderRadius:999, padding:"8px 16px 8px 10px", cursor:"pointer", color:t.text,
                 animation:running?`${mode==="work"?"pomoPulse":"breakPulse"} 2s infinite`:"none" }}>
            <svg width="26" height="26" viewBox="0 0 26 26" style={{ transform:"rotate(-90deg)" }} aria-hidden="true">
                <circle cx="13" cy="13" r="10" fill="none" stroke={t.progressBg} strokeWidth="3" />
                <circle cx="13" cy="13" r="10" fill="none" stroke={ring} strokeWidth="3" strokeLinecap="round" strokeDasharray={2*Math.PI*10} strokeDashoffset={2*Math.PI*10*(1-pct)} />
            </svg>
            <span style={{ fontFamily:FONT_EM, fontSize:18, fontVariantNumeric:"tabular-nums" }}>{mm}:{ss}</span>
            <span style={{ fontSize:11, color:t.textSub }}>{mode==="work"?"Focus":L("Pause","Break")}</span>
        </button>
    );

    return (
        <div style={{ ...shell, borderRadius:26, padding:"18px 20px 16px", width:290, animation:"slideUp 0.22s ease" }}>
            <div style={{ display:"flex", alignItems:"center", marginBottom:6 }}>
                <span style={{ fontFamily:FONT_EM, fontSize:19, color:t.text }}>{mode==="work" ? "Focus timer" : L("Petite pause", "Short break")}</span>
                {cycles>0 && <span title={L("Sessions terminées", "Sessions done")} style={{ marginLeft:8, fontSize:11, color:t.textSub, padding:"2px 8px", borderRadius:99, background:t.progressBg }}>{cycles} ✦</span>}
                <button onClick={()=>setMini(true)} title={tr("tip_minimize")} aria-label={tr("tip_minimize")} style={{ marginLeft:"auto", background:"none",border:"none",cursor:"pointer",color:t.textSub,fontSize:14,padding:"2px 6px" }}>—</button>
                <button onClick={close} title={tr("tip_close")} aria-label={tr("tip_close")} style={{ background:"none",border:"none",cursor:"pointer",color:t.textSub,fontSize:14,padding:"2px 6px" }}>✕</button>
            </div>
            {fresh && doing && (
                <div className="fu" style={{ fontSize:12, color:t.text, background:`rgba(${t.accMid},0.14)`, borderRadius:12, padding:"8px 10px", marginBottom:4, lineHeight:1.4 }}>
                    ▶ <b style={{ fontWeight:600 }}>{doing.text}</b><br /><span style={{ color:t.textSub }}>{L("Combien de temps ? Choisis puis lance.", "How long? Pick a length, then start.")}</span>
                </div>
            )}
            {/* the ring: tap to start / pause */}
            <button type="button" onClick={()=>setRunning(v=>!v)} aria-label={running ? L("Mettre en pause", "Pause") : L("Lancer", "Start")}
                    style={{ position:"relative", display:"block", width:164, height:164, margin:"6px auto 10px", border:"none", background:"none", padding:0, cursor:"pointer", borderRadius:"50%" }}>
                <svg width="164" height="164" viewBox="0 0 164 164" style={{ transform:"rotate(-90deg)" }} aria-hidden="true">
                    <circle cx="82" cy="82" r={R+9} fill={`rgba(${t.accHi},0.04)`} stroke={t.divider} strokeWidth="1" />
                    <circle cx="82" cy="82" r={R} fill="none" stroke={t.progressBg} strokeWidth="4" />
                    <circle cx="82" cy="82" r={R} fill="none" stroke={ring} strokeWidth="4" strokeLinecap="round"
                            strokeDasharray={C} strokeDashoffset={C*(1-pct)} style={{ transition:"stroke-dashoffset 1s linear, stroke .3s" }} />
                </svg>
                <span style={{ position:"absolute", inset:0, display:"grid", placeContent:"center", textAlign:"center" }}>
                    <span style={{ fontFamily:FONT_EM, fontSize:40, lineHeight:1, color:t.text, fontVariantNumeric:"tabular-nums", letterSpacing:"-0.02em" }}>{mm}:{ss}</span>
                    <span style={{ fontSize:11, color:t.textSub, marginTop:6 }}>{status}</span>
                </span>
            </button>
            {/* length */}
            <div style={{ display:"flex", gap:6, justifyContent:"center", alignItems:"center", marginBottom:12 }}>
                {FOCUS_PRESETS.map(m => {
                    const on = workMins === m;
                    return <button key={m} type="button" disabled={!fresh} onClick={()=>{ setCustom(false); onWorkMins?.(m); }} aria-pressed={on}
                                   style={{ width:40, height:40, borderRadius:"50%", border:`1px solid ${on ? "transparent" : t.inpBdr}`, background: on ? t.btn : "transparent", color: on ? t.btnInk : t.textSub, fontWeight:700, fontSize:13, cursor: fresh ? "pointer" : "default", opacity: !fresh && !on ? 0.4 : 1 }}>{m}</button>;
                })}
                {custom
                    ? <input autoFocus type="number" min="1" max="180" defaultValue={FOCUS_PRESETS.includes(workMins) ? "" : workMins} aria-label={L("Durée en minutes", "Length in minutes")}
                             onBlur={e=>{ const n = Math.min(180, parseInt(e.target.value,10) || 0); if (n > 0) onWorkMins?.(n); setCustom(false); }}
                             onKeyDown={e=>{ if (e.key==="Enter") e.currentTarget.blur(); if (e.key==="Escape") setCustom(false); }}
                             style={{ width:52, height:38, borderRadius:999, border:`1px solid ${t.inpBdr}`, background:t.inp, color:t.text, textAlign:"center", fontSize:13 }} />
                    : <button type="button" disabled={!fresh} onClick={()=>setCustom(true)} title={L("Autre durée", "Other length")} aria-label={L("Autre durée", "Other length")}
                              style={{ width:40, height:40, borderRadius:"50%", border:`1px ${FOCUS_PRESETS.includes(workMins) ? "dashed" : "solid"} ${t.inpBdr}`, background: FOCUS_PRESETS.includes(workMins) ? "transparent" : t.btn, color: FOCUS_PRESETS.includes(workMins) ? t.textSub : t.btnInk, fontSize: FOCUS_PRESETS.includes(workMins) ? 15 : 12, fontWeight:700, cursor: fresh ? "pointer" : "default", opacity: fresh ? 1 : 0.4 }}>{FOCUS_PRESETS.includes(workMins) ? "…" : workMins}</button>}
            </div>
            {/* today */}
            <div style={{ fontSize:12, color:t.textSub, textAlign:"center", marginBottom:6 }}>{L(`${todayMins} sur ${focusGoal} min de focus aujourd'hui`, `${todayMins} of ${focusGoal} focused minutes today`)}</div>
            <div style={{ height:4, borderRadius:99, background:t.progressBg, overflow:"hidden", marginBottom:12 }}>
                <div style={{ width:`${goalPct*100}%`, height:"100%", background:`rgb(${t.accMid})`, borderRadius:99, transition:"width .6s" }} />
            </div>
            <div style={{ display:"flex", gap:6, justifyContent:"center" }}>
                <button type="button" onClick={reset} style={ghost}>↺ {L("Recommencer", "Reset")}</button>
                <button type="button" onClick={skip} style={ghost}>{mode==="work" ? L("Pause ⏭", "Break ⏭") : L("Reprendre ⏭", "Back to work ⏭")}</button>
            </div>
            {allTasks && allTasks.length > 0 && (
                <select value={linkedId} onChange={e=>setLinkedId(e.target.value)} aria-label={tr("linked_task")}
                        style={{ marginTop:12, width:"100%", background:t.inp, border:`1px solid ${t.inpBdr}`, borderRadius:12, color:t.text, fontSize:12, padding:"8px 10px", cursor:"pointer", colorScheme: t.isDark ? "dark" : "light" }}>
                    <option value="">{L("Aucune tâche liée", "No linked task")}</option>
                    {allTasks.map(tsk => <option key={tsk.id} value={tsk.id}>{tsk.doing?"▶ ":""}{tsk.text}</option>)}
                </select>
            )}
        </div>
    );
}
