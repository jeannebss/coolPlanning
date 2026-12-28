import { flowerOf } from "../lib/garden.js";

// ── One plant, drawn from its habit and its growth level (0 … 5) ──────────────

const GREEN = "#6f9a6a", DARK = "#4f7a55", GOLD = "#f1cf7c";

function Head({ kind, color, x, y, k = 1 }) {
    const at = `translate(${x} ${y}) scale(${k})`, deep = `color-mix(in srgb, ${color} 70%, #6e1f42)`;
    if (kind === 1) return <g transform={at}><path d="M-13 -10 C-15 10 -8 15 0 15 C8 15 15 10 13 -10 L6 -2 L0 -15 L-6 -2 Z" fill={color} /><path d="M0 -15 C-6 -4 -6 8 0 15 C6 8 6 -4 0 -15 Z" fill={deep} opacity="0.45" /></g>;
    if (kind === 2) return <g transform={at}>{[0, 1, 2, 3, 4].map(i => <g key={i}><circle cx={-4.5 + i * 0.4} cy={14 - i * 8} r={6 - i * 0.7} fill={color} /><circle cx={4.5 - i * 0.4} cy={11 - i * 8} r={6 - i * 0.7} fill={i % 2 ? color : deep} opacity="0.9" /></g>)}</g>;
    if (kind === 3) return <g transform={at}>{[0, 72, 144, 216, 288].map(a => <circle key={a} cx="0" cy="-8" r="8.5" transform={`rotate(${a})`} fill={color} />)}<circle r="8" fill={deep} opacity="0.75" /><path d="M-4 1 A4 4 0 1 1 3 3 A6 6 0 0 1 -5 4" fill="none" stroke={color} strokeWidth="1.8" strokeLinecap="round" /></g>;
    // lily: a wide open star with long stamens
    if (kind === 4) return <g transform={at}>{[0, 60, 120, 180, 240, 300].map(a => <path key={a} d="M0 0 C-7 -6 -6 -15 0 -22 C6 -15 7 -6 0 0 Z" transform={`rotate(${a})`} fill={a % 120 ? deep : color} />)}{[30, 150, 270].map(a => <g key={a} transform={`rotate(${a})`}><path d="M0 0 V-10" stroke="#fff3e0" strokeWidth="1.4" /><circle cy="-11" r="2.2" fill={GOLD} /></g>)}</g>;
    // sunflower: two rows of pointed petals around a big dark heart
    if (kind === 5) return <g transform={at}>{Array.from({ length:12 }, (_, i) => <path key={i} d="M-4.5 -8 L0 -22 L4.5 -8 Z" transform={`rotate(${i * 30})`} fill={i % 2 ? deep : color} />)}<circle r="10.5" fill="#5b3324" />{[0, 60, 120, 180, 240, 300].map(a => <circle key={a} cy="-5.5" r="1.5" transform={`rotate(${a})`} fill={GOLD} />)}<circle r="1.6" fill={GOLD} /></g>;
    // poppy: four large round petals, black heart
    if (kind === 6) return <g transform={at}><circle cy="-8" r="12.5" fill={deep} /><circle cy="8" r="12.5" fill={deep} /><circle cx="-10" r="12.5" fill={color} /><circle cx="10" r="12.5" fill={color} /><circle r="5.5" fill="#2f1622" />{[0, 45, 90, 135, 180, 225, 270, 315].map(a => <circle key={a} cy="-8" r="1.1" transform={`rotate(${a})`} fill="#2f1622" />)}</g>;
    // bellflower: a bent stem with hanging bells
    if (kind === 7) return <g transform={at}><path d="M0 14 C-2 -8 -4 -20 10 -20 C18 -20 20 -14 20 -10 M-1 0 C-10 -4 -14 -4 -16 2 M1 -14 C-6 -18 -12 -16 -13 -12" fill="none" stroke={DARK} strokeWidth="2" strokeLinecap="round" />{[[20, -10, 1], [-16, 2, 0.95], [-13, -13, 0.75], [6, -16, 0.8]].map(([x0, y0, z]) => <g key={x0} transform={`translate(${x0} ${y0}) scale(${z})`}><path d="M-3 0 C-8 4 -7 10 -9 14 L-4.5 12 L0 15 L4.5 12 L9 14 C7 10 8 4 3 0 Z" fill={color} /><circle cy="15.5" r="1.8" fill={GOLD} /></g>)}</g>;
    // hydrangea: a ball of tiny flowers
    if (kind === 8) return <g transform={at}><circle r="17" fill={deep} />{[[0, 0], [0, -12], [11, -6], [11, 6], [0, 12], [-11, 6], [-11, -6]].map(([x0, y0], i) => <g key={i} transform={`translate(${x0} ${y0}) rotate(${i * 20})`}>{[45, 135, 225, 315].map(a => <circle key={a} cy="-3.6" r="3.5" transform={`rotate(${a})`} fill={color} />)}<circle r="1.4" fill="#fff6e6" /></g>)}</g>;
    // dandelion clock: a light ball of seeds
    if (kind === 9) return <g transform={at}><circle r="20" fill={color} opacity="0.22" />{Array.from({ length:14 }, (_, i) => <g key={i} transform={`rotate(${i * 360 / 14})`}><path d="M0 0 V-17" stroke={color} strokeWidth="1.2" /><circle cy={i % 2 ? -13 : -19} r="2.5" fill={color} /></g>)}<circle r="4" fill={deep} /></g>;
    return <g transform={at}>{[0, 45, 90, 135, 180, 225, 270, 315].map(a => <ellipse key={a} cx="0" cy="-11" rx="4.8" ry="9" transform={`rotate(${a})`} fill={color} />)}<circle r="6" fill={GOLD} /></g>;
}

