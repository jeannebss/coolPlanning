import { useEffect, useMemo, useRef, useState } from "react";
import { geoCentroid, geoDistance, geoGraticule10, geoInterpolate, geoOrthographic, geoPath } from "d3-geo";
import { feature } from "topojson-client";
import worldData from "world-atlas/countries-110m.json";
import countries from "i18n-iso-countries";
import fr from "i18n-iso-countries/langs/fr.json";
import en from "i18n-iso-countries/langs/en.json";
import { CardTitle, GlassCard } from "./DayExtras.jsx";
import { L, _LANG } from "../lib/i18n.js";
import { FONT_HEAD } from "../lib/theme.js";
import { getTodayKey, localDate, uid } from "../lib/utils.js";
import { loadCities, nearestCity, searchCities } from "../lib/cities.js";

// ── Travel: next trip, a 3D globe, where I'm going and where I've been ────────
// Everything is local: the world map ships with the app (world-atlas), no map service.

countries.registerLocale(fr);
countries.registerLocale(en);
const lang = () => (_LANG === "fr" ? "fr" : "en");
const loc = () => (_LANG === "fr" ? "fr-FR" : "en-US");
const countryName = code => (code && countries.getName(code, lang())) || code || "";
const COUNTRY_LIST = () => Object.entries(countries.getNames(lang())).sort((a, b) => a[1].localeCompare(b[1], loc()));

const WORLD = feature(worldData, worldData.objects.countries).features.map(f => ({ ...f, code: countries.numericToAlpha2(f.id) }));
const CENTROIDS = Object.fromEntries(WORLD.filter(f => f.code).map(f => [f.code, geoCentroid(f)]));
const GRATICULE = geoGraticule10();
const GOLD = "#c9a050";

const DAY = 86400000;
const daysUntil = dk => Math.round((localDate(dk) - localDate(getTodayKey())) / DAY);
const fmtDate = (dk, opts = { day:"numeric", month:"long", year:"numeric" }) => localDate(dk).toLocaleDateString(loc(), opts);
const tripLen = tr => tr.start && tr.end ? Math.round((localDate(tr.end) - localDate(tr.start)) / DAY) + 1 : 0;

// A soft picture for trips without a photo: sky gradient + hills, tinted by the id.
const SKIES = [["#f3b48a", "#c95c78", "#4a3a6e"], ["#9cc7e0", "#6b86c4", "#3b3f74"], ["#e9c7d4", "#b98aa8", "#6e4a6e"], ["#f6d08a", "#e08a6a", "#7a3f5a"], ["#b5d6c3", "#7aa69a", "#365a5e"]];
const skyOf = id => SKIES[[...String(id)].reduce((a, c) => a + c.charCodeAt(0), 0) % SKIES.length];

function TripPicture({ trip, children, style }) {
    const sky = skyOf(trip.id);
    return (
        <div style={{ position:"relative", overflow:"hidden", background: trip.photo ? `center/cover url(${trip.photo})` : `linear-gradient(170deg,${sky[0]},${sky[1]} 60%,${sky[2]})`, ...style }}>
            {!trip.photo && (
                <svg viewBox="0 0 400 200" preserveAspectRatio="none" aria-hidden="true" style={{ position:"absolute", inset:"auto 0 0 0", width:"100%", height:"55%" }}>
                    <circle cx="300" cy="70" r="26" fill="rgba(255,236,200,0.75)" />
                    <path d="M0 150 L90 70 L170 140 L250 60 L400 160 V200 H0Z" fill="rgba(255,255,255,0.18)" />
                    <path d="M0 175 Q100 130 200 170 T400 165 V200 H0Z" fill="rgba(0,0,0,0.18)" />
                </svg>
            )}
            <div style={{ position:"absolute", inset:0, background:"linear-gradient(180deg,rgba(0,0,0,0) 35%,rgba(0,0,0,0.5))" }} />
            <div style={{ position:"relative", height:"100%" }}>{children}</div>
        </div>
    );
}

// ── 3D globe on a canvas: drag to turn it, slow spin otherwise ────────────────

