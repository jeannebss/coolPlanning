import { useState } from "react";
import { EmptyState, StarRating } from "./common.jsx";
import { PaperSheet } from "./PaperSheet.jsx";
import { PhotoPick } from "./PhotoPick.jsx";
import { useDragReorder } from "../lib/hooks.js";
import { L, _LANG, tr } from "../lib/i18n.js";
import { MOVIE_COL, PLATFORMS, fmtShortDate, isFavourite, movieStatus, movieStatusLabel, posterLook } from "../lib/movies.js";
import { FONT_EM } from "../lib/theme.js";
import { localDate, randomItem } from "../lib/utils.js";

export function MoviesView({ movies, onAdd, onRemove, onSetStatus, onReorder, onUpdate, hasRoom, s, t }) {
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
    const [draws, setDraws]     = useState(0);

    const switchKind = k => { setKind(k); localStorage.setItem("moviesKind", k); setSection("towatch"); setPick(null); setOpenId(null); };
    const opened = movies.find(m => m.id === openId);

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
        setPick(randomItem(candidates)); setDraws(n => n + 1);
    };

    const sections = kind === "series"
        ? [["towatch", L("À voir","To watch"), byStatus("towatch").length], ["watching", L("En cours","Watching"), byStatus("watching").length], ["history", L("Historique","History"), ofKind.length - byStatus("towatch").length - byStatus("watching").length]]
        : [["towatch", L("À voir","To watch"), byStatus("towatch").length], ["history", L("Historique","History"), ofKind.length - byStatus("towatch").length]];

    const pillBtn = (active) => ({ padding:"7px 14px", borderRadius:10, fontSize:12, fontWeight:700, cursor:"pointer",
        border:`1px solid ${active?MOVIE_COL+"70":t.inpBdr}`, background:active?MOVIE_COL+"1f":"transparent", color:active?MOVIE_COL:t.textSub });

    const favourites = ofKind.filter(isFavourite).sort((a,b) => (b.rating||0) - (a.rating||0));

    return (
        <>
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

            <Ticket pick={pick} draws={draws} kind={kind} onDraw={rollPick} onClose={()=>setPick(null)} onOpen={()=>setOpenId(pick.id)}
                    onGo={()=>{ if (kind==="series") onSetStatus(pick.id,"watching"); else { onSetStatus(pick.id,"done"); setOpenId(pick.id); setSection("history"); } setPick(null); }} />

            {favourites.length > 0 && !q && !platformFilter && (
                <section aria-label={L("Mes coups de cœur","My favourites")} className="gc" style={{ ...s.card, padding:"18px 22px 0", overflow:"hidden" }}>
                    <h2 style={{ margin:"0 0 14px", fontSize:18, fontWeight:500, color:t.text }}>{L("Mes coups","My")} <span className="em">{L("de cœur","favourites")}</span></h2>
                    <ul style={{ listStyle:"none", margin:0, padding:"6px 4px 0", display:"flex", gap:18, overflowX:"auto", alignItems:"flex-end" }}>
                        {favourites.map(m => <li key={m.id} style={{ flex:"0 0 112px" }}><Poster movie={m} onOpen={()=>setOpenId(m.id)} /></li>)}
                    </ul>
                    <div aria-hidden="true" style={{ height:16, margin:"0 -22px", background:"linear-gradient(#a8704f,#7a4a35 40%,#4d2c22)", boxShadow:"0 -6px 14px -4px rgba(0,0,0,0.5)" }} />
                </section>
            )}

            {/* Sections + filters */}
            <div style={{ display:"flex", gap:8, alignItems:"center", flexWrap:"wrap" }}>
                {sections.map(([id,label,count]) => (
                    <button key={id} style={pillBtn(section===id)} onClick={()=>setSection(id)}>{label} <span style={{ opacity:0.6 }}>{count}</span></button>
                ))}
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

            {section==="towatch" && (toWatch.length === 0
                ? <EmptyState t={t} padding={32} fontSize={13}>{kind==="series"?L("Aucune série à voir","No series to watch"):L("Aucun film à voir","No movies to watch")}</EmptyState>
                : <Wall>{toWatch.map((m, i) => <Frame key={m.id} movie={m} idx={i} onReorder={handleReorder} draggable={!q && !platformFilter} onOpen={()=>setOpenId(m.id)} onSetStatus={onSetStatus} onUpdate={onUpdate} t={t} />)}</Wall>)}

            {section==="watching" && (watching.length === 0
                ? <EmptyState t={t} padding={32} fontSize={13}>{L("Aucune série en cours","No series in progress")}</EmptyState>
                : <Wall>{watching.map(m => <Frame key={m.id} movie={m} onOpen={()=>setOpenId(m.id)} onSetStatus={onSetStatus} onUpdate={onUpdate} t={t} />)}</Wall>)}

            {/* History, chronological */}
            {section==="history" && (
                <div style={{ display:"grid", gap:20 }}>
                    <button style={{ ...pillBtn(false), justifySelf:"end" }} onClick={()=>setNewestFirst(v=>!v)}>{newestFirst ? L("↓ Plus récents d'abord","↓ Newest first") : L("↑ Plus anciens d'abord","↑ Oldest first")}</button>
                    {groups.length === 0 && <EmptyState t={t} padding={32} fontSize={13}>{kind==="series"?L("Aucune série terminée","No finished series"):L("Aucun film vu pour l'instant","No movies seen yet")}</EmptyState>}
                    {groups.map(g => (
                        <section key={g.key}>
                            <h3 style={{ margin:"0 0 12px", font:`italic 400 18px ${FONT_EM}`, color:t.text }}>{monthLabel(g.key)} <span style={{ fontSize:13, color:t.textDim }}>{g.items.length}</span></h3>
                            <Wall>{g.items.map(m => <Frame key={m.id} movie={m} onOpen={()=>setOpenId(m.id)} onSetStatus={onSetStatus} onUpdate={onUpdate} t={t} />)}</Wall>
                        </section>
                    ))}
                </div>
            )}
        </div>
        {opened && <MovieSheet key={opened.id} movie={opened} hasRoom={hasRoom} onSetStatus={st=>onSetStatus(opened.id,st)} onRemove={()=>{ setOpenId(null); onRemove(opened.id); }} onUpdate={patch=>onUpdate(opened.id,patch)} onClose={()=>setOpenId(null)} />}
        </>
    );
}

