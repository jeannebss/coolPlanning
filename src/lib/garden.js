import { L } from "./i18n.js";

// ── Habits as plants ──────────────────────────────────────────────────────────
// A plant grows with the total number of ticks. A missed day changes nothing.

const STEPS = { day:[1, 5, 12, 25, 50], week:[1, 2, 4, 8, 16] };

export const ticksOf = (habitId, periods) => Object.values(periods || {}).filter(p => (p?.done || []).includes(habitId)).length;

// Growth never ends: a plant in full bloom stays and a new one sprouts beside it; five of them make a tree.
export const PLANTS_PER_TREE = 5;
export function growthOf(ticks, kind) {
    const steps = STEPS[kind], full = steps[steps.length - 1];
    const bloomed = Math.floor(ticks / full), rest = ticks % full;
    const trees = Math.floor(bloomed / PLANTS_PER_TREE), plants = bloomed % PLANTS_PER_TREE;
    const level = rest || !bloomed ? steps.filter(n => rest >= n).length : null;   // null: nothing growing until the next tick
    return { ticks, trees, plants, level, next:(steps.find(n => rest < n) ?? full) - rest };
}

// Each habit gets a flower and a colour from its id, unless she picked them (habit.flower, habit.petal)
const hash = id => [...String(id)].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);
export const PETALS = ["#e8a0b4", "#f2b89a", "#d06a92", "#f5d27c", "#b79bd6", "#f3c9d3", "#e58a78"];
export const FLOWERS = () => [L("marguerite", "daisy"), L("tulipe", "tulip"), L("lavande", "lavender"), L("rose", "rose"), L("lys", "lily"), L("tournesol", "sunflower"), L("coquelicot", "poppy"), L("campanule", "bellflower"), L("hortensia", "hydrangea"), L("pissenlit", "dandelion")];
export const petalName = i => [L("rose", "pink"), L("pêche", "peach"), L("framboise", "raspberry"), L("jaune", "yellow"), L("lilas", "lilac"), L("rose pâle", "pale pink"), L("corail", "coral")][i];
export function flowerOf({ id, flower, petal }) {
    const h = hash(id), p = petal ?? (Math.imul(h, 2654435761) >>> 16) % PETALS.length;
    return { kind:flower ?? h % 10, petal:p, color:PETALS[p], lean:((h >>> 8) % 9) - 4 };
}

const count = (n, one, many) => `${n} ${n > 1 ? many : one}`;
// "1 tree, 2 plants in full bloom and a sprout"
export function growthText({ trees, plants, level }) {
    const parts = [
        trees && count(trees, L("arbre", "tree"), L("arbres", "trees")),
        plants && count(plants, L("plante en pleine floraison", "plant in full bloom"), L("plantes en pleine floraison", "plants in full bloom")),
        level !== null && [L("une graine", "a seed"), L("une pousse", "a sprout"), L("une jeune plante", "a young plant"), L("une plante en bouton", "a plant in bud"), L("une plante en fleur", "a plant in flower")][level],
    ].filter(Boolean);
    return parts.length > 1 ? `${parts.slice(0, -1).join(", ")} ${L("et", "and")} ${parts[parts.length - 1]}` : parts[0];
}