function Globe({ been, planned, home, dest, destPt, points, paused, onPick, t }) {
    const ref = useRef(null);
    const projRef = useRef(null);
    const selRef = useRef(null);            // the pin whose name is shown (after a click on it)
    const pointsRef = useRef(points);
    useEffect(() => { pointsRef.current = points; }, [points]);
    const rot = useRef(null);
    const drag = useRef(null);
    const pausedRef = useRef(paused);
    useEffect(() => { pausedRef.current = paused; }, [paused]);

    useEffect(() => {
        const canvas = ref.current;
        const ctx = canvas.getContext("2d");
        const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
        const a = home && CENTROIDS[home], b = destPt || (dest && CENTROIDS[dest]);
        const route = a && b ? geoInterpolate(a, b) : null;
        // start centred on the route (or on home)
        const center = route ? route(0.5) : a || [8, 30];
        if (!rot.current) rot.current = [-center[0], -center[1] * 0.8];

        const deep = `rgb(${t.accDeep})`;
        const land = t.isDark ? `rgba(${t.accMid},0.22)` : `rgba(${t.accMid},0.26)`;
        const ocean = t.isDark ? "rgba(255,255,255,0.035)" : "rgba(255,255,255,0.85)";
        const border = t.isDark ? "rgba(255,255,255,0.10)" : `rgba(${t.accDeep},0.16)`;
        const beenSet = new Set(been), plannedSet = new Set(planned);
        // pins: a deep bordeaux, like the page background (darker than the visited countries so they stand out)
        const pin = `rgb(${t.accDeep.split(",").map(v => Math.round(v * 0.5)).join(",")})`;
        let raf = 0, t0 = performance.now(), size = 0;

        const resize = () => {
            const w = canvas.clientWidth, dpr = Math.min(2, devicePixelRatio || 1);
            size = w; canvas.width = w * dpr; canvas.height = w * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        };
        resize();
        const ro = new ResizeObserver(resize); ro.observe(canvas);

        const draw = now => {
            if (!pausedRef.current && !drag.current && !selRef.current && !reduce) rot.current[0] += 0.06;
            const r = size / 2 - 4;
            const proj = geoOrthographic().scale(r).translate([size / 2, size / 2]).clipAngle(90).rotate(rot.current);
            const path = geoPath(proj, ctx);
            projRef.current = { proj, r, size };
            ctx.clearRect(0, 0, size, size);
            // sea + soft shading
            const g = ctx.createRadialGradient(size * 0.38, size * 0.32, r * 0.1, size / 2, size / 2, r);
            g.addColorStop(0, ocean); g.addColorStop(1, t.isDark ? "rgba(255,255,255,0.01)" : `rgba(${t.accHi},0.10)`);
            ctx.beginPath(); path({ type:"Sphere" }); ctx.fillStyle = g; ctx.fill();
            ctx.beginPath(); path(GRATICULE); ctx.strokeStyle = t.isDark ? "rgba(255,255,255,0.05)" : `rgba(${t.accDeep},0.06)`; ctx.lineWidth = 0.6; ctx.stroke();
            for (const f of WORLD) {
                ctx.beginPath(); path(f);
                ctx.fillStyle = beenSet.has(f.code) ? deep : plannedSet.has(f.code) ? GOLD : land;
                ctx.fill(); ctx.strokeStyle = border; ctx.lineWidth = 0.5; ctx.stroke();
            }
            ctx.beginPath(); path({ type:"Sphere" }); ctx.strokeStyle = GOLD; ctx.lineWidth = 1.6; ctx.stroke();

            // flight route with a little plane flying along it
            if (route) {
                const line = { type:"LineString", coordinates: Array.from({ length:65 }, (_, i) => route(i / 64)) };
                ctx.beginPath(); path(line); ctx.strokeStyle = t.isDark ? "rgba(255,255,255,0.55)" : `rgba(${t.accDeep},0.55)`; ctx.lineWidth = 1.4; ctx.stroke();
                const k = reduce ? 0.5 : ((now - t0) / 7000) % 1;
                ctx.save(); ctx.setLineDash([3, 4]); ctx.beginPath();
                path({ type:"LineString", coordinates: Array.from({ length:33 }, (_, i) => route(k * i / 32)) });
                ctx.strokeStyle = GOLD; ctx.lineWidth = 2; ctx.stroke(); ctx.restore();
                for (const [p, col] of [[a, deep], [b, GOLD]]) dot(proj, ctx, p, col);
                const here = route(k), next = route(Math.min(1, k + 0.01));
                if (visible(proj, here)) {
                    const p1 = proj(here), p2 = proj(next);
                    ctx.save(); ctx.translate(p1[0], p1[1]); ctx.rotate(Math.atan2(p2[1] - p1[1], p2[0] - p1[0]) + Math.PI / 4);
                    ctx.font = "22px system-ui"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillStyle = t.isDark ? "#fff" : "#2b1720";
                    ctx.fillText("✈", 0, 0); ctx.restore();
                }
            } else if (a) dot(proj, ctx, a, deep);

            // my cities: a dot each; the name only for the pin that was clicked
            const sel = selRef.current;
            ctx.font = `600 11px ${"'DM Sans Variable',system-ui,sans-serif"}`; ctx.textBaseline = "middle"; ctx.textAlign = "left";
            for (const pt of points) {
                const ll = [pt.lon, pt.lat];
                if (!visible(proj, ll)) continue;
                if (pt.status === "dream") {
                    const [x, y] = proj(ll);
                    ctx.beginPath(); ctx.arc(x, y, 2.6, 0, 2 * Math.PI); ctx.lineWidth = 1.2; ctx.strokeStyle = GOLD; ctx.stroke();
                } else if (pt.status === "new") {
                    const [x, y] = proj(ll), k = reduce ? 0 : (now % 1200) / 1200;
                    ctx.beginPath(); ctx.arc(x, y, 5 + k * 9, 0, 2 * Math.PI); ctx.lineWidth = 2; ctx.strokeStyle = `rgba(201,160,80,${1 - k})`; ctx.stroke();
                    dot(proj, ctx, ll, GOLD, 4.5);
                } else {
                    // a little bordeaux (or gold) dot in a soft glowing halo that gently breathes
                    const [x, y] = proj(ll), i = points.indexOf(pt);
                    const glow = pt.status === "planned" ? "224,192,122" : t.accHi;
                    const hr = 7 + (reduce ? 0 : Math.sin(now / 1400 + i * 1.7) * 1.2);
                    const g = ctx.createRadialGradient(x, y, 1.5, x, y, hr);
                    g.addColorStop(0, `rgba(${glow},0.38)`); g.addColorStop(0.5, `rgba(${glow},0.12)`); g.addColorStop(1, `rgba(${glow},0)`);
                    ctx.beginPath(); ctx.arc(x, y, hr, 0, 2 * Math.PI); ctx.fillStyle = g; ctx.fill();
                    ctx.beginPath(); ctx.arc(x, y, 2.6, 0, 2 * Math.PI); ctx.fillStyle = pt.status === "planned" ? GOLD : pin; ctx.fill();
                    ctx.lineWidth = 0.6; ctx.strokeStyle = "rgba(255,244,248,0.55)"; ctx.stroke();
                }
                if (pt.status === "new" || !sel || sel.name !== pt.name || sel.lat !== pt.lat || sel.lon !== pt.lon) continue;
                // a little label bubble above the pin
                const [x, y] = proj(ll);
                ctx.font = `600 12px ${"'DM Sans Variable',system-ui,sans-serif"}`;
                const w = ctx.measureText(pt.name).width + 16, h = 24, bx = Math.min(size - w - 4, Math.max(4, x - w / 2)), by = y - h - 10;
                ctx.beginPath(); ctx.roundRect(bx, by, w, h, 8); ctx.fillStyle = t.isDark ? "rgba(30,8,18,0.92)" : "rgba(255,255,255,0.96)"; ctx.fill();
                ctx.lineWidth = 1; ctx.strokeStyle = pt.status === "been" ? pin : GOLD; ctx.stroke();
                ctx.beginPath(); ctx.moveTo(x - 5, by + h); ctx.lineTo(x + 5, by + h); ctx.lineTo(x, by + h + 6); ctx.closePath(); ctx.fillStyle = t.isDark ? "rgba(30,8,18,0.92)" : "rgba(255,255,255,0.96)"; ctx.fill();
                ctx.textAlign = "center"; ctx.fillStyle = t.isDark ? "#fbe9ef" : "#3a1b28"; ctx.fillText(pt.name, bx + w / 2, by + h / 2 + 0.5); ctx.textAlign = "left";
            }
            raf = requestAnimationFrame(draw);
        };
        raf = requestAnimationFrame(draw);
        return () => { cancelAnimationFrame(raf); ro.disconnect(); };
    }, [been, planned, home, dest, destPt, points, t]);

    const onDown = e => { drag.current = { x:e.clientX, y:e.clientY, r:[...rot.current], moved:false }; e.currentTarget.setPointerCapture(e.pointerId); };
    // the pin under the mouse, if any (within ~10 px of a visible pin)
    const pinAt = e => {
        if (!projRef.current) return null;
        const { proj, size } = projRef.current, box = e.currentTarget.getBoundingClientRect();
        const x = (e.clientX - box.left) * size / box.width, y = (e.clientY - box.top) * size / box.height;
        let best = null, bestD = 10;
        for (const pt of pointsRef.current) {
            if (pt.status === "new" || !visible(proj, [pt.lon, pt.lat])) continue;
            const [px, py] = proj([pt.lon, pt.lat]), dd = Math.hypot(px - x, py - y);
            if (dd < bestD) { bestD = dd; best = pt; }
        }
        return best;
    };
    const onMove = e => {
        if (!drag.current) { if (!onPick) e.currentTarget.style.cursor = pinAt(e) ? "pointer" : "grab"; return; }
        const d = drag.current;
        if (Math.abs(e.clientX - d.x) + Math.abs(e.clientY - d.y) > 4) d.moved = true;
        if (onPick && !d.moved) return;
        rot.current = [d.r[0] + (e.clientX - d.x) * 0.35, Math.max(-70, Math.min(70, d.r[1] - (e.clientY - d.y) * 0.35))];
    };
    const onUp = e => {
        const d = drag.current; drag.current = null;
        // a click (no drag) on a pin shows its name; a click elsewhere hides it
        if (d && !d.moved && !onPick && e.type === "pointerup") { selRef.current = pinAt(e); return; }
        // a click (no drag) while placing a point: turn the screen position into a place on Earth
        if (!d || d.moved || !onPick || !projRef.current || e.type !== "pointerup") return;
        const { proj, r, size } = projRef.current;
        const box = e.currentTarget.getBoundingClientRect();
        const x = (e.clientX - box.left) * size / box.width, y = (e.clientY - box.top) * size / box.height;
        if (Math.hypot(x - size / 2, y - size / 2) > r) return;
        const ll = proj.invert([x, y]);
        if (ll) onPick(ll);
    };
    return <canvas ref={ref} onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp}
                   role="img" aria-label={L("Globe des pays visités et prévus", "Globe of visited and planned countries")}
                   style={{ width:"100%", maxWidth:420, aspectRatio:"1", display:"block", margin:"0 auto", cursor: onPick ? "crosshair" : "grab", touchAction:"none" }} />;
}
const visible = (proj, p) => geoDistance(p, [-proj.rotate()[0], -proj.rotate()[1]]) < Math.PI / 2;
function dot(proj, ctx, p, col, rad = 5) {
    if (!visible(proj, p)) return;
    const [x, y] = proj(p);
    ctx.beginPath(); ctx.arc(x, y, rad, 0, 2 * Math.PI); ctx.fillStyle = col; ctx.fill();
    ctx.lineWidth = 2; ctx.strokeStyle = "#fff"; ctx.stroke();
}

