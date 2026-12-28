import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { L } from "../lib/i18n.js";
import { scaleIngredient } from "../lib/recipes.js";
import { FONT_BODY, FONT_EM } from "../lib/theme.js";

// ── Cooking mode: one step at a time, readable from across the kitchen ────────

export function CookingMode({ recipe:r, servings, onDone, onClose }) {
    const [i, setI] = useState(0);
    const [got, setGot] = useState([]);
    const last = i === r.steps.length - 1;
    const go = n => setI(x => Math.max(0, Math.min(r.steps.length - 1, x + n)));
    // keep the screen on while cooking, where the browser allows it
    useEffect(() => {
        let lock = null, gone = false;
        navigator.wakeLock?.request("screen").then(x => { if (gone) x.release(); else lock = x; }).catch(() => { /* not allowed: the screen may dim */ });
        return () => { gone = true; lock?.release(); };
    }, []);
    const keys = e => {
        e.stopPropagation();
        if (e.key === "Escape") onClose();
        else if (e.key === "ArrowRight") { e.preventDefault(); go(1); }
        else if (e.key === "ArrowLeft") { e.preventDefault(); go(-1); }
    };
    const big = main => ({ minHeight:58, padding:"0 30px", borderRadius:999, border: main ? "none" : "1px solid rgba(248,233,238,0.4)", background: main ? "#f7dcd3" : "transparent", color: main ? "#4a1830" : "#f8e9ee", fontSize:18, fontWeight:600, cursor:"pointer" });
    return createPortal(
        <div role="dialog" aria-modal="true" aria-label={L(`Cuisiner : ${r.name}`, `Cooking: ${r.name}`)} tabIndex={-1} ref={el => { if (el && !el.contains(document.activeElement)) el.focus(); }} onKeyDown={keys}
             style={{ position:"fixed", inset:0, zIndex:1100, display:"flex", background:"linear-gradient(150deg,#3a0c20,#1a0610)", color:"#f8e9ee", fontFamily:FONT_BODY, outline:"none" }}>
            <aside style={{ flex:"0 0 330px", boxSizing:"border-box", padding:"36px 30px", overflowY:"auto", background:"rgba(255,214,226,0.07)" }}>
                <h2 style={{ margin:"0 0 4px", font:`400 28px/1.2 ${FONT_EM}` }}>{r.name}</h2>
                {servings && <p style={{ margin:"0 0 18px", fontSize:15, color:"#d3b0bd" }}>{servings} {servings > 1 ? L("portions", "servings") : L("portion", "serving")}</p>}
                <ul style={{ listStyle:"none", margin:0, padding:0 }}>
                    {r.ingredients.map((x, n) => { const on = got.includes(n); return (
                        <li key={n}><button type="button" role="checkbox" aria-checked={on} onClick={() => setGot(g => on ? g.filter(k => k !== n) : [...g, n])} style={{ width:"100%", display:"flex", gap:12, padding:"10px 0", border:"none", background:"none", color:"inherit", fontSize:17, lineHeight:1.35, textAlign:"left", cursor:"pointer", opacity: on ? 0.5 : 1 }}>
                            <span aria-hidden="true" style={{ width:20, height:20, marginTop:2, flexShrink:0, boxSizing:"border-box", borderRadius:"50%", border:"2px solid #e8a0b4", background: on ? "#e8a0b4" : "transparent" }} />
                            <span style={{ textDecoration: on ? "line-through" : "none" }}>{r.servings ? scaleIngredient(x, servings / r.servings) : x}</span>
                        </button></li>); })}
                </ul>
            </aside>
            <main style={{ flex:1, minWidth:0, display:"flex", flexDirection:"column", padding:"36px 6vw", boxSizing:"border-box" }}>
                <div style={{ display:"flex", alignItems:"center", gap:16 }}>
                    <span style={{ fontSize:18, color:"#d3b0bd" }}>{L(`Étape ${i + 1} sur ${r.steps.length}`, `Step ${i + 1} of ${r.steps.length}`)}</span>
                    <button type="button" onClick={onClose} style={{ ...big(false), minHeight:44, padding:"0 20px", fontSize:15, marginLeft:"auto" }}>{L("Quitter", "Leave")}</button>
                </div>
                <div style={{ flex:1, minHeight:0, overflowY:"auto", display:"flex" }}>
                    <p key={i} className="fu" aria-live="polite" style={{ margin:"auto 0", font:`400 clamp(28px,${r.steps[i].length > 220 ? 2.4 : 3.6}vw,60px)/1.35 ${FONT_EM}`, overflowWrap:"anywhere", maxWidth:"26em" }}>{r.steps[i]}</p>
                </div>
                <div style={{ height:5, borderRadius:9, background:"rgba(255,214,226,0.15)", margin:"18px 0 22px" }}><div style={{ height:"100%", width:`${(i + 1) / r.steps.length * 100}%`, borderRadius:9, background:"#e8a0b4", transition:"width .4s" }} /></div>
                <div style={{ display:"flex", gap:12 }}>
                    <button type="button" onClick={() => go(-1)} disabled={i === 0} style={{ ...big(false), opacity: i === 0 ? 0.35 : 1 }}>{L("Avant", "Back")}</button>
                    <button type="button" onClick={() => last ? onDone() : go(1)} style={{ ...big(true), marginLeft:"auto" }}>{last ? L("C'est prêt, je l'ai cuisinée", "Done, I cooked it") : L("Étape suivante", "Next step")}</button>
                </div>
            </main>
        </div>, document.body);
}
