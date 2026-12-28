// ── Themes ────────────────────────────────────────────────────────────────────
// Each theme also carries its accent as rgb triplets (acc*). They are exposed as CSS
// variables on #app-root (see themeVars) so inline styles can use rgba(var(--acc),a).

const VIOLET = {
    acc:"139,92,246", accHi:"196,181,253", accMid:"167,139,250", accDeep:"124,58,237",
    grad:"linear-gradient(92deg,#c4b5fd,#a78bfa 50%,#818cf8)", btn:"linear-gradient(135deg,#8b5cf6,#7c3aed)", btnInk:"#ffffff",
};

export const THEME = {
    bordeaux: {
        skin:"bordeaux", isDark:true,
        bg:"#1a0610", bgImg:"radial-gradient(ellipse 900px 700px at -10% -10%,rgba(125,26,60,0.55) 0%,transparent 60%),radial-gradient(ellipse 700px 600px at 110% 20%,rgba(184,64,106,0.22) 0%,transparent 60%),radial-gradient(ellipse 800px 500px at 50% 120%,rgba(240,184,198,0.10) 0%,transparent 60%)",
        glass:"rgba(34,8,20,0.66)", glassBdr:"rgba(255,200,215,0.12)", card:"rgba(255,214,226,0.06)", cardBdr:"rgba(255,200,215,0.14)",
        divider:"rgba(255,200,215,0.10)", text:"#f8e9ee", textSub:"#d3b0bd", textDim:"#a8808f", textTiny:"#86606f",
        inp:"rgba(255,214,226,0.07)", inpBdr:"rgba(255,200,215,0.16)", sel:"rgba(255,214,226,0.08)",
        statCard:"linear-gradient(145deg,rgba(255,214,226,0.09),rgba(255,214,226,0.03))", statBdr:"rgba(255,200,215,0.14)",
        habitBg:"rgba(255,214,226,0.05)", progressBg:"rgba(255,214,226,0.09)", filterActive:"rgba(232,160,180,0.16)",
        filterBdr:"rgba(255,200,215,0.12)", presetBg:"rgba(255,214,226,0.05)", weekCtxBg:"rgba(255,214,226,0.04)",
        tagDone:"rgba(52,211,153,0.1)", tagDoneBdr:"rgba(52,211,153,0.25)", tagBg:"rgba(255,214,226,0.05)", tagBdr:"rgba(255,200,215,0.08)",
        sideActiveBg:"rgba(232,160,180,0.16)", sideActiveTxt:"#f7dcd3", sideTxt:"#d3b0bd",
        monthSlot:"rgba(255,214,226,0.05)", monthSlotBdr:"rgba(255,200,215,0.10)", monthEmpty:"rgba(255,214,226,0.02)", monthEmptyBdr:"rgba(255,200,215,0.05)",
        orb1:"rgba(125,26,60,0.55)", orb2:"rgba(184,64,106,0.30)", orb3:"rgba(240,184,198,0.12)", checkboxBdr:"rgba(255,214,226,0.30)", delColor:"#a8808f",
        hi:"rgba(255,255,255,0.10)", shadow:"rgba(0,0,0,0.55)", pane:"rgba(52,14,30,0.94)", flake:"rgba(255,236,240,0.75)",
        acc:"232,160,180", accHi:"247,220,211", accMid:"240,184,198", accDeep:"181,87,124",
        grad:"linear-gradient(92deg,#f7dcd3,#e8a0b4 50%,#c97a9a)", btn:"linear-gradient(100deg,#f7dcd3,#e8a0b4 55%,#c97a9a)", btnInk:"#2a0716",
        water:["#f7dcd3","#c97a9a"],
    },
    rose: {
        skin:"rose", isDark:false,
        bg:"#fbeef2", bgImg:"radial-gradient(ellipse 900px 700px at -10% -10%,rgba(232,160,180,0.45) 0%,transparent 60%),radial-gradient(ellipse 700px 600px at 110% 20%,rgba(247,220,211,0.7) 0%,transparent 60%),radial-gradient(ellipse 800px 500px at 50% 120%,rgba(181,87,124,0.16) 0%,transparent 60%)",
        glass:"rgba(255,247,250,0.72)", glassBdr:"rgba(120,40,70,0.10)", card:"rgba(255,255,255,0.6)", cardBdr:"rgba(120,40,70,0.10)",
        divider:"rgba(120,40,70,0.08)", text:"#2c1320", textSub:"#5e3a4a", textDim:"#7a5464", textTiny:"#9a7a88",
        inp:"rgba(255,255,255,0.72)", inpBdr:"rgba(120,40,70,0.14)", sel:"rgba(255,255,255,0.72)",
        statCard:"linear-gradient(145deg,rgba(255,255,255,0.9),rgba(255,255,255,0.6))", statBdr:"rgba(120,40,70,0.10)",
        habitBg:"rgba(255,255,255,0.5)", progressBg:"rgba(120,40,70,0.08)", filterActive:"rgba(156,58,99,0.10)",
        filterBdr:"rgba(120,40,70,0.10)", presetBg:"rgba(255,255,255,0.5)", weekCtxBg:"rgba(255,255,255,0.4)",
        tagDone:"rgba(52,211,153,0.12)", tagDoneBdr:"rgba(52,211,153,0.3)", tagBg:"rgba(255,255,255,0.5)", tagBdr:"rgba(120,40,70,0.08)",
        sideActiveBg:"rgba(156,58,99,0.10)", sideActiveTxt:"#8c2855", sideTxt:"#5e3a4a",
        monthSlot:"rgba(255,255,255,0.5)", monthSlotBdr:"rgba(120,40,70,0.08)", monthEmpty:"rgba(255,255,255,0.25)", monthEmptyBdr:"rgba(120,40,70,0.05)",
        orb1:"rgba(232,160,180,0.45)", orb2:"rgba(247,220,211,0.6)", orb3:"rgba(181,87,124,0.14)", checkboxBdr:"rgba(120,40,70,0.25)", delColor:"#9a7a88",
        hi:"rgba(255,255,255,0.95)", shadow:"rgba(130,40,75,0.20)", pane:"rgba(255,248,250,0.96)", flake:"rgba(181,87,124,0.30)",
        acc:"156,58,99", accHi:"140,40,85", accMid:"181,87,124", accDeep:"110,31,66",
        grad:"linear-gradient(92deg,#c2577f,#9c3a63 50%,#6e1f42)", btn:"linear-gradient(100deg,#f7dcd3,#e8a0b4 55%,#d58aa8)", btnInk:"#2c1320",
        water:["#f4c6d3","#b5577c"],
    },
    dark: {
        skin:"dark", isDark:true, ...VIOLET,
        bg:"#08080f", bgImg:"radial-gradient(ellipse 800px 600px at -10% -5%,rgba(139,92,246,0.1) 0%,transparent 60%),radial-gradient(ellipse 600px 500px at 110% 110%,rgba(56,189,248,0.06) 0%,transparent 60%)",
        glass:"rgba(8,8,20,0.87)", glassBdr:"rgba(255,255,255,0.07)", card:"rgba(255,255,255,0.03)", cardBdr:"rgba(255,255,255,0.08)",
        divider:"rgba(255,255,255,0.07)", text:"#e2e8f0", textSub:"#a8b3c7", textDim:"#8490a6", textTiny:"#6b778e",
        inp:"rgba(255,255,255,0.05)", inpBdr:"rgba(255,255,255,0.1)", sel:"rgba(255,255,255,0.06)",
        statCard:"linear-gradient(145deg,rgba(255,255,255,0.05),rgba(255,255,255,0.02))", statBdr:"rgba(255,255,255,0.09)",
        habitBg:"rgba(255,255,255,0.04)", progressBg:"rgba(255,255,255,0.06)", filterActive:"rgba(139,92,246,0.15)",
        filterBdr:"rgba(255,255,255,0.08)", presetBg:"rgba(255,255,255,0.04)", weekCtxBg:"rgba(255,255,255,0.03)",
        tagDone:"rgba(52,211,153,0.1)", tagDoneBdr:"rgba(52,211,153,0.25)", tagBg:"rgba(255,255,255,0.04)", tagBdr:"rgba(255,255,255,0.06)",
        sideActiveBg:"rgba(139,92,246,0.14)", sideActiveTxt:"#c4b5fd", sideTxt:"#a8b3c7",
        monthSlot:"rgba(255,255,255,0.04)", monthSlotBdr:"rgba(255,255,255,0.07)", monthEmpty:"rgba(255,255,255,0.02)", monthEmptyBdr:"rgba(255,255,255,0.04)",
        orb1:"rgba(139,92,246,0.06)", orb2:"rgba(56,189,248,0.04)", orb3:"transparent", checkboxBdr:"rgba(255,255,255,0.18)", delColor:"#475569",
        hi:"rgba(255,255,255,0.06)", shadow:"rgba(0,0,0,0.5)", pane:"rgba(16,16,30,0.96)", flake:"rgba(226,232,240,0.7)",
        water:["#c4b5fd","#7c3aed"],
    },
    light: {
        skin:"light", isDark:false, ...VIOLET, accHi:"109,40,217", accMid:"124,58,237",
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
        orb1:"rgba(139,92,246,0.04)", orb2:"rgba(56,189,248,0.03)", orb3:"transparent", checkboxBdr:"rgba(0,0,0,0.18)", delColor:"#94a3b8",
        hi:"rgba(255,255,255,0.9)", shadow:"rgba(30,30,60,0.12)", pane:"rgba(255,255,255,0.97)", flake:"rgba(139,92,246,0.25)",
        grad:"linear-gradient(92deg,#7c3aed,#6d28d9 50%,#4338ca)",
        water:["#ddd6fe","#7c3aed"],
    },
};

