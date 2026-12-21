import { useEffect, useRef, useState } from "react";
import { tr } from "../lib/i18n.js";
import { playTimerEnd } from "../lib/utils.js";
import { accHex } from "../lib/theme.js";

// ── PomodoroWidget ────────────────────────────────────────────────────────────

export function PomodoroWidget({ soundOn, onClose, onWorkComplete, doingTasks, allTasks, elapsedRef, resetRef, t }) {
    const WORK_S = 25*60, BREAK_S = 5*60;
    const [running,  setRunning]  = useState(false);
    const [mode,     setMode]     = useState("work");
    const [secs,     setSecs]     = useState(WORK_S);
    const [cycles,   setCycles]   = useState(0);
    const [mini,     setMini]     = useState(false);
    const [linkedId, setLinkedId] = useState(() => doingTasks?.[0]?.id || "");
    const intervalRef          = useRef(null);
    const modeRef              = useRef("work");
    const secsRef              = useRef(WORK_S);
    const soundRef             = useRef(soundOn);
    const linkedIdRef          = useRef(linkedId);
    const onWorkCompleteRef    = useRef(onWorkComplete);
    useEffect(()=>{ soundRef.current=soundOn; },[soundOn]);
    useEffect(()=>{ linkedIdRef.current=linkedId; },[linkedId]);
    useEffect(()=>{ onWorkCompleteRef.current=onWorkComplete; },[onWorkComplete]);
    // Adjust linkedId during render (not in an effect) when the first doing-task changes,
    // per React's "adjusting state when a prop changes" pattern.
    const [prevDoingId, setPrevDoingId] = useState(doingTasks?.[0]?.id);
    if (doingTasks?.[0]?.id !== prevDoingId) {
        setPrevDoingId(doingTasks?.[0]?.id);
        if (doingTasks?.[0]?.id && !linkedId) setLinkedId(doingTasks[0].id);
    }
    useEffect(()=>{
        secsRef.current=secs;
        if (elapsedRef) elapsedRef.current = (running && modeRef.current==="work") ? Math.round((WORK_S-secs)/60) : 0;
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
            setSecs(next==="work" ? WORK_S : BREAK_S);
            if (wasWork) { setCycles(c=>c+1); onWorkCompleteRef.current?.(WORK_S/60, linkedIdRef.current); }
        };
        intervalRef.current = setInterval(tick, 500);
        // Refresh immediately when the tab becomes visible again
        const onVis = () => { if (!document.hidden) tick(); };
        document.addEventListener("visibilitychange", onVis);
        return ()=>{ clearInterval(intervalRef.current); document.removeEventListener("visibilitychange", onVis); };
    },[running,WORK_S,BREAK_S]);

    const logElapsed = () => {
        if (modeRef.current==="work") {
            const elapsed = Math.round((WORK_S - secsRef.current) / 60);
            if (elapsed > 0) onWorkComplete?.(elapsed, linkedId);
        }
    };
    const reset = ()=>{ setRunning(false); clearInterval(intervalRef.current); modeRef.current="work"; setMode("work"); setSecs(WORK_S); };
    useEffect(()=>{ if (resetRef) resetRef.current=reset; });
    const skip  = ()=>{
        // ne log que si on est en work (pas si le timer a déjà terminé naturellement)
        if (modeRef.current==="work") logElapsed();
        setRunning(false); clearInterval(intervalRef.current);
        const next = modeRef.current==="work"?"break":"work";
        modeRef.current=next;
        setMode(next);
        setSecs(next==="work" ? WORK_S : BREAK_S);
        if (modeRef.current==="break") setCycles(c=>c+1);
    };

    const totalS = mode==="work"?WORK_S:BREAK_S;
    const pct    = (totalS-secs)/totalS;
    const mm     = String(Math.floor(secs/60)).padStart(2,"0");
    const ss     = String(secs%60).padStart(2,"0");
    const col    = mode==="work"?accHex(t):"#34d399";
    const R=38, C=2*Math.PI*R;
    const dash = C*(1-pct);

    if (mini) return (
        <div onClick={()=>setMini(false)}
             style={{ position:"fixed", bottom:24, right:24, zIndex:990, display:"flex", alignItems:"center", gap:8,
                 background:t.glass, border:`1px solid ${t.glassBdr}`, borderRadius:50, padding:"8px 14px",
                 backdropFilter:"blur(20px)", WebkitBackdropFilter:"blur(20px)", boxShadow:"0 8px 32px rgba(0,0,0,0.3)", cursor:"pointer",
                 animation:running?`${mode==="work"?"pomoPulse":"breakPulse"} 2s infinite`:"none" }}>
            <div style={{ width:8, height:8, borderRadius:"50%", background:running?col:t.textDim, boxShadow:running?`0 0 8px ${col}`:"none" }} />
            <span style={{ fontSize:14, fontWeight:800, color:t.text, fontVariantNumeric:"tabular-nums" }}>{mm}:{ss}</span>
            <span style={{ fontSize:10, color:t.textDim }}>{mode==="work"?"🎯":"☕"}</span>
        </div>
    );

    return (
        <div style={{ position:"fixed", bottom:24, right:24, zIndex:990, background:t.glass, border:`1px solid ${t.glassBdr}`,
            borderRadius:20, backdropFilter:"blur(24px)", WebkitBackdropFilter:"blur(24px)",
            boxShadow:"0 16px 48px rgba(0,0,0,0.4)", padding:"18px 22px", minWidth:220, animation:"slideUp 0.22s ease" }}>
            <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:14 }}>
                <span style={{ fontSize:12, fontWeight:700, color:col }}>{mode==="work"?tr("focus_lbl"):tr("break_lbl")}</span>
                <div style={{ display:"flex", gap:4, alignItems:"center" }}>
                    {cycles>0 && <span style={{ fontSize:10, color:t.textDim, padding:"2px 7px", borderRadius:20, background:t.progressBg }}>{cycles}🍅</span>}
                    <button onClick={()=>setMini(true)} title={tr("tip_minimize")} style={{ background:"none",border:"none",cursor:"pointer",color:t.textDim,fontSize:13,padding:"1px 4px",lineHeight:1 }}>—</button>
                    <button onClick={onClose}           title={tr("tip_close")}  style={{ background:"none",border:"none",cursor:"pointer",color:t.textDim,fontSize:13,padding:"1px 4px",lineHeight:1 }}>✕</button>
                </div>
            </div>
            <div style={{ display:"flex", justifyContent:"center", marginBottom:16 }}>
                <div style={{ position:"relative", width:100, height:100 }}>
                    <svg width={100} height={100} style={{ transform:"rotate(-90deg)" }}>
                        <circle cx={50} cy={50} r={R} fill="none" stroke={t.progressBg} strokeWidth={7} />
                        <circle cx={50} cy={50} r={R} fill="none" stroke={col} strokeWidth={7}
                                strokeDasharray={`${C} ${C}`} strokeDashoffset={dash} strokeLinecap="round"
                                style={{ transition:"stroke-dashoffset 1s linear,stroke 0.3s" }} />
                    </svg>
                    <div style={{ position:"absolute",inset:0,display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center" }}>
                        <span style={{ fontSize:23, fontWeight:800, color:t.text, fontVariantNumeric:"tabular-nums", letterSpacing:"-1px", lineHeight:1 }}>{mm}:{ss}</span>
                        <span style={{ fontSize:9, color:t.textDim, marginTop:2 }}>{mode==="work"?tr("focus_short"):tr("break_short")}</span>
                    </div>
                </div>
            </div>
            <div style={{ display:"flex", gap:8, justifyContent:"center" }}>
                <button onClick={reset} style={{ padding:"7px 12px",borderRadius:10,border:`1px solid ${t.inpBdr}`,background:"transparent",color:t.textSub,fontSize:12,cursor:"pointer" }}>↺</button>
                <button onClick={()=>setRunning(v=>!v)}
                        style={{ padding:"7px 22px",borderRadius:10,border:`1px solid ${col}55`,background:`${col}22`,color:col,fontSize:16,cursor:"pointer",fontWeight:700,minWidth:64 }}>
                    {running?"⏸":"▶"}
                </button>
                <button onClick={skip} style={{ padding:"7px 12px",borderRadius:10,border:`1px solid ${t.inpBdr}`,background:"transparent",color:t.textSub,fontSize:12,cursor:"pointer" }}>⏭</button>
            </div>
            {allTasks && allTasks.length > 0 && (
                <div style={{ marginTop:12 }}>
                    <div style={{ fontSize:9, fontWeight:700, color:t.textDim, marginBottom:5, textTransform:"uppercase", letterSpacing:"0.8px" }}>{tr("linked_task")}</div>
                    <select value={linkedId} onChange={e=>setLinkedId(e.target.value)}
                            style={{ width:"100%", background:t.inp, border:`1px solid ${t.inpBdr}`, borderRadius:8, color:t.text, fontSize:11, padding:"5px 8px", cursor:"pointer" }}>
                        <option value="">{tr("no_task")}</option>
                        {allTasks.map(tsk => (
                            <option key={tsk.id} value={tsk.id}>{tsk.doing?"▶ ":""}{tsk.text}</option>
                        ))}
                    </select>
                </div>
            )}
        </div>
    );
}
