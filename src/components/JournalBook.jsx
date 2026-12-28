import { FlipPages, PageArrow } from "./FlipPages.jsx";
import { useBookKeys, useFlip } from "../lib/hooks.js";
import { MOODS } from "../lib/journal.js";
import { L, _LANG } from "../lib/i18n.js";
import { INK, LINE, PAPER, SERIF, SUB } from "../lib/notebook.js";
import { FONT_BODY } from "../lib/theme.js";
import { getTodayKey, localDate } from "../lib/utils.js";

// ── The journal as a real book: one day per page, tinted by its mood ──────────

const loc = () => (_LANG === "fr" ? "fr-FR" : "en-US");
const HEIGHT = 520;
const TINTS = ["#d9d3ef", "#f4b6c4", "#cfe0c3", "#fbd3b4", "#f3df9f", "#bfdfe3"];
const lined = { backgroundImage:`repeating-linear-gradient(transparent 0 29px, ${LINE} 29px 30px)`, lineHeight:"30px", backgroundAttachment:"local" };

export function MoodPicker({ value, onChange, size = 34 }) {
    return (
        <span role="group" aria-label={L("Humeur du jour", "Mood of the day")} style={{ display:"inline-flex", gap:4 }}>
            {MOODS().map((m, v) => m && (
                <button key={v} type="button" aria-pressed={value === v} aria-label={m[1]} title={m[1]} onClick={() => onChange(value === v ? 0 : v)}
                        style={{ width:size, height:size, border:"none", borderRadius:"50%", padding:0, cursor:"pointer", fontSize:size * 0.5, background: value === v ? m[2] : "transparent", opacity: value && value !== v ? 0.45 : 1 }}>{m[0]}</button>
            ))}
        </span>
    );
}

function Page({ dk, side, data, today, still, onText, onMood }) {
    const base = { position:"absolute", inset:0, boxSizing:"border-box", padding:"30px 34px 22px", background:PAPER, color:INK, display:"flex", flexDirection:"column", gap:12, textAlign:"left",
        boxShadow: side === "left" ? "inset -46px 0 50px -44px rgba(70,20,40,0.35)" : "inset 46px 0 50px -44px rgba(70,20,40,0.35)" };
    if (!dk) return <div style={{ ...base, justifyContent:"center", alignItems:"center", color:SUB, font:`italic 400 18px ${SERIF}` }}>{side === "left" ? L("Mon journal", "My journal") : ""}</div>;
    const mood = data.moods?.[dk] || 0, color = MOODS()[mood]?.[2], d = localDate(dk), text = data.journal?.[dk] || "";
    const alive = (data.alive || []).filter(a => a.date === dk);
    return (
        <div style={base}>
            <span aria-hidden="true" style={{ position:"absolute", top:0, [side]:0, width:14, height:"100%", background:color || "transparent" }} />
            <header style={{ display:"flex", alignItems:"flex-end", gap:10, flexWrap:"wrap" }}>
                <h3 style={{ margin:0, flex:1, font:`400 26px/1.15 ${SERIF}`, color:"#6e1f42" }}>{d.toLocaleDateString(loc(), { day:"numeric", month:"long" })}
                    <span style={{ display:"block", fontSize:14, color:SUB }}>{dk === today ? L("aujourd'hui", "today") : `${d.toLocaleDateString(loc(), { weekday:"long" })} ${d.getFullYear()}`}</span></h3>
                <MoodPicker value={mood} onChange={v => !still && onMood(dk, v)} />
            </header>
            {alive.map(a => <p key={a.id} style={{ margin:0, font:`italic 400 16px/1.4 ${SERIF}`, color:"#8c2855" }}>✦ {a.text}</p>)}
            <textarea key={dk + text} onKeyDown={e => { if (e.key === "Escape") { e.stopPropagation(); e.currentTarget.blur(); } }} className="wb-scroll" defaultValue={text} readOnly={still} tabIndex={still ? -1 : 0} aria-label={L(`Journal du ${dk}`, `Journal of ${dk}`)} placeholder={L("Écris ici, si tu en as envie…", "Write here, if you feel like it…")}
                      onBlur={e => { if (!still && e.target.value !== text) onText(dk, e.target.value); }}
                      style={{ flex:1, minHeight:0, width:"100%", boxSizing:"border-box", padding:0, border:"none", outline:"none", resize:"none", background:"transparent", ...lined, font:`16px/30px ${FONT_BODY}`, color:INK, colorScheme:"light" }} />
        </div>
    );
}

