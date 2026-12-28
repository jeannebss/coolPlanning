import { L, _LANG } from "./i18n.js";

// ── RecipesView ───────────────────────────────────────────────────────────────

export const RECIPE_TAGS = [["⚡","Rapide"],["🌱","Végé"],["🎉","Festif"],["💰","Budget"],["👌","Facile"],["🌶️","Épicé"],["🥗","Healthy"]];
export const RECIPE_EMOJIS = ["🍝","🥗","🍲","🥘","🍛","🍜","🥩","🐟","🍕","🥪","🌮","🥞","🍳","🥚","🍱","🥣","🥧","🍰","🧁","🍪","🥐","🧀","🍹","🍸","🥤","☕"];

// recipe.kind = one of these ids (none: not sorted yet). [id, icon, label, colour of its tab]
export const RECIPE_KINDS = () => [
    ["starter", "🧀", L("Apéro & entrées", "Nibbles & starters"), "#cfe0c3"],
    ["main",    "🍝", L("Plats", "Mains"), "#f4b6c4"],
    ["side",    "🥗", L("À-côtés & sauces", "Sides & sauces"), "#d9d3ef"],
    ["dessert", "🍰", L("Desserts", "Desserts"), "#fbd3b4"],
    ["bakery",  "🥐", L("Petit-déj & goûter", "Breakfast & snacks"), "#f3df9f"],
    ["drink",   "🍹", L("Cocktails & boissons", "Cocktails & drinks"), "#bfdfe3"],
];
export const UNSORTED = () => ["", "🏷️", L("À classer", "To sort"), "#e6d8d3"];
export const kindOf = r => RECIPE_KINDS().find(k => k[0] === r.kind) || UNSORTED();
// Recipes in the order of the notebook: by kind, then by name (the unsorted ones last)
export function sortByKind(recipes) {
    const rank = r => { const i = RECIPE_KINDS().findIndex(k => k[0] === r.kind); return i < 0 ? 99 : i; };
    return [...recipes].sort((a, b) => rank(a) - rank(b) || a.name.localeCompare(b.name, "fr"));
}

// ── Recipes helpers (portions, shopping list, meal slots) ────────────────────

export const MEAL_SLOTS = {
    lunch:  { time:"12:00", duration:60, icon:"☀️", label:() => L("Midi","Lunch") },
    dinner: { time:"19:00", duration:60, icon:"🌙", label:() => L("Soir","Dinner") },
};
const QTY_RE = /^\s*(\d+\s*\/\s*\d+|\d+(?:[.,]\d+)?|[½¼¾])/;
const UNIT_RE = /^(kg|g|mg|ml|cl|dl|l|c\.?\s?à\.?\s?s\.?|c\.?\s?à\.?\s?c\.?|cs|cc|tbsp|tsp|cups?|pincées?|gousses?|tranches?|boîtes?|sachets?|bottes?|feuilles?|brins?|verres?|tasses?)(?=\s|$|\.)\.?/i;
function parseQty(raw) {
    if (raw === "½") return 0.5; if (raw === "¼") return 0.25; if (raw === "¾") return 0.75;
    if (raw.includes("/")) { const [a, b] = raw.split("/").map(Number); return b ? a / b : null; }
    return Number(raw.replace(",", "."));
}
function fmtQty(q) {
    if (q >= 10) return String(Math.round(q));
    return String(Math.round(q * 100) / 100).replace(".", _LANG==="fr" ? "," : ".");
}
// "200 g de farine" → { qty:200, unit:"g", name:"farine" }
function parseIngredient(str) {
    const txt = (str || "").trim();
    const m = txt.match(QTY_RE);
    if (!m) return { qty:null, unit:"", name:txt };
    const qty = parseQty(m[1].replace(/\s/g, ""));
    let rest = txt.slice(m[0].length).trim();
    const u = rest.match(UNIT_RE);
    let unit = u ? u[1].toLowerCase().replace(/\s/g, "") : "";
    if (/^c\.?à\.?s|^cs$/.test(unit)) unit = "c. à s."; else if (/^c\.?à\.?c|^cc$/.test(unit)) unit = "c. à c.";
    if (u) rest = rest.slice(u[0].length).trim();
    const name = rest.replace(/^(de |d'|d’|of )/i, "").trim();
    return { qty: Number.isFinite(qty) ? qty : null, unit, name: name || txt };
}
// scales only the leading quantity, keeping the rest of the text as written
export function scaleIngredient(str, factor) {
    if (!factor || factor === 1) return str;
    const m = (str || "").match(QTY_RE);
    if (!m) return str;
    const q = parseQty(m[1].replace(/\s/g, ""));
    if (!Number.isFinite(q)) return str;
    return str.replace(QTY_RE, (lead) => lead.replace(m[1], fmtQty(q * factor)));
}
// Aggregates the ingredients of the planned meals: same name + unit → quantities added up
export function buildShoppingList(plannedMeals, recipes) {
    const map = new Map();
    plannedMeals.forEach(meal => {
        const r = recipes.find(x => x.id === meal.recipeId);
        if (!r) return;
        const factor = r.servings && meal.servings ? meal.servings / r.servings : 1;
        (r.ingredients || []).forEach(raw => {
            const p = parseIngredient(raw);
            const key = p.name.toLowerCase() + "|" + p.unit;
            const cur = map.get(key) || { key, name:p.name, unit:p.unit, qty:0, hasQty:false, count:0, recipes:new Set() };
            if (p.qty != null) { cur.qty += p.qty * factor; cur.hasQty = true; }
            cur.count += 1;
            cur.recipes.add(r.name);
            map.set(key, cur);
        });
    });
    return [...map.values()].sort((a, b) => a.name.localeCompare(b.name, "fr"));
}
export function shoppingItemLabel(it) {
    if (it.hasQty) return `${fmtQty(it.qty)}${it.unit ? " " + it.unit : ""} ${it.name}`;
    return it.count > 1 ? `${it.name} (×${it.count})` : it.name;
}