// ── Countdown rings ───────────────────────────────────────────────────────────

function Ring({ value, label, frac, t, size = 66 }) {
    const r = size / 2 - 5, c = 2 * Math.PI * r;
    return (
        <div style={{ position:"relative", width:size, height:size, flexShrink:0 }}>
            <svg width={size} height={size} style={{ transform:"rotate(-90deg)" }} aria-hidden="true">
                <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={`rgba(${t.accDeep},0.18)`} strokeWidth="4" />
                <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={`rgb(${t.accDeep})`} strokeWidth="4" strokeLinecap="round"
                        strokeDasharray={c} strokeDashoffset={c * (1 - Math.max(0.001, Math.min(1, frac)))} style={{ transition:"stroke-dashoffset .6s" }} />
            </svg>
            <div style={{ position:"absolute", inset:0, display:"grid", placeItems:"center", textAlign:"center", lineHeight:1 }}>
                <div><div style={{ fontFamily:FONT_HEAD, fontSize:size * 0.3, color:"#2b1720", fontVariantNumeric:"tabular-nums" }}>{value}</div>
                    <div style={{ fontSize:10, color:"#6b5560", marginTop:2 }}>{label}</div></div>
            </div>
        </div>
    );
}

function useNow(ms = 1000) {
    const [now, setNow] = useState(() => Date.now());
    useEffect(() => { const iv = setInterval(() => setNow(Date.now()), ms); return () => clearInterval(iv); }, [ms]);
    return now;
}

function NextTripCard({ trip, onUpdate, onEdit, t }) {
    const now = useNow();
    const [open, setOpen] = useState(false);
    const [item, setItem] = useState("");
    const start = trip.start ? new Date(trip.start + "T08:00:00").getTime() : now;
    const ms = Math.max(0, start - now);
    const d = Math.floor(ms / DAY), h = Math.floor(ms / 3600000) % 24, m = Math.floor(ms / 60000) % 60, sec = Math.floor(ms / 1000) % 60;
    const prep = trip.prep || [];
    const ready = prep.filter(p => p.done).length;
    const pct = prep.length ? Math.round(ready / prep.length * 100) : 0;
    const glass = { background:"rgba(255,255,255,0.72)", border:"1px solid rgba(255,255,255,0.6)", borderRadius:22, backdropFilter:"blur(14px)", WebkitBackdropFilter:"blur(14px)", boxShadow:"0 10px 30px -18px rgba(0,0,0,0.5)" };
    const addItem = e => { e.preventDefault(); if (!item.trim()) return; onUpdate({ prep:[...prep, { id:uid(), text:item.trim(), done:false }] }); setItem(""); };
    return (
        <TripPicture trip={trip} style={{ borderRadius:28, minHeight:470, boxShadow:`0 24px 60px -28px ${t.shadow}` }}>
            <div style={{ padding:"22px 24px", display:"flex", flexDirection:"column", height:"100%", minHeight:470, boxSizing:"border-box" }}>
                <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center" }}>
                    <span style={{ fontFamily:FONT_HEAD, fontStyle:"italic", fontSize:20, color:"rgba(255,255,255,0.92)" }}>{L("Prochaine escale", "Next stop")}</span>
                    <button type="button" onClick={onEdit} aria-label={L("Modifier le voyage", "Edit trip")} style={{ width:36, height:36, borderRadius:12, border:"none", background:"rgba(255,255,255,0.8)", cursor:"pointer", fontSize:16 }}>⋯</button>
                </div>
                <div style={{ marginTop:"auto", color:"#fff" }}>
                    <h2 style={{ margin:0, fontFamily:FONT_HEAD, fontWeight:500, fontSize:"clamp(36px,5vw,58px)", letterSpacing:"-0.03em", lineHeight:1, textShadow:"0 2px 20px rgba(0,0,0,0.25)" }}>{trip.place || countryName(trip.country)}</h2>
                    <p style={{ margin:"8px 0 16px", fontSize:14, opacity:0.95 }}>
                        {[trip.title, trip.start && `${fmtDate(trip.start, { day:"numeric", month:"short" })} → ${fmtDate(trip.end || trip.start)}`, tripLen(trip) && `${tripLen(trip)} ${L("jours", "days")}`].filter(Boolean).join(" · ")}
                    </p>
                </div>
                <div style={{ ...glass, padding:"14px 12px", display:"flex", justifyContent:"space-around", gap:4 }}>
                    <Ring value={d} label={L("jours", "days")} frac={Math.min(1, d / 365)} t={t} />
                    <Ring value={h} label={L("heures", "hours")} frac={h / 24} t={t} />
                    <Ring value={m} label={L("minutes", "minutes")} frac={m / 60} t={t} />
                    <Ring value={sec} label={L("secondes", "seconds")} frac={sec / 60} t={t} />
                </div>
                <div style={{ ...glass, marginTop:10, padding:"12px 16px", color:"#2b1720" }}>
                    <div style={{ display:"flex", alignItems:"center", gap:14, flexWrap:"wrap" }}>
                        <Ring value={`${pct}`} label="%" frac={pct / 100} t={t} size={58} />
                        <div style={{ flex:"1 1 140px" }}>
                            <div style={{ fontFamily:FONT_HEAD, fontSize:17 }}>{L("Préparation du voyage", "Trip preparation")}</div>
                            <div style={{ fontSize:13, color:"#6b5560" }}>{prep.length ? L(`${ready} sur ${prep.length} prêts`, `${ready} of ${prep.length} things ready`) : L("Rien à préparer pour l'instant", "Nothing to prepare yet")}</div>
                        </div>
                        <button type="button" onClick={() => setOpen(v => !v)} aria-expanded={open}
                                style={{ padding:"10px 16px", borderRadius:14, border:"none", background:`rgb(${t.accDeep})`, color:"#fff", fontWeight:600, fontSize:13, cursor:"pointer" }}>
                            🗺 {open ? L("Fermer", "Close") : L("Ma checklist", "My checklist")}
                        </button>
                    </div>
                    {open && (
                        <div style={{ marginTop:12, display:"grid", gap:4 }}>
                            {prep.map(p => (
                                <label key={p.id} style={{ display:"flex", alignItems:"center", gap:10, fontSize:14, padding:"4px 2px", cursor:"pointer" }}>
                                    <input type="checkbox" checked={!!p.done} onChange={() => onUpdate({ prep: prep.map(x => x.id === p.id ? { ...x, done:!x.done } : x) })} style={{ width:18, height:18, accentColor:`rgb(${t.accDeep})` }} />
                                    <span style={{ flex:1, textDecoration: p.done ? "line-through" : "none", color: p.done ? "#9a8790" : "#2b1720" }}>{p.text}</span>
                                    <button type="button" onClick={e => { e.preventDefault(); onUpdate({ prep: prep.filter(x => x.id !== p.id) }); }} aria-label={L("Supprimer", "Delete")} style={{ border:"none", background:"none", color:"#9a8790", cursor:"pointer" }}>✕</button>
                                </label>
                            ))}
                            <form onSubmit={addItem} style={{ display:"flex", gap:6, marginTop:4 }}>
                                <input value={item} onChange={e => setItem(e.target.value)} placeholder={L("Passeport, adaptateur, billets…", "Passport, adapter, tickets…")} aria-label={L("Ajouter à la checklist", "Add to checklist")}
                                       style={{ flex:1, minWidth:0, padding:"9px 12px", borderRadius:12, border:"1px solid rgba(0,0,0,0.12)", background:"#fff", color:"#2b1720", fontSize:13 }} />
                                <button type="submit" style={{ padding:"0 14px", borderRadius:12, border:"none", background:`rgb(${t.accDeep})`, color:"#fff", cursor:"pointer", fontWeight:700 }}>+</button>
                            </form>
                        </div>
                    )}
                </div>
            </div>
        </TripPicture>
    );
}

