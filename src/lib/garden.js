import { L } from "./i18n.js";

// ── Habits as plants ──────────────────────────────────────────────────────────
// A plant grows with the total number of ticks. A missed day changes nothing: it never shrinks.

const STEPS = { day:[1, 5, 12, 25, 50], week:[1, 2, 4, 8, 16] };

export const ticksOf = (habitId, periods) => Object.values(periods || {}).filter(p => (p?.done || []).includes(habitId)).length;
export const levelOf = (ticks, kind) => STEPS[kind].filter(n => ticks >= n).length;            // 0 (seed) … 5 (in full bloom)
export const toNext  = (ticks, kind) => { const n = STEPS[kind].find(x => ticks < x); return n ? n - ticks : 0; };
export const levelName = lv => [L("graine", "seed"), L("pousse", "sprout"), L("jeune plante", "young plant"), L("en bouton", "in bud"), L("en fleur", "in flower"), L("en pleine floraison", "in full bloom")][lv];

// Each habit gets a flower and a colour from its id, unless she picked them (habit.flower, habit.petal)
const hash = id => [...String(id)].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);
export const PETALS = ["#e8a0b4", "#f2b89a", "#d06a92", "#f5d27c", "#b79bd6", "#f3c9d3", "#e58a78"];
export const FLOWERS = () => [L("marguerite", "daisy"), L("tulipe", "tulip"), L("lavande", "lavender"), L("rose", "rose"), L("lys", "lily")];
export const petalName = i => [L("rose", "pink"), L("pêche", "peach"), L("framboise", "raspberry"), L("jaune", "yellow"), L("lilas", "lilac"), L("rose pâle", "pale pink"), L("corail", "coral")][i];
export function flowerOf({ id, flower, petal }) {
    const h = hash(id), p = petal ?? (h >>> 4) % PETALS.length;
    return { kind:flower ?? h % 5, petal:p, color:PETALS[p], lean:((h >>> 8) % 9) - 4 };
}
