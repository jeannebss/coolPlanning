import { useState } from "react";
import { L, _LANG } from "../lib/i18n.js";
import { focusLabel } from "../lib/projects.js";
import { FONT_EM } from "../lib/theme.js";
import { getTodayKey, localDate } from "../lib/utils.js";

// ── One project as a line in time: start → steps → deadline ───────────────────
// The steps are the tasks linked to the project (a planned day, a due date or the day it was finished).

const DAY = 86400000;
const stepDate = x => x.sourceKey || x.doneAt || x.dueDate || "";
const fmt = dk => localDate(dk).toLocaleDateString(_LANG === "fr" ? "fr-FR" : "en-US", { day:"numeric", month:"short" });

export function ProjectLine({ project:p, tasks, onAdd, onCheck, s, t }) {
    const [text, setText] = useState("");
    const [date, setDate] = useState("");
    const today = getTodayKey();
    const dated = tasks.filter(stepDate).sort((a, b) => stepDate(a).localeCompare(stepDate(b))), loose = tasks.filter(x => !stepDate(x));
    const known = [p.createdAt, p.deadline, today, ...dated.map(stepDate)].filter(Boolean).sort();
    const from = localDate(known[0]).getTime(), span = Math.max(7 * DAY, localDate(known[known.length - 1]).getTime() - from);
    const at = dk => (localDate(dk).getTime() - from) / span * 100;
    // steps of the same day share one dot
    const days = [...new Set(dated.map(stepDate))].map(dk => ({ dk, list:dated.filter(x => stepDate(x) === dk) }));
    const submit = e => { e.preventDefault(); if (!text.trim()) return; onAdd(text.trim(), date); setText(""); };
    const flag = (dk, label, color, below) => (
        <span style={{ position:"absolute", left:`${at(dk)}%`, [below ? "top" : "bottom"]:"calc(50% + 14px)", transform:`translateX(${at(dk) > 88 ? "-100%" : at(dk) < 12 ? "0" : "-50%"})`, fontSize:12, color, whiteSpace:"nowrap" }}>{label}</span>
    );
    const row = x => (
        <li key={x.id}>
            <button type="button" role="checkbox" aria-checked={!!x.done} onClick={() => onCheck(x)} style={{ width:"100%", display:"flex", alignItems:"baseline", gap:10, padding:"7px 0", border:"none", background:"none", color: x.done ? t.textDim : t.text, fontSize:14, textAlign:"left", cursor:"pointer" }}>
                <span aria-hidden="true" style={{ alignSelf:"center", width:17, height:17, flexShrink:0, boxSizing:"border-box", borderRadius:"50%", border:`2px solid ${p.color}`, background: x.done ? p.color : "transparent" }} />
                <span style={{ flex:1, minWidth:0, textDecoration: x.done ? "line-through" : "none", overflowWrap:"anywhere" }}>{x.text}</span>
                {x.pomodoroMins > 0 && <span style={{ fontSize:12, color:t.textSub, whiteSpace:"nowrap" }}>⏱ {focusLabel(x.pomodoroMins)}</span>}
                <span style={{ fontSize:12, color:t.textSub, whiteSpace:"nowrap" }}>{stepDate(x) ? fmt(stepDate(x)) : L("sans date", "no date")}</span>
            </button>
        </li>
    );
    return (
        <div>
            <div style={{ position:"relative", height:86, margin:"4px 10px 10px" }}>
                <div style={{ position:"absolute", left:0, right:0, top:"50%", height:4, marginTop:-2, borderRadius:9, background:t.progressBg }} />
                <div style={{ position:"absolute", left:0, width:`${at(today)}%`, top:"50%", height:4, marginTop:-2, borderRadius:9, background:p.color, opacity:0.7 }} />
                {flag(known[0], fmt(known[0]), t.textSub, true)}
                {p.deadline && p.deadline !== known[0] && flag(p.deadline, `⚑ ${fmt(p.deadline)}`, t.text, true)}
                {days.map(({ dk, list }) => { const all = list.every(x => x.done); return (
                    <span key={dk} role="img" aria-label={`${fmt(dk)} : ${list.map(x => x.text).join(", ")}`} title={`${fmt(dk)}\n${list.map(x => `${x.done ? "✓" : "○"} ${x.text}`).join("\n")}`}
                          style={{ position:"absolute", left:`${at(dk)}%`, top:"50%", width:20, height:20, margin:"-10px 0 0 -10px", boxSizing:"border-box", borderRadius:"50%", display:"grid", placeItems:"center", fontSize:11, fontWeight:700, border:`3px solid ${p.color}`, background: all ? p.color : t.isDark ? "#2a0b17" : "#fff", color: all ? "#fff" : t.text }}>{list.length > 1 ? list.length : all ? "✓" : ""}</span>
                ); })}
                <span aria-hidden="true" style={{ position:"absolute", left:`${at(today)}%`, top:12, bottom:24, width:2, marginLeft:-1, background:t.text, opacity:0.55 }} />
                <span style={{ position:"absolute", left:`${at(today)}%`, top:-6, transform:`translateX(${at(today) > 88 ? "-100%" : at(today) < 12 ? "0" : "-50%"})`, font:`italic 400 14px ${FONT_EM}`, color:t.text }}>{L("aujourd'hui", "today")}</span>
            </div>
            <ul style={{ listStyle:"none", margin:0, padding:0, maxHeight:260, overflowY:"auto" }}>{[...dated.filter(x => !x.done), ...loose.filter(x => !x.done), ...dated.filter(x => x.done).reverse(), ...loose.filter(x => x.done)].map(row)}</ul>
            <form onSubmit={submit} style={{ display:"flex", gap:8, marginTop:10, flexWrap:"wrap" }}>
                <input value={text} onChange={e => setText(e.target.value)} aria-label={L(`Nouvelle étape pour ${p.name}`, `New step for ${p.name}`)} placeholder={L("Ajouter une étape", "Add a step")} style={{ ...s.input, flex:"1 1 200px", width:"auto" }} />
                <input type="date" value={date} onChange={e => setDate(e.target.value)} aria-label={L("Jour de l'étape (facultatif)", "Day of the step (optional)")} style={{ ...s.input, width:150, colorScheme: t.isDark ? "dark" : "light" }} />
                <button type="submit" className="bg" style={s.addBtn}>{L("Ajouter", "Add")}</button>
            </form>
        </div>
    );
}