// `at` = the day to open the book at. The parent changes it to jump to another page.
export function JournalBook({ data, at, onAt, onText, onMood, t }) {
    const today = getTodayKey();
    const pages = [...new Set([...Object.entries(data.journal || {}).filter(([, x]) => x.trim()).map(([dk]) => dk), today, at])].filter(Boolean).sort();
    if (pages.length % 2) pages.unshift(null);   // the last page is always a right-hand one
    const spread = Math.floor(Math.max(0, pages.indexOf(at)) / 2) * 2;
    const { flip, go } = useFlip(spread, to => onAt(pages[to + 1]));
    useBookKeys(spread, pages.length - 2, go);
    // index tabs: the months of the open year that have pages, and the years around it
    const open = pages[spread + 1], year = open.slice(0, 4);
    const first = key => Math.floor(pages.findIndex(dk => dk?.startsWith(key)) / 2) * 2;
    const written = pages.filter(Boolean), years = [...new Set(written.map(dk => dk.slice(0, 4)))], months = [...new Set(written.filter(dk => dk.startsWith(year)).map(dk => dk.slice(0, 7)))];
    const tab = (key, label, color, on) => (
        <button key={key} type="button" aria-current={on ? "page" : undefined} onClick={() => go(first(key))}
                style={{ height: on ? 42 : 34, padding:"0 13px", border:"none", borderRadius:"9px 9px 0 0", background:color, color:INK, fontSize:13, fontWeight: on ? 700 : 500, cursor:"pointer", transition:"height .2s" }}>{label}</button>
    );
    const page = (i, side, still) => <Page key={`${side}${pages[i]}${still ? "s" : ""}`} dk={pages[i]} side={side} data={data} today={today} still={still} onText={onText} onMood={onMood} />;
    return (
        <div style={{ display:"flex", alignItems:"center", gap:14 }}>
            <PageArrow dir="prev" on={spread > 0} label={L("Pages précédentes", "Previous pages")} onClick={() => go(spread - 2)} t={t} />
            <div style={{ flex:1, minWidth:0 }}>
                <nav aria-label={L("Mois du journal", "Journal months")} style={{ display:"flex", gap:4, alignItems:"flex-end", padding:"0 22px", minHeight:42, flexWrap:"wrap" }}>
                    {years.filter(y => y < year).slice(-2).map(y => tab(y, y, "#e6d8d3", false))}
                    {months.map(m => tab(m, localDate(`${m}-01`).toLocaleDateString(loc(), { month:"short" }), TINTS[(+m.slice(5) - 1) % TINTS.length], open.startsWith(m)))}
                    {years.filter(y => y > year).slice(0, 2).map(y => tab(y, y, "#e6d8d3", false))}
                </nav>
                <FlipPages spread={spread} flip={flip} render={page} height={HEIGHT} />
                <p style={{ margin:"10px 0 0", textAlign:"center", fontSize:12, color:t.textDim }}>{L("← → pour tourner les pages · Échap pour arrêter d'écrire", "← → to turn the pages · Esc to stop writing")}</p>
            </div>
            <PageArrow dir="next" on={spread + 2 < pages.length} label={L("Pages suivantes", "Next pages")} onClick={() => go(spread + 2)} t={t} />
        </div>
    );
}