const Leaf = ({ x, y, side, k = 1 }) => <path d="M0 0 C8 -12 22 -12 28 -6 C20 4 8 5 0 0 Z" transform={`translate(${x} ${y}) scale(${side * k} ${k})`} fill={side > 0 ? GREEN : DARK} />;

// The flower alone, for the picker
export const Flower = ({ kind, color, size = 34 }) => <svg viewBox="-26 -28 52 52" width={size} height={size} aria-hidden="true" style={{ display:"block" }}><Head kind={kind} color={color} x={0} y={0} /></svg>;

function Plant({ habit, level, size = 112 }) {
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

// Five plants in full bloom become one tree, with the same blossom
function Tree({ habit, size }) {
    const { color } = flowerOf(habit);
    const blooms = [[38, 44], [58, 26], [80, 42], [50, 60], [72, 62], [60, 44], [92, 58], [28, 60]];
    return (
        <svg viewBox="0 0 120 130" width={size} height={size * 1.083} aria-hidden="true" style={{ display:"block", overflow:"visible" }}>
            <ellipse cx="60" cy="129" rx="26" ry="5" fill="rgba(0,0,0,0.28)" />
            <path d="M54 129 C57 108 56 96 50 78 L58 88 L60 70 L63 88 L73 76 C65 96 64 108 67 129 Z" fill="#6b4334" />
            <circle cx="38" cy="54" r="22" fill={DARK} /><circle cx="83" cy="54" r="22" fill={DARK} /><circle cx="60" cy="36" r="26" fill={GREEN} /><circle cx="60" cy="60" r="20" fill={GREEN} />
            {blooms.map(([x, y], i) => <g key={i}><circle cx={x} cy={y} r="5.4" fill={color} /><circle cx={x} cy={y} r="1.8" fill={GOLD} /></g>)}
        </svg>
    );
}

// Everything one habit has grown: trees at the back, plants in full bloom, and the one growing in front
const BACK = [[-34, 80], [36, 74], [-14, 70], [18, 66]];   // [shift from the centre, size]
export function Grove({ habit, growth, scale = 1 }) {
    const { trees, plants, level } = growth, alone = !trees && !plants;
    const at = (x, size, z) => ({ position:"absolute", bottom:0, left:"50%", marginLeft:(x - size / 2) * scale, zIndex:z });
    const only = !trees && plants === 1 && level === null;   // the very first one, just finished: full size
    const spots = Array.from({ length:plants }, (_, i) => (only ? [0, 112] : BACK[i]));
    return (
        <span style={{ position:"relative", display:"block", width:124 * scale, height:122 * scale }}>
            {Array.from({ length:Math.min(trees, 3) }, (_, i) => { const size = trees === 1 ? 112 : 94, x = trees === 1 ? 0 : trees === 2 ? [-24, 24][i] : [-34, 34, 0][i]; return <span key={`t${i}`} style={at(x, size, 0)}><Tree habit={habit} size={size * scale} /></span>; })}
            {spots.map(([x, size], i) => <span key={`p${i}`} style={at(x, size, 1)}><Plant habit={habit} level={5} size={size * scale} /></span>)}
            {level !== null && <span style={at(alone ? 0 : 6, alone ? 112 : 84, 2)}><Plant habit={habit} level={level} size={(alone ? 112 : 84) * scale} /></span>}
        </span>
    );
}
