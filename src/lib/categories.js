import { tr } from "./i18n.js";

// ── Constants ─────────────────────────────────────────────────────────────────

// Task categories. The defaults can be renamed/recoloured and new ones added (Settings → 🏷️).
// CATEGORIES and CAT_ICONS are rebuilt in place from data.settings.taskCategories on every
// App render, so every component reading them sees the user list.
export const DEFAULT_TASK_CATS = [
    { id: "pro",    icon:"💼", color: "#818cf8", lcolor: "#4338ca" },
    { id: "perso",  icon:"📚", color: "#fb923c", lcolor: "#c2410c" },
    { id: "sport",  icon:"🏃", color: "#34d399", lcolor: "#047857" },
    { id: "maison", icon:"🏠", color: "#f472b6", lcolor: "#9d174d" },
    { id: "admin",  icon:"🗂️", color: "#38bdf8", lcolor: "#0369a1" },
    { id: "autre",  icon:"✨", color: "#c084fc", lcolor: "#6d28d9" },
];
export const CATEGORIES = [];
export const CAT_ICONS = {};
// darker variant of a colour, for the light theme
function darkenHex(hex, f = 0.62) {
    const n = parseInt((hex||"#888888").slice(1), 16);
    if (Number.isNaN(n)) return hex;
    const c = v => Math.round(v * f).toString(16).padStart(2, "0");
    return "#" + c(n >> 16 & 255) + c(n >> 8 & 255) + c(n & 255);
}
export function defaultCatLabel(id) { return DEFAULT_TASK_CATS.some(c => c.id === id) ? tr("cat_" + id) : id; }
export function applyTaskCategories(custom) {
    const list = Array.isArray(custom) && custom.length ? custom : DEFAULT_TASK_CATS;
    CATEGORIES.length = 0;
    Object.keys(CAT_ICONS).forEach(k => delete CAT_ICONS[k]);
    list.forEach(c => {
        const def = DEFAULT_TASK_CATS.find(d => d.id === c.id);
        const color = c.color || def?.color || "#94a3b8";
        CATEGORIES.push({ id:c.id, label:c.label || defaultCatLabel(c.id), icon:c.icon || def?.icon || "•", color,
            lcolor: def && color === def.color ? def.lcolor : darkenHex(color) });
        CAT_ICONS[c.id] = c.icon || def?.icon || "•";
    });
}
applyTaskCategories(null);
// "perso" if it still exists, otherwise the first category
export function defaultCatId() { return CATEGORIES.some(c => c.id === "perso") ? "perso" : CATEGORIES[0]?.id; }
export function catIcon(id) { return CAT_ICONS[id] || "•"; }
export function catLabelOf(id) { return CATEGORIES.find(c => c.id === id)?.label || id; }
export const PRIORITIES = [
    { id:"high", label:tr("pri_high"), color:"#f87171", lcolor:"#b91c1c" },
    { id:"mid",  label:tr("pri_mid"),  color:"#f97316", lcolor:"#c2410c" },
    { id:"low",  label:tr("pri_low"),  color:"#34d399", lcolor:"#047857" },
];
export function catCol(id, t) { const c=CATEGORIES.find(x=>x.id===id); return c ? (t?.isDark===false ? c.lcolor : c.color) : "#888"; }
export function priCol(id, t) { const p=PRIORITIES.find(x=>x.id===id); return p ? (t?.isDark===false ? p.lcolor : p.color) : "#888"; }

// ── BudgetView ────────────────────────────────────────────────────────────────

export const DEFAULT_BUDGET_CATS = [
    { id:"etudes",      en:"Studies",       fr:"Frais d'études", icon:"🎓", color:"#60a5fa" },
    { id:"admin",       en:"Admin fees",    fr:"Frais admin",    icon:"📋", color:"#a78bfa" },
    { id:"bouffe",      en:"Food",          fr:"Alimentation",   icon:"🍔", color:"#fb923c" },
    { id:"logement",    en:"Housing",       fr:"Logement",       icon:"🏠", color:"#34d399" },
    { id:"transport",   en:"Transport",     fr:"Transport",      icon:"🚆", color:"#38bdf8" },
    { id:"abonnements", en:"Subscriptions", fr:"Abonnements",    icon:"📱", color:"#facc15" },
    { id:"loisirs",     en:"Leisure",       fr:"Loisirs",        icon:"🎉", color:"#fb7185" },
    { id:"sante",       en:"Health",        fr:"Santé",          icon:"💊", color:"#2dd4bf" },
    { id:"autre",       en:"Other",         fr:"Autre",          icon:"💼", color:"#f472b6" },
];
// Rebuilt in place from budget settings (custom categories) on every App render.
export const BUDGET_CATS_DATA = [];
export const BUDGET_CATS = BUDGET_CATS_DATA; // kept for CSV compat
export function applyBudgetCategories(custom) {
    const list = Array.isArray(custom) && custom.length ? custom : DEFAULT_BUDGET_CATS;
    BUDGET_CATS_DATA.length = 0;
    list.forEach(c => {
        const def = DEFAULT_BUDGET_CATS.find(d => d.id === c.id);
        BUDGET_CATS_DATA.push({ id:c.id, en:c.label || def?.en || c.id, fr:c.label || def?.fr || c.id,
            icon:c.icon || def?.icon || "💼", color:c.color || def?.color || "#94a3b8" });
    });
}
applyBudgetCategories(null);
