import { useState } from "react";
import { createPortal } from "react-dom";
import { goalCover, shrinkPhoto } from "../lib/goals.js";
import { L, _LANG } from "../lib/i18n.js";
import { reduced } from "../lib/notebook.js";
import { FONT_BODY, FONT_EM } from "../lib/theme.js";
import { getTodayKey, localDate, uid } from "../lib/utils.js";
import { FILM_PARTS, MAX_FILM_PHOTOS, buildScenes, filmYear, hasPhotoRoom } from "../lib/yearFilm.js";

// ── The film of the year: a banner, a full-screen player, and its settings ────

const GOLD = "#e0c07a";
const SECONDS = 5.5;
const monthOf = dk => localDate(dk).toLocaleDateString(_LANG === "fr" ? "fr-FR" : "en-US", { month:"long", year:"numeric" });

function Player({ scenes, onClose }) {
    const [i, setI] = useState(0);
    const [paused, setPaused] = useState(false);
    const still = reduced();   // no automatic motion: scenes change on click only
    const sc = scenes[i];
    const go = n => { if (i + n >= scenes.length) onClose(); else setI(Math.max(0, i + n)); };
    const onKey = e => {
        e.stopPropagation();   // the app's own shortcuts stay quiet during the film
        if (e.key === "Escape") onClose();
        else if (e.key === "ArrowRight") go(1);
        else if (e.key === "ArrowLeft") go(-1);
        else if (e.key === " " && e.target === e.currentTarget) { e.preventDefault(); setPaused(p => !p); }
    };
    const ctl = { width:42, height:42, borderRadius:"50%", border:"none", background:"rgba(20,4,12,0.45)", color:"#fff8f2", fontSize:15, cursor:"pointer" };
    return createPortal(
        <div role="dialog" aria-modal="true" aria-label={L("Le film de ton année", "The film of your year")} tabIndex={-1} ref={el => { if (el && !el.contains(document.activeElement)) el.focus(); }} onKeyDown={onKey}
             style={{ position:"fixed", inset:0, zIndex:3000, overflow:"hidden", background:"#1a0510", color:"#fff8f2", fontFamily:FONT_BODY, outline:"none", userSelect:"none" }}>
            <div key={sc.id} className="film-scene" style={{ position:"absolute", inset:0, animationPlayState: paused ? "paused" : "running" }}>
                <div className="film-pan" style={{ position:"absolute", inset:0, background:goalCover({ theme:sc.theme, photo:sc.photo }), animationPlayState: paused ? "paused" : "running" }} />
                <div style={{ position:"absolute", inset:0, background:"linear-gradient(180deg,rgba(26,5,16,0.5),rgba(26,5,16,0.15) 30%,rgba(26,5,16,0.62) 62%,rgba(26,5,16,0.88))" }} />
                <div style={{ position:"absolute", left:"clamp(24px,8vw,120px)", right:"clamp(24px,8vw,120px)", bottom:"clamp(60px,13vh,130px)", display:"grid", gap:12 }}>
                    {(sc.kicker || sc.date) && <div className="film-up" style={{ fontSize:16, color:GOLD }}>{[sc.kicker, sc.date && monthOf(sc.date)].filter(Boolean).join(" · ")}</div>}
                    {sc.big != null && <div className="film-up" style={{ fontFamily:FONT_EM, fontSize:"clamp(90px,17vw,220px)", lineHeight:0.92, letterSpacing:"-0.04em" }}>{sc.big}</div>}
                    {sc.title && <div className="film-up" style={{ fontFamily:FONT_EM, fontSize:"clamp(28px,4.4vw,60px)", lineHeight:1.12, maxWidth:"18em", overflowWrap:"anywhere" }}>{sc.title}</div>}
                    {sc.quote && <div className="film-up" style={{ fontFamily:FONT_EM, fontStyle:"italic", fontSize:"clamp(24px,3.4vw,46px)", lineHeight:1.3, maxWidth:"24em", maxHeight:"50vh", overflow:"hidden", overflowWrap:"anywhere" }}>{sc.quote}</div>}
                    {sc.lines?.map((x, k) => <div key={k} className="film-up" style={{ fontSize:"clamp(16px,1.7vw,22px)", animationDelay:`${0.35 + k * 0.15}s`, overflowWrap:"anywhere" }}>{x}</div>)}
                </div>
            </div>
            <button type="button" tabIndex={-1} aria-label={L("Scène précédente", "Previous scene")} onClick={() => go(-1)} style={{ position:"absolute", top:0, bottom:0, left:0, width:"30%", border:"none", background:"none", cursor:"w-resize" }} />
            <button type="button" tabIndex={-1} aria-label={L("Scène suivante", "Next scene")} onClick={() => go(1)} style={{ position:"absolute", top:0, bottom:0, right:0, width:"70%", border:"none", background:"none", cursor:"e-resize" }} />
            <div style={{ position:"absolute", top:16, left:20, right:20, display:"flex", gap:4 }} aria-hidden="true">
                {scenes.map((x, k) => (
                    <span key={x.id} style={{ flex:1, height:3, borderRadius:9, background:"rgba(255,248,242,0.3)", overflow:"hidden" }}>
                        <span key={k === i ? `on${i}` : "off"} className={k === i && !still ? "film-bar" : ""} onAnimationEnd={k === i ? () => go(1) : undefined}
                              style={{ display:"block", height:"100%", background:GOLD, transformOrigin:"left", transform:`scaleX(${k < i || (still && k === i) ? 1 : 0})`, ...(k === i && !still ? { animationDuration:`${SECONDS}s`, animationPlayState: paused ? "paused" : "running" } : {}) }} />
                    </span>
                ))}
            </div>
            <div style={{ position:"absolute", top:34, right:20, display:"flex", gap:8 }}>
                {!still && <button type="button" onClick={() => setPaused(p => !p)} aria-label={paused ? L("Lire", "Play") : L("Pause", "Pause")} style={ctl}>{paused ? "▶" : "❚❚"}</button>}
                <button type="button" onClick={onClose} aria-label={L("Fermer le film", "Close the film")} style={ctl}>✕</button>
            </div>
        </div>, document.body);
}