// Theme picker entries: id, label, swatch
export const SKINS = [
    ["bordeaux", "Bordeaux", "linear-gradient(135deg,#1a0610 40%,#e8a0b4)"],
    ["rose",     "Rosé",     "linear-gradient(135deg,#fbeef2 35%,#e8a0b4 75%,#9c3a63)"],
    ["dark",     "Violet",   "linear-gradient(135deg,#08080f 40%,#8b5cf6)"],
    ["light",    "Clair",    "linear-gradient(135deg,#f1f5f9 40%,#a78bfa)"],
];

// rgb triplet "r,g,b" → "#rrggbb" (for places that append an alpha suffix or use SVG attributes)
export const tripletHex = trip => "#" + trip.split(",").map(n => (+n).toString(16).padStart(2,"0")).join("");
export const accHex = (t, key="acc") => tripletHex(t[key]);

export const getTheme = id => THEME[id] || THEME.bordeaux;

export const FONT_BODY = "'DM Sans Variable','DM Sans',system-ui,-apple-system,'Segoe UI',sans-serif";
export const FONT_HEAD = "'Sora Variable','Sora',system-ui,sans-serif";
export const FONT_EM   = "'Fraunces Variable','Fraunces',Georgia,serif";

// CSS variables put on the app root
export const themeVars = t => ({
    "--acc":t.acc, "--acc-hi":t.accHi, "--acc-mid":t.accMid, "--acc-deep":t.accDeep,
    "--grad":t.grad, "--btn":t.btn, "--btn-ink":t.btnInk, "--hi-line":t.hi, "--shadow":t.shadow,
    "--card":t.card, "--card-bdr":t.cardBdr, "--text":t.text, "--text-sub":t.textSub, "--flake":t.flake,
    "--hi":`rgba(${t.acc},0.08)`, "--hs":`rgba(${t.acc},0.10)`, "--hc":`rgba(${t.acc},0.30)`, "--hh":`rgba(${t.acc},0.07)`,
});

