import { CardTitle, GlassCard } from "./DayExtras.jsx";
import { WellnessStats } from "./WellnessStats.jsx";
import { addDaysKey } from "../lib/agenda.js";
import { L, _LANG } from "../lib/i18n.js";
import { fmt1, fmtHours, insightsOf, postponedOf } from "../lib/insights.js";
import { MOODS } from "../lib/journal.js";
import { FONT_EM } from "../lib/theme.js";
import { getTodayKey, localDate } from "../lib/utils.js";

// ── Statistics: a short page that says things in sentences ────────────────────

const loc = () => (_LANG === "fr" ? "fr-FR" : "en-US");

function Insight({ x, t }) {
    return (
        <li style={{ display:"grid", gap:14, alignContent:"space-between", padding:"18px 18px 16px", borderRadius:18, background:t.inp }}>
            <p style={{ margin:0, display:"flex", gap:12, font:`400 20px/1.3 ${FONT_EM}`, color:t.text }}><span aria-hidden="true" style={{ fontFamily:"inherit" }}>{x.icon}</span><span style={{ minWidth:0, overflowWrap:"anywhere" }}>{x.text}</span></p>
            <div style={{ display:"grid", gap:8 }}>
                {x.rows.map((r, i) => (
                    <div key={r.label} style={{ display:"grid", gridTemplateColumns:"96px 1fr 62px", gap:10, alignItems:"center", fontSize:12, color:t.textSub }}>
                        <span>{r.label}</span>
                        <span style={{ height:10, borderRadius:99, background:t.progressBg, overflow:"hidden" }}><span style={{ display:"block", height:"100%", width:`${Math.min(100, r.value / x.max * 100)}%`, borderRadius:99, background: i ? `rgba(${t.accMid},0.4)` : t.btn }} /></span>
                        <span style={{ textAlign:"right", color:t.text, fontVariantNumeric:"tabular-nums" }}>{r.shown}</span>
                    </div>
                ))}
                <span style={{ fontSize:12, color:t.textDim }}>{L(`sur ${x.days} jours notés`, `over ${x.days} logged days`)}</span>
            </div>
        </li>
    );
}

function MoodCurve({ data, today, t }) {
    const moods = MOODS(), days = Array.from({ length:30 }, (_, i) => addDaysKey(today, i - 29));
    const W = 1000, H = 260, X = i => 56 + i * (W - 76) / 29, Y = v => 24 + (5 - v) * (H - 68) / 4;
    const pts = days.map((dk, i) => ({ dk, i, v:data.moods?.[dk] || 0 })).filter(p => p.v);
    if (pts.length < 2) return <p style={{ margin:0, fontSize:14, color:t.textSub }}>{L("Note ton humeur deux jours de suite dans le journal, et ta courbe commence ici.", "Log your mood on two days in the journal and your curve starts here.")}</p>;
    const line = pts.map((p, k) => { if (!k) return `M${X(p.i)} ${Y(p.v)}`; const q = pts[k - 1], m = (X(q.i) + X(p.i)) / 2; return `C${m} ${Y(q.v)} ${m} ${Y(p.v)} ${X(p.i)} ${Y(p.v)}`; }).join(" ");
    return (
        <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={L("Humeur des 30 derniers jours", "Mood over the last 30 days")} style={{ display:"block", width:"100%", height:"auto" }}>
            {[1, 2, 3, 4, 5].map(v => <g key={v}><line x1="50" x2={W - 14} y1={Y(v)} y2={Y(v)} stroke={t.progressBg} strokeWidth="1.5" /><text x="16" y={Y(v) + 8} fontSize="22">{moods[v][0]}</text></g>)}
            <path d={line} fill="none" stroke={`rgb(${t.accMid})`} strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
            {pts.map(p => <circle key={p.dk} cx={X(p.i)} cy={Y(p.v)} r="8" fill={moods[p.v][2]} stroke={t.isDark ? "#2a0c1a" : "#fff"} strokeWidth="2.5"><title>{`${localDate(p.dk).toLocaleDateString(loc(), { day:"numeric", month:"long" })} · ${moods[p.v][1]}`}</title></circle>)}
            {days.map((dk, i) => i % 7 === 1 && <text key={dk} x={X(i)} y={H - 8} textAnchor={i > 27 ? "end" : "middle"} fontSize="16" fill={t.isDark ? "rgba(255,236,242,0.7)" : "rgba(70,20,40,0.7)"}>{localDate(dk).toLocaleDateString(loc(), { day:"numeric", month:"short" })}</text>)}
        </svg>
    );
}