function Settings({ data, year, onAddPhotos, onPatchPhoto, onRemovePhoto, onTogglePart, s, t }) {
    const [msg, setMsg] = useState("");
    const photos = (data.filmPhotos || []).filter(p => p.year === year).sort((a, b) => (a.date || "").localeCompare(b.date || ""));
    const hidden = data.settings?.filmHidden || {};
    const chip = on => ({ padding:"7px 13px", borderRadius:999, border:`1px solid ${on ? "transparent" : t.inpBdr}`, background: on ? t.btn : "transparent", color: on ? t.btnInk : t.textSub, fontSize:13, fontWeight:600, cursor:"pointer" });
    const pick = async e => {
        const files = [...(e.target.files || [])]; e.target.value = "";
        const left = MAX_FILM_PHOTOS - photos.length, today = getTodayKey();
        const added = []; let failed = 0;
        for (const f of files.slice(0, left)) {
            const d = new Date(f.lastModified), dk = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
            try { added.push({ id:uid(), year, date: dk.startsWith(String(year)) ? dk : today.startsWith(String(year)) ? today : `${year}-01-01`, caption:"", src:await shrinkPhoto(f) }); } catch { failed++; }
        }
        const fits = hasPhotoRoom({ data, added });
        if (added.length && fits) onAddPhotos(added);
        setMsg(!fits ? L("Il n'y a plus assez de place pour ces photos. Retires-en quelques-unes.", "There is no room left for these photos. Remove a few first.")
            : files.length > left ? L(`Le film garde ${MAX_FILM_PHOTOS} photos au maximum.`, `The film keeps ${MAX_FILM_PHOTOS} photos at most.`)
                : failed ? L("Une image ne s'ouvre pas. Essaie un JPG ou un PNG.", "An image can't be opened. Try a JPG or PNG.") : "");
    };
    return (
        <div style={{ display:"grid", gap:14, padding:18, borderRadius:22, background:t.card, border:`1px solid ${t.cardBdr}` }}>
            <div>
                <div style={{ fontSize:13, fontWeight:600, color:t.text, marginBottom:8 }}>{L("Dans le film", "In the film")}</div>
                <div style={{ display:"flex", gap:6, flexWrap:"wrap" }}>{FILM_PARTS().map(([id, name]) => <button key={id} type="button" aria-pressed={!hidden[id]} onClick={() => onTogglePart(id)} style={chip(!hidden[id])}>{name}</button>)}</div>
            </div>
            <div style={{ display:"flex", gap:10, alignItems:"center", flexWrap:"wrap" }}>
                <span style={{ fontSize:13, fontWeight:600, color:t.text }}>{L("Mes photos", "My photos")} {photos.length}/{MAX_FILM_PHOTOS}</span>
                <label style={{ ...chip(false), position:"relative" }}>{L("Ajouter des photos", "Add photos")}<input type="file" accept="image/*" multiple onChange={pick} style={{ position:"absolute", width:1, height:1, opacity:0 }} /></label>
                <span style={{ fontSize:12, color:t.textSub }}>{L("Elles restent sur ton ordinateur.", "They stay on your computer.")}</span>
            </div>
            {msg && <p role="alert" style={{ margin:0, fontSize:13, color: t.isDark ? "#ff9aa8" : "#b23a48" }}>{msg}</p>}
            {photos.length > 0 && <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fill,minmax(170px,1fr))", gap:12 }}>
                {photos.map(p => (
                    <div key={p.id} style={{ display:"grid", gap:6 }}>
                        <div style={{ position:"relative", height:110, borderRadius:14, background:goalCover({ photo:p.src }) }}>
                            <button type="button" onClick={() => onRemovePhoto(p.id)} aria-label={L("Retirer la photo", "Remove photo")} style={{ position:"absolute", top:6, right:6, width:28, height:28, borderRadius:"50%", border:"none", background:"rgba(255,252,248,0.92)", color:"#4a1830", cursor:"pointer" }}>✕</button>
                        </div>
                        <input defaultValue={p.caption} onBlur={e => { if (e.target.value !== p.caption) onPatchPhoto(p.id, { caption:e.target.value.trim() }); }} placeholder={L("Une petite légende", "A short caption")} aria-label={L("Légende", "Caption")} style={s.input} />
                        <input type="date" value={p.date} min={`${year}-01-01`} max={`${year}-12-31`} onChange={e => { if (e.target.value) onPatchPhoto(p.id, { date:e.target.value }); }} aria-label={L("Date de la photo", "Photo date")} style={{ ...s.input, colorScheme: t.isDark ? "dark" : "light" }} />
                    </div>
                ))}
            </div>}
        </div>
    );
}

