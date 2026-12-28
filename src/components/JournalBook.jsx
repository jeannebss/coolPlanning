import { useState } from "react";
import { MOODS } from "../lib/journal.js";
import { L, _LANG } from "../lib/i18n.js";
import { FLIP_MS, INK, LINE, PAPER, SERIF, SUB, reduced } from "../lib/notebook.js";
import { FONT_BODY } from "../lib/theme.js";
import { getTodayKey, localDate } from "../lib/utils.js";

// ── The journal as a real book: one day per page, tinted by its mood ──────────

const loc = () => (_LANG === "fr" ? "fr-FR" : "en-US");
const HEIGHT = 520;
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
            <textarea key={dk + text} className="wb-scroll" defaultValue={text} readOnly={still} tabIndex={still ? -1 : 0} aria-label={L(`Journal du ${dk}`, `Journal of ${dk}`)} placeholder={L("Écris ici, si tu en as envie…", "Write here, if you feel like it…")}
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
    const [flip, setFlip] = useState(null);      // { dir, from, to }: indexes of the left pages
    const turn = dir => {
        const to = spread + (dir === "next" ? 2 : -2);
        if (flip || to < 0 || to >= pages.length) return;
        if (!reduced()) { setFlip({ dir, from:spread, to }); setTimeout(() => setFlip(null), FLIP_MS); }
        onAt(pages[to + 1]);
    };
    const page = (i, side, still) => <Page key={`${side}${pages[i]}${still ? "s" : ""}`} dk={pages[i]} side={side} data={data} today={today} still={still} onText={onText} onMood={onMood} />;
    const next = flip?.dir === "next";
    // while a page turns, the half it leaves shows the new spread and the other half still shows the old one
    const left = flip && next ? flip.from : spread, right = (flip && !next ? flip.from : spread) + 1;
    const face = extra => ({ position:"absolute", inset:0, backfaceVisibility:"hidden", overflow:"hidden", ...extra });
    const arrow = on => ({ width:44, height:44, borderRadius:"50%", border:`1px solid ${t.inpBdr}`, background:t.card, color:t.text, fontSize:20, cursor: on ? "pointer" : "default", opacity: on ? 1 : 0.35, flexShrink:0 });
    const canPrev = spread > 0, canNext = spread + 2 < pages.length;
    return (
        <div style={{ display:"flex", alignItems:"center", gap:14 }}>
            <button type="button" onClick={() => turn("prev")} disabled={!canPrev} aria-label={L("Pages précédentes", "Previous pages")} style={arrow(canPrev)}>‹</button>
            <div style={{ flex:1, minWidth:0, padding:"10px 12px 14px", borderRadius:14, background:"linear-gradient(120deg,#7d1a3c,#4a0f26)", boxShadow:"0 34px 60px -30px rgba(0,0,0,0.8)" }}>
                <div style={{ position:"relative", height:HEIGHT, display:"grid", gridTemplateColumns:"1fr 1fr", perspective:2200, borderRadius:6 }}>
                    <div style={{ position:"relative", overflow:"hidden", borderRadius:"6px 0 0 6px" }}>{page(left, "left", !!flip)}</div>
                    <div style={{ position:"relative", overflow:"hidden", borderRadius:"0 6px 6px 0" }}>{page(right, "right", !!flip)}</div>
                    {flip && (
                        <div aria-hidden="true" className={next ? "wb-flip-next" : "wb-flip-prev"} style={{ position:"absolute", top:0, bottom:0, width:"50%", [next ? "right" : "left"]:0, transformStyle:"preserve-3d", transformOrigin: next ? "left center" : "right center", zIndex:3 }}>
                            <div style={face()}>{page(next ? flip.from + 1 : flip.from, next ? "right" : "left", true)}</div>
                            <div style={face({ transform:"rotateY(180deg)" })}>{page(next ? flip.to : flip.to + 1, next ? "left" : "right", true)}</div>
                        </div>
                    )}
                </div>
            </div>
            <button type="button" onClick={() => turn("next")} disabled={!canNext} aria-label={L("Pages suivantes", "Next pages")} style={arrow(canNext)}>›</button>
        </div>
    );
}