const Wall = ({ children }) => <ul style={{ listStyle:"none", margin:0, padding:"6px 2px", display:"grid", gridTemplateColumns:"repeat(auto-fill,minmax(148px,1fr))", gap:"24px 20px" }}>{children}</ul>;

// The poster: her own picture, or one drawn in the colours of the app
export function Poster({ movie, onOpen }) {
    const { sky, glow, land, ink, scene } = posterLook(movie.id);
    // sized so that the longest word fits on one line
    const size = Math.min(movie.title.length > 16 ? 13 : 16, 140 / Math.max(...movie.title.split(/\s+/).map(w => w.length)));
    return (
        <button type="button" className="poster" onClick={onOpen} disabled={!onOpen} aria-label={movie.title} title={movie.title}
                style={{ position:"relative", display:"block", width:"100%", aspectRatio:"2 / 3", padding:0, overflow:"hidden", border:"none", borderRadius:6, cursor: onOpen ? "pointer" : "default", textAlign:"left", color:ink, containerType:"inline-size", boxShadow:"0 18px 30px -18px rgba(0,0,0,0.75), inset 0 0 0 1px rgba(255,255,255,0.12)",
                    background: movie.poster ? `center / cover no-repeat url("${movie.poster}")` : `linear-gradient(170deg, ${sky}, ${glow})` }}>
            {!movie.poster && <>
                <svg viewBox="0 0 100 150" preserveAspectRatio="none" aria-hidden="true" style={{ position:"absolute", inset:0, width:"100%", height:"100%" }}>
                    {scene === 0 && <><circle cx="68" cy="82" r="17" fill="#fbead0" /><path d="M0 118 L28 84 L52 112 L76 92 L100 120 V150 H0Z" fill={land} opacity="0.6" /><path d="M0 130 Q50 110 100 130 V150 H0Z" fill={land} /></>}
                    {scene === 1 && <>{[14, 34, 52, 70, 86].map((x, i) => <g key={x}><rect x={x - 8} y={104 - (i * 17) % 34} width="16" height="60" fill={land} opacity={i % 2 ? 1 : 0.75} /><rect x={x - 3} y={112 - (i * 17) % 34} width="2.6" height="3.6" fill="#fbead0" /><rect x={x + 2} y={121 - (i * 17) % 34} width="2.6" height="3.6" fill="#fbead0" /></g>)}<circle cx="24" cy="66" r="8" fill="#fbead0" /></>}
                    {scene === 2 && <><path d="M50 60 C30 84 26 106 50 128 C74 106 70 84 50 60Z" fill={land} /><path d="M50 74 C40 90 40 104 50 116 C60 104 60 90 50 74Z" fill="#fbead0" opacity="0.8" /></>}
                    {scene === 3 && <>{[34, 26, 18, 10].map((r, i) => <circle key={r} cx="50" cy="98" r={r} fill={i % 2 ? "#fbead0" : land} opacity={i % 2 ? 0.75 : 0.9} />)}</>}
                    {scene === 4 && <><path d="M0 102 Q25 92 50 102 T100 102 V150 H0Z" fill={land} opacity="0.5" /><path d="M0 116 Q25 106 50 116 T100 116 V150 H0Z" fill={land} opacity="0.8" /><path d="M42 98 H64 L59 106 H46Z M52 97 V74 L66 94Z" fill="#fbead0" /></>}
                </svg>
                <span style={{ position:"absolute", left:"8%", right:"8%", top:"7%", font:`400 ${size}cqw/1.1 ${FONT_EM}`, display:"-webkit-box", WebkitLineClamp:4, WebkitBoxOrient:"vertical", overflow:"hidden", overflowWrap:"break-word", hyphens:"auto" }}>{movie.title}</span>
            </>}
        </button>
    );
}

