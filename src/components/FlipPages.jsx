// ── An open book whose pages turn (see useFlip in lib/hooks.js) ───────────────
// render(index, side, still): the page at that index. `still` = drawn for the animation only.

export function FlipPages({ spread, flip, render, height }) {
    const next = flip?.dir === "next";
    // while a page turns, the half it leaves shows the new spread and the other half still shows the old one
    const left = flip && next ? flip.from : spread, right = (flip && !next ? flip.from : spread) + 1;
    const face = extra => ({ position:"absolute", inset:0, backfaceVisibility:"hidden", overflow:"hidden", ...extra });
    return (
        <div style={{ padding:"10px 12px 14px", borderRadius:14, background:"linear-gradient(120deg,#7d1a3c,#4a0f26)", boxShadow:"0 34px 60px -30px rgba(0,0,0,0.8)" }}>
            <div style={{ position:"relative", height, display:"grid", gridTemplateColumns:"1fr 1fr", perspective:6000, overflow:"clip", overflowClipMargin:"8px", borderRadius:6 }}>
                <div style={{ position:"relative", overflow:"hidden", borderRadius:"6px 0 0 6px" }}>{render(left, "left", !!flip)}</div>
                <div style={{ position:"relative", overflow:"hidden", borderRadius:"0 6px 6px 0" }}>{render(right, "right", !!flip)}</div>
                {flip && (
                    <div aria-hidden="true" className={next ? "wb-flip-next" : "wb-flip-prev"} style={{ position:"absolute", top:0, bottom:0, width:"50%", [next ? "right" : "left"]:0, transformStyle:"preserve-3d", transformOrigin: next ? "left center" : "right center", zIndex:3 }}>
                        <div style={face()}>{render(next ? flip.from + 1 : flip.from, next ? "right" : "left", true)}</div>
                        <div style={face({ transform:"rotateY(180deg)" })}>{render(next ? flip.to : flip.to + 1, next ? "left" : "right", true)}</div>
                    </div>
                )}
            </div>
        </div>
    );
}

export function PageArrow({ dir, on, label, onClick, t }) {
    return <button type="button" onClick={onClick} disabled={!on} aria-label={label} style={{ width:44, height:44, borderRadius:"50%", border:`1px solid ${t.inpBdr}`, background:t.card, color:t.text, fontSize:20, cursor: on ? "pointer" : "default", opacity: on ? 1 : 0.35, flexShrink:0 }}>{dir === "next" ? "›" : "‹"}</button>;
}
