// ── Themes ────────────────────────────────────────────────────────────────────

export const THEME = {
    dark: {
        isDark:true,
        bg:"#08080f", bgImg:"radial-gradient(ellipse 800px 600px at -10% -5%,rgba(139,92,246,0.1) 0%,transparent 60%),radial-gradient(ellipse 600px 500px at 110% 110%,rgba(56,189,248,0.06) 0%,transparent 60%)",
        glass:"rgba(8,8,20,0.87)", glassBdr:"rgba(255,255,255,0.07)", card:"rgba(255,255,255,0.03)", cardBdr:"rgba(255,255,255,0.08)",
        divider:"rgba(255,255,255,0.07)", text:"#e2e8f0", textSub:"#64748b", textDim:"#334155", textTiny:"#1e293b",
        inp:"rgba(255,255,255,0.05)", inpBdr:"rgba(255,255,255,0.1)", sel:"rgba(255,255,255,0.06)",
        statCard:"linear-gradient(145deg,rgba(255,255,255,0.05),rgba(255,255,255,0.02))", statBdr:"rgba(255,255,255,0.09)",
        habitBg:"rgba(255,255,255,0.04)", progressBg:"rgba(255,255,255,0.06)", filterActive:"rgba(139,92,246,0.15)",
        filterBdr:"rgba(255,255,255,0.08)", presetBg:"rgba(255,255,255,0.04)", weekCtxBg:"rgba(255,255,255,0.03)",
        tagDone:"rgba(52,211,153,0.1)", tagDoneBdr:"rgba(52,211,153,0.25)", tagBg:"rgba(255,255,255,0.04)", tagBdr:"rgba(255,255,255,0.06)",
        sideActiveBg:"rgba(139,92,246,0.14)", sideActiveTxt:"#c4b5fd", sideTxt:"#64748b",
        monthSlot:"rgba(255,255,255,0.04)", monthSlotBdr:"rgba(255,255,255,0.07)", monthEmpty:"rgba(255,255,255,0.02)", monthEmptyBdr:"rgba(255,255,255,0.04)",
        orb1:"rgba(139,92,246,0.06)", orb2:"rgba(56,189,248,0.04)", checkboxBdr:"rgba(255,255,255,0.18)", delColor:"#475569", themeIcon:"☀️",
    },
    light: {
        isDark:false,
        bg:"#f1f5f9", bgImg:"radial-gradient(ellipse 800px 600px at -10% -5%,rgba(139,92,246,0.06) 0%,transparent 60%),radial-gradient(ellipse 600px 500px at 110% 110%,rgba(56,189,248,0.04) 0%,transparent 60%)",
        glass:"rgba(255,255,255,0.9)", glassBdr:"rgba(0,0,0,0.08)", card:"rgba(255,255,255,0.8)", cardBdr:"rgba(0,0,0,0.07)",
        divider:"rgba(0,0,0,0.07)", text:"#0f172a", textSub:"#374151", textDim:"#4b5563", textTiny:"#9ca3af",
        inp:"rgba(0,0,0,0.04)", inpBdr:"rgba(0,0,0,0.1)", sel:"rgba(0,0,0,0.04)",
        statCard:"linear-gradient(145deg,rgba(255,255,255,0.95),rgba(255,255,255,0.75))", statBdr:"rgba(0,0,0,0.08)",
        habitBg:"rgba(0,0,0,0.02)", progressBg:"rgba(0,0,0,0.07)", filterActive:"rgba(139,92,246,0.1)",
        filterBdr:"rgba(0,0,0,0.08)", presetBg:"rgba(0,0,0,0.02)", weekCtxBg:"rgba(0,0,0,0.03)",
        tagDone:"rgba(52,211,153,0.12)", tagDoneBdr:"rgba(52,211,153,0.3)", tagBg:"rgba(0,0,0,0.03)", tagBdr:"rgba(0,0,0,0.07)",
        sideActiveBg:"rgba(139,92,246,0.1)", sideActiveTxt:"#7c3aed", sideTxt:"#64748b",
        monthSlot:"rgba(0,0,0,0.03)", monthSlotBdr:"rgba(0,0,0,0.07)", monthEmpty:"rgba(0,0,0,0.01)", monthEmptyBdr:"rgba(0,0,0,0.04)",
        orb1:"rgba(139,92,246,0.04)", orb2:"rgba(56,189,248,0.03)", checkboxBdr:"rgba(0,0,0,0.18)", delColor:"#94a3b8", themeIcon:"🌙",
    },
};

// ── CSS ───────────────────────────────────────────────────────────────────────

