import { WATER_GOAL, addDaysKey } from "../lib/agenda.js";
import { L, _LANG } from "../lib/i18n.js";
import { FONT_HEAD } from "../lib/theme.js";
import { getTodayKey, localDate } from "../lib/utils.js";

// ── Water + sleep over the last 14 days (Analytics) ───────────────────────────

export function WellnessStats({ data, s, t }) {
    const today = getTodayKey();
    const goal = data.settings?.waterGoal || WATER_GOAL;
    const days = Array.from({ length:14 }, (_, i) => addDaysKey(today, i - 13)).map(dk => ({ dk, ...(data.wellness?.[dk] || {}), mood: data.moods?.[dk] || 0 }));
    const logged = arr => arr.filter(v => v != null && v !== 0);
    const avg = arr => arr.length ? arr.reduce((a, b) => a + b, 0) / arr.length : null;
    const waterAvg = avg(logged(days.map(d => d.water)));
    const sleepAvg = avg(logged(days.map(d => d.sleep)));
    const goalDays = days.filter(d => (d.water || 0) >= goal).length;
    // mood after short vs good nights (only days with both)
    const both = days.filter(d => d.sleep != null && d.mood > 0);
    const moodShort = avg(both.filter(d => d.sleep < 7).map(d => d.mood)), moodGood = avg(both.filter(d => d.sleep >= 7).map(d => d.mood));
    if (waterAvg == null && sleepAvg == null) return null;
    const loc = _LANG === "fr" ? "fr-FR" : "en-US";
    const bars = (key, max, col) => (
        <div style={{ display:"flex", alignItems:"flex-end", gap:4, height:70 }}>
            {days.map(d => {
                const v = d[key] || 0;
                return (
                    <div key={d.dk} title={`${localDate(d.dk).toLocaleDateString(loc, { day:"numeric", month:"short" })} · ${v || "–"}`} style={{ flex:1, display:"flex", flexDirection:"column", alignItems:"center", gap:3, height:"100%", justifyContent:"flex-end" }}>
                        <div style={{ width:"100%", height:`${Math.max(v ? 6 : 2, Math.min(1, v / max) * 100)}%`, borderRadius:"5px 5px 2px 2px", background: v ? col : t.progressBg, transition:"height .6s cubic-bezier(.2,.8,.2,1)" }} />
                        <span style={{ fontSize:8, color: d.dk === today ? t.text : t.textDim }}>{localDate(d.dk).getDate()}</span>
                    </div>
                );
            })}
        </div>
    );
    const stat = (label, value) => (
        <div><div style={{ fontFamily:FONT_HEAD, fontSize:24, fontWeight:400, color:t.text, lineHeight:1.1 }}>{value}</div><div style={{ fontSize:11, color:t.textSub }}>{label}</div></div>
    );
    return (
        <div className="glass up" style={{ ...s.card, padding:"16px 20px" }}>
            <div style={{ display:"flex", alignItems:"baseline", justifyContent:"space-between", marginBottom:14 }}>
                <h2 style={{ margin:0, fontFamily:FONT_HEAD, fontWeight:500, fontSize:16, color:t.text }}>{L("Eau & sommeil", "Water & sleep")} <span className="em">{L("14 jours", "14 days")}</span></h2>
            </div>
            <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fit,minmax(260px,1fr))", gap:22 }}>
                <div style={{ display:"grid", gap:10 }}>
                    <div style={{ display:"flex", gap:22 }}>
                        {stat(L("verres / jour en moyenne", "glasses a day on average"), waterAvg == null ? "–" : waterAvg.toFixed(1))}
                        {stat(L(`jours à ${goal} verres`, `days at ${goal} glasses`), `${goalDays}/14`)}
                    </div>
                    {bars("water", goal, t.btn)}
                </div>
                <div style={{ display:"grid", gap:10 }}>
                    <div style={{ display:"flex", gap:22, flexWrap:"wrap" }}>
                        {stat(L("heures de sommeil en moyenne", "hours of sleep on average"), sleepAvg == null ? "–" : sleepAvg.toFixed(1))}
                        {moodShort != null && moodGood != null && stat(L("humeur : nuit < 7 h → ≥ 7 h", "mood: night < 7 h → ≥ 7 h"), `${moodShort.toFixed(1)} → ${moodGood.toFixed(1)}`)}
                    </div>
                    {bars("sleep", 10, `rgba(${t.accMid},0.75)`)}
                </div>
            </div>
        </div>
    );
}
