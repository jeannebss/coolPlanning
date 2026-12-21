import { useMemo } from "react";
import { ProgressBar, StatCard } from "./common.jsx";
import { WellnessStats } from "./WellnessStats.jsx";
import { CATEGORIES, CAT_ICONS, catCol } from "../lib/categories.js";
import { DAYS_FR, SCORE_MIN_L3, SCORE_TARGET } from "../lib/constants.js";
import { _LANG, tr } from "../lib/i18n.js";
import { accHex } from "../lib/theme.js";
import { dateToKey, getTodayKey, getWeekLabel, localDate, pc } from "../lib/utils.js";

// ── AnalyticsView ─────────────────────────────────────────────────────────────

export function AnalyticsView({ data, weekKey, monthKey, dailyHabitsCount, journal, weekReviews, pomodoro, settings, onDeleteGoal, t, s }) {
    const scoreTarget = settings?.scoreTarget ?? SCORE_TARGET;
    const scoreMinL3  = settings?.scoreMinL3  ?? SCORE_MIN_L3;
    const todayKeyStr = getTodayKey();

    // All-time goals (for stacked bar) — recomputed only when day data actually changes
    const allGoals = useMemo(() => Object.values(data.days||{}).flatMap(d=>d.goals||[]), [data.days]);

    // Journal entries sorted by date desc
    const journalEntries = useMemo(() => Object.entries(journal)
        .filter(([,tx])=>tx.trim())
        .sort(([a],[b])=>b.localeCompare(a))
        .slice(0,5), [journal]);

    // Habit heatmap: 12 weeks × 7 days
    const heatCols = useMemo(() => {
        const heatStart = localDate(weekKey); heatStart.setDate(heatStart.getDate() - 11*7);
        const todayD = localDate(todayKeyStr);
        return Array.from({length:12}, (_,wi) =>
            Array.from({length:7}, (_,di) => {
                const d = new Date(heatStart); d.setDate(d.getDate() + wi*7 + di);
                const dk = dateToKey(d);
                const done = (data.habits?.days?.[dk]?.done||[]).length;
                const total = dailyHabitsCount || 1;
                return { dk, done, total, isFuture: d > todayD };
            })
        );
    }, [weekKey, data.habits, dailyHabitsCount, todayKeyStr]);

    // Feature 3: Best day of week (4 dernières semaines, exclut aujourd'hui)
    const { weekdayStats, bestWd, maxWdAvg } = useMemo(() => {
        const stats = Array.from({length:7}, (_,wi) => {
            const cutoff = localDate(todayKeyStr); cutoff.setDate(cutoff.getDate() - 28);
            const daysForWd = Object.entries(data.days||{}).filter(([dk]) => {
                if (dk >= todayKeyStr) return false; // exclut aujourd'hui et futur
                const d = localDate(dk);
                return (d.getDay()+6)%7 === wi && d >= cutoff; // 4 semaines max
            });
            const withGoals = daysForWd.filter(([,dv]) => (dv.goals||[]).length > 0); // au moins 1 tâche entrée
            if (!withGoals.length) return { wd:wi, avg:0, count:0 };
            const avg = withGoals.reduce((sum,[,dv]) => {
                const gs = dv.goals||[];
                const settled = gs.filter(g => !g.doing || g.done);
                const done = settled.filter(g=>g.done).length;
                return sum + (settled.length ? Math.round(done/settled.length*100) : 0);
            }, 0) / withGoals.length;
            return { wd:wi, avg:Math.round(avg), count:withGoals.length };
        });
        return {
            weekdayStats: stats,
            bestWd: stats.reduce((best,cur) => cur.avg > best.avg ? cur : best, stats[0]),
            maxWdAvg: Math.max(...stats.map(w=>w.avg), 1),
        };
    }, [data.days, todayKeyStr]);

    // Feature 4: Streak of complete days (>=80%)
    const { currentStreak, bestStreak } = useMemo(() => {
        const dayOk = dk => {
            const gs = data.days?.[dk]?.goals || [];
            return gs.length > 0 && Math.round(gs.filter(g=>g.done).length/gs.length*100) >= 80;
        };
        let streak = 0;
        const d = localDate(todayKeyStr);
        // Today still in progress: the streak isn't broken yet, count from yesterday.
        if (!dayOk(todayKeyStr)) d.setDate(d.getDate()-1);
        while (dayOk(dateToKey(d))) {
            streak++;
            d.setDate(d.getDate()-1);
        }

        const allDks = Object.keys(data.days||{}).sort();
        let best = 0, cur = 0;
        for (const dk of allDks) {
            const gs = data.days[dk]?.goals || [];
            if (gs.length) {
                const done = gs.filter(g=>g.done).length;
                if (Math.round(done/gs.length*100) >= 80) { cur++; best = Math.max(best, cur); continue; }
            }
            cur = 0;
        }
        return { currentStreak: streak, bestStreak: best };
    }, [data.days, todayKeyStr]);

    // Monthly category breakdown
    const monthGoals = useMemo(() => Object.entries(data.days||{})
        .filter(([dk]) => dk.startsWith(monthKey))
        .flatMap(([,dv]) => dv.goals||[]), [data.days, monthKey]);

    return (
        <div className="fi" style={{ display:"grid", gap:18 }}>
            <WellnessStats data={data} s={s} t={t} />
            {/* Streak stat cards */}
            <div data-statgrid style={{ display:"grid", gridTemplateColumns:"repeat(auto-fit,minmax(140px,1fr))", gap:12 }}>
                <StatCard label={tr("streak_lbl")} value={currentStreak === 0 ? "—" : `${currentStreak} 🔥`} color="#f59e0b" delay={0} t={t} />
                <StatCard label={tr("best_streak")} value={bestStreak === 0 ? "—" : `${bestStreak} ⭐`} color="rgb(var(--acc))" delay={0.05} t={t} />
            </div>

            {/* Score journalier — coefficient analytics */}
            {(() => {
                const cutoff90 = localDate(todayKeyStr); cutoff90.setDate(cutoff90.getDate() - 90);
                const cutoff90Key = dateToKey(cutoff90);
                const days90 = Object.entries(data.days||{})
                    .filter(([dk]) => dk >= cutoff90Key)
                    .map(([dk, dv]) => {
                        const gs = dv?.goals||[];
                        const committed = gs.filter(g=>!g.isBonus);
                        const earned = committed.filter(g=>g.done&&g.level).reduce((s,g)=>s+g.level,0);
                        const l3done = committed.filter(g=>g.done&&g.level===3).length;
                        const ok = earned >= scoreTarget && l3done >= scoreMinL3;
                        return { dk, earned, l3done, ok, hasLevel: committed.some(g=>g.level) };
                    })
                    .filter(d=>d.hasLevel)
                    .sort((a,b)=>a.dk.localeCompare(b.dk));
                if (days90.length === 0) return null;
                const avgScore = Math.round(days90.reduce((s,d)=>s+d.earned,0)/days90.length*10)/10;
                const okDays = days90.filter(d=>d.ok).length;
                return (
                    <div className="gc" style={{ ...s.card, marginBottom:14 }}>
                        <div style={s.cardHead}><span style={s.cardTitle}>{tr("score_90")}</span></div>
                        <div style={{ padding:"14px 20px" }}>
                            <div style={{ display:"flex", gap:18, marginBottom:14, flexWrap:"wrap" }}>
                                <div style={{ textAlign:"center" }}>
                                    <div style={{ fontSize:22, fontWeight:800, color:"rgb(var(--acc-mid))" }}>{avgScore}</div>
                                    <div style={{ fontSize:10, color:t.textDim }}>{tr("avg_lbl")} / {scoreTarget} pts</div>
                                </div>
                                <div style={{ textAlign:"center" }}>
                                    <div style={{ fontSize:22, fontWeight:800, color:"#34d399" }}>{okDays}</div>
                                    <div style={{ fontSize:10, color:t.textDim }}>{tr("successful_days")}</div>
                                </div>
                                <div style={{ textAlign:"center" }}>
                                    <div style={{ fontSize:22, fontWeight:800, color:"#38bdf8" }}>{days90.length}</div>
                                    <div style={{ fontSize:10, color:t.textDim }}>{tr("scored_days")}</div>
                                </div>
                            </div>
                            <div style={{ display:"flex", gap:2, alignItems:"flex-end", height:50 }}>
                                {days90.slice(-30).map(d => {
                                    const h = Math.max(4, Math.round(d.earned / scoreTarget * 100));
                                    const col = d.ok?"#34d399":d.earned>=scoreTarget/2?"#f97316":"#f87171";
                                    return (
                                        <div key={d.dk} title={`${d.dk}: ${d.earned}pts`} style={{ flex:1, height:`${Math.min(100,h)}%`, background:col, borderRadius:"2px 2px 0 0", minWidth:3, cursor:"default" }}/>
                                    );
                                })}
                            </div>
                            <div style={{ fontSize:9, color:t.textDim, marginTop:4 }}>{tr("last_30")}</div>
                        </div>
                    </div>
                );
            })()}

            {/* Pomodoro daily chart */}
            {(() => {
                const days14 = Array.from({length:14}, (_,i) => {
                    const d = new Date(); d.setDate(d.getDate() - (13-i));
                    const dk = dateToKey(d);
                    const raw = pomodoro[dk];
                    const mins = Array.isArray(raw) ? raw.reduce((s,x)=>s+(x.mins||0),0) : (typeof raw==="number" ? raw : 0);
                    return { dk, mins, label: d.toLocaleDateString(_LANG==="fr"?"fr-FR":"en-US",{day:"2-digit",month:"2-digit"}) };
                });
                const totalMins = days14.reduce((s,d)=>s+d.mins,0);
                if (!totalMins) return null;
                const maxMins = Math.max(...days14.map(d=>d.mins), 1);
                const fmtTime = m => m >= 60 ? `${Math.floor(m/60)}h${m%60>0?String(m%60).padStart(2,"0"):""}` : `${m}m`;
                return (
                    <div className="gc" style={s.card}>
                        <div style={s.cardHead}>
                            <span style={s.cardTitle}>{tr("pomo_focus")}</span>
                            <span style={{ fontSize:11, color:t.textDim }}>{fmtTime(totalMins)} {tr("pomo_2wks")}</span>
                        </div>
                        <div style={{ padding:"16px 20px" }}>
                            <div style={{ display:"flex", alignItems:"flex-end", gap:4, height:90 }}>
                                {days14.map((d) => {
                                    const h = d.mins ? Math.max((d.mins/maxMins)*100, 6) : 0;
                                    const isToday = d.dk === getTodayKey();
                                    const col = isToday ? accHex(t,"accHi") : accHex(t);
                                    return (
                                        <div key={d.dk} style={{ flex:1, display:"flex", flexDirection:"column", alignItems:"center", gap:3, height:"100%" }}>
                                            {d.mins > 0 && <div style={{ fontSize:9, color:col, fontWeight:700, lineHeight:1 }}>{fmtTime(d.mins)}</div>}
                                            <div style={{ flex:1, width:"100%", display:"flex", alignItems:"flex-end" }}>
                                                <div style={{ width:"100%", height:`${h}%`, minHeight:d.mins?3:0,
                                                    background: d.mins ? `linear-gradient(180deg,${col},${col}88)` : t.progressBg,
                                                    borderRadius:"4px 4px 2px 2px",
                                                    boxShadow: d.mins ? `0 -2px 8px ${col}44` : "none",
                                                    opacity: isToday ? 1 : 0.75 }} />
                                            </div>
                                            <div style={{ fontSize:8, color:isToday?"rgb(var(--acc-hi))":t.textTiny, fontWeight:isToday?700:400, textAlign:"center" }}>
                                                {d.label.slice(0,5)}
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        </div>
                    </div>
                );
            })()}

            {/* Feature 3: Best day of week */}
            <div className="gc" style={s.card}>
                <div style={s.cardHead}>
                    <span style={s.cardTitle}>{tr("best_day_title")}</span>
                    {bestWd.count > 0 && <span style={{ fontSize:11, color:"#34d399", fontWeight:700 }}>{DAYS_FR[bestWd.wd]} — {bestWd.avg}%</span>}
                </div>
                <div style={{ padding:"16px 20px" }}>
                    {bestWd.count === 0
                        ? <div style={{ textAlign:"center", color:t.textTiny, fontSize:12 }}>{tr("not_enough_data")}</div>
                        : (
                            <div style={{ display:"flex", alignItems:"flex-end", gap:6, height:80 }}>
                                {weekdayStats.map((wd) => {
                                    const col = wd.wd === bestWd.wd ? "#34d399" : pc(wd.avg, t);
                                    const h = wd.count ? Math.max((wd.avg / maxWdAvg) * 100, 4) : 0;
                                    return (
                                        <div key={wd.wd} style={{ flex:1, display:"flex", flexDirection:"column", alignItems:"center", gap:3, height:"100%" }}>
                                            <div style={{ fontSize:10, color:col, fontWeight:700, lineHeight:1 }}>{wd.count ? `${wd.avg}%` : ""}</div>
                                            <div style={{ flex:1, width:"100%", display:"flex", alignItems:"flex-end" }}>
                                                <div style={{ width:"100%", height:`${h}%`, minHeight:wd.count?3:0, background:`linear-gradient(180deg,${col},${col}99)`, borderRadius:"4px 4px 2px 2px", boxShadow:wd.avg>0?`0 -2px 8px ${col}44`:"none" }} />
                                            </div>
                                            <div style={{ fontSize:9, color:wd.wd===bestWd.wd?"#34d399":t.textDim, fontWeight:wd.wd===bestWd.wd?700:400 }}>{DAYS_FR[wd.wd].slice(0,3)}</div>
                                        </div>
                                    );
                                })}
                            </div>
                        )
                    }
                </div>
            </div>

            {/* Most postponed tasks */}
            {(() => {
                const allDayGoalsWithDk = Object.entries(data.days||{}).flatMap(([dk, d]) => (d.goals||[]).map(g => ({ ...g, _dk: dk })));
                const withAge = allDayGoalsWithDk
                    .filter(g => !g.done && g.createdAt && !g.carriedOver)
                    .map(g => ({
                        ...g,
                        pendingDays: Math.round(
                            (new Date(getTodayKey()+"T12:00:00") - new Date(g.createdAt+"T12:00:00")) / 86400000
                        )
                    }))
                    .filter(g => g.pendingDays >= 2);
                const seen = new Map();
                for (const g of withAge) {
                    if (!seen.has(g.text) || g.pendingDays > seen.get(g.text).pendingDays) seen.set(g.text, g);
                }
                const top = [...seen.values()].sort((a,b) => b.pendingDays - a.pendingDays).slice(0, 5);
                if (!top.length) return null;
                return (
                    <div className="gc" style={s.card}>
                        <div style={s.cardHead}>
                            <span style={s.cardTitle}>{tr("postponed")}</span>
                            <span style={{ fontSize:11, color:t.textDim }}>{tr("still_pending")}</span>
                        </div>
                        <div style={{ padding:"12px 16px", display:"flex", flexDirection:"column", gap:7 }}>
                            {top.map((g, i) => {
                                const dc = g.pendingDays >= 7 ? "#f87171" : g.pendingDays >= 4 ? "#f97316" : "#fb923c";
                                return (
                                    <div key={g.id} className="fu" style={{ display:"flex", alignItems:"center", gap:10, padding:"10px 12px", borderRadius:10, background:t.card, border:`1px solid ${t.cardBdr}`, animationDelay:`${i*0.04}s` }}>
                                        <span style={{ fontSize:13, fontWeight:800, color:t.textTiny, minWidth:18, textAlign:"center" }}>{i+1}</span>
                                        <span style={{ fontSize:14 }}>{CAT_ICONS[g.cat]||"•"}</span>
                                        <span style={{ flex:1, fontSize:13, color:t.text }}>{g.text}</span>
                                        <span style={{ fontSize:11, padding:"3px 10px", borderRadius:20, background:dc+"18", color:dc, border:`1px solid ${dc}30`, fontWeight:700, whiteSpace:"nowrap" }}>
                      {g.pendingDays} {g.pendingDays>1?tr("day_pl"):tr("day_sg")}
                    </span>
                                        <button onClick={()=>onDeleteGoal(g._dk, g.id)} title={tr("tip_delete_perm")}
                                                style={{ background:"none", border:"none", cursor:"pointer", fontSize:14, color:"#f87171", opacity:0.4, padding:"2px 4px", flexShrink:0, transition:"opacity 0.15s" }}
                                                onMouseEnter={e=>e.currentTarget.style.opacity="1"}
                                                onMouseLeave={e=>e.currentTarget.style.opacity="0.4"}>🗑</button>
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                );
            })()}

            {/* Stacked 100% bar — tâches accomplies par catégorie */}
            {(() => {
                const doneGoals = allGoals.filter(g => g.done);
                const total = doneGoals.length;
                if (!total) return null;
                const segments = CATEGORIES.map(c => {
                    const count = doneGoals.filter(g => g.cat === c.id).length;
                    return { ...c, count, pct: Math.round(count / total * 100) };
                }).filter(s => s.count > 0);
                return (
                    <div className="gc" style={s.card}>
                        <div style={s.cardHead}>
                            <span style={s.cardTitle}>{tr("cat_breakdown")}</span>
                            <span style={{ fontSize:11, color:t.textDim }}>{total} {tr("completed_tasks")}</span>
                        </div>
                        <div style={{ padding:"16px 20px" }}>
                            {/* Barre empilée */}
                            <div style={{ display:"flex", borderRadius:99, overflow:"hidden", height:22, marginBottom:14 }}>
                                {segments.map((seg) => (
                                    <div key={seg.id} className="pb"
                                         title={`${seg.label} : ${seg.count} ${tr("proj_tasks")} (${seg.pct}%)`}
                                         style={{ width:`${seg.pct}%`, background:catCol(seg.id,t), display:"flex", alignItems:"center", justifyContent:"center", transition:"width 0.9s cubic-bezier(0.4,0,0.2,1)", minWidth: seg.pct > 5 ? undefined : 0, overflow:"hidden" }}>
                                        {seg.pct > 7 && <span style={{ fontSize:10, fontWeight:700, color:"#fff", textShadow:"0 1px 3px rgba(0,0,0,0.4)", whiteSpace:"nowrap" }}>{seg.pct}%</span>}
                                    </div>
                                ))}
                            </div>
                            {/* Légende */}
                            <div style={{ display:"flex", flexWrap:"wrap", gap:"8px 16px" }}>
                                {segments.map(seg => (
                                    <div key={seg.id} style={{ display:"flex", alignItems:"center", gap:6 }}>
                                        <div style={{ width:10, height:10, borderRadius:3, background:catCol(seg.id,t), flexShrink:0 }} />
                                        <span style={{ fontSize:11, color:t.textSub }}>{CAT_ICONS[seg.id]} {seg.label}</span>
                                        <span style={{ fontSize:11, fontWeight:700, color:catCol(seg.id,t) }}>{seg.count}</span>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>
                );
            })()}

            {/* Mood graph */}
            {(() => {
                const MOOD_EM = ["","😫","🙁","😐","🙂","😄"];
                const MOOD_COL = ["","#f87171","#fb923c","#fbbf24","#34d399","#38bdf8"];
                const entries = Object.entries(data.moods||{}).filter(([,v])=>v>0).sort(([a],[b])=>a.localeCompare(b)).slice(-30);
                if (entries.length < 2) return null;
                const n = entries.length;
                const W = 300, H = 80, PX = 18, PY = 12;
                const pts = entries.map(([dk,v],i) => ({ x: PX+(i/(n-1))*(W-2*PX), y: H-PY-((v-1)/4)*(H-2*PY), v, dk }));
                const line = pts.map((p,i)=>`${i?"L":"M"}${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" ");
                const fill = `${line} L${pts[n-1].x.toFixed(1)},${H-PY} L${pts[0].x.toFixed(1)},${H-PY} Z`;
                const avg = Math.round(entries.reduce((s,[,v])=>s+v,0)/n*10)/10;
                return (
                    <div className="gc" style={s.card}>
                        <div style={s.cardHead}>
                            <span style={s.cardTitle}>{tr("mood_chart")}</span>
                            <span style={{ fontSize:11, color:t.textDim }}>{tr("avg_lbl")} {avg} {MOOD_EM[Math.round(avg)]}</span>
                        </div>
                        <div style={{ padding:"14px 20px" }}>
                            <svg viewBox={`0 0 ${W} ${H}`} style={{ width:"100%", height:H, overflow:"visible" }}>
                                <defs>
                                    <linearGradient id="moodFill" x1="0" x2="0" y1="0" y2="1">
                                        <stop offset="0%" stopColor={accHex(t)} stopOpacity="0.25" />
                                        <stop offset="100%" stopColor={accHex(t)} stopOpacity="0" />
                                    </linearGradient>
                                </defs>
                                {[1,2,3,4,5].map(v => {
                                    const y = H-PY-((v-1)/4)*(H-2*PY);
                                    return <line key={v} x1={PX} y1={y} x2={W-PX} y2={y} stroke={t.isDark?"rgba(255,255,255,0.06)":"rgba(0,0,0,0.07)"} strokeWidth={1} />;
                                })}
                                <path d={fill} fill="url(#moodFill)" />
                                <path d={line} fill="none" stroke={accHex(t)} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
                                {pts.map((p,i) => (
                                    <g key={i}>
                                        <circle cx={p.x} cy={p.y} r={4} fill={MOOD_COL[p.v]} stroke={t.isDark?"#08080f":"#f1f5f9"} strokeWidth={2} />
                                        <title>{p.dk}: {MOOD_EM[p.v]}</title>
                                    </g>
                                ))}
                                {[1,3,5].map(v => {
                                    const y = H-PY-((v-1)/4)*(H-2*PY);
                                    return <text key={v} x={PX-5} y={y+4} textAnchor="end" fontSize={11} fill={t.isDark?"rgba(255,255,255,0.25)":"rgba(0,0,0,0.3)"}>{MOOD_EM[v]}</text>;
                                })}
                            </svg>
                        </div>
                    </div>
                );
            })()}

            {/* Monthly category breakdown */}
            {monthGoals.length > 0 && (
                <div className="gc" style={s.card}>
                    <div style={s.cardHead}>
                        <span style={s.cardTitle}>{tr("monthly_breakdown")}</span>
                        <span style={{ fontSize:11, color:t.textDim }}>{localDate(monthKey+"-01").toLocaleDateString(_LANG==="fr"?"fr-FR":"en-US",{month:"long",year:"numeric"})}</span>
                    </div>
                    <div style={{ padding:"16px 20px" }}>
                        {CATEGORIES.map(c => {
                            const cg = monthGoals.filter(g => g.cat === c.id);
                            if (!cg.length) return null;
                            const cd = cg.filter(g => g.done).length;
                            const pct = Math.round(cd/cg.length*100);
                            return (
                                <div key={c.id} style={{ marginBottom:14 }}>
                                    <div style={{ display:"flex", justifyContent:"space-between", fontSize:12, marginBottom:5 }}>
                                        <span style={{ color:t.text }}>{CAT_ICONS[c.id]} {c.label}</span>
                                        <span style={{ color:catCol(c.id,t), fontWeight:700 }}>{cd}/{cg.length} — {pct}%</span>
                                    </div>
                                    <ProgressBar pct={pct} color={catCol(c.id,t)} t={t} />
                                </div>
                            );
                        })}
                    </div>
                </div>
            )}

            {/* Résumés de semaine */}
            {(() => {
                const reviews = Object.entries(weekReviews||{})
                    .filter(([,r]) => r.q1||r.q2||r.q3||r.q4)
                    .sort(([a],[b]) => b.localeCompare(a))
                    .slice(0, 2);
                if (!reviews.length) return null;
                const QS = [
                    { key:"q1", label:tr("qa_accomplished"), color:"#34d399" },
                    { key:"q2", label:tr("qa_worked"),       color:"#38bdf8" },
                    { key:"q3", label:tr("qa_differently"),  color:"#f97316" },
                    { key:"q4", label:tr("qa_next"),         color:"rgb(var(--acc-mid))" },
                ];
                return (
                    <div className="gc" style={s.card}>
                        <div style={s.cardHead}>
                            <span style={s.cardTitle}>{tr("reviews_title")}</span>
                            <span style={{ fontSize:11, color:t.textDim }}>{reviews.length} {reviews.length>1?tr("week_pl"):tr("week_sg")}</span>
                        </div>
                        <div style={{ padding:"12px 16px", display:"flex", flexDirection:"column", gap:14, maxHeight:600, overflowY:"auto" }}>
                            {reviews.map(([wk, r]) => (
                                <div key={wk} className="fu" style={{ borderRadius:12, border:`1px solid ${t.cardBdr}`, overflow:"hidden" }}>
                                    <div style={{ padding:"9px 14px", background:t.progressBg, display:"flex", justifyContent:"space-between", alignItems:"center" }}>
                                        <span style={{ fontSize:12, fontWeight:700, color:"#f97316" }}>📅 {getWeekLabel(wk)}</span>
                                    </div>
                                    <div style={{ padding:"12px 14px", display:"flex", flexDirection:"column", gap:10 }}>
                                        {QS.map(({ key, label, color }) => r[key] ? (
                                            <div key={key}>
                                                <div style={{ fontSize:10, fontWeight:700, color, marginBottom:3 }}>{label}</div>
                                                <div style={{ fontSize:12, color:t.text, lineHeight:1.6, whiteSpace:"pre-wrap" }}>{r[key]}</div>
                                            </div>
                                        ) : null)}
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                );
            })()}

            {/* Journal entries */}
            {journalEntries.length > 0 && (
                <div className="gc" style={s.card}>
                    <div style={s.cardHead}>
                        <span style={s.cardTitle}>{tr("journal_section")}</span>
                        <span style={{ fontSize:11, color:t.textDim }}>{journalEntries.length} {journalEntries.length>1?tr("entry_pl"):tr("entry_sg")}</span>
                    </div>
                    <div style={{ padding:"12px 16px", display:"flex", flexDirection:"column", gap:10, maxHeight:480, overflowY:"auto" }}>
                        {journalEntries.map(([dk,tx])=>(
                            <div key={dk} className="fu" style={{ borderRadius:10, border:`1px solid ${t.cardBdr}` }}>
                                <div style={{ padding:"8px 14px", background:t.progressBg, display:"flex", justifyContent:"space-between", alignItems:"center", borderRadius:"10px 10px 0 0" }}>
                  <span style={{ fontSize:11, fontWeight:600, color:t.textSub }}>
                    {new Date(dk+"T12:00:00").toLocaleDateString(_LANG==="fr"?"fr-FR":"en-US",{weekday:"long",day:"numeric",month:"long"})}
                  </span>
                                    <span style={{ fontSize:10, color:t.textDim }}>{dk}</span>
                                </div>
                                <div style={{ padding:"12px 14px", fontSize:13, color:t.text, lineHeight:1.65, whiteSpace:"pre-wrap", wordBreak:"break-word", maxHeight:180, overflowY:"auto" }}>{tx}</div>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {/* Habit heatmap */}
            <div className="gc" style={s.card}>
                <div style={s.cardHead}><span style={s.cardTitle}>{tr("habit_heatmap")}</span></div>
                <div style={{ padding:"16px 20px", overflowX:"auto" }}>
                    <div style={{ display:"inline-flex", gap:4 }}>
                        {/* Day labels */}
                        <div style={{ display:"flex", flexDirection:"column", gap:4, paddingTop:20 }}>
                            {DAYS_FR.map((d,i) => (
                                <div key={i} style={{ height:14, fontSize:9, color:t.textDim, display:"flex", alignItems:"center", paddingRight:6, whiteSpace:"nowrap" }}>{d.slice(0,3)}</div>
                            ))}
                        </div>
                        {/* Columns */}
                        {heatCols.map((col,wi) => (
                            <div key={wi} style={{ display:"flex", flexDirection:"column", gap:4 }}>
                                <div style={{ fontSize:8, color:t.textTiny, textAlign:"center", height:16, display:"flex", alignItems:"center", justifyContent:"center", whiteSpace:"nowrap" }}>
                                    {wi%3===0 ? localDate(col[0].dk).toLocaleDateString(_LANG==="fr"?"fr-FR":"en-US",{day:"2-digit",month:"2-digit"}) : ""}
                                </div>
                                {col.map((cell,di) => {
                                    const ratio    = cell.isFuture ? 0 : cell.done / cell.total;
                                    const isEmpty  = ratio === 0;
                                    const bg       = cell.isFuture ? "transparent"
                                        : isEmpty ? (t.isDark ? "rgba(255,255,255,0.04)" : "rgba(0,0,0,0.06)")
                                            : ratio === 1 ? "rgba(16,185,129,1)"
                                                : ratio < 0.5 ? `rgba(var(--acc),${0.2+ratio*0.7})`
                                                    : `rgba(52,211,153,${0.2+ratio*0.7})`;
                                    return (
                                        <div key={di} title={`${cell.dk}: ${cell.done}/${cell.total} ${tr("hdr_habits").toLowerCase()}`}
                                             style={{ width:14, height:14, borderRadius:3, background:bg, cursor:"default", transition:"transform 0.1s" }}
                                             onMouseEnter={e=>{ e.currentTarget.style.transform="scale(1.3)"; }}
                                             onMouseLeave={e=>{ e.currentTarget.style.transform="scale(1)"; }}
                                        />
                                    );
                                })}
                            </div>
                        ))}
                    </div>
                    <div style={{ display:"flex", gap:6, alignItems:"center", marginTop:12, justifyContent:"flex-end" }}>
                        <span style={{ fontSize:10, color:t.textDim }}>{tr("less_lbl")}</span>
                        {[0,0.25,0.5,0.75,1].map(v=>(
                            <div key={v} style={{ width:12, height:12, borderRadius:3, background:v===0?(t.isDark?"rgba(255,255,255,0.04)":"rgba(0,0,0,0.06)"):v===1?"rgba(16,185,129,1)":v<0.5?`rgba(var(--acc),${0.2+v*0.7})`:`rgba(52,211,153,${0.2+v*0.7})` }} />
                        ))}
                        <span style={{ fontSize:10, color:t.textDim }}>{tr("more_lbl")}</span>
                    </div>
                </div>
            </div>
        </div>
    );
}