// ── CSS ───────────────────────────────────────────────────────────────────────

export const makeCSS = () => `
  * { box-sizing:border-box; }
  body { margin:0; }
  h1,h2,h3 { font-family:${FONT_HEAD}; }

  @keyframes fadeUp  { from{opacity:0;transform:translateY(12px)} to{opacity:1;transform:translateY(0)} }
  @keyframes fadeIn  { from{opacity:0} to{opacity:1} }
  @keyframes checkIn { 0%{transform:scale(0) rotate(-15deg);opacity:0} 60%{transform:scale(1.3) rotate(5deg)} 100%{transform:scale(1) rotate(0);opacity:1} }
  @keyframes flamePulse { 0%,100%{transform:rotate(-4deg) scale(1);filter:brightness(1)} 50%{transform:rotate(4deg) scale(1.2);filter:brightness(1.3)} }
  @keyframes orbFloat { 0%,100%{transform:translate(0,0) scale(1)} 33%{transform:translate(40px,-30px) scale(1.08)} 66%{transform:translate(-30px,20px) scale(0.96)} }
  @keyframes micPulse { 0%{box-shadow:0 0 0 0 rgba(239,68,68,0.55)} 100%{box-shadow:0 0 0 12px rgba(239,68,68,0)} }
  .mic-on { animation: micPulse 1.2s ease-out infinite; }
  /* week notebook: page turn, opening and closing */
  @keyframes wbFlipNext { from{transform:rotateY(0)} to{transform:rotateY(-180deg)} }
  @keyframes wbFlipPrev { from{transform:rotateY(0)} to{transform:rotateY(180deg)} }
  @keyframes wbShade { 0%{background:linear-gradient(90deg,rgba(60,20,35,0),rgba(60,20,35,0))} 50%{background:linear-gradient(90deg,rgba(60,20,35,0.28),rgba(60,20,35,0.05))} 100%{background:linear-gradient(90deg,rgba(60,20,35,0.35),rgba(60,20,35,0.1))} }
  @keyframes wbCoverOpen { from{transform:rotateY(0)} to{transform:rotateY(-180deg)} }
  @keyframes wbCoverClose { from{transform:rotateY(-180deg)} to{transform:rotateY(0)} }
  @keyframes wbSlideOpen { from{transform:translateX(-25%)} to{transform:none} }
  @keyframes wbSlideClose { from{transform:none} to{transform:translateX(-25%)} }
  @keyframes wbRevealL { 0%,97%{opacity:0} 100%{opacity:1} }
  @keyframes wbHideL { 0%{opacity:1} 2%,100%{opacity:0} }
  @keyframes wbLateIn { 0%,55%{opacity:0} 100%{opacity:1} }
  @keyframes wbLateOut { 0%{opacity:1} 45%,100%{opacity:0} }
  @keyframes wbCoverIn { from{opacity:0;transform:translateX(-25%) translateY(14px) scale(0.97)} to{opacity:1;transform:translateX(-25%)} }
  .wb-flip-next { animation: wbFlipNext .72s cubic-bezier(.45,.05,.3,1) forwards; }
  .wb-flip-prev { animation: wbFlipPrev .72s cubic-bezier(.45,.05,.3,1) forwards; }
  .wb-flip-next .wb-shade, .wb-flip-prev .wb-shade { animation: wbShade .72s ease-in forwards; }
  .wb-cover-open { animation: wbCoverOpen .95s cubic-bezier(.5,.05,.25,1) forwards; }
  .wb-cover-close { animation: wbCoverClose .95s cubic-bezier(.5,.05,.25,1) forwards; }
  .wb-spread-cover { transform:translateX(-25%); animation: wbCoverIn .45s ease-out both; }
  .wb-spread-opening { animation: wbSlideOpen .95s cubic-bezier(.5,.05,.25,1) both; }
  .wb-spread-closing { animation: wbSlideClose .95s cubic-bezier(.5,.05,.25,1) forwards; }
  .wb-left-cover { opacity:0; }
  .wb-left-opening { animation: wbRevealL .95s linear both; }
  .wb-left-closing { animation: wbHideL .95s linear forwards; }
  .wb-frame-cover, .wb-late-cover { opacity:0; }
  .wb-frame-opening, .wb-late-opening { animation: wbLateIn .95s ease-out both; }
  .wb-frame-closing, .wb-late-closing { animation: wbLateOut .95s ease-in forwards; }
  .wb-scroll { scrollbar-width:thin; scrollbar-color:rgba(80,30,50,0.18) transparent; }
  @media (prefers-reduced-motion: reduce) { .wb-flip-next,.wb-flip-prev,.wb-cover-open,.wb-cover-close,[class*="wb-spread-"],[class*="wb-left-"],[class*="wb-frame-"],[class*="wb-late-"] { animation:none; } }
  @keyframes remOut { to { transform: translate(115%, -10px) rotate(16deg); opacity:0; } }
  @keyframes remIn  { from { transform: scale(.94) rotate(-2deg); opacity:.4; } to { transform:none; opacity:1; } }
  .rem-out { animation: remOut .38s cubic-bezier(.5,0,.75,0) forwards; }
  .rem-in  { animation: remIn .42s cubic-bezier(.2,.8,.2,1) both; }
  .rem-in:hover { transform: translateY(-2px) rotate(-.6deg); transition: transform .25s; }
  @media (prefers-reduced-motion: reduce) { .rem-out, .rem-in { animation:none; } }
  @keyframes noteIn { from { opacity:0; transform:translateY(-14px) scale(1.04); } to { opacity:1; transform:none; } }
  @keyframes noteOff { 30% { transform:rotate(-5deg) translateY(-8px); opacity:1; } to { transform:translate(-60px,55vh) rotate(-24deg) scale(.5); opacity:0; } }
  @keyframes noteOpen { from { opacity:0; transform:rotate(-4deg) scale(.7,.4); } to { opacity:1; transform:none; } }
  @keyframes jarShake { 0%,100% { transform:none; } 25% { transform:rotate(-7deg); } 75% { transform:rotate(7deg); } }
  .note-in { animation: noteIn .35s cubic-bezier(.2,.8,.2,1) backwards; transition: transform .2s; }
  .note-in:hover { transform: translateY(-4px); }
  .note-off { animation: noteOff .5s cubic-bezier(.5,0,.8,.6) forwards; pointer-events:none; z-index:6; }
  .note-open { animation: noteOpen .4s cubic-bezier(.2,1.1,.4,1) both; }
  .note-check:hover { background:rgba(74,24,48,0.2)!important; }
  .jar:not(:disabled):hover svg { animation: jarShake .4s ease 2; }
  @keyframes filmIn { from { opacity:0; } to { opacity:1; } }
  @keyframes filmPan { from { transform:scale(1.02); } to { transform:scale(1.14) translate(-1.5%,1.5%); } }
  @keyframes filmUp { from { opacity:0; transform:translateY(26px); } to { opacity:1; transform:none; } }
  @keyframes filmBar { from { transform:scaleX(0); } to { transform:scaleX(1); } }
  .film-scene { animation: filmIn .7s ease both; }
  .film-pan { animation: filmPan 9s ease-out both; }
  .film-up { animation: filmUp .8s cubic-bezier(.2,.8,.2,1) .15s both; }
  .film-bar { animation: filmBar 5.5s linear both; }
  @keyframes plantPop { 0% { transform:scale(.86,.8); } 55% { transform:scale(1.05,1.1) rotate(2deg); } 100% { transform:none; } }
  .plant-pop { animation: plantPop .6s cubic-bezier(.2,.9,.3,1.1) both; }
  .plant svg { transition:transform .35s; transform-origin:50% 100%; }
  .plant:hover svg { transform:rotate(2deg) scale(1.03); }
  .plant-more { opacity:.55; transition:opacity .2s; }
  li:hover > .plant-more, .plant-more:focus-visible { opacity:1; }
  .poster { transition:transform .25s, box-shadow .25s; }
  .poster:hover { transform:translateY(-6px) rotate(-.6deg); }
  .poster-tools { opacity:0; transition:opacity .2s; }
  li:hover > .poster-tools, .poster-tools:focus-within { opacity:1; }
  .mv-day:hover { background:#fcefea!important; }
  @keyframes stubTear { 0% { transform:none; } 40% { transform:rotate(9deg) translate(6px,4px); } 100% { transform:none; } }
  .stub-tear { animation: stubTear .55s cubic-bezier(.3,.8,.3,1); transform-origin:0 0; }
  .px { transition:transform .15s; } .px:hover { transform:scale(1.35); z-index:2; }
  .vb-card { transition: transform .25s; }
  .vb-card:hover { transform: translateY(-5px); }
  @keyframes nowPulse { 0%,100% { box-shadow:0 0 0 0 rgba(214,69,95,0.45); } 50% { box-shadow:0 0 0 5px rgba(214,69,95,0); } }
  .db-now { animation: nowPulse 2.4s ease-in-out infinite; }
  @media (prefers-reduced-motion: reduce) { .db-now { animation:none; } }
  @media (prefers-reduced-motion: reduce) { .mic-on { animation: none; } }
  @keyframes themeFlip { 0%{transform:rotate(0) scale(1)} 50%{transform:rotate(180deg) scale(0.8)} 100%{transform:rotate(360deg) scale(1)} }
  @keyframes slideUp { from{transform:translateY(20px);opacity:0} to{transform:translateY(0);opacity:1} }
  @keyframes toastIn { from{transform:translateX(-50%) translateY(16px) scale(.97);opacity:0} to{transform:translateX(-50%) translateY(0) scale(1);opacity:1} }
  @keyframes pomoPulse  { 0%,100%{box-shadow:0 0 0 0 rgba(var(--acc),0.4)} 50%{box-shadow:0 0 0 8px rgba(var(--acc),0)} }
  @keyframes breakPulse { 0%,100%{box-shadow:0 0 0 0 rgba(52,211,153,0.4)}  50%{box-shadow:0 0 0 8px rgba(52,211,153,0)} }
  @keyframes doingPulse { 0%,100%{box-shadow:0 0 0 0 rgba(249,115,22,0.55)} 50%{box-shadow:0 0 0 7px rgba(249,115,22,0)} }
  @keyframes up    { from{opacity:0;transform:translateY(18px) scale(.99)} }
  @keyframes pop   { 40%{transform:scale(1.25)} }
  @keyframes wave  { to{transform:translateX(50px)} }
  @keyframes bubble{ from{transform:translateY(0);opacity:0} 25%{opacity:.85} to{transform:translateY(-70px);opacity:0} }
  @keyframes twinkle{ from{opacity:.55;transform:scale(.88)} }
  @keyframes fall  { to{transform:translate3d(28px,106vh,0)} }
  @keyframes starIn{ from{transform:rotate(-120deg) scale(.2);opacity:0} }
  @keyframes celeIn{ from{opacity:0;transform:scale(.9) translateY(14px)} }
  .doing-ring{animation:doingPulse 1.8s ease-in-out infinite}

  ::-webkit-scrollbar{width:4px;height:4px} ::-webkit-scrollbar-track{background:transparent} ::-webkit-scrollbar-thumb{background:rgba(var(--acc),0.25);border-radius:4px} ::-webkit-scrollbar-thumb:hover{background:rgba(var(--acc),0.5)}
  input,select{outline:none;font-family:inherit}
  button{font-family:inherit}
  input:focus{border-color:rgba(var(--acc),0.7)!important;box-shadow:0 0 0 3px rgba(var(--acc),0.16)!important}
  select:focus{border-color:rgba(var(--acc),0.7)!important}
  textarea{outline:none;font-family:inherit}
  textarea:focus{border-color:rgba(var(--acc),0.7)!important;box-shadow:0 0 0 3px rgba(var(--acc),0.16)!important}
  :focus-visible{outline:2px solid rgb(var(--acc-mid));outline-offset:2px}
  select option{background:#2a0b17;color:#f8e9ee}
  [data-theme="light"] select option{background:#fff;color:#2c1320}

  .fu{animation:fadeUp 0.24s ease both}
  .fi{animation:fadeIn 0.3s ease both}
  .up{animation:up .6s cubic-bezier(.2,.8,.2,1) both}
  .pop{animation:pop .4s ease}
  .sc{transition:transform 0.22s ease,box-shadow 0.22s ease}
  .sc:hover{transform:translateY(-4px) scale(1.01);box-shadow:0 16px 48px var(--shadow)!important}
  .gc{transition:border-color 0.2s;position:relative}
  .gc:hover{border-color:var(--hc)!important}
  /* liquid glass: a soft light sweeps across a card on hover */
  .glass{position:relative;overflow:hidden}
  .glass::after{content:"";position:absolute;inset:0;background:linear-gradient(105deg,transparent 38%,rgba(255,255,255,.11) 50%,transparent 62%);transform:translateX(-120%);transition:transform 1s cubic-bezier(.2,.8,.2,1);pointer-events:none;border-radius:inherit}
  .glass:hover::after{transform:translateX(120%)}
  .em{font-family:${FONT_EM};font-style:italic;font-weight:400;background:var(--grad);-webkit-background-clip:text;background-clip:text;color:transparent;padding-right:.08em}
  .pill{transition:transform .15s,filter .2s,background .3s}
  .pill:hover{filter:brightness(1.06)} .pill:active{transform:scale(.95)}
  .ir{transition:background 0.15s;border-radius:10px}
  .ir:hover{background:var(--hi)!important}
  .hr{transition:transform 0.15s ease,border-color 0.15s,background 0.15s;cursor:pointer}
  .hr:hover{transform:translateX(5px);border-color:rgba(var(--acc),0.45)!important;background:var(--hh)!important}
  .bg{transition:all 0.18s ease}
  .bg:hover{transform:translateY(-2px);box-shadow:0 10px 32px rgba(var(--acc),0.45)!important;filter:brightness(1.06)}
  .bg:active{transform:scale(0.96)}
  .bt{transition:all 0.15s ease}
  .bt:hover{background:rgba(var(--acc),0.14)!important;color:rgb(var(--acc-hi))!important;border-color:rgba(var(--acc),0.4)!important}
  .sb{transition:background 0.15s,color 0.15s,padding-left 0.15s}
  .sb:hover{background:var(--hs)!important;color:rgb(var(--acc-mid))!important;padding-left:22px!important}
  .pb{transition:width 0.9s cubic-bezier(0.4,0,0.2,1)}
  .ck{transition:transform 0.2s ease}
  .ck:hover{transform:scale(1.12)}
  .db{transition:all 0.15s;opacity:0.3}
  .db:hover{opacity:1!important;color:#f87171!important;transform:scale(1.1)}
  .pi{transition:all 0.15s}
  .pi:hover{background:rgba(var(--acc),0.1)!important;border-color:rgba(var(--acc),0.35)!important;transform:translateX(2px)}
  .fp{transition:all 0.15s}
  .fp:hover{border-color:rgba(var(--acc),0.5)!important;color:rgb(var(--acc-hi))!important}
  .fl{animation:flamePulse 2.2s ease-in-out infinite;display:inline-block}
  .orb{animation:orbFloat 18s ease-in-out infinite;pointer-events:none}
  .orb2{animation:orbFloat 24s ease-in-out infinite reverse;pointer-events:none}
  .tspin{animation:themeFlip 0.4s ease}
  .wave{animation:wave 3.4s linear infinite}
  .wave2{animation:wave 5s linear infinite reverse}
  .bubble{animation:bubble 3.2s ease-in infinite}
  .twinkle{animation:twinkle 2.6s ease-in-out infinite alternate}
  .star-in{animation:starIn .7s cubic-bezier(.2,.9,.3,1.2) both}
  .flakes{position:fixed;inset:0;pointer-events:none;z-index:0;overflow:hidden}
  .flakes i{position:absolute;top:-10px;border-radius:50%;background:var(--flake);animation:fall linear infinite}

  .drag-over{outline:2px dashed rgba(var(--acc),0.5)!important;background:rgba(var(--acc),0.05)!important}
  ::view-transition-old(root),::view-transition-new(root){animation-duration:.45s}

  @media (prefers-reduced-motion:reduce){
    *,*::before,*::after{animation:none!important;transition:none!important}
    .flakes{display:none}
  }

  @media (max-width:768px){
    #app-root{flex-direction:column!important}
    #sidebar{width:100%!important;height:auto!important;flex-direction:row!important;flex-shrink:0;overflow-x:auto;overflow-y:hidden!important;border-right:none!important;border-bottom:1px solid rgba(255,255,255,0.07);padding:0}
    #sidebar .side-header{display:none!important}
    #sidebar .side-section-label{display:none!important}
    #sidebar .day-list{display:none!important}
    #sidebar .side-progress{display:none!important}
    #sidebar .tab-list{display:flex!important;flex-direction:row!important;padding:6px 8px;gap:4px;overflow-x:auto}
    #sidebar .tab-list button{flex-shrink:0;flex-direction:column!important;padding:6px 10px!important;font-size:11px!important;gap:2px!important;align-items:center!important;border-radius:10px!important}
    #main-content{padding:10px!important}
    #main-header{padding:10px 14px!important;flex-wrap:wrap}
    .card-mobile{padding:10px!important}
    .sc{padding:10px!important}
    .goal-item-text{font-size:12px!important}
    input,select,textarea{font-size:14px!important}
    [data-statgrid]{grid-template-columns:repeat(2,1fr)!important}
  }
`;

