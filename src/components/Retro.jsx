import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { Cover } from "./BooksView.jsx";
import { Poster } from "./MoviesView.jsx";
import { Grove } from "./Plant.jsx";
import { StarRating } from "./common.jsx";
import { L, _LANG } from "../lib/i18n.js";
import { MOODS } from "../lib/journal.js";
import { reduced } from "../lib/notebook.js";
import { retroOf } from "../lib/retro.js";
import { FONT_BODY, FONT_EM } from "../lib/theme.js";
import { localDate } from "../lib/utils.js";

// ── The look back at the year: a full-screen story to scroll ──────────────────

const loc = () => (_LANG === "fr" ? "fr-FR" : "en-US");
const pad = n => String(n).padStart(2, "0");
const monthName = (m, month = "long") => new Date(2024, m, 1).toLocaleDateString(loc(), { month });
const big = { margin:0, font:`400 clamp(34px,5vw,68px)/1.06 ${FONT_EM}`, letterSpacing:"-0.02em", textWrap:"balance", maxWidth:"17em" };
const small = { margin:0, fontSize:18, lineHeight:1.55, maxWidth:"52ch" };

function Scene({ bg, ink = "#fff3ee", children }) {
    return <section style={{ minHeight:"100%", scrollSnapAlign:"start", boxSizing:"border-box", padding:"72px clamp(28px,8vw,130px)", display:"grid", alignContent:"center", gap:30, background:bg, color:ink }}>{children}</section>;
}

function Mosaic({ year, moods }) {
    const colors = MOODS();
    return (
        <div role="img" aria-label={L("Une case par jour, à la couleur de ton humeur", "One square per day, in the colour of your mood")} style={{ display:"grid", gap:"clamp(3px,0.45vw,6px)", width:"min(100%,980px)" }}>
            {Array.from({ length:12 }, (_, m) => (
                <div key={m} style={{ display:"grid", gridTemplateColumns:"46px repeat(31,minmax(0,1fr))", gap:"clamp(3px,0.45vw,6px)", alignItems:"center", fontSize:13 }}>
                    <span>{monthName(m, "short")}</span>
                    {Array.from({ length:new Date(year, m + 1, 0).getDate() }, (_, d) => { const v = moods[`${year}-${pad(m + 1)}-${pad(d + 1)}`]; return <i key={d} style={{ height:"clamp(12px,2.5vh,24px)", borderRadius:4, background: v ? colors[v][2] : "rgba(255,240,245,0.09)" }} />; })}
                </div>
            ))}
        </div>
    );
}