// A poster on the wall, with its caption and quick actions
function Frame({ movie, idx=0, onReorder, draggable=false, onOpen, onSetStatus, onUpdate, t }) {
    const { dragOver, dragProps } = useDragReorder(idx, onReorder || (()=>{}), "movie");
    const st = movieStatus(movie), series = movie.type === "series", finished = st === "done" || st === "dropped", fav = isFavourite(movie);
    const next = finished ? null : series && st === "towatch" ? ["watching", L("▶ Commencer","▶ Start")] : ["done", series ? L("✓ Terminée","✓ Finished") : L("✓ Vu","✓ Seen")];
    const caption = finished ? [fmtShortDate(movie.seenAt), st === "dropped" && movieStatusLabel(st, movie.type)] : [movie.platform, movie.recommendedBy && L(`par ${movie.recommendedBy}`,`from ${movie.recommendedBy}`)];
    return (
        <li {...(draggable ? dragProps : {})} style={{ position:"relative", minWidth:0, borderRadius:8, outline: dragOver ? `2px dashed ${MOVIE_COL}` : "none", outlineOffset:4, opacity: st === "dropped" ? 0.6 : 1 }}>
            <Poster movie={movie} onOpen={onOpen} />
            <div className="poster-tools" style={{ position:"absolute", top:8, right:8 }}>
                <button type="button" onClick={()=>onUpdate(movie.id,{ fav:!fav })} aria-pressed={fav} aria-label={L(`Coup de cœur : ${movie.title}`,`Favourite: ${movie.title}`)}
                        style={{ width:34, height:34, border:"none", borderRadius:"50%", background:"rgba(26,6,16,0.7)", color: fav ? "#ffb3c1" : "#fff", fontSize:16, cursor:"pointer" }}>{fav ? "♥" : "♡"}</button>
            </div>
            <div style={{ marginTop:9, display:"grid", gap:3 }}>
                {movie.poster && <span style={{ fontSize:13, fontWeight:600, color:t.text, overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap" }}>{movie.title}</span>}
                {caption.some(Boolean) && <span style={{ fontSize:12, color:t.textSub, overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap" }}>{caption.filter(Boolean).join(" · ")}</span>}
                {finished && <StarRating value={movie.rating||0} onChange={r=>onUpdate(movie.id,{ rating:r })} />}
                {next && <button type="button" onClick={()=>onSetStatus(movie.id, next[0])} style={{ justifySelf:"start", minHeight:32, padding:"0 12px", borderRadius:999, border:`1px solid ${t.inpBdr}`, background:"transparent", color:t.text, fontSize:12, fontWeight:600, cursor:"pointer" }}>{next[1]}</button>}
            </div>
        </li>
    );
}

// "What to watch tonight?" as a cinema ticket: pull the stub, a title is printed on it
function Ticket({ pick, draws, kind, onDraw, onGo, onOpen, onClose }) {
    const ink = "#4a1830", found = pick && !pick.none;
    const btn = main => ({ minHeight:38, padding:"0 16px", borderRadius:999, border:`1px solid ${main ? "transparent" : "rgba(74,24,48,0.4)"}`, background: main ? "#6e1f42" : "transparent", color: main ? "#fff" : ink, fontSize:13, fontWeight:600, cursor:"pointer" });
    const notch = side => `radial-gradient(circle at ${side} 50%, transparent 0 11px, #000 11.5px)`;
    return (
        <section aria-label={L("Quoi regarder ce soir ?","What to watch tonight?")} style={{ display:"flex", width:"100%", minHeight:124, color:ink, filter:"drop-shadow(0 16px 20px rgba(0,0,0,0.35))" }}>
            <div style={{ flex:1, minWidth:0, padding:"16px 22px 16px 34px", display:"flex", flexDirection:"column", justifyContent:"center", gap:4, background:"linear-gradient(100deg,#fbe3d3,#f6c9cf)", borderRadius:"8px 0 0 8px", WebkitMask:notch("0"), mask:notch("0") }} aria-live="polite">
                {found ? <div key={draws} className="fu" style={{ display:"grid", gap:4 }}>
                    <button type="button" onClick={onOpen} style={{ justifySelf:"start", padding:0, border:"none", background:"none", color:ink, font:`400 26px/1.15 ${FONT_EM}`, textAlign:"left", cursor:"pointer", overflowWrap:"anywhere" }}>{pick.title}</button>
                    <span style={{ fontSize:13 }}>{[pick.platform, pick.recommendedBy && L(`conseillé par ${pick.recommendedBy}`,`recommended by ${pick.recommendedBy}`), movieStatus(pick)==="watching" && L("déjà en cours","already started")].filter(Boolean).join(" · ") || L("Ce soir, chez toi","Tonight, at home")}</span>
                    <span style={{ display:"flex", gap:8, marginTop:8, flexWrap:"wrap" }}>
                        {(kind==="movie" || movieStatus(pick)==="towatch") && <button type="button" onClick={onGo} style={btn(true)}>{kind==="movie" ? L("✓ Vu ce soir","✓ Watched tonight") : L("▶ Commencer","▶ Start")}</button>}
                        <button type="button" onClick={onClose} style={btn(false)}>{L("Pas ce soir","Not tonight")}</button>
                    </span>
                </div> : <>
                    <span style={{ font:`400 26px/1.15 ${FONT_EM}` }}>{L("Quoi regarder ce soir ?","What to watch tonight?")}</span>
                    <span style={{ fontSize:13 }}>{pick?.none ? L("Rien à tirer au sort ici. Ajoute un titre ou retire le filtre.","Nothing to draw here. Add a title or clear the filter.") : L("Tire le talon, le hasard choisit dans ta liste.","Pull the stub and let chance pick from your list.")}</span>
                </>}
            </div>
            <button key={draws} type="button" className={draws ? "stub-tear" : ""} onClick={onDraw} aria-label={found ? L("Tirer un autre titre","Draw another one") : L("Tirer un titre","Draw a title")}
                    style={{ width:112, flexShrink:0, border:"none", borderLeft:"2px dashed rgba(74,24,48,0.45)", borderRadius:"0 8px 8px 0", background:"linear-gradient(100deg,#f6c9cf,#e8a0b4)", color:ink, cursor:"pointer", display:"grid", placeContent:"center", justifyItems:"center", gap:6, WebkitMask:notch("100%"), mask:notch("100%") }}>
                <span aria-hidden="true" style={{ fontSize:26 }}>🎟️</span><span style={{ fontSize:13, fontWeight:700 }}>{found ? L("Un autre","Another") : L("Tirer","Draw")}</span>
            </button>
        </section>
    );
}

const FIELD = { width:"100%", boxSizing:"border-box", padding:"8px 10px", borderRadius:8, border:"1px solid rgba(74,24,48,0.3)", background:"rgba(255,255,255,0.65)", color:"#4a1830", fontSize:13, fontFamily:"inherit", colorScheme:"light" };

function MovieSheet({ movie, hasRoom, onSetStatus, onRemove, onUpdate, onClose }) {
    const st = movieStatus(movie), isSeries = movie.type === "series", finished = st === "done" || st === "dropped", fav = isFavourite(movie);
    const review = movie.review ?? movie.note ?? "";
    const pill = { minHeight:36, display:"inline-flex", alignItems:"center", padding:"0 14px", borderRadius:999, border:"1px solid rgba(74,24,48,0.35)", background:"transparent", color:"#4a1830", fontSize:13, fontWeight:600, cursor:"pointer" };
    return (
        <PaperSheet label={movie.title} onClose={onClose} width={720}>
            <div style={{ display:"flex", gap:24, flexWrap:"wrap" }}>
                <div style={{ flex:"0 0 170px", display:"grid", gap:12, alignContent:"start" }}>
                    <Poster movie={movie} />
                    <PhotoPick photo={movie.poster} hasRoom={hasRoom} max={480} onPick={poster=>onUpdate({ poster })} style={pill} />
                </div>
                <div style={{ flex:"1 1 320px", minWidth:0, display:"grid", gap:12, alignContent:"start" }}>
                    <h2 style={{ margin:"0 40px 0 0", font:`400 28px/1.15 ${FONT_EM}`, overflowWrap:"anywhere" }}>{movie.title}</h2>
                    <div style={{ display:"flex", alignItems:"center", gap:12, flexWrap:"wrap" }}>
                        <StarRating value={movie.rating||0} onChange={r=>onUpdate({ rating:r })} size={24} color="#b8862f" empty="rgba(74,24,48,0.25)" />
                        <button type="button" aria-pressed={fav} onClick={()=>onUpdate({ fav:!fav })} style={{ ...pill, background: fav ? "#f7b9cb" : "transparent" }}>{fav ? "♥" : "♡"}&nbsp;{L("Coup de cœur","Favourite")}</button>
                    </div>
                    <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fit,minmax(140px,1fr))", gap:8 }}>
                        <MovieField label={L("Titre","Title")}><input style={FIELD} defaultValue={movie.title} onBlur={e=>e.target.value.trim() && e.target.value!==movie.title && onUpdate({ title:e.target.value.trim() })} /></MovieField>
                        <MovieField label={L("Plateforme","Platform")}><input style={FIELD} list="movie-platforms" defaultValue={movie.platform||""} onBlur={e=>onUpdate({ platform:e.target.value.trim() })} /></MovieField>
                        <MovieField label={L("Recommandé par","Recommended by")}><input style={FIELD} defaultValue={movie.recommendedBy||""} onBlur={e=>onUpdate({ recommendedBy:e.target.value.trim() })} /></MovieField>
                        <MovieField label={L("Genre","Genre")}><input style={FIELD} defaultValue={movie.genre||""} placeholder={L("thriller, comédie…","thriller, comedy…")} onBlur={e=>onUpdate({ genre:e.target.value.trim() })} /></MovieField>
                        <MovieField label={L("Année de sortie","Release year")}><input type="number" style={FIELD} defaultValue={movie.year||""} onBlur={e=>onUpdate({ year:e.target.value ? Number(e.target.value) : null })} /></MovieField>
                        <MovieField label={L("Statut","Status")}>
                            <select style={FIELD} value={st} onChange={e=>onSetStatus(e.target.value)}>
                                {(isSeries ? ["towatch","watching","done","dropped"] : ["towatch","done"]).map(x => <option key={x} value={x}>{movieStatusLabel(x, movie.type)}</option>)}
                            </select>
                        </MovieField>
                        {isSeries && st!=="towatch" && (
                            <MovieField label={L("Commencée le","Started on")}><input type="date" style={FIELD} value={movie.startedAt||""} onChange={e=>onUpdate({ startedAt:e.target.value||null })} /></MovieField>
                        )}
                        {finished && (
                            <MovieField label={isSeries?L("Finie le","Finished on"):L("Vu le","Seen on")}><input type="date" style={FIELD} value={movie.seenAt||""} onChange={e=>onUpdate({ seenAt:e.target.value||null })} /></MovieField>
                        )}
                        {isSeries && (
                            <MovieField label={L("Saisons vues","Seasons watched")}><input style={FIELD} defaultValue={movie.seasons||""} placeholder={L("ex. 1-3","e.g. 1-3")} onBlur={e=>onUpdate({ seasons:e.target.value.trim() })} /></MovieField>
                        )}
                    </div>
                    <MovieField label={finished ? L("Ma critique","My review") : L("Notes (pourquoi le voir, avec qui…)","Notes (why watch it, with whom…)")}>
                        <textarea style={{ ...FIELD, resize:"vertical", minHeight:84, lineHeight:1.5 }}
                                  defaultValue={review} onBlur={e=>{ if (e.target.value !== review) onUpdate({ review:e.target.value, note:undefined }); }}
                                  placeholder={finished ? L("Ce que tu en as pensé…","What you thought of it…") : ""} />
                    </MovieField>
                    <div style={{ display:"flex", alignItems:"center", fontSize:12 }}>
                        <span>{movie.addedAt && <>{L("Ajouté le","Added on")} {fmtShortDate(movie.addedAt)} {movie.addedAt.slice(0,4)}</>}</span>
                        <button type="button" onClick={onRemove} style={{ marginLeft:"auto", border:"none", background:"none", color:"#b23a48", fontSize:13, cursor:"pointer", padding:"8px 4px" }}>{L("Supprimer","Delete")}</button>
                    </div>
                </div>
            </div>
        </PaperSheet>
    );
}

function MovieField({ label, children }) {
    return <label style={{ display:"grid", gap:3 }}><span style={{ fontSize:12, color:"#7c4a60" }}>{label}</span>{children}</label>;
}
