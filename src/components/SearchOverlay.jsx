import { useMemo } from "react";
import { StarRating } from "./common.jsx";
import { catIcon } from "../lib/categories.js";
import { addDaysKey, eventsOn } from "../lib/agenda.js";
import { L, _LANG, tr } from "../lib/i18n.js";
import { getTodayKey, localDate } from "../lib/utils.js";

// "Été" and "ete" are the same word when searching
const plain = v => (v ?? "").toString().normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
const day = dk => dk ? localDate(dk).toLocaleDateString(_LANG === "fr" ? "fr-FR" : "en-US", { day:"numeric", month:"short", year:"numeric" }) : "";
// The day to open for an event: its date, or the next time it comes back
const eventDay = (e, today) => !e.repeat?.length ? e.date : Array.from({ length:28 }, (_, i) => addDaysKey(today > e.date ? today : e.date, i)).find(dk => eventsOn([e], dk).length) || e.date;

// ── SearchOverlay ─────────────────────────────────────────────────────────────

export function SearchOverlay({ data, t, s, searchQ, setSearchQ, searchInputRef, onClose, onGoTo }) {
    const results = useMemo(() => {
        const q = plain(searchQ.trim()), today = getTodayKey();
        if (q.length <= 1) return [];
        const has = v => plain(v).includes(q);
        // short excerpt around the match, for long texts (journal, reviews)
        const excerpt = txt => {
            const i = plain(txt).indexOf(q);
            if (i < 0) return txt.slice(0,80);
            const start = Math.max(0, i-30);
            return (start>0?"…":"") + txt.slice(start, i+q.length+50).replace(/\n/g," ") + (i+q.length+50 < txt.length ? "…" : "");
        };
        const found = [];
        const goals = [];
        Object.entries(data.days||{}).forEach(([dk,dv]) => (dv.goals||[]).forEach(g => {
            if (has(g.text) || (g.subtasks||[]).some(st=>has(st.text)))
                goals.push({ icon:catIcon(g.cat), text:g.text, done:g.done, sub:dk, kind:tr("day_type"), go:["day",dk] });
        }));
        goals.sort((a,b)=>b.sub.localeCompare(a.sub));
        found.push(...goals);
        (data.todo||[]).forEach(x => { if (has(x.text)) found.push({ icon:"📌", text:x.text, sub:x.dueDate?`⏰ ${x.dueDate}`:"", kind:"To-Do", go:["todo"] }); });
        Object.entries(data.journal||{}).sort((a,b)=>b[0].localeCompare(a[0])).forEach(([dk,txt]) => {
            if (has(txt)) found.push({ icon:"📝", text:excerpt(txt), sub:dk, kind:"Journal", go:["day",dk] });
        });
        (data.projects||[]).forEach(p => { if (has(p.name) || has(p.description)) found.push({ icon:p.emoji||"📁", text:p.name, done:p.archived, kind:tr("tab_projects"), go:["projets"] }); });
        (data.recipes||[]).forEach(r => {
            const ing = (r.ingredients||[]).find(has);
            if (has(r.name) || ing || (r.tags||[]).some(has) || has(r.note))
                found.push({ icon:r.emoji||"🍽️", text:r.name, sub:ing && !has(r.name) ? ing : "", kind:tr("tab_recipes"), go:["recipes"] });
        });
        (data.movies||[]).forEach(m => {
            const review = m.review ?? m.note ?? "";
            if ([m.title, m.recommendedBy, m.platform, m.genre, review].some(has))
                found.push({ icon:m.type==="series"?"📺":"🎬", text:m.title, done:m.done, rating:m.rating,
                    sub:has(review) && !has(m.title) ? excerpt(review) : [m.platform, m.recommendedBy && "👤 "+m.recommendedBy].filter(Boolean).join(" · "),
                    kind:tr("movie_type"), go:["movies"] });
        });
        (data.longGoals||[]).forEach(g => { if (has(g.title) || has(g.why)) found.push({ icon:"🎯", text:g.title, sub:"", done:!!g.doneAt, kind:_LANG==="fr"?"Objectif":"Goal", go:["goals"] }); });
        (data.books||[]).forEach(b => { if (has(b.title) || has(b.author) || has(b.review)) found.push({ icon:"📚", text:b.title, sub:b.author||"", done:b.status==="read", kind:_LANG==="fr"?"Livre":"Book", go:["books"] }); });
        (data.events||[]).filter(e => has(e.title)).sort((a,b)=>b.date.localeCompare(a.date)).forEach(e => { const dk = eventDay(e, today);
            found.push({ icon:"🗓️", text:e.title, sub:[day(dk), e.time, e.repeat?.length && L("chaque semaine","every week")].filter(Boolean).join(" · "), kind:L("Événement","Event"), go:["today", dk] }); });
        const travel = data.travel || {}, seen = new Set();
        const place = (icon, text, sub, kind) => { const k = plain(text); if (seen.has(k)) return; seen.add(k); found.push({ icon, text, sub, kind, go:["travel"] }); };
        (travel.trips||[]).forEach(x => { if ([x.title, x.place, x.note, ...(x.prep||[]).map(p=>p.text)].some(has)) place("✈️", x.title || x.place, [day(x.start), day(x.end)].filter(Boolean).join(" → "), L("Voyage","Trip")); });
        (travel.cities||[]).forEach(c => { if (has(c.name)) place("📍", c.name, "", L("Ville","City")); });
        (travel.bucket||[]).forEach(b => { if (has(b.place)) place("🌠", b.place, "", L("Rêve de voyage","Travel dream")); });
        (data.courses||[]).forEach(c => { if (has(c.name)) found.push({ icon:"🎓", text:c.name, kind:tr("tab_courses"), go:["cours"] }); });
        (data.exams||[]).forEach(e => { if (has(e.name)) found.push({ icon:"📋", text:e.name, sub:e.date, kind:tr("tab_courses"), go:["cours"] }); });
        return found;
    }, [data, searchQ]);

    return (
        <div onClick={e=>{ if(e.target===e.currentTarget) onClose(); }}
             style={{ position:"fixed", inset:0, zIndex:999, background:"rgba(0,0,0,0.55)", backdropFilter:"blur(8px)", WebkitBackdropFilter:"blur(8px)", display:"flex", alignItems:"flex-start", justifyContent:"center", paddingTop:70, animation:"fadeIn 0.15s ease" }}>
            <div style={{ width:"100%", maxWidth:600, background:t.glass, border:`1px solid ${t.glassBdr}`, borderRadius:18, backdropFilter:"blur(24px)", WebkitBackdropFilter:"blur(24px)", overflow:"hidden", boxShadow:"0 24px 80px rgba(0,0,0,0.5)", animation:"slideUp 0.2s ease" }}>
                <div style={{ padding:"14px 18px", borderBottom:`1px solid ${t.divider}`, display:"flex", alignItems:"center", gap:10 }}>
                    <span style={{ fontSize:16, flexShrink:0 }}>🔍</span>
                    <input ref={searchInputRef}
                           style={{ ...s.input, border:"none", background:"transparent", fontSize:15, padding:"4px 0", flex:1 }}
                           value={searchQ} onChange={e=>setSearchQ(e.target.value)}
                           onKeyDown={e=>{ if (e.key==="Enter" && results[0]) { onGoTo(...results[0].go); onClose(); } }}
                           placeholder={tr("search_ph")} />
                    <button onClick={onClose} style={{ background:"none", border:"none", color:t.textSub, cursor:"pointer", fontSize:16 }}>✕</button>
                </div>
                <div style={{ maxHeight:440, overflowY:"auto" }}>
                    {searchQ.length <= 1 && (
                        <div style={{ textAlign:"center", padding:"40px", color:t.textDim, fontSize:13 }}>{tr("search_hint")}</div>
                    )}
                    {searchQ.length > 1 && results.length === 0 && (
                        <div style={{ textAlign:"center", padding:"40px", color:t.textDim, fontSize:13 }}>{tr("no_results")} « {searchQ} »</div>
                    )}
                    {results.slice(0,50).map((r,i) => (
                        <div key={i} className="ir"
                             style={{ padding:"10px 18px", borderBottom:`1px solid ${t.divider}`, cursor:"pointer", display:"flex", gap:10, alignItems:"center" }}
                             onClick={()=>{ onGoTo(...r.go); onClose(); }}>
                            <span style={{ fontSize:13, flexShrink:0, width:18, textAlign:"center" }}>{r.icon}</span>
                            <div style={{ flex:1, minWidth:0 }}>
                                <div style={{ fontSize:13, color:r.done?t.textDim:t.text, textDecoration:r.done?"line-through":"none", overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap" }}>{r.text}</div>
                                {r.sub && <div style={{ fontSize:10.5, color:t.textDim, overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap" }}>{r.sub}</div>}
                            </div>
                            {r.rating > 0 && <StarRating value={r.rating} size={11} />}
                            <span style={{ fontSize:10, color:t.textTiny, flexShrink:0 }}>{r.kind}</span>
                        </div>
                    ))}
                </div>
                <div style={{ padding:"9px 18px", borderTop:`1px solid ${t.divider}`, display:"flex", gap:16, color:t.textTiny, fontSize:10 }}>
                    <span>{tr("goto_lbl")}</span><span>{tr("shortcut_close")}</span><span>{tr("undo_shortcut")}</span>
                </div>
            </div>
        </div>
    );
}
