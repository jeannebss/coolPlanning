import { useEffect, useState } from "react";
import { AliveList } from "./SoulCards.jsx";
import { EmptyState, SectionHeader } from "./common.jsx";
import { CAT_ICONS } from "../lib/categories.js";
import { DAYS_FR, MONTHS_FR } from "../lib/constants.js";
import { _LANG, tr } from "../lib/i18n.js";
import { getTodayKey, pc } from "../lib/utils.js";

// ── HistoryCalendar ───────────────────────────────────────────────────────────

function HistoryCalendar({ data, t, s }) {
    const now = new Date();
    const [year,  setYear]  = useState(now.getFullYear());
    const [month, setMonth] = useState(now.getMonth());
    const [selDk, setSelDk] = useState(null);
    const todayKey = getTodayKey();

    const daysInMonth = new Date(year, month+1, 0).getDate();
    const startDow    = (new Date(year, month, 1).getDay()+6)%7; // Mon=0

    const prevM = () => { if (month===0){setMonth(11);setYear(y=>y-1);}else setMonth(m=>m-1); setSelDk(null); };
    const nextM = () => {
        if (year===now.getFullYear()&&month===now.getMonth()) return;
        if (month===11){setMonth(0);setYear(y=>y+1);}else setMonth(m=>m+1);
        setSelDk(null);
    };
    const canNext = !(year===now.getFullYear()&&month===now.getMonth());

    const MOOD_EM  = ["","😫","🙁","😐","🙂","😄"];

    const cells = [];
    for (let i=0;i<startDow;i++) cells.push(null);
    for (let d=1;d<=daysInMonth;d++) {
        const dk = `${year}-${String(month+1).padStart(2,"0")}-${String(d).padStart(2,"0")}`;
        const hasJ   = !!(data.journal?.[dk]?.trim());
        const goals  = data.days?.[dk]?.goals||[];
        const done   = goals.filter(g=>g.done).length;
        const mood   = data.moods?.[dk]||0;
        const future = dk > todayKey;
        cells.push({ d, dk, hasJ, total:goals.length, done, mood, future });
    }

    const selData = selDk ? { journal:data.journal?.[selDk]||"", goals:data.days?.[selDk]?.goals||[], mood:data.moods?.[selDk]||0 } : null;

    return (
        <div>
            {/* Month nav */}
            <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:12 }}>
                <button onClick={prevM} style={{ ...s.iconBtn, border:`1px solid ${t.inpBdr}` }}>◀</button>
                <span style={{ fontSize:14, fontWeight:700, color:t.text }}>{MONTHS_FR[month]} {year}</span>
                <button onClick={nextM} disabled={!canNext} style={{ ...s.iconBtn, border:`1px solid ${t.inpBdr}`, opacity:canNext?1:0.3 }}>▶</button>
            </div>

            {/* Day-of-week headers */}
            <div style={{ display:"grid", gridTemplateColumns:"repeat(7,1fr)", gap:2, marginBottom:2 }}>
                {DAYS_FR.map(d=>(
                    <div key={d} style={{ textAlign:"center", fontSize:9, color:t.textTiny, fontWeight:700, padding:"3px 0", textTransform:"uppercase" }}>{d.slice(0,2)}</div>
                ))}
            </div>

            {/* Grid */}
            <div style={{ display:"grid", gridTemplateColumns:"repeat(7,1fr)", gap:2 }}>
                {cells.map((cell,i) => {
                    if (!cell) return <div key={`e${i}`} />;
                    const { d, dk, hasJ, total, done, mood, future } = cell;
                    const isSel   = selDk===dk, isToday=dk===todayKey;
                    let dotCol = null;
                    if (!future) {
                        if (hasJ && total>0) dotCol="rgb(var(--acc))";
                        else if (hasJ)       dotCol="#38bdf8";
                        else if (total>0)    dotCol = done/total>=0.8?"#34d399":done/total>=0.5?"#f97316":"#f87171";
                    }
                    return (
                        <button key={dk} onClick={()=>setSelDk(isSel?null:dk)}
                                style={{ padding:"5px 2px", borderRadius:7, border:`1px solid ${isSel?"rgb(var(--acc))":isToday?"rgba(var(--acc),0.45)":"transparent"}`,
                                    background:isSel?"rgba(var(--acc),0.15)":isToday?"rgba(var(--acc),0.07)":"transparent",
                                    cursor:"pointer", display:"flex", flexDirection:"column", alignItems:"center", gap:2, opacity:future?0.3:1 }}>
                            <span style={{ fontSize:11, fontWeight:isToday?800:400, color:isToday?"rgb(var(--acc-hi))":t.text, lineHeight:1 }}>{d}</span>
                            {dotCol && <div style={{ width:5, height:5, borderRadius:"50%", background:dotCol, flexShrink:0 }} />}
                            {mood>0 && !future && <span style={{ fontSize:8, lineHeight:1 }}>{MOOD_EM[mood]}</span>}
                        </button>
                    );
                })}
            </div>

            {/* Legend */}
            <div style={{ display:"flex", gap:10, marginTop:8, flexWrap:"wrap" }}>
                {[["rgb(var(--acc))",tr("legend_jt")],["#38bdf8",tr("legend_j")],["#34d399",tr("legend_80")],["#f97316",tr("legend_50")],["#f87171",tr("legend_u50")]].map(([col,lbl])=>(
                    <div key={lbl} style={{ display:"flex", alignItems:"center", gap:3 }}>
                        <div style={{ width:6, height:6, borderRadius:"50%", background:col, flexShrink:0 }} />
                        <span style={{ fontSize:9, color:t.textDim }}>{lbl}</span>
                    </div>
                ))}
            </div>

            {/* Day detail panel */}
            {selData && (
                <div className="fu" style={{ marginTop:12, borderRadius:12, border:`1px solid rgba(var(--acc),0.3)`, overflow:"hidden" }}>
                    <div style={{ padding:"9px 14px", background:"rgba(var(--acc),0.08)", display:"flex", justifyContent:"space-between", alignItems:"center" }}>
            <span style={{ fontSize:12, fontWeight:700, color:"rgb(var(--acc-hi))" }}>
              {new Date(selDk+"T12:00:00").toLocaleDateString(_LANG==="fr"?"fr-FR":"en-US",{weekday:"long",day:"numeric",month:"long",year:"numeric"})}
            </span>
                        {selData.mood>0 && <span style={{ fontSize:18 }}>{MOOD_EM[selData.mood]}</span>}
                    </div>
                    <div style={{ padding:"12px 14px", display:"flex", flexDirection:"column", gap:10 }}>
                        {selData.journal && (
                            <div>
                                <div style={{ fontSize:10, fontWeight:700, color:"#38bdf8", marginBottom:4 }}>📝 Journal</div>
                                <div style={{ fontSize:12, color:t.text, lineHeight:1.65, whiteSpace:"pre-wrap" }}>{selData.journal}</div>
                            </div>
                        )}
                        {selData.goals.length>0 && (
                            <div>
                                <div style={{ fontSize:10, fontWeight:700, color:"#34d399", marginBottom:6 }}>✅ {tr("tasks_section").replace("✅ ","")} ({selData.goals.filter(g=>g.done).length}/{selData.goals.length})</div>
                                <div style={{ display:"flex", flexDirection:"column", gap:3 }}>
                                    {selData.goals.map(g=>(
                                        <div key={g.id} style={{ display:"flex", alignItems:"center", gap:7 }}>
                                            <span style={{ color:g.done?"#34d399":"#f87171", fontSize:10, minWidth:10 }}>{g.done?"✓":"○"}</span>
                                            <span style={{ fontSize:12 }}>{CAT_ICONS[g.cat]||"•"}</span>
                                            <span style={{ fontSize:12, color:g.done?t.textSub:t.text, textDecoration:g.done?"line-through":"none", opacity:g.done?0.7:1 }}>{g.text}</span>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}
                        {!selData.journal && !selData.goals.length && (
                            <div style={{ textAlign:"center", color:t.textTiny, fontSize:12, padding:"6px 0" }}>{tr("no_data_day")}</div>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
}

// ── JournalHistoryEntry ───────────────────────────────────────────────────────

function JournalHistoryEntry({ dk, tx, isOpen, onToggle, onSave, t, s }) {
    const [draft, setDraft] = useState(tx);
    const [editing, setEditing] = useState(false);
    useEffect(() => { setDraft(tx); }, [tx]);
    return (
        <div style={{ borderRadius:10, border:`1px solid ${editing?"rgb(var(--acc))":t.cardBdr}`, transition:"border-color 0.2s" }}>
            <div style={{ display:"flex", alignItems:"center", padding:"8px 14px", background:t.progressBg, borderRadius: isOpen ? "10px 10px 0 0" : 10 }}>
                <button onClick={onToggle} style={{ flex:1, display:"flex", justifyContent:"space-between", alignItems:"center", background:"none", border:"none", cursor:"pointer", padding:0 }}>
          <span style={{ fontSize:12, fontWeight:600, color:t.textSub }}>
            {new Date(dk+"T12:00:00").toLocaleDateString(_LANG==="fr"?"fr-FR":"en-US",{weekday:"long",day:"numeric",month:"long",year:"numeric"})}
          </span>
                    <span style={{ fontSize:10, color:t.textDim }}>{isOpen ? "▲" : "▼"}</span>
                </button>
                {isOpen && !editing && (
                    <button onClick={e=>{e.stopPropagation();setEditing(true);}} style={{ marginLeft:8, background:"none", border:"none", cursor:"pointer", fontSize:13, color:t.textDim, padding:"2px 4px" }} title={tr("edit_lbl")}>✏️</button>
                )}
            </div>
            {isOpen && (
                <div style={{ padding:"10px 14px" }}>
                    {editing ? (
                        <>
              <textarea
                  autoFocus
                  value={draft}
                  onChange={e=>setDraft(e.target.value)}
                  style={{ ...s.input, width:"100%", minHeight:120, fontSize:13, lineHeight:1.65, resize:"vertical", padding:"10px 12px", boxSizing:"border-box" }}
              />
                            <div style={{ display:"flex", gap:8, marginTop:8, justifyContent:"flex-end" }}>
                                <button onClick={()=>{setDraft(tx);setEditing(false);}} style={{ padding:"5px 14px", borderRadius:8, border:`1px solid ${t.inpBdr}`, background:"transparent", color:t.textSub, fontSize:12, cursor:"pointer" }}>{tr("cancel")}</button>
                                <button onClick={()=>{onSave(draft);setEditing(false);}} style={{ padding:"5px 14px", borderRadius:8, border:"1px solid rgba(var(--acc),0.5)", background:"rgba(var(--acc),0.15)", color:"rgb(var(--acc-hi))", fontSize:12, fontWeight:700, cursor:"pointer" }}>{tr("save_lbl")}</button>
                            </div>
                        </>
                    ) : (
                        <div style={{ fontSize:13, color:t.text, lineHeight:1.65, whiteSpace:"pre-wrap", wordBreak:"break-word" }}>{draft}</div>
                    )}
                </div>
            )}
        </div>
    );
}

export function HistoryView({ data, onDeletePomodoro, onJournalChange, onRemoveAlive, onDeleteGoal, s, t }) {
    const [query, setQuery] = useState("");
    const [openSections, setOpenSections] = useState({ alive: true, journal: true, days: false, pomo: false });
    const [openItems, setOpenItems] = useState({});

    const q = query.trim().toLowerCase();

    const toggleSection = key => setOpenSections(prev => ({ ...prev, [key]: !prev[key] }));
    const toggleItem = key => setOpenItems(prev => ({ ...prev, [key]: !prev[key] }));

    // Journal entries
    const journalEntries = Object.entries(data.journal||{})
        .filter(([,tx]) => tx.trim())
        .filter(([dk, tx]) => !q || dk.includes(q) || tx.toLowerCase().includes(q))
        .sort(([a],[b]) => b.localeCompare(a));

    // Day task history
    const dayEntries = Object.entries(data.days||{})
        .filter(([, dv]) => (dv.goals||[]).length > 0)
        .filter(([dk, dv]) => !q || dk.includes(q) || (dv.goals||[]).some(g => g.text.toLowerCase().includes(q)))
        .sort(([a],[b]) => b.localeCompare(a));

    return (
        <div className="fi" style={{ display:"grid", gap:14 }}>
            {/* Calendar */}
            <div className="gc" style={s.card}>
                <div style={s.cardHead}><span style={s.cardTitle}>{tr("calendar_title")}</span></div>
                <div style={{ padding:"14px 16px" }}>
                    <HistoryCalendar data={data} t={t} s={s} />
                </div>
            </div>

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

            {/* Things that made me feel alive */}
            <div className="gc" style={s.card}>
                <SectionHeader label={_LANG==="fr" ? "✦ Ce qui m'a fait me sentir vivante" : "✦ Things that made me feel alive"} count={String((data.alive||[]).length)} open={openSections.alive} onToggle={() => toggleSection("alive")} t={t} />
                {openSections.alive && <div style={{ padding:"10px 14px" }}><AliveList moments={data.alive||[]} query={q} onRemove={onRemoveAlive} t={t} /></div>}
            </div>

            {/* Journal section */}
            <div className="gc" style={s.card}>
                <SectionHeader label={tr("journal_section")} count={`${journalEntries.length} ${journalEntries.length!==1?tr("entry_pl"):tr("entry_sg")}`} open={openSections.journal} onToggle={() => toggleSection("journal")} t={t} />
                {openSections.journal && (
                    <div style={{ padding:"10px 14px", display:"flex", flexDirection:"column", gap:8 }}>
                        {journalEntries.length === 0
                            ? <EmptyState t={t} padding={24} fontSize={12}>{q?tr("no_entries_q"):tr("no_entries")}</EmptyState>
                            : journalEntries.map(([dk, tx]) => {
                                const isOpen = openItems["j_"+dk] !== false;
                                return <JournalHistoryEntry key={dk} dk={dk} tx={tx} isOpen={isOpen} onToggle={()=>toggleItem("j_"+dk)} onSave={txt=>onJournalChange(dk,txt)} t={t} s={s} />;
                            })
                        }
                    </div>
                )}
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
