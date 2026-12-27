import { catCol } from "../lib/categories.js";
import { addDaysKey, dayShines, eventsOn } from "../lib/agenda.js";
import { L, _LANG } from "../lib/i18n.js";
import { FONT_HEAD } from "../lib/theme.js";
import { getWeekDays, getWeekKey, localDate } from "../lib/utils.js";

// ── WeekView: seven glass columns with events, classes and tasks ──────────────
// Sits on top of the Week tab; clicking a column selects the day planned below.

export function WeekView({ data, selectedDay, todayKey, getCourseSessions, onSelectDay, s, t }) {
    const days = getWeekDays(getWeekKey(localDate(selectedDay)));
    const thisWeek = days.includes(todayKey);
    const loc = _LANG === "fr" ? "fr-FR" : "en-US";
    const fmt = dk => localDate(dk).toLocaleDateString(loc, { day:"numeric", month:"long" });
    const navBtn = { width:40, height:40, borderRadius:"50%", border:`1px solid ${t.inpBdr}`, background:t.inp, color:t.text, cursor:"pointer", fontSize:14 };
    return (
        <div className="fi">
            <div className="up" style={{ display:"flex", alignItems:"center", gap:8, flexWrap:"wrap", marginBottom:12 }}>
                <h2 style={{ margin:"0 auto 0 0", fontFamily:FONT_HEAD, fontWeight:400, fontSize:26, letterSpacing:"-0.03em", color:t.text }}>
                    {L("Semaine du", "Week of")} <span className="em">{fmt(days[0])}</span>
                </h2>
                <button type="button" className="pill" style={navBtn} onClick={() => onSelectDay(addDaysKey(selectedDay, -7))} aria-label={L("Semaine précédente", "Previous week")}>◀</button>
                {!thisWeek && <button type="button" className="pill" onClick={() => onSelectDay(todayKey)} style={{ ...navBtn, width:"auto", padding:"0 14px", borderRadius:999, fontSize:12 }}>{L("Cette semaine", "This week")}</button>}
                <button type="button" className="pill" style={navBtn} onClick={() => onSelectDay(addDaysKey(selectedDay, 7))} aria-label={L("Semaine suivante", "Next week")}>▶</button>
            </div>
            <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fit,minmax(130px,1fr))", gap:8, marginBottom:20 }}>
                {days.map((dk, i) => {
                    const d = localDate(dk);
                    const evs = eventsOn(data.events, dk);
                    const sessions = getCourseSessions(dk);
                    const goals = data.days?.[dk]?.goals || [];
                    const shines = dk <= todayKey && dayShines(data, dk);
                    const isToday = dk === todayKey, isSel = dk === selectedDay;
                    return (
                        <section key={dk} className="glass up" onClick={() => onSelectDay(dk)} style={{ ...s.card, padding:10, minHeight:120, display:"flex", flexDirection:"column", gap:5, cursor:"pointer", animationDelay:`${60 + i * 40}ms`,
                            borderColor: isSel ? `rgba(${t.acc},0.75)` : isToday ? `rgba(${t.acc},0.35)` : t.cardBdr, background: isSel ? `linear-gradient(160deg,rgba(${t.acc},0.16),${t.card})` : t.card }}>
                            <button type="button" aria-pressed={isSel} onClick={e => { e.stopPropagation(); onSelectDay(dk); }} style={{ display:"flex", alignItems:"baseline", gap:6, minHeight:40, padding:"0 6px", border:"none", borderRadius:12, background:"transparent", cursor:"pointer", color:t.textSub, textAlign:"left" }}>
                                <span style={{ fontSize:12, textTransform:"capitalize" }}>{d.toLocaleDateString(loc, { weekday:"short" })}</span>
                                <b style={{ fontFamily:FONT_HEAD, fontWeight:500, fontSize:22, color: isToday ? `rgb(${t.accHi})` : t.text }}>{d.getDate()}</b>
                                {shines && <span title={L("Ce jour brille", "This day shines")} style={{ marginLeft:"auto", color:`rgb(${t.accMid})` }}>★</span>}
                            </button>
                            {evs.map(e => (
                                <div key={e.id} style={{ padding:"5px 9px", borderRadius:10, fontSize:12, lineHeight:1.3, color:t.text, background:`color-mix(in srgb, ${catCol(e.cat, t)} 22%, transparent)` }}>
                                    {e.title}<span style={{ display:"block", fontSize:11, color:t.textSub }}>{e.time ? (e.endTime ? `${e.time}–${e.endTime}` : e.time) : L("journée", "all day")}</span>
                                </div>
                            ))}
                            {sessions.map(cs => (
                                <div key={cs.courseId + cs.slotId} style={{ padding:"5px 9px", borderRadius:10, fontSize:12, lineHeight:1.3, color:t.text, background:`color-mix(in srgb, ${cs.courseColor || "#60a5fa"} 18%, transparent)`, opacity: cs.done ? 0.6 : 1 }}>
                                    {cs.courseEmoji} {cs.courseName}<span style={{ display:"block", fontSize:11, color:t.textSub }}>{cs.startTime}–{cs.endTime}</span>
                                </div>
                            ))}
                            {goals.slice(0, 4).map(g => (
                                <div key={g.id} style={{ fontSize:12, color: g.done ? t.textDim : t.textSub, textDecoration: g.done ? "line-through" : "none", padding:"1px 6px", overflowWrap:"anywhere" }}>{g.text}</div>
                            ))}
                            {goals.length > 4 && <div style={{ fontSize:11, color:t.textDim, padding:"0 6px" }}>+{goals.length - 4}</div>}
                            {!evs.length && !sessions.length && !goals.length && <div style={{ fontSize:12, color:t.textDim, padding:"0 6px" }}>{L("Libre", "Free")}</div>}
                        </section>
                    );
                })}
            </div>
        </div>
    );
}
