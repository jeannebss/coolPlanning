import { L } from "../lib/i18n.js";

// ── A sheet of paper that opens above the page (dialog) ───────────────────────

const INK = "#4a1830";

export function PaperSheet({ label, onClose, background = "#fff6f0", width = 480, children }) {
    return (
        <div role="dialog" aria-modal="true" aria-label={label} tabIndex={-1} ref={el => { if (el && !el.contains(document.activeElement)) el.focus(); }}
             onMouseDown={e => { if (e.target === e.currentTarget) onClose(); }} onKeyDown={e => { if (e.key === "Escape") { e.stopPropagation(); onClose(); } }}
             style={{ position:"fixed", inset:0, zIndex:998, background:"rgba(10,2,6,0.6)", display:"grid", placeItems:"center", padding:20, outline:"none" }}>
            <div className="note-open" style={{ position:"relative", width:"100%", maxWidth:width, maxHeight:"calc(100vh - 60px)", overflowY:"auto", boxSizing:"border-box", padding:"30px 26px 22px", borderRadius:5, background, color:INK, boxShadow:"0 40px 80px -30px #000" }}>
                <button type="button" onClick={onClose} aria-label={L("Fermer", "Close")} style={{ position:"absolute", top:10, right:10, zIndex:2, width:34, height:34, border:"none", borderRadius:"50%", background:"rgba(255,246,240,0.7)", color:INK, fontSize:15, cursor:"pointer" }}>✕</button>
                {children}
            </div>
        </div>
    );
}