export function YearFilmBanner({ data, film, s, t }) {
    const main = filmYear();
    const [year, setYear] = useState(main);
    const [playing, setPlaying] = useState(false);
    const [custom, setCustom] = useState(false);
    const { scenes, content, over } = buildScenes(data, year, getTodayKey());
    const photo = scenes.find(x => x.photo)?.photo;
    const btn = { padding:"10px 18px", borderRadius:999, fontSize:14, fontWeight:700, cursor:"pointer" };
    return (
        <section aria-label={L("Le film de ton année", "The film of your year")} style={{ display:"grid", gap:12 }}>
            <div style={{ position:"relative", overflow:"hidden", borderRadius:24, padding:"26px 28px", minHeight:120, display:"flex", gap:18, alignItems:"center", flexWrap:"wrap", background:goalCover({ theme:"travel", photo }), color:"#fff8f2" }}>
                <div style={{ position:"absolute", inset:0, background:"linear-gradient(90deg,rgba(45,8,26,0.88),rgba(45,8,26,0.35))" }} aria-hidden="true" />
                <div style={{ position:"relative", flex:"1 1 280px" }}>
                    <div style={{ fontFamily:FONT_EM, fontSize:32, lineHeight:1.1 }}>{year}, {L("le film", "the film")}</div>
                    <div style={{ fontSize:14, marginTop:6 }}>{over ? L("Ton film est prêt.", "Your film is ready.") : L("Il se remplit tout seul au fil de l'année, avec tes objectifs, livres, voyages et photos.", "It fills itself through the year with your goals, books, trips and photos.")} {content > 0 && L(`${content} scène${content > 1 ? "s" : ""} pour l'instant.`, `${content} scene${content > 1 ? "s" : ""} so far.`)}</div>
                </div>
                <div style={{ position:"relative", display:"flex", gap:8, flexWrap:"wrap", alignItems:"center" }}>
                    <button type="button" className="pill" onClick={() => setPlaying(true)} style={{ ...btn, border:"none", background:GOLD, color:"#2a1a08" }}>▶ {L("Lire le film", "Play the film")}</button>
                    <button type="button" className="pill" aria-expanded={custom} onClick={() => setCustom(v => !v)} style={{ ...btn, border:"1px solid rgba(255,248,242,0.5)", background:"rgba(45,8,26,0.4)", color:"#fff8f2" }}>{L("Personnaliser", "Customise")}</button>
                    <button type="button" className="pill" onClick={() => setYear(y => y === main ? main - 1 : main)} style={{ ...btn, border:"none", background:"none", color:"#fff8f2", fontWeight:500 }}>{L("Voir", "See")} {year === main ? main - 1 : main}</button>
                </div>
            </div>
            {custom && <Settings data={data} year={year} {...film} s={s} t={t} />}
            {playing && <Player scenes={scenes} onClose={() => setPlaying(false)} />}
        </section>
    );
}