export function Retro({ data, year, onClose, onNext }) {
    const box = useRef(null), r = retroOf(data, year), smooth = reduced() ? "auto" : "smooth";
    useEffect(() => { box.current?.focus(); }, []);
    const step = n => { const el = box.current, tops = [...el.querySelectorAll("section")].map(x => x.offsetTop), at = tops.findLastIndex(y => y <= el.scrollTop + 8); el.scrollTo({ top:tops[Math.max(0, Math.min(tops.length - 1, at + n))], behavior:smooth }); };
    const onKey = e => {
        e.stopPropagation();       // the app's own shortcuts stay quiet meanwhile
        if (e.key === "Escape") return onClose();
        if (e.target.closest("button") && (e.key === " " || e.key === "Enter")) return;
        const n = { ArrowDown:1, ArrowRight:1, PageDown:1, " ":1, ArrowUp:-1, ArrowLeft:-1, PageUp:-1 }[e.key];
        if (n) { e.preventDefault(); step(n); }
    };
    const name = data.settings?.name, pill = { minHeight:46, padding:"0 24px", borderRadius:999, border:"none", fontSize:16, fontWeight:600, cursor:"pointer" };
    const topMovie = r.movies[0], topBook = r.books[0];
    const empty = !r.noted && !r.plants.length && !r.movies.length && !r.books.length && !r.pages && !r.moments.length && !r.numbers.length && !r.trips.length && !r.goals.length;
    return createPortal(
        <div ref={box} role="dialog" aria-modal="true" aria-label={L(`Ta rétro ${year}`, `Your ${year} in review`)} tabIndex={-1} onKeyDown={onKey}
             style={{ position:"fixed", inset:0, zIndex:3000, overflowY:"auto", scrollSnapType:"y proximity", background:"#2a0716", fontFamily:FONT_BODY, outline:"none" }}>
            <button type="button" onClick={onClose} aria-label={L("Fermer la rétro", "Close the review")} style={{ position:"fixed", top:20, right:28, zIndex:2, width:44, height:44, border:"none", borderRadius:"50%", background:"rgba(42,7,22,0.65)", color:"#fff3ee", fontSize:17, cursor:"pointer" }}>✕</button>

            <Scene bg="linear-gradient(165deg,#5b1a38,#b24d72 62%,#f2b89a)">
                <h1 style={{ margin:0, font:`400 clamp(130px,29vw,400px)/0.82 ${FONT_EM}`, letterSpacing:"-0.055em" }}>{year}</h1>
                <p style={{ ...big, fontSize:"clamp(26px,3.2vw,44px)" }}>{name ? L(`${name}, voilà ton année.`, `${name}, here is your year.`) : L("Voilà ton année.", "Here is your year.")}</p>
                <button type="button" onClick={() => step(1)} style={{ ...pill, justifySelf:"start", background:"#fff3ee", color:"#5b1a38" }}>{L("Commencer ↓", "Start ↓")}</button>
            </Scene>

            {empty && <Scene bg="#3a0c20"><p style={big}>{L("Cette année est encore une page blanche.", "This year is still a blank page.")}</p></Scene>}

            {r.noted > 0 && <Scene bg="#2a0716">
                <h2 style={big}>{r.sweet ? L(`Ton mois le plus doux, c'était ${monthName(r.sweet.m)}.`, `Your sweetest month was ${monthName(r.sweet.m)}.`) : L("Tes jours ont pris des couleurs.", "Your days took on colours.")}</h2>
                <Mosaic year={year} moods={r.moods} />
                <div style={{ display:"flex", gap:18, flexWrap:"wrap", fontSize:14 }}><span>{L(`${r.noted} jour${r.noted > 1 ? "s" : ""} coloré${r.noted > 1 ? "s" : ""}`, `${r.noted} coloured day${r.noted > 1 ? "s" : ""}`)}</span>{MOODS().map((x, v) => x && <span key={v} style={{ display:"inline-flex", gap:7, alignItems:"center" }}><i style={{ width:14, height:14, borderRadius:4, background:x[2] }} />{x[1]}</span>)}</div>
            </Scene>}

            {r.plants.length > 0 && <Scene bg="linear-gradient(180deg,#5a2a52,#b9637f 70%,#d98f80)">
                <h2 style={big}>{L(`Tu as pris soin de toi ${r.ticks.toLocaleString("fr-FR")} fois.`, `You took care of yourself ${r.ticks.toLocaleString("en-US")} times.`)}</h2>
                <ul style={{ listStyle:"none", margin:0, padding:0, display:"flex", gap:"34px 0", flexWrap:"wrap", alignItems:"stretch" }}>
                    {r.plants.slice(0, 6).map(p => <li key={p.habit.id} style={{ width:186, display:"grid", gridTemplateRows:"auto 1fr", justifyItems:"center", textAlign:"center" }}><Grove habit={p.habit} growth={p.growth} scale={1.4} /><span style={{ width:"100%", boxSizing:"border-box", padding:"16px 10px 18px", background:"#4a2a24", display:"grid", gap:4, alignContent:"start" }}><span style={{ fontSize:16, fontWeight:600, overflowWrap:"anywhere" }}>{p.habit.text}</span><span style={{ fontSize:14, color:"#fbe3da" }}>{p.ticks} ×</span></span></li>)}
                </ul>
            </Scene>}

            {r.movies.length > 0 && <Scene bg="#170710">
                <h2 style={big}>{topMovie.rating ? L(`Ton film de l'année : ${topMovie.title}.`, `Your film of the year: ${topMovie.title}.`) : L("Tes soirées devant l'écran.", "Your screen nights.")}</h2>
                <ul style={{ listStyle:"none", margin:0, padding:0, display:"flex", gap:22, flexWrap:"wrap", alignItems:"flex-end" }}>
                    {r.movies.slice(0, 5).map((m, i) => <li key={m.id} style={{ width: i ? 138 : 200, display:"grid", gap:10 }}><Poster movie={m} />{m.rating > 0 && <StarRating value={m.rating} size={16} />}</li>)}
                </ul>
                <p style={small}>{L(`${r.movies.length} film${r.movies.length > 1 ? "s et séries vus" : " ou série vu"} cette année.`, `${r.movies.length} film${r.movies.length > 1 ? "s and shows" : " or show"} watched this year.`)}</p>
            </Scene>}

            {(r.books.length > 0 || r.pages > 0) && <Scene bg="linear-gradient(150deg,#f7e3cf,#f0c9b4)" ink="#4a1830">
                <h2 style={big}>{topBook?.rating ? L(`Le livre qui t'a le plus plu : ${topBook.title}.`, `The book you loved most: ${topBook.title}.`) : r.pages ? L(`Tu as tourné ${r.pages.toLocaleString("fr-FR")} pages.`, `You turned ${r.pages.toLocaleString("en-US")} pages.`) : L("Les livres que tu as finis.", "The books you finished.")}</h2>
                {r.books.length > 0 && <div style={{ display:"flex", gap:20, flexWrap:"wrap", alignItems:"flex-end" }}>{r.books.slice(0, 8).map((b, i) => <Cover key={b.id} book={b} big w={i ? 118 : 158} h={i ? 170 : 228} />)}</div>}
                <p style={small}>{[r.books.length && L(`${r.books.length} livre${r.books.length > 1 ? "s" : ""} terminé${r.books.length > 1 ? "s" : ""}`, `${r.books.length} book${r.books.length > 1 ? "s" : ""} finished`), r.pages > 0 && topBook?.rating && L(`${r.pages.toLocaleString("fr-FR")} pages lues`, `${r.pages.toLocaleString("en-US")} pages read`)].filter(Boolean).join(" · ")}</p>
            </Scene>}

            {r.trips.length > 0 && <Scene bg="linear-gradient(170deg,#22454a,#6b7f78 60%,#e3b08a)">
                <h2 style={big}>{L("Tu es partie voir ailleurs.", "You went to see elsewhere.")}</h2>
                <ul style={{ listStyle:"none", margin:0, padding:0, display:"grid", gap:12 }}>{r.trips.slice(0, 7).map(x => <li key={x.id} style={{ display:"flex", gap:20, alignItems:"baseline" }}><span style={{ font:`400 clamp(26px,3.4vw,46px)/1.15 ${FONT_EM}` }}>{x.title || x.place}</span><span style={{ fontSize:16 }}>{monthName(+x.start.slice(5, 7) - 1)}</span></li>)}</ul>
            </Scene>}

            {r.moments.length > 0 && <Scene bg="#6e1f42">
                <h2 style={big}>{L("Ce que tu voulais garder.", "What you wanted to keep.")}</h2>
                <ul style={{ listStyle:"none", margin:0, padding:0, display:"grid", gridTemplateColumns:"repeat(auto-fit,minmax(270px,1fr))", gap:22, maxWidth:1080 }}>
                    {r.moments.map((m, i) => <li key={m.dk + i} style={{ padding:"24px 22px", borderRadius:4, background:["#fff6ef", "#f7b9cb", "#fbd3b4", "#e6ddf3", "#f3e3a9"][i % 5], color:"#4a1830", transform:`rotate(${[-1.2, 0.9, -0.5, 1.3, -0.8][i % 5]}deg)`, display:"grid", gap:12, alignContent:"space-between" }}>
                        <p style={{ margin:0, font:`400 21px/1.35 ${FONT_EM}`, overflowWrap:"anywhere" }}>{m.text}</p><span style={{ fontSize:14 }}>{localDate(m.dk).toLocaleDateString(loc(), { day:"numeric", month:"long" })}</span></li>)}
                </ul>
            </Scene>}

            {(r.numbers.length > 0 || r.goals.length > 0) && <Scene bg="#f3dfd6" ink="#4a1830">
                <h2 style={big}>{L("Et tout ça, l'air de rien.", "And all this, without a fuss.")}</h2>
                <ul style={{ listStyle:"none", margin:0, padding:0, display:"flex", gap:"26px clamp(34px,6vw,90px)", flexWrap:"wrap" }}>{r.numbers.map(([n, label]) => <li key={label}><span style={{ display:"block", font:`400 clamp(60px,8vw,118px)/0.95 ${FONT_EM}`, letterSpacing:"-0.03em", color:"#8c2855" }}>{n}</span><span style={{ fontSize:18 }}>{label}</span></li>)}</ul>
                {r.goals.length > 0 && <p style={small}><b>{L("Objectifs réussis : ", "Goals reached: ")}</b>{r.goals.map(g => g.title).join(", ")}.</p>}
            </Scene>}

            <Scene bg="linear-gradient(200deg,#3b2a56,#a34f78 60%,#f2b89a)">
                <h2 style={big}>{r.over ? L(`Merci ${year}. Et ${year + 1}, tu la rêves comment ?`, `Thank you ${year}. How do you dream ${year + 1}?`) : L(`${year} n'a pas dit son dernier mot.`, `${year} isn't over yet.`)}</h2>
                <div style={{ display:"flex", gap:12, flexWrap:"wrap" }}>
                    <button type="button" onClick={onNext} style={{ ...pill, background:"#fff3ee", color:"#5b1a38" }}>{L(`Imaginer ${year + 1}`, `Imagine ${year + 1}`)}</button>
                    <button type="button" onClick={() => box.current.scrollTo({ top:0, behavior:smooth })} style={{ ...pill, background:"rgba(42,7,22,0.45)", color:"#fff3ee" }}>{L("Revoir depuis le début", "Watch again")}</button>
                </div>
            </Scene>
        </div>, document.body);
}