export function AnalyticsView({ data, onDeleteGoal, onOpenJournal, s, t }) {
    const today = getTodayKey(), found = insightsOf(data, today), late = postponedOf(data, today);
    const last = Array.from({ length:30 }, (_, i) => addDaysKey(today, i - 29)), avg = a => a.length ? a.reduce((x, y) => x + y, 0) / a.length : null;
    const mood = avg(last.map(dk => data.moods?.[dk]).filter(Boolean)), sleep = avg(last.map(dk => data.wellness?.[dk]?.sleep).filter(Boolean));
    const done = last.reduce((n, dk) => n + (data.days?.[dk]?.goals || []).filter(g => g.done).length, 0);
    const focus = last.reduce((n, dk) => { const v = data.pomodoro?.[dk]; return n + (Array.isArray(v) ? v.reduce((a, x) => a + (x.mins || 0), 0) : +v || 0); }, 0);
    const facts = [mood && L(`une humeur à ${fmt1(mood)} sur 5`, `a mood of ${fmt1(mood)} out of 5`), sleep && L(`${fmtHours(sleep)} de sommeil par nuit`, `${fmtHours(sleep)} of sleep a night`), done && L(`${done} tâche${done > 1 ? "s" : ""} faite${done > 1 ? "s" : ""}`, `${done} task${done > 1 ? "s" : ""} done`), focus && L(`${fmtHours(focus / 60)} de focus`, `${fmtHours(focus / 60)} of focus`)].filter(Boolean);
    return (
        <div className="fi" style={{ display:"grid", gap:18 }}>
            <GlassCard s={s} label={L("Ce que je remarque", "What I notice")}>
                <CardTitle main={L("Ce que je", "What I")} accent={L("remarque", "notice")} right={found.length ? L("Calculé sur ton ordi, sur 6 mois", "Computed on your computer, over 6 months") : ""} t={t} />
                {facts.length > 0 && <p style={{ margin:"0 0 18px", maxWidth:"62ch", fontSize:15, lineHeight:1.6, color:t.text }}>{L("Tes 30 derniers jours : ", "Your last 30 days: ")}{facts.length > 1 ? `${facts.slice(0, -1).join(", ")} ${L("et", "and")} ${facts.at(-1)}` : facts[0]}.</p>}
                {found.length > 0 ? <>
                    <ul style={{ listStyle:"none", margin:0, padding:0, display:"grid", gridTemplateColumns:"repeat(auto-fit,minmax(300px,1fr))", gap:14 }}>{found.map(x => <Insight key={x.id} x={x} t={t} />)}</ul>
                    <p style={{ margin:"14px 0 0", fontSize:12, color:t.textDim }}>{L("Ce sont des choses qui vont ensemble, pas des preuves que l'une cause l'autre.", "These things go together; it doesn't prove one causes the other.")}</p>
                </> : <p style={{ margin:0, maxWidth:"62ch", fontSize:14, lineHeight:1.6, color:t.textSub }}>{L("Je n'ai pas encore vu de lien assez net. Il me faut au moins 5 jours avec et 5 jours sans : note ton humeur, tes nuits et tes habitudes, et les phrases arriveront.", "No clear link yet. I need at least 5 days with and 5 days without: log your mood, nights and habits, and the sentences will come.")}</p>}
            </GlassCard>
            <GlassCard s={s} delay={80} label={L("Ton humeur", "Your mood")}>
                <CardTitle main={L("Ton humeur", "Your mood")} accent={L("sur 30 jours", "over 30 days")} right={<button type="button" onClick={onOpenJournal} style={{ border:"none", background:"none", padding:0, color:t.textSub, fontSize:12, cursor:"pointer" }}>{L("Ouvrir le journal →", "Open the journal →")}</button>} t={t} />
                <MoodCurve data={data} today={today} t={t} />
            </GlassCard>
            <WellnessStats data={data} s={s} t={t} />
            {late.length > 0 && <GlassCard s={s} delay={120} label={L("Ce qui attend", "What's waiting")}>
                <CardTitle main={L("Ce qui attend", "What's been")} accent={L("depuis un moment", "waiting a while")} t={t} />
                <ul style={{ listStyle:"none", margin:0, padding:0 }}>
                    {late.map(g => (
                        <li key={g.id} style={{ display:"flex", alignItems:"center", gap:12, padding:"8px 0", borderTop:`1px solid ${t.divider}`, fontSize:14, color:t.text }}>
                            <span style={{ flex:1, minWidth:0, overflowWrap:"anywhere" }}>{g.text}</span>
                            <span style={{ fontSize:13, color:t.textSub }}>{L(`${g.waiting} jours`, `${g.waiting} days`)}</span>
                            <button type="button" onClick={() => onDeleteGoal(g.dk, g.id)} aria-label={L(`Laisser tomber : ${g.text}`, `Let go: ${g.text}`)} style={{ minHeight:34, padding:"0 12px", borderRadius:999, border:`1px solid ${t.inpBdr}`, background:"transparent", color:t.textSub, fontSize:12, cursor:"pointer" }}>{L("Laisser tomber", "Let go")}</button>
                        </li>
                    ))}
                </ul>
            </GlassCard>}
        </div>
    );
}