// ── Styles factory ────────────────────────────────────────────────────────────

export function mkS(t) {
    return {
        input:    { background:t.inp, border:`1px solid ${t.inpBdr}`, borderRadius:12, padding:"9px 14px", color:t.text, fontSize:13, width:"100%", boxSizing:"border-box" },
        sel:      { background:t.sel, border:`1px solid ${t.inpBdr}`, borderRadius:12, padding:"9px 12px", color:t.text, fontSize:12, cursor:"pointer" },
        addBtn:   { background:t.btn, border:"none", borderRadius:999, padding:"9px 20px", color:t.btnInk, fontWeight:700, fontSize:13, cursor:"pointer", whiteSpace:"nowrap", boxShadow:`0 8px 22px -10px ${t.shadow}` },
        card:     { background:t.card, border:`1px solid ${t.cardBdr}`, borderRadius:22, backdropFilter:"blur(22px) saturate(140%)", WebkitBackdropFilter:"blur(22px) saturate(140%)", boxShadow:`inset 0 1px 0 ${t.hi}, 0 22px 56px -28px ${t.shadow}` },
        cardHead: { padding:"14px 20px", borderBottom:`1px solid ${t.divider}`, display:"flex", alignItems:"center", justifyContent:"space-between" },
        cardTitle:{ fontSize:14, fontWeight:600, color:t.text, margin:0, letterSpacing:"-0.2px", fontFamily:FONT_HEAD },
        badge:    c => ({ fontSize:10, padding:"2px 8px", borderRadius:20, background:c+"18", color:c, fontWeight:600, border:"1px solid "+c+"30" }),
        goalItem: done => ({ display:"flex", flexDirection:"column", borderRadius:12, marginBottom:3, background:done?"rgba(52,211,153,0.05)":"transparent", transition:"background 0.2s,border 0.2s" }),
        delBtn:   { background:"none", border:"none", color:t.delColor, cursor:"pointer", fontSize:13, padding:"2px 5px" },
        sideBtn:  a => ({ display:"flex", alignItems:"center", gap:9, width:"100%", padding:"9px 16px", borderRadius:12, border:"none", cursor:"pointer", background:a?t.sideActiveBg:"transparent", color:a?t.sideActiveTxt:t.sideTxt, fontSize:13, textAlign:"left", fontWeight:a?600:400, marginBottom:1 }),
        iconBtn:  { width:34, height:34, borderRadius:10, borderWidth:1, borderStyle:"solid", borderColor:"transparent", background:"transparent", fontSize:15, cursor:"pointer", display:"flex", alignItems:"center", justifyContent:"center", transition:"all 0.15s" },
    };
}