export const makeCSS = () => `
  * { box-sizing:border-box; }
  body { margin:0; }

  @keyframes fadeUp  { from{opacity:0;transform:translateY(12px)} to{opacity:1;transform:translateY(0)} }
  @keyframes fadeIn  { from{opacity:0} to{opacity:1} }
  @keyframes checkIn { 0%{transform:scale(0) rotate(-15deg);opacity:0} 60%{transform:scale(1.3) rotate(5deg)} 100%{transform:scale(1) rotate(0);opacity:1} }
  @keyframes flamePulse { 0%,100%{transform:rotate(-4deg) scale(1);filter:brightness(1)} 50%{transform:rotate(4deg) scale(1.2);filter:brightness(1.3)} }
  @keyframes orbFloat { 0%,100%{transform:translate(0,0) scale(1)} 33%{transform:translate(30px,-20px) scale(1.05)} 66%{transform:translate(-20px,15px) scale(0.97)} }
  @keyframes themeFlip { 0%{transform:rotate(0) scale(1)} 50%{transform:rotate(180deg) scale(0.8)} 100%{transform:rotate(360deg) scale(1)} }
  @keyframes slideUp { from{transform:translateY(20px);opacity:0} to{transform:translateY(0);opacity:1} }
  @keyframes toastIn { from{transform:translateX(-50%) translateY(16px);opacity:0} to{transform:translateX(-50%) translateY(0);opacity:1} }
  @keyframes pomoPulse  { 0%,100%{box-shadow:0 0 0 0 rgba(139,92,246,0.4)} 50%{box-shadow:0 0 0 8px rgba(139,92,246,0)} }
  @keyframes breakPulse { 0%,100%{box-shadow:0 0 0 0 rgba(52,211,153,0.4)}  50%{box-shadow:0 0 0 8px rgba(52,211,153,0)} }
  @keyframes doingPulse { 0%,100%{box-shadow:0 0 0 0 rgba(249,115,22,0.55)} 50%{box-shadow:0 0 0 7px rgba(249,115,22,0)} }
  .doing-ring{animation:doingPulse 1.8s ease-in-out infinite}

  ::-webkit-scrollbar{width:3px} ::-webkit-scrollbar-track{background:transparent} ::-webkit-scrollbar-thumb{background:rgba(139,92,246,0.22);border-radius:4px} ::-webkit-scrollbar-thumb:hover{background:rgba(139,92,246,0.5)}
  input,select{outline:none}
  input:focus{border-color:rgba(139,92,246,0.7)!important;box-shadow:0 0 0 3px rgba(139,92,246,0.12)!important}
  select:focus{border-color:rgba(139,92,246,0.7)!important}
  textarea{outline:none;font-family:inherit}
  textarea:focus{border-color:rgba(139,92,246,0.7)!important;box-shadow:0 0 0 3px rgba(139,92,246,0.12)!important}

  :root{--hi:rgba(139,92,246,0.08);--hs:rgba(139,92,246,0.10);--hc:rgba(139,92,246,0.28);--hh:rgba(139,92,246,0.07)}
  [data-theme="light"]{--hi:rgba(139,92,246,0.06);--hs:rgba(139,92,246,0.08);--hc:rgba(139,92,246,0.2);--hh:rgba(139,92,246,0.05)}

  .fu{animation:fadeUp 0.24s ease both}
  .fi{animation:fadeIn 0.3s ease both}
  .sc{transition:transform 0.22s ease,box-shadow 0.22s ease}
  .sc:hover{transform:translateY(-4px) scale(1.01);box-shadow:0 16px 48px rgba(0,0,0,0.4)!important}
  .gc{transition:border-color 0.2s}
  .gc:hover{border-color:var(--hc)!important}
  .ir{transition:background 0.15s;border-radius:10px}
  .ir:hover{background:var(--hi)!important}
  .hr{transition:transform 0.15s ease,border-color 0.15s,background 0.15s;cursor:pointer}
  .hr:hover{transform:translateX(5px);border-color:rgba(139,92,246,0.45)!important;background:var(--hh)!important}
  .bg{transition:all 0.18s ease}
  .bg:hover{transform:translateY(-2px);box-shadow:0 10px 32px rgba(139,92,246,0.55)!important;filter:brightness(1.1)}
  .bg:active{transform:scale(0.96)}
  .bt{transition:all 0.15s ease}
  .bt:hover{background:rgba(139,92,246,0.14)!important;color:#c4b5fd!important;border-color:rgba(139,92,246,0.4)!important}
  .sb{transition:background 0.15s,color 0.15s,padding-left 0.15s}
  .sb:hover{background:var(--hs)!important;color:#a78bfa!important;padding-left:22px!important}
  .pb{transition:width 0.9s cubic-bezier(0.4,0,0.2,1)}
  .ck{transition:transform 0.2s ease}
  .ck:hover{transform:scale(1.12)}
  .db{transition:all 0.15s;opacity:0.3}
  .db:hover{opacity:1!important;color:#f87171!important;transform:scale(1.1)}
  .pi{transition:all 0.15s}
  .pi:hover{background:rgba(139,92,246,0.1)!important;border-color:rgba(139,92,246,0.35)!important;transform:translateX(2px)}
  .fp{transition:all 0.15s}
  .fp:hover{border-color:rgba(139,92,246,0.5)!important;color:#c4b5fd!important}
  .fl{animation:flamePulse 2.2s ease-in-out infinite;display:inline-block}
  .orb{animation:orbFloat 12s ease-in-out infinite;pointer-events:none}
  .orb2{animation:orbFloat 16s ease-in-out infinite reverse;pointer-events:none}
  .tspin{animation:themeFlip 0.4s ease}

  .drag-over{outline:2px dashed rgba(139,92,246,0.5)!important;background:rgba(139,92,246,0.05)!important}

  @media (max-width:768px){
    #app-root{flex-direction:column!important}
    #sidebar{width:100%!important;height:auto!important;flex-direction:row!important;flex-shrink:0;overflow-x:auto;overflow-y:hidden!important;border-right:none!important;border-bottom:1px solid rgba(255,255,255,0.07);padding:0}
    #sidebar .side-header{display:none!important}
    #sidebar .side-section-label{display:none!important}
    #sidebar .day-list{display:none!important}
    #sidebar .side-progress{display:none!important}
    #sidebar .tab-list{display:flex!important;flex-direction:row!important;padding:6px 8px;gap:4px;overflow-x:auto}
    #sidebar .tab-list button{flex-shrink:0;flex-direction:column!important;padding:6px 10px!important;font-size:11px!important;gap:2px!important;align-items:center!important;border-radius:10px!important}
    #main-content{padding:8px!important}
    #main-header{padding:10px 14px!important}
    .card-mobile{padding:10px!important}
    .sc{padding:10px!important}
    .goal-item-text{font-size:12px!important}
    input,select,textarea{font-size:12px!important}
    [data-statgrid]{grid-template-columns:repeat(2,1fr)!important}
  }
`;

