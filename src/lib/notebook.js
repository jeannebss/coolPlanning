import { FONT_BODY } from "./theme.js";

// ── Shared look of the paper notebooks (week and day) ─────────────────────────

export const SERIF = "'Fraunces Variable','Fraunces',Georgia,serif";
export const PAPER = "#fcf9f5", INK = "#2b1a20", SUB = "#7c6870", LINE = "rgba(80,30,50,0.10)";
export const FLIP_MS = 720, OPEN_MS = 950, COVER_MS = 850;
export const PAGE_H = "max(640px, min(820px, calc(100vh - 250px)))";
export const reduced = () => typeof matchMedia !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches;
export const tint = (hex, a) => { const h = hex.replace("#", ""); const n = parseInt(h.length === 3 ? h.replace(/./g, c => c + c) : h, 16); return `rgba(${n >> 16 & 255},${n >> 8 & 255},${n & 255},${a})`; };
export const miniBtn = danger => ({ padding:"5px 10px", borderRadius:9, border:`1px solid ${danger ? "rgba(200,70,80,0.35)" : "rgba(80,30,50,0.16)"}`, background: danger ? "rgba(220,80,90,0.08)" : "#fff", color: danger ? "#b23a48" : INK, font:`600 12px ${FONT_BODY}`, cursor:"pointer" });
export const inp = extra => ({ flex:1, minWidth:0, width:"100%", boxSizing:"border-box", padding:"9px 12px", borderRadius:12, border:"1px solid rgba(80,30,50,0.14)", background:"#fff", color:INK, font:`14px ${FONT_BODY}`, outline:"none", ...extra });
