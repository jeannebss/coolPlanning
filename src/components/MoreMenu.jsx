import { useEffect, useRef } from "react";
import { L } from "../lib/i18n.js";

// ── ⋯ menu of the top bar. items: [icon, label, hint, action] ─────────────────

export function MoreMenu({ open, onOpen, items, btnStyle, t }) {
    const box = useRef(null), btn = useRef(null);
    useEffect(() => {
        if (!open) return;
        const away = e => { if (!box.current?.contains(e.target)) onOpen(false); };
        const esc = e => { if (e.key === "Escape") { e.stopPropagation(); onOpen(false); btn.current?.focus(); } };
        document.addEventListener("mousedown", away);
        document.addEventListener("keydown", esc, true);
        return () => { document.removeEventListener("mousedown", away); document.removeEventListener("keydown", esc, true); };
    }, [open, onOpen]);
    const keys = e => {
        if (!open) return;
        if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
        e.preventDefault();
        const all = [...box.current.querySelectorAll('[role="menuitem"]')], i = all.indexOf(document.activeElement);
        all[(i + (e.key === "ArrowDown" ? 1 : -1) + all.length) % all.length].focus();
    };
    return (
        <div ref={box} onKeyDown={keys} style={{ position:"relative" }}>
            <button ref={btn} type="button" className="bt" onClick={() => onOpen(!open)} aria-haspopup="menu" aria-expanded={open} aria-label={L("Copies et exports", "Copies and exports")} title={L("Copies et exports", "Copies and exports")} style={btnStyle}>⋯</button>
            {open && (
                <div role="menu" className="up" style={{ position:"absolute", right:0, top:42, zIndex:50, width:268, padding:8, borderRadius:20, background:t.pane, border:`1px solid ${t.cardBdr}`, boxShadow:`0 24px 60px -20px ${t.shadow}`, display:"grid", gap:2 }}>
                    {items.map(([icon, label, hint, run]) => (
                        <button key={label} type="button" role="menuitem" className="ir" onClick={() => { onOpen(false); run(); }}
                                style={{ display:"flex", alignItems:"center", gap:12, padding:"10px 12px", border:"none", background:"transparent", color:t.text, textAlign:"left", cursor:"pointer" }}>
                            <span aria-hidden="true" style={{ fontSize:18 }}>{icon}</span>
                            <span style={{ display:"grid", gap:1 }}><span style={{ fontSize:14, fontWeight:600 }}>{label}</span><span style={{ fontSize:12, color:t.textSub }}>{hint}</span></span>
                        </button>
                    ))}
                </div>
            )}
        </div>
    );
}
