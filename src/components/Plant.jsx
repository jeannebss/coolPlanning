import { flowerOf } from "../lib/garden.js";

// ── One plant, drawn from its habit and its growth level (0 … 5) ──────────────

const GREEN = "#6f9a6a", DARK = "#4f7a55", GOLD = "#f1cf7c";

function Head({ kind, color, x, y, k = 1 }) {
    const at = `translate(${x} ${y}) scale(${k})`, deep = `color-mix(in srgb, ${color} 70%, #6e1f42)`;
    if (kind === 1) return <g transform={at}><path d="M-13 -10 C-15 10 -8 15 0 15 C8 15 15 10 13 -10 L6 -2 L0 -15 L-6 -2 Z" fill={color} /><path d="M0 -15 C-6 -4 -6 8 0 15 C6 8 6 -4 0 -15 Z" fill={deep} opacity="0.45" /></g>;
    if (kind === 2) return <g transform={at}>{[0, 1, 2, 3, 4].map(i => <g key={i}><circle cx={-4.5 + i * 0.4} cy={14 - i * 8} r={6 - i * 0.7} fill={color} /><circle cx={4.5 - i * 0.4} cy={11 - i * 8} r={6 - i * 0.7} fill={i % 2 ? color : deep} opacity="0.9" /></g>)}</g>;
    if (kind === 3) return <g transform={at}>{[0, 72, 144, 216, 288].map(a => <circle key={a} cx="0" cy="-8" r="8.5" transform={`rotate(${a})`} fill={color} />)}<circle r="8" fill={deep} opacity="0.75" /><path d="M-4 1 A4 4 0 1 1 3 3 A6 6 0 0 1 -5 4" fill="none" stroke={color} strokeWidth="1.8" strokeLinecap="round" /></g>;
    if (kind === 4) return <g transform={at}>{[-26, 0, 26].map(a => <path key={a} d="M0 12 C-9 4 -8 -10 0 -18 C8 -10 9 4 0 12 Z" transform={`rotate(${a} 0 12)`} fill={a ? color : deep} opacity={a ? 1 : 0.85} />)}<path d="M0 10 V-2" stroke={GOLD} strokeWidth="2" strokeLinecap="round" /></g>;
    return <g transform={at}>{[0, 45, 90, 135, 180, 225, 270, 315].map(a => <ellipse key={a} cx="0" cy="-11" rx="4.8" ry="9" transform={`rotate(${a})`} fill={color} />)}<circle r="6" fill={GOLD} /></g>;
}

const Leaf = ({ x, y, side, k = 1 }) => <path d="M0 0 C8 -12 22 -12 28 -6 C20 4 8 5 0 0 Z" transform={`translate(${x} ${y}) scale(${side * k} ${k})`} fill={side > 0 ? GREEN : DARK} />;

// The flower alone, for the picker
export const Flower = ({ kind, color, size = 34 }) => <svg viewBox="-24 -26 48 48" width={size} height={size} aria-hidden="true" style={{ display:"block" }}><Head kind={kind} color={color} x={0} y={0} /></svg>;

export function Plant({ habit, level, size = 112 }) {
    const { kind, color, lean } = flowerOf(habit);
    const h = [0, 16, 38, 56, 74, 80][level], topX = 60 + lean, top = 128 - h;
    return (
        <svg viewBox="0 0 120 130" width={size} height={size * 1.083} aria-hidden="true" style={{ display:"block", overflow:"visible" }}>
            <ellipse cx="60" cy="129" rx="26" ry="5" fill="rgba(0,0,0,0.28)" />
            {level === 0 && <path d="M54 127 C54 119 66 119 66 127 Z" fill="#c99b6d" />}
            {level > 0 && <path d={`M60 128 Q${60 - lean} ${128 - h / 2} ${topX} ${top}`} fill="none" stroke={DARK} strokeWidth={level > 2 ? 3.4 : 2.8} strokeLinecap="round" />}
            {level === 1 && <><Leaf x={topX} y={top + 1} side={1} k={0.55} /><Leaf x={topX} y={top + 1} side={-1} k={0.55} /></>}
            {level >= 2 && <><Leaf x={60} y={119} side={1} k={0.85} /><Leaf x={60} y={112} side={-1} k={0.85} /></>}
            {level === 2 && <><Leaf x={topX} y={top + 2} side={1} k={0.5} /><Leaf x={topX} y={top + 2} side={-1} k={0.5} /></>}
            {level >= 4 && <Leaf x={60} y={92} side={1} k={0.65} />}
            {level === 3 && <><path d={`M${topX} ${top + 4} C${topX - 9} ${top - 2} ${topX - 6} ${top - 14} ${topX} ${top - 18} C${topX + 6} ${top - 14} ${topX + 9} ${top - 2} ${topX} ${top + 4} Z`} fill={color} /><path d={`M${topX - 7} ${top - 2} Q${topX} ${top + 9} ${topX + 7} ${top - 2} L${topX} ${top + 1} Z`} fill={GREEN} /></>}
            {level === 5 && <>
                <path d={`M60 108 Q42 96 32 76 M60 100 Q80 90 90 68`} fill="none" stroke={DARK} strokeWidth="2.4" strokeLinecap="round" />
                <Head kind={kind} color={color} x={31} y={70} k={0.72} /><Head kind={kind} color={color} x={91} y={62} k={0.72} />
            </>}
            {level >= 4 && <Head kind={kind} color={color} x={topX} y={top - 8} k={level === 5 ? 1.2 : 1.1} />}
        </svg>
    );
}
