import { useRef, useState } from "react";
import { CardTitle, GlassCard } from "./DayExtras.jsx";
import { JournalBook } from "./JournalBook.jsx";
import { YearPixels } from "./YearPixels.jsx";
import { AliveList } from "./SoulCards.jsx";
import { EmptyState, SectionHeader } from "./common.jsx";
import { CAT_ICONS } from "../lib/categories.js";
import { L, _LANG, tr } from "../lib/i18n.js";
import { getTodayKey, getWeekLabel, localDate, pc } from "../lib/utils.js";

// The few words around what was searched
const excerpt = (text, q) => { const one = text.replace(/\s+/g, " "), i = Math.max(0, one.toLowerCase().indexOf(q) - 30); return (i ? "…" : "") + one.slice(i, i + 160); };

// ── HistoryView: the journal book, the year in pixels, then the logs ──────────

export function HistoryView({ data, openDay, onDeletePomodoro, onJournalChange, onMood, onRemoveAlive, onDeleteGoal, s, t }) {
    const [query, setQuery] = useState("");
    const [openSections, setOpenSections] = useState({ alive: true, days: false, pomo: false });
    const [openItems, setOpenItems] = useState({});

    const [page, setPage] = useState(openDay || getTodayKey());   // the day the book is open at
    const book = useRef(null);
    const openPage = dk => { setPage(dk); book.current?.closest("#main-content")?.scrollTo({ top:0, behavior:"smooth" }); };

    const q = query.trim().toLowerCase();

    const toggleSection = key => setOpenSections(prev => ({ ...prev, [key]: !prev[key] }));
    const toggleItem = key => setOpenItems(prev => ({ ...prev, [key]: !prev[key] }));

    // Journal entries
    const journalEntries = Object.entries(data.journal||{})
        .filter(([,tx]) => tx.trim())
        .filter(([dk, tx]) => !q || dk.includes(q) || tx.toLowerCase().includes(q))
        .sort(([a],[b]) => b.localeCompare(a));

    const pageCount = Object.values(data.journal||{}).filter(x => x.trim()).length;

    // Day task history
    const dayEntries = Object.entries(data.days||{})
        .filter(([, dv]) => (dv.goals||[]).length > 0)
        .filter(([dk, dv]) => !q || dk.includes(q) || (dv.goals||[]).some(g => g.text.toLowerCase().includes(q)))
        .sort(([a],[b]) => b.localeCompare(a));

    return (
        <div className="fi" style={{ display:"grid", gap:14 }}>
            <div ref={book}>
                <GlassCard s={s} label={L("Mon journal","My journal")}>
                    <CardTitle main={L("Mon","My")} accent={L("journal","journal")} right={`${pageCount} ${pageCount>1?L("pages écrites","pages written"):L("page écrite","page written")}`} t={t} />
                    <JournalBook data={data} at={page} onAt={setPage} onText={onJournalChange} onMood={onMood} t={t} />
                </GlassCard>
            </div>

            <GlassCard s={s} delay={80} label={L("Ton année en pixels","Your year in pixels")}>
                <CardTitle main={L("Ton année","Your year")} accent={L("en pixels","in pixels")} t={t} />
                <YearPixels data={data} onOpen={openPage} onMood={onMood} t={t} />
            </GlassCard>

            {/* Search bar */}
            <div style={{ position:"relative" }}>
                <span style={{ position:"absolute", left:14, top:"50%", transform:"translateY(-50%)", fontSize:14, color:t.textDim, pointerEvents:"none" }}>🔍</span>
                <input
                    value={query}
                    onChange={e => setQuery(e.target.value)}
                    placeholder={tr("search_history")}
                    style={{ ...s.input, paddingLeft:38, fontSize:13 }}
                />
                {query && (
                    <button onClick={() => setQuery("")} style={{ position:"absolute", right:12, top:"50%", transform:"translateY(-50%)", background:"none", border:"none", cursor:"pointer", color:t.textDim, fontSize:14 }}>✕</button>
                )}
            </div>

            {q && (
                <div className="gc" style={{ ...s.card, padding:"8px" }}>
                    {journalEntries.length === 0
                        ? <EmptyState t={t} padding={16} fontSize={13}>{tr("no_entries_q")}</EmptyState>
                        : journalEntries.slice(0,20).map(([dk, tx]) => (
                            <button key={dk} type="button" className="ir" onClick={()=>openPage(dk)} style={{ display:"flex", gap:14, width:"100%", padding:"10px 12px", border:"none", background:"transparent", color:t.text, fontSize:13, textAlign:"left", cursor:"pointer" }}>
                                <span style={{ minWidth:96, color:t.textSub }}>{localDate(dk).toLocaleDateString(_LANG==="fr"?"fr-FR":"en-US",{ day:"numeric", month:"short", year:"numeric" })}</span>
                                <span style={{ minWidth:0, overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap" }}>{excerpt(tx, q)}</span>
                            </button>
                        ))}
                </div>
            )}

            {/* Things that made me feel alive */}
            <div className="gc" style={s.card}>
                <SectionHeader label={_LANG==="fr" ? "✦ Ce qui m'a fait me sentir vivante" : "✦ Things that made me feel alive"} count={String((data.alive||[]).length)} open={openSections.alive} onToggle={() => toggleSection("alive")} t={t} />
                {openSections.alive && <div style={{ padding:"10px 14px" }}><AliveList moments={data.alive||[]} query={q} onRemove={onRemoveAlive} t={t} /></div>}
            </div>

            {/* Day tasks section */}
            <div className="gc" style={s.card}>
                <SectionHeader label={tr("tasks_section")} count={`${dayEntries.length} ${dayEntries.length!==1?tr("day_pl"):tr("day_sg")}`} open={openSections.days} onToggle={() => toggleSection("days")} t={t} />
                {openSections.days && (
                    <div style={{ padding:"10px 14px", display:"flex", flexDirection:"column", gap:8 }}>
                        {dayEntries.length === 0
                            ? <EmptyState t={t} padding={24} fontSize={12}>{q?tr("no_days_q"):tr("no_days")}</EmptyState>
                            : dayEntries.map(([dk, dv]) => {
                                const isOpen = !!openItems["d_"+dk];
                                const goals = q ? (dv.goals||[]).filter(g => !q || g.text.toLowerCase().includes(q) || dk.includes(q)) : (dv.goals||[]);
                                const done = goals.filter(g=>g.done).length;
                                const pct = goals.length ? Math.round(done/goals.length*100) : 0;
                                const col = pc(pct, t);
                                return (
                                    <div key={dk} style={{ borderRadius:10, border:`1px solid ${t.cardBdr}`, overflow:"hidden" }}>
                                        <button onClick={() => toggleItem("d_"+dk)} style={{ width:"100%", display:"flex", justifyContent:"space-between", alignItems:"center", padding:"8px 14px", background:t.progressBg, border:"none", cursor:"pointer" }}>
                        <span style={{ fontSize:12, fontWeight:600, color:t.textSub }}>
                          {new Date(dk+"T12:00:00").toLocaleDateString(_LANG==="fr"?"fr-FR":"en-US",{weekday:"short",day:"numeric",month:"short"})}
                        </span>
                                            <div style={{ display:"flex", alignItems:"center", gap:8 }}>
                                                <span style={{ fontSize:11, color:col, fontWeight:700 }}>{done}/{goals.length} — {pct}%</span>
                                                <span style={{ fontSize:10, color:t.textDim }}>{isOpen ? "▲" : "▼"}</span>
                                            </div>
                                        </button>
                                        {isOpen && (
                                            <div style={{ padding:"10px 14px", display:"flex", flexDirection:"column", gap:5 }}>
                                                {goals.map(g => (
                                                    <div key={g.id} className="fu" style={{ display:"flex", alignItems:"center", gap:8, fontSize:12, color:g.done?t.textSub:t.text }}>
                                                        <span style={{ color:g.done?"#34d399":"#f87171", fontSize:11, minWidth:14 }}>{g.done?"✓":"✕"}</span>
                                                        <span style={{ fontSize:13 }}>{CAT_ICONS[g.cat]||"•"}</span>
                                                        <span style={{ flex:1, textDecoration:g.done?"line-through":"none", opacity:g.done?0.6:1 }}>{g.text}</span>
                                                        <button onClick={() => onDeleteGoal(dk, g.id)}
                                                                style={{ background:"none", border:"none", cursor:"pointer", color:t.delColor, fontSize:12, padding:"2px 5px", opacity:0.35, transition:"opacity 0.15s" }}
                                                                onMouseEnter={e=>e.currentTarget.style.opacity="1"} onMouseLeave={e=>e.currentTarget.style.opacity="0.35"}
                                                                title={tr("tip_delete_perm")}>✕</button>
                                                    </div>
                                                ))}
                                            </div>
                                        )}
                                    </div>
                                );
                            })
                        }
                    </div>
                )}
            </div>

            {/* Weekly reviews */}
            {(() => {
                const QS = [["q1","qa_accomplished"],["q2","qa_worked"],["q3","qa_differently"],["q4","qa_next"]];
                const reviews = Object.entries(data.weekReviews||{}).filter(([,r]) => QS.some(([k]) => r[k] && (!q || r[k].toLowerCase().includes(q)))).sort(([a],[b]) => b.localeCompare(a));
                if (!reviews.length) return null;
                return (
                    <div className="gc" style={s.card}>
                        <SectionHeader label={tr("reviews_title")} count={`${reviews.length} ${reviews.length>1?tr("week_pl"):tr("week_sg")}`} open={openSections.reviews} onToggle={() => toggleSection("reviews")} t={t} />
                        {openSections.reviews && <div style={{ padding:"14px 18px", display:"grid", gap:20 }}>
                            {reviews.map(([wk, r]) => (
                                <section key={wk}>
                                    <h3 style={{ margin:"0 0 8px", fontSize:14, color:t.text }}>{getWeekLabel(wk)}</h3>
                                    {QS.map(([k, lbl]) => r[k] && <p key={k} style={{ margin:"0 0 8px", fontSize:13, lineHeight:1.55, color:t.text, whiteSpace:"pre-wrap" }}><span style={{ color:t.textSub }}>{tr(lbl)}</span><br />{r[k]}</p>)}
                                </section>
                            ))}
                        </div>}
                    </div>
                );
            })()}

            {/* Pomodoro log */}
            {(() => {
                const fmtTime = m => m >= 60 ? `${Math.floor(m/60)}h${m%60>0?String(m%60).padStart(2,"0"):""}` : `${m} min`;
                const pomoSessions = Object.entries(data.pomodoro||{})
                    .map(([dk, val]) => {
                        const sessions = Array.isArray(val) ? val
                            : typeof val === "number" && val > 0 ? [{ id:"_legacy_"+dk, mins:val, at:"" }]
                                : [];
                        return { dk, sessions };
                    })
                    .filter(({sessions}) => sessions.length > 0)
                    .filter(({dk}) => !q || dk.includes(q) || new Date(dk+"T12:00:00").toLocaleDateString(_LANG==="fr"?"fr-FR":"en-US",{weekday:"long",day:"numeric",month:"long",year:"numeric"}).toLowerCase().includes(q))
                    .sort((a,b) => b.dk.localeCompare(a.dk));
                if (!pomoSessions.length) return null;
                const totalMins = pomoSessions.reduce((s,{sessions})=>s+sessions.reduce((ss,x)=>ss+(x.mins||0),0),0);
                const totalSessions = pomoSessions.reduce((s,{sessions})=>s+sessions.length,0);
                return (
                    <div className="gc" style={s.card}>
                        <SectionHeader
                            label={tr("pomo_section")}
                            count={`${totalSessions} ${totalSessions!==1?tr("session_pl"):tr("session_sg")} · ${fmtTime(totalMins)}`}
                            open={openSections.pomo}
                            onToggle={() => toggleSection("pomo")}
                            t={t}
                        />
                        {openSections.pomo && (
                            <div style={{ padding:"10px 14px", display:"flex", flexDirection:"column", gap:10 }}>
                                {pomoSessions.map(({dk, sessions}) => {
                                    const dayTotal = sessions.reduce((s,x)=>s+(x.mins||0),0);
                                    return (
                                        <div key={dk}>
                                            <div style={{ fontSize:11, fontWeight:700, color:"rgb(var(--acc))", padding:"4px 8px", display:"flex", justifyContent:"space-between" }}>
                                                <span>{new Date(dk+"T12:00:00").toLocaleDateString(_LANG==="fr"?"fr-FR":"en-US",{weekday:"long",day:"numeric",month:"long"})}</span>
                                                <span style={{ fontWeight:400, color:t.textDim }}>{fmtTime(dayTotal)}</span>
                                            </div>
                                            <div style={{ display:"flex", flexDirection:"column", gap:3 }}>
                                                {sessions.map((sess, i) => (
                                                    <div key={sess.id} className="fu" style={{ display:"flex", alignItems:"center", gap:10, padding:"6px 10px 6px 16px", borderRadius:8, border:`1px solid ${t.cardBdr}` }}>
                                                        <span style={{ fontSize:12 }}>🍅</span>
                                                        <span style={{ fontSize:11, color:t.textSub, flex:1 }}>{tr("session_sg")} {i+1}{sess.at ? ` · ${sess.at}` : ""}</span>
                                                        <span style={{ fontSize:11, fontWeight:700, color:"rgb(var(--acc))" }}>{fmtTime(sess.mins)}</span>
                                                        <button onClick={() => onDeletePomodoro(dk, sess.id)}
                                                                style={{ background:"none", border:"none", cursor:"pointer", color:t.delColor, fontSize:12, padding:"2px 5px", opacity:0.35, transition:"opacity 0.15s" }}
                                                                onMouseEnter={e=>e.currentTarget.style.opacity="1"} onMouseLeave={e=>e.currentTarget.style.opacity="0.35"}
                                                                title={tr("tip_delete_perm")}>✕</button>
                                                    </div>
                                                ))}
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        )}
                    </div>
                );
            })()}
        </div>
    );
}
