import { useState } from "react";
import { Checkbox, EmptyState, StarRating } from "./common.jsx";
import { useDragReorder } from "../lib/hooks.js";
import { L, _LANG, tr } from "../lib/i18n.js";
import { MOVIE_COL, PLATFORMS, fmtShortDate, movieStatus, movieStatusLabel } from "../lib/movies.js";
import { localDate, randomItem } from "../lib/utils.js";

export function MoviesView({ movies, onAdd, onRemove, onSetStatus, onReorder, onUpdate, s, t }) {
    const [kind, setKind]       = useState(() => localStorage.getItem("moviesKind") || "movie");
    const [section, setSection] = useState("towatch");
    const [text, setText]       = useState("");
    const [platform, setPlatform] = useState("");
    const [recBy, setRecBy]     = useState("");
    const [platformFilter, setPlatformFilter] = useState("");
    const [query, setQuery]     = useState("");
    const [newestFirst, setNewestFirst] = useState(true);
    const [openId, setOpenId]   = useState(null);
    const [pick, setPick]       = useState(null);

    const switchKind = k => { setKind(k); localStorage.setItem("moviesKind", k); setSection("towatch"); setPick(null); setOpenId(null); };

    const ofKind = movies.filter(m => (m.type || "movie") === kind);
    const q = query.trim().toLowerCase();
    const matches = m => (!platformFilter || m.platform === platformFilter)
        && (!q || [m.title, m.recommendedBy, m.genre, m.review, m.note, m.platform].some(v => (v||"").toLowerCase().includes(q)));

    const byStatus = st => ofKind.filter(m => movieStatus(m) === st);
    const toWatch  = byStatus("towatch").filter(matches);
    const watching = byStatus("watching").filter(matches)
        .sort((a,b) => (b.startedAt||"").localeCompare(a.startedAt||""));
    const finished = ofKind.filter(m => ["done","dropped"].includes(movieStatus(m))).filter(matches)
        .sort((a,b) => {
            // undated entries always last
            if (!a.seenAt !== !b.seenAt) return a.seenAt ? -1 : 1;
            const c = (a.seenAt||"").localeCompare(b.seenAt||"");
            return newestFirst ? -c : c;
        });

    // group the history by month, in chronological order
    const groups = [];
    finished.forEach(m => {
        const key = m.seenAt ? m.seenAt.slice(0,7) : "none";
        let g = groups[groups.length-1];
        if (!g || g.key !== key) { g = { key, items:[] }; groups.push(g); }
        g.items.push(m);
    });
    const monthLabel = key => key === "none"
        ? L("Date inconnue", "Unknown date")
        : localDate(key + "-01").toLocaleDateString(_LANG==="fr"?"fr-FR":"en-US", { month:"long", year:"numeric" });

    // small stats
    const year = String(new Date().getFullYear());
    const seenThisYear = ofKind.filter(m => movieStatus(m)==="done" && (m.seenAt||"").startsWith(year)).length;
    const rated = ofKind.filter(m => m.rating > 0);
    const avgRating = rated.length ? (rated.reduce((a,m)=>a+m.rating,0) / rated.length).toFixed(1) : null;
    const platformCounts = {};
    ofKind.filter(m => m.platform && movieStatus(m)!=="towatch").forEach(m => { platformCounts[m.platform] = (platformCounts[m.platform]||0) + 1; });
    const topPlatform = Object.entries(platformCounts).sort((a,b)=>b[1]-a[1])[0]?.[0];
    const usedPlatforms = [...new Set(ofKind.map(m=>m.platform).filter(Boolean))].sort();

    const handleAdd = () => {
        if (!text.trim()) return;
        onAdd({ title:text.trim(), type:kind, platform:platform.trim(), recommendedBy:recBy.trim() });
        setText(""); setRecBy("");
    };
    const handleReorder = (fromIdx, toIdx) => {
        const fromId = toWatch[fromIdx]?.id, toId = toWatch[toIdx]?.id;
        const origFrom = movies.findIndex(m => m.id === fromId), origTo = movies.findIndex(m => m.id === toId);
        if (origFrom !== -1 && origTo !== -1) onReorder(origFrom, origTo);
    };
    const rollPick = () => {
        const pool = kind === "series" ? [...toWatch, ...watching] : toWatch;
        if (!pool.length) { setPick({ none:true }); return; }
        // avoid drawing the same title twice in a row
        const candidates = pool.length > 1 && pick && !pick.none ? pool.filter(m => m.id !== pick.id) : pool;
        setPick(randomItem(candidates));
    };

    const sections = kind === "series"
        ? [["towatch", L("À voir","To watch"), byStatus("towatch").length], ["watching", L("En cours","Watching"), byStatus("watching").length], ["history", L("Historique","History"), ofKind.length - byStatus("towatch").length - byStatus("watching").length]]
        : [["towatch", L("À voir","To watch"), byStatus("towatch").length], ["history", L("Historique","History"), ofKind.length - byStatus("towatch").length]];

    const pillBtn = (active) => ({ padding:"7px 14px", borderRadius:10, fontSize:12, fontWeight:700, cursor:"pointer",
        border:`1px solid ${active?MOVIE_COL+"70":t.inpBdr}`, background:active?MOVIE_COL+"1f":"transparent", color:active?MOVIE_COL:t.textSub });

    const rowProps = m => ({
        movie:m, open:openId===m.id, onOpen:()=>setOpenId(openId===m.id?null:m.id),
        onSetStatus:st=>onSetStatus(m.id,st), onRemove:()=>onRemove(m.id), onUpdate:patch=>onUpdate(m.id,patch), s, t,
    });

    return (
        <div className="fi" style={{ display:"grid", gap:16 }}>
            {/* Films / Séries switch */}
            <div style={{ display:"flex", gap:8, alignItems:"center", flexWrap:"wrap" }}>
                <button style={{ ...pillBtn(kind==="movie"), fontSize:14, padding:"9px 18px" }} onClick={()=>switchKind("movie")}>🎬 {L("Films","Movies")}</button>
                <button style={{ ...pillBtn(kind==="series"), fontSize:14, padding:"9px 18px" }} onClick={()=>switchKind("series")}>📺 {L("Séries","Series")}</button>
                <div style={{ marginLeft:"auto", display:"flex", gap:14, fontSize:11, color:t.textDim, flexWrap:"wrap" }}>
                    <span>{kind==="series"?L("Terminées","Finished"):L("Vus","Seen")} {year} : <strong style={{ color:t.text }}>{seenThisYear}</strong></span>
                    {avgRating && <span>{L("Note moyenne","Avg rating")} : <strong style={{ color:"#fbbf24" }}>{avgRating} ★</strong></span>}
                    {topPlatform && <span>{L("Plateforme n°1","Top platform")} : <strong style={{ color:t.text }}>{topPlatform}</strong></span>}
                </div>
            </div>

            {/* Add bar */}
            <div className="gc" style={{ ...s.card, padding:"12px 14px", display:"flex", gap:8, flexWrap:"wrap" }}>
                <input style={{ ...s.input, flex:"2 1 200px" }} value={text} onChange={e=>setText(e.target.value)}
                       onKeyDown={e=>{ if (e.key==="Enter") handleAdd(); }}
                       placeholder={kind==="series" ? L("Titre de la série… (Entrée)","Series title… (Enter)") : L("Titre du film… (Entrée)","Movie title… (Enter)")} />
                <input style={{ ...s.input, flex:"1 1 120px" }} list="movie-platforms" value={platform} onChange={e=>setPlatform(e.target.value)}
                       placeholder={L("Plateforme","Platform")} />
                <input style={{ ...s.input, flex:"1 1 120px" }} value={recBy} onChange={e=>setRecBy(e.target.value)}
                       onKeyDown={e=>{ if (e.key==="Enter") handleAdd(); }}
                       placeholder={L("Recommandé par…","Recommended by…")} />
                <button className="bg" style={s.addBtn} onClick={handleAdd}>{tr("add")}</button>
                <datalist id="movie-platforms">{PLATFORMS.map(p=><option key={p} value={p} />)}</datalist>
            </div>

            {/* Sections + filters */}
            <div style={{ display:"flex", gap:8, alignItems:"center", flexWrap:"wrap" }}>
                {sections.map(([id,label,count]) => (
                    <button key={id} style={pillBtn(section===id)} onClick={()=>setSection(id)}>{label} <span style={{ opacity:0.6 }}>{count}</span></button>
                ))}
                <button onClick={rollPick} style={{ ...pillBtn(false), borderStyle:"dashed" }}>🎲 {L("Quoi regarder ce soir ?","What to watch tonight?")}</button>
                <div style={{ marginLeft:"auto", display:"flex", gap:6 }}>
                    <input style={{ ...s.input, width:150, padding:"6px 10px", fontSize:12 }} value={query} onChange={e=>setQuery(e.target.value)} placeholder={"🔍 " + L("Filtrer…","Filter…")} />
                    {usedPlatforms.length > 0 && (
                        <select style={{ ...s.sel, padding:"6px 10px" }} value={platformFilter} onChange={e=>setPlatformFilter(e.target.value)}>
                            <option value="">{L("Toutes plateformes","All platforms")}</option>
                            {usedPlatforms.map(p=><option key={p} value={p}>{p}</option>)}
                        </select>
                    )}
                </div>
            </div>

            {/* Random pick */}
            {pick && (
                <div className="fu gc" style={{ ...s.card, padding:"14px 18px", border:`1px solid ${MOVIE_COL}55`, display:"flex", alignItems:"center", gap:12, flexWrap:"wrap" }}>
                    {pick.none ? (
                        <span style={{ fontSize:13, color:t.textSub, flex:1 }}>{L("Rien à tirer au sort avec ces filtres.","Nothing to pick with these filters.")}</span>
                    ) : (<>
                        <span style={{ fontSize:26 }}>🎲</span>
                        <div style={{ flex:1, minWidth:0 }}>
                            <div style={{ fontSize:15, fontWeight:800, color:t.text }}>{pick.title}</div>
                            <div style={{ fontSize:11, color:t.textDim }}>
                                {[pick.platform, pick.recommendedBy && `${L("conseillé par","recommended by")} ${pick.recommendedBy}`, movieStatus(pick)==="watching" && L("en cours","in progress")].filter(Boolean).join(" · ")}
                            </div>
                        </div>
                        {kind==="series" && movieStatus(pick)==="towatch" && (
                            <button style={pillBtn(true)} onClick={()=>{ onSetStatus(pick.id,"watching"); setPick(null); }}>▶ {L("Commencer","Start")}</button>
                        )}
                        {kind==="movie" && (
                            <button style={pillBtn(true)} onClick={()=>{ onSetStatus(pick.id,"done"); setPick(null); setOpenId(pick.id); setSection("history"); }}>✓ {L("Vu ce soir","Watched tonight")}</button>
                        )}
                    </>)}
                    <button style={pillBtn(false)} onClick={rollPick}>↻ {L("Un autre","Another")}</button>
                    <button onClick={()=>setPick(null)} style={{ background:"none", border:"none", color:t.textDim, cursor:"pointer", fontSize:14 }}>✕</button>
                </div>
            )}

            {/* To watch */}
            {section==="towatch" && (
                <div className="gc" style={{ ...s.card, padding:"8px" }}>
                    {toWatch.length === 0
                        ? <EmptyState t={t} padding={32} fontSize={13}>{kind==="series"?L("Aucune série à voir","No series to watch"):L("Aucun film à voir","No movies to watch")}</EmptyState>
                        : toWatch.map((m, i) => <MovieRow key={m.id} idx={i} onReorder={handleReorder} draggable={!q && !platformFilter} {...rowProps(m)} />)}
                </div>
            )}

            {/* Watching (series) */}
            {section==="watching" && (
                <div className="gc" style={{ ...s.card, padding:"8px" }}>
                    {watching.length === 0
                        ? <EmptyState t={t} padding={32} fontSize={13}>{L("Aucune série en cours","No series in progress")}</EmptyState>
                        : watching.map(m => <MovieRow key={m.id} {...rowProps(m)} />)}
                </div>
            )}

            {/* History, chronological */}
            {section==="history" && (
                <div style={{ display:"grid", gap:12 }}>
                    <div style={{ display:"flex", justifyContent:"flex-end" }}>
                        <button style={pillBtn(false)} onClick={()=>setNewestFirst(v=>!v)}>
                            {newestFirst ? L("↓ Plus récents d'abord","↓ Newest first") : L("↑ Plus anciens d'abord","↑ Oldest first")}
                        </button>
                    </div>
                    {groups.length === 0 && <EmptyState t={t} padding={32} fontSize={13}>{kind==="series"?L("Aucune série terminée","No finished series"):L("Aucun film vu pour l'instant","No movies seen yet")}</EmptyState>}
                    {groups.map(g => (
                        <div key={g.key} className="gc" style={{ ...s.card, padding:"8px" }}>
                            <div style={{ fontSize:11, fontWeight:800, color:MOVIE_COL, textTransform:"uppercase", letterSpacing:"0.8px", padding:"6px 10px 8px", display:"flex", justifyContent:"space-between" }}>
                                <span>{monthLabel(g.key)}</span><span style={{ color:t.textTiny }}>{g.items.length}</span>
                            </div>
                            {g.items.map(m => <MovieRow key={m.id} {...rowProps(m)} />)}
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}

function MovieRow({ movie, idx=0, onReorder, draggable=false, open, onOpen, onSetStatus, onRemove, onUpdate, s, t }) {
    const { dragOver, dragProps } = useDragReorder(idx, onReorder || (()=>{}), "movie");
    const st = movieStatus(movie);
    const isSeries = movie.type === "series";
    const finished = st === "done" || st === "dropped";
    const review = movie.review ?? movie.note ?? "";
    const meta = [movie.year, movie.genre, movie.platform].filter(Boolean).join(" · ");
    const tag = (txt, c) => <span style={{ fontSize:10, padding:"1px 7px", borderRadius:20, background:c+"18", color:c, border:`1px solid ${c}30`, whiteSpace:"nowrap" }}>{txt}</span>;

    return (
        <div {...(draggable ? dragProps : {})} className="fu"
             style={{ borderRadius:10, marginBottom:4, background:open?t.habitBg:"transparent", border:`1px solid ${dragOver?MOVIE_COL+"80":open?t.cardBdr:"transparent"}` }}>
            <div style={{ display:"flex", alignItems:"center", gap:10, padding:"8px 10px", cursor:"pointer" }} onClick={onOpen}>
                {draggable && <span style={{ cursor:"grab", color:t.textTiny, fontSize:13, flexShrink:0, userSelect:"none" }}>⠿</span>}
                {!finished && (
                    <span onClick={e=>e.stopPropagation()}>
                        <Checkbox done={false} color={MOVIE_COL} t={t} onToggle={()=>onSetStatus(isSeries && st==="towatch" ? "watching" : "done")} />
                    </span>
                )}
                {finished && <span style={{ fontSize:11, color:t.textDim, minWidth:46, flexShrink:0 }}>{fmtShortDate(movie.seenAt) || "—"}</span>}
                <div style={{ flex:1, minWidth:0 }}>
                    <div style={{ fontSize:13, fontWeight:600, color:st==="dropped"?t.textDim:t.text, overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap" }}>{movie.title}</div>
                    {(meta || movie.recommendedBy) && (
                        <div style={{ fontSize:10.5, color:t.textDim, marginTop:1, overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap" }}>
                            {meta}{meta && movie.recommendedBy ? " · " : ""}{movie.recommendedBy && `👤 ${movie.recommendedBy}`}
                        </div>
                    )}
                </div>
                {st==="dropped" && tag(movieStatusLabel(st, movie.type), "#94a3b8")}
                {st==="watching" && movie.startedAt && <span style={{ fontSize:10, color:t.textDim }}>{L("depuis","since")} {fmtShortDate(movie.startedAt)}</span>}
                {review && <span title={review} style={{ fontSize:11, opacity:0.6 }}>📝</span>}
                {(finished || movie.rating>0) && <StarRating value={movie.rating||0} onChange={r=>onUpdate({ rating:r })} />}
                <span style={{ fontSize:10, color:t.textTiny }}>{open?"▲":"▼"}</span>
            </div>

            {open && (
                <div style={{ padding:"4px 12px 12px", display:"grid", gap:8 }}>
                    <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fit,minmax(140px,1fr))", gap:8 }}>
                        <MovieField label={L("Titre","Title")} t={t}><input style={{ ...s.input, padding:"6px 9px", fontSize:12 }} defaultValue={movie.title} onBlur={e=>e.target.value.trim() && e.target.value!==movie.title && onUpdate({ title:e.target.value.trim() })} /></MovieField>
                        <MovieField label={L("Plateforme","Platform")} t={t}><input style={{ ...s.input, padding:"6px 9px", fontSize:12 }} list="movie-platforms" defaultValue={movie.platform||""} onBlur={e=>onUpdate({ platform:e.target.value.trim() })} /></MovieField>
                        <MovieField label={L("Recommandé par","Recommended by")} t={t}><input style={{ ...s.input, padding:"6px 9px", fontSize:12 }} defaultValue={movie.recommendedBy||""} onBlur={e=>onUpdate({ recommendedBy:e.target.value.trim() })} /></MovieField>
                        <MovieField label={L("Genre","Genre")} t={t}><input style={{ ...s.input, padding:"6px 9px", fontSize:12 }} defaultValue={movie.genre||""} placeholder={L("thriller, comédie…","thriller, comedy…")} onBlur={e=>onUpdate({ genre:e.target.value.trim() })} /></MovieField>
                        <MovieField label={L("Année de sortie","Release year")} t={t}><input type="number" style={{ ...s.input, padding:"6px 9px", fontSize:12 }} defaultValue={movie.year||""} onBlur={e=>onUpdate({ year:e.target.value ? Number(e.target.value) : null })} /></MovieField>
                        <MovieField label={L("Statut","Status")} t={t}>
                            <select style={{ ...s.sel, width:"100%", padding:"6px 9px" }} value={st} onChange={e=>onSetStatus(e.target.value)}>
                                {(isSeries ? ["towatch","watching","done","dropped"] : ["towatch","done"]).map(x => <option key={x} value={x}>{movieStatusLabel(x, movie.type)}</option>)}
                            </select>
                        </MovieField>
                        {isSeries && st!=="towatch" && (
                            <MovieField label={L("Commencée le","Started on")} t={t}><input type="date" style={{ ...s.input, padding:"5px 9px", fontSize:12 }} value={movie.startedAt||""} onChange={e=>onUpdate({ startedAt:e.target.value||null })} /></MovieField>
                        )}
                        {finished && (
                            <MovieField label={isSeries?L("Finie le","Finished on"):L("Vu le","Seen on")} t={t}><input type="date" style={{ ...s.input, padding:"5px 9px", fontSize:12 }} value={movie.seenAt||""} onChange={e=>onUpdate({ seenAt:e.target.value||null })} /></MovieField>
                        )}
                        {isSeries && (
                            <MovieField label={L("Saisons vues","Seasons watched")} t={t}><input style={{ ...s.input, padding:"6px 9px", fontSize:12 }} defaultValue={movie.seasons||""} placeholder={L("ex. 1-3","e.g. 1-3")} onBlur={e=>onUpdate({ seasons:e.target.value.trim() })} /></MovieField>
                        )}
                    </div>
                    <MovieField label={finished ? L("Ma critique","My review") : L("Notes (pourquoi le voir, avec qui…)","Notes (why watch it, with whom…)")} t={t}>
                        <textarea style={{ ...s.input, fontSize:12, resize:"vertical", minHeight:70, padding:"8px 10px", lineHeight:1.5 }}
                                  defaultValue={review} onBlur={e=>{ if (e.target.value !== review) onUpdate({ review:e.target.value, note:undefined }); }}
                                  placeholder={finished ? L("Ce que tu en as pensé…","What you thought of it…") : ""} />
                    </MovieField>
                    <div style={{ display:"flex", gap:8, alignItems:"center", fontSize:10, color:t.textTiny }}>
                        <span>{L("Ajouté le","Added on")} {movie.addedAt ? fmtShortDate(movie.addedAt) + " " + movie.addedAt.slice(0,4) : "—"}</span>
                        <span style={{ marginLeft:"auto" }} />
                        {isSeries && st==="towatch" && <button onClick={()=>onSetStatus("watching")} style={{ fontSize:11, padding:"4px 10px", borderRadius:8, border:`1px solid ${MOVIE_COL}55`, background:"transparent", color:MOVIE_COL, cursor:"pointer", fontWeight:600 }}>▶ {L("Commencer","Start")}</button>}
                        {isSeries && st==="watching" && <button onClick={()=>onSetStatus("done")} style={{ fontSize:11, padding:"4px 10px", borderRadius:8, border:`1px solid ${MOVIE_COL}55`, background:"transparent", color:MOVIE_COL, cursor:"pointer", fontWeight:600 }}>✓ {L("Terminée","Finished")}</button>}
                        <button onClick={onRemove} style={{ fontSize:11, padding:"4px 10px", borderRadius:8, border:"none", background:"transparent", color:t.delColor, cursor:"pointer" }}>✕ {L("Supprimer","Delete")}</button>
                    </div>
                </div>
            )}
        </div>
    );
}

function MovieField({ label, children, t }) {
    return (
        <label style={{ display:"grid", gap:3 }}>
            <span style={{ fontSize:9.5, fontWeight:700, color:t.textDim, textTransform:"uppercase", letterSpacing:"0.6px" }}>{label}</span>
            {children}
        </label>
    );
}