// ── Add / edit a trip ─────────────────────────────────────────────────────────

async function shrinkPhoto(file) {
    const img = await createImageBitmap(file);
    const k = Math.min(1, 1100 / Math.max(img.width, img.height));
    const c = document.createElement("canvas");
    c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
    c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
    return c.toDataURL("image/jpeg", 0.72);
}

// A text field that suggests real cities as you type (offline list). Typing
// freely still works: onText gets the raw text, onPick a chosen city.
function CitySearch({ value, onText, onPick, placeholder, style, s, t, autoFocus }) {
    const [list, setList] = useState(null);
    const [open, setOpen] = useState(false);
    const [hi, setHi] = useState(0);
    const res = useMemo(() => open ? searchCities(list, value) : [], [list, value, open]);
    const pick = c => { onPick(c); setOpen(false); };
    return (
        <div style={{ position:"relative", ...style }}>
            <input value={value} autoFocus={autoFocus} placeholder={placeholder} aria-label={placeholder} style={{ ...s.input, width:"100%", boxSizing:"border-box" }}
                   onFocus={() => { loadCities().then(setList); setOpen(true); }}
                   onBlur={() => setTimeout(() => setOpen(false), 150)}
                   onChange={e => { onText(e.target.value); setOpen(true); setHi(0); }}
                   onKeyDown={e => {
                       // Enter picks the best match even if the list was closed
                       if (e.key === "Enter" && !res.length) { const first = searchCities(list, value, 1)[0]; if (first) { e.preventDefault(); pick(first); } return; }
                       if (!res.length) return;
                       if (e.key === "ArrowDown") { e.preventDefault(); setHi(h => (h + 1) % res.length); }
                       else if (e.key === "ArrowUp") { e.preventDefault(); setHi(h => (h - 1 + res.length) % res.length); }
                       else if (e.key === "Enter") { e.preventDefault(); pick(res[hi] || res[0]); }
                       else if (e.key === "Escape") setOpen(false);
                   }} />
            {res.length > 0 && (
                <div role="listbox" style={{ position:"absolute", top:"calc(100% + 4px)", left:0, right:0, zIndex:20, background:t.isDark ? "#2a1420" : "#fff", border:`1px solid ${t.inpBdr}`, borderRadius:14, boxShadow:"0 18px 40px -18px rgba(0,0,0,0.5)", overflow:"hidden" }}>
                    {res.map((c, i) => (
                        <div key={`${c.official}-${c.lat}`} role="option" aria-selected={i === hi} onMouseDown={e => { e.preventDefault(); pick(c); }} onMouseEnter={() => setHi(i)}
                             style={{ padding:"9px 14px", cursor:"pointer", display:"flex", justifyContent:"space-between", gap:10, fontSize:13, color:t.text, background: i === hi ? `rgba(${t.accMid},0.16)` : "transparent" }}>
                            <span>📍 {c.name}{c.name !== c.official && <span style={{ color:t.textDim }}> · {c.official}</span>}</span>
                            <span style={{ color:t.textSub, whiteSpace:"nowrap" }}>{countryName(c.cc)}</span>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}

function TripModal({ trip, onSave, onDelete, onClose, s, t }) {
    const [f, setF] = useState(() => ({ title:"", place:"", country:"", start:"", end:"", ...trip }));
    const set = patch => setF(v => ({ ...v, ...patch }));
    const list = useMemo(() => COUNTRY_LIST(), []);
    const ok = (f.place.trim() || f.country) && f.start;
    return (
        <div onClick={e => { if (e.target === e.currentTarget) onClose(); }} style={{ position:"fixed", inset:0, zIndex:998, background:"rgba(0,0,0,0.5)", backdropFilter:"blur(8px)", WebkitBackdropFilter:"blur(8px)", display:"flex", alignItems:"center", justifyContent:"center", padding:20 }}>
            <form role="dialog" aria-label={L("Voyage", "Trip")} onSubmit={e => { e.preventDefault(); if (ok) onSave(f); }}
                  style={{ width:"100%", maxWidth:460, background:t.glass, border:`1px solid ${t.glassBdr}`, borderRadius:20, backdropFilter:"blur(24px)", WebkitBackdropFilter:"blur(24px)", boxShadow:"0 24px 80px rgba(0,0,0,0.5)", overflow:"hidden" }}>
                <div style={{ padding:"14px 18px", borderBottom:`1px solid ${t.divider}`, display:"flex", justifyContent:"space-between", alignItems:"center" }}>
                    <span style={{ fontSize:15, fontWeight:700, color:t.text }}>{trip?.id ? L("Modifier le voyage", "Edit trip") : L("Nouveau voyage", "New trip")}</span>
                    <button type="button" onClick={onClose} aria-label={L("Fermer", "Close")} style={{ background:"none", border:"none", color:t.textSub, cursor:"pointer", fontSize:16 }}>✕</button>
                </div>
                <div style={{ padding:"16px 18px", display:"grid", gap:10 }}>
                    <CitySearch value={f.place} autoFocus s={s} t={t} placeholder={L("Où ? Lisbonne, Positano…", "Where? Lisbon, Positano…")}
                                onText={place => set({ place, lat:undefined, lon:undefined })}
                                onPick={c => set({ place:c.name, country:c.cc, lat:c.lat, lon:c.lon })} />
                    <select value={f.country} onChange={e => set({ country:e.target.value })} style={s.sel} aria-label={L("Pays", "Country")}>
                        <option value="">{L("Pays (pour le globe)", "Country (for the globe)")}</option>
                        {list.map(([code, name]) => <option key={code} value={code}>{name}</option>)}
                    </select>
                    <input value={f.title} onChange={e => set({ title:e.target.value })} placeholder={L("Nom du voyage : semaine au soleil, road trip…", "Trip name: sunny week, road trip…")} style={s.input} aria-label={L("Nom du voyage", "Trip name")} />
                    <div style={{ display:"flex", gap:8 }}>
                        <label style={{ flex:1, display:"grid", gap:4, fontSize:12, color:t.textSub }}>{L("Départ", "Leaving")}<input type="date" value={f.start} onChange={e => set({ start:e.target.value, end: f.end && f.end < e.target.value ? e.target.value : f.end })} style={s.input} /></label>
                        <label style={{ flex:1, display:"grid", gap:4, fontSize:12, color:t.textSub }}>{L("Retour", "Back")}<input type="date" value={f.end} min={f.start} onChange={e => set({ end:e.target.value })} style={s.input} /></label>
                    </div>
                    <label style={{ display:"flex", alignItems:"center", gap:10, fontSize:13, color:t.textSub, cursor:"pointer" }}>
                        <span style={{ padding:"8px 12px", borderRadius:12, border:`1px dashed ${t.inpBdr}` }}>📷 {f.photo ? L("Changer la photo", "Change photo") : L("Ajouter une photo (facultatif)", "Add a photo (optional)")}</span>
                        <input type="file" accept="image/*" style={{ display:"none" }} onChange={async e => { const file = e.target.files?.[0]; if (file) set({ photo: await shrinkPhoto(file) }); }} />
                        {f.photo && <button type="button" onClick={() => set({ photo:undefined })} style={{ border:"none", background:"none", color:t.textSub, cursor:"pointer", textDecoration:"underline", fontSize:12 }}>{L("retirer", "remove")}</button>}
                    </label>
                </div>
                <div style={{ padding:"12px 18px", borderTop:`1px solid ${t.divider}`, display:"flex", gap:8, justifyContent:"space-between" }}>
                    {trip?.id ? <button type="button" onClick={() => { if (confirm(L("Supprimer ce voyage ?", "Delete this trip?"))) onDelete(trip.id); }} style={{ border:"none", background:"none", color:"#e26d6d", cursor:"pointer", fontSize:13 }}>{L("Supprimer", "Delete")}</button> : <span />}
                    <button type="submit" className="bg" disabled={!ok} style={{ ...s.addBtn, opacity: ok ? 1 : 0.5 }}>{L("Enregistrer", "Save")}</button>
                </div>
            </form>
        </div>
    );
}

// ── The page ──────────────────────────────────────────────────────────────────

export function TravelView({ travel, onChange, s, t }) {
    const today = getTodayKey();
    const trips = useMemo(() => travel.trips || [], [travel.trips]);
    const home = travel.home || "CH";
    const [modal, setModal] = useState(null);
    const [paused, setPaused] = useState(false);
    const [bucketText, setBucketText] = useState("");
    const [bucketCountry, setBucketCountry] = useState("");
    const list = useMemo(() => COUNTRY_LIST(), []);
    const cities = useMemo(() => travel.cities || [], [travel.cities]);
    const [cityText, setCityText] = useState("");
    const [cityStatus, setCityStatus] = useState("been");
    const [picking, setPicking] = useState(false);
    const [pending, setPending] = useState(null);   // a point clicked on the globe, waiting for a name
    const [bucketPt, setBucketPt] = useState(null);
    const globeRef = useRef(null);

    const upcoming = useMemo(() => trips.filter(tr => (tr.end || tr.start) >= today).sort((a, b) => a.start.localeCompare(b.start)), [trips, today]);
    const past = useMemo(() => trips.filter(tr => (tr.end || tr.start) < today).sort((a, b) => b.start.localeCompare(a.start)), [trips, today]);
    const next = upcoming[0];
    const been = useMemo(() => [...new Set([...(travel.been || []), ...past.map(tr => tr.country), ...cities.filter(c => c.status === "been").map(c => c.cc)].filter(Boolean))], [travel.been, past, cities]);
    const planned = useMemo(() => [...new Set([...upcoming.map(tr => tr.country), ...cities.filter(c => c.status === "planned").map(c => c.cc)].filter(c => c && !been.includes(c)))], [upcoming, been, cities]);
    // every point on the globe: my cities, trip places and bucket-list places that have coordinates
    const points = useMemo(() => {
        const out = [], seen = new Set();
        const add = (name, lat, lon, status) => {
            const key = `${name}|${Math.round(lat * 10)}|${Math.round(lon * 10)}`;
            if (lat == null || seen.has(key)) return;
            seen.add(key); out.push({ name, lat, lon, status });
        };
        cities.forEach(c => add(c.name, c.lat, c.lon, c.status));
        past.forEach(tr => add(tr.place, tr.lat, tr.lon, "been"));
        upcoming.forEach(tr => add(tr.place, tr.lat, tr.lon, "planned"));
        (travel.bucket || []).forEach(b => add(b.place, b.lat, b.lon, "dream"));
        if (pending) out.push({ name:pending.name || "?", lat:pending.lat, lon:pending.lon, status:"new" });
        return out;
    }, [cities, past, upcoming, travel.bucket, pending]);
    const addCity = c => {
        if (cities.some(x => x.name === c.name && Math.abs(x.lat - c.lat) < 0.05)) return;
        onChange({ cities:[...cities, { id:uid(), name:c.name, cc:c.cc, lat:c.lat, lon:c.lon, status:c.status || cityStatus }] });
    };
    const startPicking = () => { setPending(null); setPicking(true); globeRef.current?.scrollIntoView({ behavior:"smooth", block:"center" }); };
    const onGlobePick = async ([lon, lat]) => {
        const near = nearestCity(await loadCities(), lon, lat);
        // close to a known city → suggest its name; otherwise a free name for this exact spot
        setPending(near && near.km < 40 ? { ...near, status:cityStatus } : { name:"", cc: near?.cc || "", lat, lon, status:cityStatus });
        setPicking(false);
    };

    const saveTrip = f => {
        const { fromBucket, ...rest } = f;
        const tr = { ...rest, place:rest.place.trim(), title:rest.title.trim(), end:rest.end || rest.start };
        const patch = { trips: tr.id ? trips.map(x => x.id === tr.id ? tr : x) : [...trips, { ...tr, id:uid(), prep:[] }] };
        if (fromBucket) patch.bucket = (travel.bucket || []).filter(b => b.id !== fromBucket);
        onChange(patch);
        setModal(null);
    };
    const updateTrip = (id, patch) => onChange({ trips: trips.map(x => x.id === id ? { ...x, ...patch } : x) });
    const sectionTitle = (main, right) => (
        <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", gap:12, margin:"30px 0 14px", flexWrap:"wrap" }}>
            <h2 style={{ margin:0, fontFamily:FONT_HEAD, fontWeight:500, fontSize:24, letterSpacing:"-0.02em", color:t.text }}>{main}</h2>{right}
        </div>
    );
    const pill = (children, onClick, filled) => (
        <button type="button" onClick={onClick} className="pill" style={{ padding:"10px 18px", borderRadius:14, border: filled ? "none" : `1px solid ${t.inpBdr}`, background: filled ? `rgb(${t.accDeep})` : t.card, color: filled ? "#fff" : t.text, fontWeight:600, fontSize:13, cursor:"pointer", boxShadow: filled ? `0 10px 24px -14px rgb(${t.accDeep})` : "none" }}>{children}</button>
    );
    const card = { background:t.card, border:`1px solid ${t.cardBdr}`, borderRadius:24, padding:"20px 22px", boxShadow:`0 20px 50px -34px ${t.shadow}` };

    return (
        <div className="fi">
            <div style={{ display:"flex", justifyContent:"space-between", alignItems:"flex-end", gap:12, flexWrap:"wrap", marginBottom:18 }}>
                <div>
                    <h1 style={{ margin:0, fontFamily:FONT_HEAD, fontWeight:400, fontSize:"clamp(30px,4vw,44px)", letterSpacing:"-0.04em", color:t.text }}>{L("Mes", "My")} <span className="em">{L("voyages", "travels")}</span></h1>
                    <p style={{ margin:"4px 0 0", fontSize:13, color:t.textSub }}>{L("Là où je vais, et là où je suis allée.", "Where I'm going, and where I've been.")}</p>
                </div>
                {pill(`＋ ${L("Nouveau voyage", "New trip")}`, () => setModal({}), true)}
            </div>

            {/* next trip + globe */}
            <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fit,minmax(340px,1fr))", gap:18, alignItems:"stretch" }}>
                {next
                    ? <NextTripCard trip={next} onUpdate={p => updateTrip(next.id, p)} onEdit={() => setModal(next)} t={t} />
                    : <div style={{ ...card, display:"grid", placeItems:"center", textAlign:"center", minHeight:300 }}>
                        <div><div style={{ fontSize:40 }}>✈️</div>
                            <p style={{ color:t.textSub, fontSize:14, margin:"8px 0 14px" }}>{L("Aucun voyage prévu. Où est-ce que tu rêves d'aller ?", "No trip planned. Where do you dream of going?")}</p>
                            {pill(L("Planifier un voyage", "Plan a trip"), () => setModal({}), true)}</div>
                    </div>}
                <div ref={globeRef} style={{ ...card, display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center", gap:14 }}>
                    {picking && <div style={{ fontSize:13, fontWeight:600, color:`rgb(${t.accDeep})` }}>📍 {L("Clique sur le globe pour placer ton point", "Click the globe to drop your pin")} · <button type="button" onClick={() => setPicking(false)} style={{ border:"none", background:"none", color:t.textSub, textDecoration:"underline", cursor:"pointer", fontSize:13 }}>{L("annuler", "cancel")}</button></div>}
                    <Globe been={been} planned={planned} home={home} dest={next?.country} destPt={next?.lat != null ? [next.lon, next.lat] : null} points={points} paused={paused || picking || !!pending} onPick={picking ? onGlobePick : null} t={t} />
                    {pending && (
                        <form onSubmit={e => { e.preventDefault(); if (!pending.name.trim()) return; addCity({ ...pending, name:pending.name.trim() }); setPending(null); }}
                              style={{ display:"flex", gap:6, flexWrap:"wrap", justifyContent:"center", width:"100%" }}>
                            <input autoFocus value={pending.name} onChange={e => setPending(p => ({ ...p, name:e.target.value }))} placeholder={L("Nom de ce lieu", "Name of this place")} aria-label={L("Nom de ce lieu", "Name of this place")} style={{ ...s.input, flex:"1 1 150px" }} />
                            <select value={pending.status} onChange={e => setPending(p => ({ ...p, status:e.target.value }))} style={{ ...s.sel, width:"auto" }} aria-label={L("Statut", "Status")}>
                                <option value="been">{L("Visitée", "Been")}</option><option value="planned">{L("À visiter", "To visit")}</option>
                            </select>
                            <button type="submit" className="bg" style={s.addBtn}>{L("Ajouter", "Add")}</button>
                            <button type="button" onClick={() => setPending(null)} style={{ border:"none", background:"none", color:t.textSub, cursor:"pointer", fontSize:13 }}>✕</button>
                        </form>
                    )}
                    <div style={{ display:"flex", gap:18, fontSize:13, color:t.text }}>
                        <span><span style={{ display:"inline-block", width:10, height:10, borderRadius:"50%", background:`rgb(${t.accDeep})`, marginRight:6 }} />{L("Visité", "Been")}</span>
                        <span><span style={{ display:"inline-block", width:10, height:10, borderRadius:"50%", background:GOLD, marginRight:6 }} />{L("Prévu", "Planned")}</span>
                        {(travel.bucket || []).some(b => b.lat != null) && <span><span style={{ display:"inline-block", width:7, height:7, borderRadius:"50%", border:`2px solid ${GOLD}`, marginRight:6 }} />{L("Rêve", "Dream")}</span>}
                    </div>
                    <div style={{ fontSize:13, color:t.textSub, textAlign:"center" }}>
                        {next ? L(`Vol vers ${next.place || countryName(next.country)}, prévu le ${fmtDate(next.start)}`, `Flying to ${next.place || countryName(next.country)}, planned for ${fmtDate(next.start)}`) : L("Fais-moi tourner ↻", "Spin me ↻")}
                        <button type="button" onClick={() => setPaused(v => !v)} style={{ marginLeft:10, border:"none", background:"none", color:`rgb(${t.accDeep})`, textDecoration:"underline", cursor:"pointer", fontSize:13 }}>{paused ? L("Reprendre", "Play") : L("Pause", "Pause")}</button>
                    </div>
                    <label style={{ fontSize:12, color:t.textDim, display:"flex", gap:6, alignItems:"center", whiteSpace:"nowrap" }}>
                        🏠 {L("Je pars de", "Leaving from")}
                        <select value={home} onChange={e => onChange({ home:e.target.value })} style={{ ...s.sel, padding:"4px 8px", fontSize:12, width:"auto", maxWidth:180 }}>
                            {list.map(([code, name]) => <option key={code} value={code}>{name}</option>)}
                        </select>
                    </label>
                </div>
            </div>

            {/* upcoming trips */}
            {sectionTitle(L("Voyages à venir", "Upcoming trips"))}
            {upcoming.length === 0
                ? <p style={{ fontSize:13, color:t.textSub }}>{L("Rien pour l'instant. Ajoute ton prochain voyage !", "Nothing yet. Add your next trip!")}</p>
                : <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fill,minmax(210px,1fr))", gap:14 }}>
                    {upcoming.map(tr => {
                        const n = daysUntil(tr.start);
                        return (
                            <button key={tr.id} type="button" onClick={() => setModal(tr)} style={{ padding:0, border:"none", background:"none", cursor:"pointer", textAlign:"left" }} aria-label={`${tr.place} — ${L("modifier", "edit")}`}>
                                <TripPicture trip={tr} style={{ borderRadius:22, height:230 }}>
                                    <span style={{ position:"absolute", top:12, left:12, padding:"6px 12px", borderRadius:999, background:"rgba(255,255,255,0.88)", color:"#2b1720", fontSize:12, fontWeight:600 }}>
                                        {n > 0 ? L(`Dans ${n} jour${n > 1 ? "s" : ""}`, `In ${n} day${n > 1 ? "s" : ""}`) : L("En cours ✨", "Happening ✨")}
                                    </span>
                                    <div style={{ position:"absolute", left:16, right:16, bottom:14, color:"#fff" }}>
                                        <div style={{ fontFamily:FONT_HEAD, fontSize:24, lineHeight:1.1 }}>{tr.place || countryName(tr.country)}</div>
                                        <div style={{ fontSize:12, opacity:0.9 }}>{tr.title || fmtDate(tr.start)}</div>
                                    </div>
                                </TripPicture>
                            </button>
                        );
                    })}
                </div>}

            {/* where I'm going / where I've been */}
            <div style={{ ...card, marginTop:22, display:"grid", gridTemplateColumns:"repeat(auto-fit,minmax(300px,1fr))", gap:28 }}>
                <div>
                    <CardTitle main={L("Là où je vais", "Where I am going")} t={t} />
                    {upcoming.length === 0 && <p style={{ fontSize:13, color:t.textSub, margin:0 }}>—</p>}
                    {upcoming.map(tr => (
                        <div key={tr.id} style={{ display:"flex", alignItems:"center", gap:14, padding:"12px 0", borderBottom:`1px solid ${t.divider}` }}>
                            <span aria-hidden="true" style={{ fontSize:22, color:`rgb(${t.accDeep})` }}>✈</span>
                            <div style={{ flex:1, minWidth:0 }}>
                                <div style={{ fontSize:14, fontWeight:600, color:t.text }}>{tr.title || tr.place}</div>
                                <div style={{ fontSize:13, color:t.textSub }}>{fmtDate(tr.start)}</div>
                            </div>
                            <span style={{ fontSize:13, color:`rgb(${t.accDeep})`, borderBottom:`1px solid rgb(${t.accDeep})`, whiteSpace:"nowrap" }}>{[tr.place, countryName(tr.country)].filter(Boolean).join(", ")}</span>
                        </div>
                    ))}
                </div>
                <div>
                    <CardTitle main={L("Là où je suis allée", "Where I have been")} t={t} />
                    <p style={{ margin:"-4px 0 12px", fontSize:14, color:t.text }}>{been.length} {L(been.length > 1 ? "pays" : "pays", been.length > 1 ? "countries" : "country")}</p>
                    <div style={{ display:"flex", flexWrap:"wrap", gap:8 }}>
                        {been.map(c => (
                            <span key={c} style={{ display:"inline-flex", alignItems:"center", gap:6, padding:"6px 10px 6px 12px", borderRadius:999, border:`1px solid ${t.inpBdr}`, fontSize:13, color:t.text }}>
                                {countryName(c)}
                                {(travel.been || []).includes(c) && <button type="button" onClick={() => onChange({ been:(travel.been || []).filter(x => x !== c) })} aria-label={L("Retirer", "Remove")} style={{ border:"none", background:"none", color:t.textDim, cursor:"pointer", padding:0 }}>✕</button>}
                            </span>
                        ))}
                    </div>
                    <select value="" onChange={e => { if (e.target.value) onChange({ been:[...new Set([...(travel.been || []), e.target.value])] }); }} style={{ ...s.sel, marginTop:12, width:"auto" }} aria-label={L("Ajouter un pays visité", "Add a visited country")}>
                        <option value="">🌍 {L("Ajouter un pays…", "Add a country…")}</option>
                        {list.filter(([code]) => !been.includes(code)).map(([code, name]) => <option key={code} value={code}>{name}</option>)}
                    </select>
                </div>
            </div>

            {/* my cities */}
            {sectionTitle(<>{L("Mes villes", "My cities")} <span style={{ fontSize:15, color:t.textSub, fontFamily:"inherit" }}>· {cities.filter(c => c.status === "been").length} {L("visitées", "visited")}</span></>)}
            <p style={{ margin:"-6px 0 12px", fontSize:13, color:t.textSub }}>{L("Chaque ville devient un point sur le globe. Un petit village absent de la liste ? Place-le directement sur le globe.", "Each city becomes a pin on the globe. A tiny village that isn't listed? Drop it right on the globe.")}</p>
            <div style={{ display:"flex", gap:8, flexWrap:"wrap", marginBottom:14, alignItems:"flex-start" }}>
                <CitySearch value={cityText} onText={setCityText} s={s} t={t} style={{ flex:"2 1 240px" }}
                            placeholder={L("Ajouter une ville : Porto, Kyoto, Annecy…", "Add a city: Porto, Kyoto, Annecy…")}
                            onPick={c => { addCity(c); setCityText(""); }} />
                <select value={cityStatus} onChange={e => setCityStatus(e.target.value)} style={{ ...s.sel, width:"auto" }} aria-label={L("Statut", "Status")}>
                    <option value="been">{L("Visitée", "Been")}</option><option value="planned">{L("À visiter", "To visit")}</option>
                </select>
                <button type="button" onClick={startPicking} className="pill" style={{ padding:"10px 18px", borderRadius:14, border:`1px solid ${t.inpBdr}`, background:t.card, color:t.text, fontWeight:600, fontSize:13, cursor:"pointer" }}>📍 {L("Placer sur le globe", "Drop a pin on the globe")}</button>
            </div>
            {cities.length > 0 && (
                <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fit,minmax(260px,1fr))", gap:14 }}>
                    {[["been", L("Visitées", "Been there")], ["planned", L("À visiter", "To visit")]].map(([st, label]) => {
                        const group = cities.filter(c => c.status === st);
                        if (!group.length) return null;
                        return (
                            <div key={st} style={{ ...card, padding:"16px 18px" }}>
                                <div style={{ fontSize:12, fontWeight:700, letterSpacing:"0.08em", textTransform:"uppercase", color: st === "been" ? `rgb(${t.accDeep})` : GOLD, marginBottom:10 }}>{label} · {group.length}</div>
                                <div style={{ display:"flex", flexWrap:"wrap", gap:8 }}>
                                    {group.map(c => (
                                        <span key={c.id} style={{ display:"inline-flex", alignItems:"center", gap:6, padding:"6px 10px 6px 12px", borderRadius:999, border:`1px solid ${t.inpBdr}`, fontSize:13, color:t.text }} title={countryName(c.cc)}>
                                            <span aria-hidden="true" style={{ width:8, height:8, borderRadius:"50%", background: st === "been" ? `rgb(${t.accDeep})` : GOLD }} />
                                            {c.name}
                                            <button type="button" onClick={() => onChange({ cities:cities.map(x => x.id === c.id ? { ...x, status: st === "been" ? "planned" : "been" } : x) })}
                                                    title={st === "been" ? L("Marquer à visiter", "Mark as to visit") : L("J'y suis allée ✓", "I've been ✓")}
                                                    aria-label={st === "been" ? L("Marquer à visiter", "Mark as to visit") : L("Marquer visitée", "Mark as been")}
                                                    style={{ border:"none", background:"none", color:t.textDim, cursor:"pointer", padding:0, fontSize:12 }}>{st === "been" ? "↺" : "✓"}</button>
                                            <button type="button" onClick={() => onChange({ cities:cities.filter(x => x.id !== c.id) })} aria-label={L("Retirer", "Remove")} style={{ border:"none", background:"none", color:t.textDim, cursor:"pointer", padding:0 }}>✕</button>
                                        </span>
                                    ))}
                                </div>
                            </div>
                        );
                    })}
                </div>
            )}

            {/* bucket list */}
            {sectionTitle(L("Bucket list voyage", "Travel bucket list"))}
            <p style={{ margin:"-6px 0 12px", fontSize:13, color:t.textSub }}>{L("Les endroits dont tu rêves. Transforme-en un en voyage quand tu es prête.", "Places you dream about. Turn one into a trip whenever you are ready.")}</p>
            <form onSubmit={e => { e.preventDefault(); if (!bucketText.trim()) return; onChange({ bucket:[...(travel.bucket || []), { id:uid(), place:bucketText.trim(), country:bucketCountry, ...(bucketPt || {}) }] }); setBucketText(""); setBucketCountry(""); setBucketPt(null); }}
                  style={{ display:"flex", gap:8, flexWrap:"wrap", marginBottom:12 }}>
                <CitySearch value={bucketText} s={s} t={t} style={{ flex:"2 1 220px" }} placeholder={L("Voir des aurores boréales, Kyoto au printemps…", "Northern lights, Kyoto in spring…")}
                            onText={v => { setBucketText(v); setBucketPt(null); }}
                            onPick={c => { setBucketText(c.name); setBucketCountry(c.cc); setBucketPt({ lat:c.lat, lon:c.lon }); }} />
                <select value={bucketCountry} onChange={e => setBucketCountry(e.target.value)} style={{ ...s.sel, flex:"1 1 160px" }} aria-label={L("Pays", "Country")}>
                    <option value="">{L("Pays (facultatif)", "Country (optional)")}</option>
                    {list.map(([code, name]) => <option key={code} value={code}>{name}</option>)}
                </select>
                <button type="submit" className="bg" style={s.addBtn}>{L("Ajouter", "Add")}</button>
            </form>
            <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fill,minmax(220px,1fr))", gap:10 }}>
                {(travel.bucket || []).map(b => (
                    <div key={b.id} style={{ ...card, padding:"14px 16px", display:"grid", gap:6 }}>
                        <div style={{ fontSize:15, color:t.text, fontWeight:500 }}>✦ {b.place}</div>
                        {b.country && <div style={{ fontSize:12, color:t.textSub }}>{countryName(b.country)}</div>}
                        <div style={{ display:"flex", justifyContent:"space-between", marginTop:4 }}>
                            <button type="button" onClick={() => setModal({ place:b.place, country:b.country, lat:b.lat, lon:b.lon, fromBucket:b.id })} style={{ border:"none", background:"none", padding:0, color:`rgb(${t.accDeep})`, cursor:"pointer", fontSize:12, fontWeight:600 }}>{L("→ En faire un voyage", "→ Make it a trip")}</button>
                            <button type="button" onClick={() => onChange({ bucket:(travel.bucket || []).filter(x => x.id !== b.id) })} aria-label={L("Supprimer", "Delete")} style={{ border:"none", background:"none", color:t.textDim, cursor:"pointer" }}>✕</button>
                        </div>
                    </div>
                ))}
            </div>

            {/* past travels */}
            {past.length > 0 && <>
                {sectionTitle(L("Voyages passés", "Past travels"))}
                <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fill,minmax(180px,1fr))", gap:12 }}>
                    {past.map(tr => (
                        <button key={tr.id} type="button" onClick={() => setModal(tr)} style={{ padding:0, border:"none", background:"none", cursor:"pointer", textAlign:"left" }}>
                            <TripPicture trip={tr} style={{ borderRadius:18, height:150, filter:"saturate(0.75)" }}>
                                <div style={{ position:"absolute", left:14, bottom:12, color:"#fff" }}>
                                    <div style={{ fontFamily:FONT_HEAD, fontSize:19 }}>{tr.place || countryName(tr.country)}</div>
                                    <div style={{ fontSize:11, opacity:0.9 }}>{fmtDate(tr.start, { month:"long", year:"numeric" })}</div>
                                </div>
                            </TripPicture>
                        </button>
                    ))}
                </div>
            </>}

            {modal && <TripModal trip={modal} onSave={saveTrip} onDelete={id => { onChange({ trips:trips.filter(x => x.id !== id) }); setModal(null); }} onClose={() => setModal(null)} s={s} t={t} />}
        </div>
    );
}