// ── Styles factory ────────────────────────────────────────────────────────────

export function mkS(t) {
    return {
        input:    { background:t.inp, border:`1px solid ${t.inpBdr}`, borderRadius:10, padding:"9px 14px", color:t.text, fontSize:13, width:"100%", boxSizing:"border-box" },
        sel:      { background:t.sel, border:`1px solid ${t.inpBdr}`, borderRadius:10, padding:"9px 12px", color:t.text, fontSize:12, cursor:"pointer" },
        addBtn:   { background:"linear-gradient(135deg,#8b5cf6,#7c3aed)", border:"none", borderRadius:10, padding:"9px 18px", color:"#fff", fontWeight:700, fontSize:13, cursor:"pointer", whiteSpace:"nowrap", boxShadow:"0 4px 16px rgba(139,92,246,0.35)" },
        card:     { background:t.card, border:`1px solid ${t.cardBdr}`, borderRadius:16, backdropFilter:"blur(20px)", WebkitBackdropFilter:"blur(20px)" },
        cardHead: { padding:"14px 20px", borderBottom:`1px solid ${t.divider}`, display:"flex", alignItems:"center", justifyContent:"space-between" },
        cardTitle:{ fontSize:13, fontWeight:600, color:t.textSub, margin:0, letterSpacing:"0.3px" },
        badge:    c => ({ fontSize:10, padding:"2px 8px", borderRadius:20, background:c+"18", color:c, fontWeight:600, border:"1px solid "+c+"30" }),
        goalItem: done => ({ display:"flex", flexDirection:"column", borderRadius:10, marginBottom:3, background:done?"rgba(52,211,153,0.05)":"transparent", transition:"background 0.2s,border 0.2s" }),
        delBtn:   { background:"none", border:"none", color:t.delColor, cursor:"pointer", fontSize:13, padding:"2px 5px" },
        sideBtn:  a => ({ display:"flex", alignItems:"center", gap:9, width:"100%", padding:"9px 16px", borderRadius:8, border:"none", cursor:"pointer", background:a?t.sideActiveBg:"transparent", color:a?t.sideActiveTxt:t.sideTxt, fontSize:13, textAlign:"left", fontWeight:a?600:400, marginBottom:1 }),
        iconBtn:  { width:34, height:34, borderRadius:10, border:`1px solid`, borderColor:"transparent", background:"transparent", fontSize:15, cursor:"pointer", display:"flex", alignItems:"center", justifyContent:"center", transition:"all 0.15s" },
    };
}
