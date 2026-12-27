import { dateToKey, getTodayKey, localDate, uid } from "./utils.js";
import { L } from "./i18n.js";

// ── Long-term goals: a target, a progress in %, a pace ────────────────────────
// data.longGoals [{ id, title, why, theme, horizon, start, due, mode, steps, from, current, target, unit, link, photo, doneAt }]
//   mode "steps"  → ticked steps / all steps
//   mode "number" → from → current → target (savings, km, chapters…)
//   mode "auto"   → counted from the app since `start`: "books", "focus" (hours) or "habit:<id>"
// settings.capGoal = id of the goal shown first on the home page

export const HORIZONS = () => [["month", L("Ce mois", "This month")], ["quarter", L("Trimestre", "Quarter")], ["year", L("Année", "Year")], ["long", L("Long terme", "Long term")]];
export const THEMES = () => [
    ["study",  "🎓", L("Études", "Studies"),      "#7a3b63", "#e0a3b8"],
    ["health", "🌿", L("Santé", "Health"),        "#4f6b5c", "#d9c9a8"],
    ["money",  "🪙", L("Argent", "Money"),        "#8a6420", "#ecd3a0"],
    ["travel", "🌅", L("Voyage", "Travel"),       "#8c2855", "#f0b48e"],
    ["create", "🎨", L("Créativité", "Creativity"), "#5b4a86", "#e3a9cc"],
    ["self",   "✨", L("Perso", "Personal"),       "#6e1f42", "#f3c4cf"],
];
export const themeOf = id => THEMES().find(x => x[0] === id) || THEMES()[5];

// The goal's picture, or a soft sunset in the colours of its theme (CSS background)
export function goalCover({ theme, photo }) {
    const [, , , deep, soft] = themeOf(theme);
    return photo ? `center / cover no-repeat url("${photo}")`
        : `radial-gradient(circle at 72% 58%, #fbead0 0 13%, transparent 13.6%), radial-gradient(120% 60% at 20% 112%, color-mix(in srgb, ${deep} 70%, #000) 0 60%, transparent 60.6%), radial-gradient(110% 55% at 85% 118%, ${deep} 0 62%, transparent 62.6%), linear-gradient(180deg, ${deep}, ${soft} 78%)`;
}

const daysBetween = (a, b) => Math.round((localDate(b) - localDate(a)) / 86400000);

// Start and end dates that make sense for a horizon (in December, "year" means next year).
export function datesFor(horizon, today = getTodayKey()) {
    const d = localDate(today), y = d.getFullYear(), m = d.getMonth();
    if (horizon === "month") return { start:today, due:dateToKey(new Date(y, m + 1, 0, 12)) };
    if (horizon === "quarter") return { start:today, due:dateToKey(new Date(y, m + 3, 0, 12)) };
    if (horizon === "year") return m === 11 ? { start:`${y + 1}-01-01`, due:`${y + 1}-12-31` } : { start:today, due:`${y}-12-31` };
    return { start:today, due:"" };
}

function autoCount(goal, data) {
    const since = dk => dk && dk >= (goal.start || "");
    if (goal.link === "books") return (data.books || []).filter(b => b.status === "read" && since(b.finishedAt)).length;
    if (goal.link === "focus") {
        const mins = Object.entries(data.pomodoro || {}).filter(([dk]) => since(dk)).reduce((n, [, v]) => n + (Array.isArray(v) ? v.reduce((a, x) => a + (x.mins || 0), 0) : +v || 0), 0);
        return Math.round(mins / 6) / 10;
    }
    if (goal.link?.startsWith("habit:")) {
        const id = goal.link.slice(6);
        return Object.entries(data.habits?.days || {}).filter(([dk, v]) => since(dk) && (v.done || []).includes(id)).length;
    }
    return 0;
}

const round = n => Math.round(n * 100) / 100;

export function progressOf(goal, data) {
    if (goal.mode === "steps") {
        const steps = goal.steps || [], done = steps.filter(x => x.done).length;
        return { pct: steps.length ? Math.round(done / steps.length * 100) : 0, label: `${done} / ${steps.length} ${L(steps.length > 1 ? "étapes" : "étape", steps.length > 1 ? "steps" : "step")}` };
    }
    const from = goal.mode === "number" ? +goal.from || 0 : 0;
    const cur = goal.mode === "auto" ? autoCount(goal, data) : goal.current ?? from;
    const target = +goal.target || 0;
    const pct = target === from ? 0 : Math.max(0, Math.min(100, Math.round((cur - from) / (target - from) * 100)));
    const unit = goal.mode === "auto" ? (goal.link === "books" ? L("livres", "books") : goal.link === "focus" ? L("h de focus", "h of focus") : L("fois", "times")) : goal.unit || "";
    return { pct, cur, label: `${round(cur)} / ${round(target)} ${unit}`.trim() };
}

export const daysLeft = (goal, today) => goal.due ? daysBetween(today, goal.due) : null;
export const nextStep = goal => goal.mode === "steps" ? (goal.steps || []).find(x => !x.done) || null : null;

// Progress compared with the time gone by: a gentle hint, never a grade.
export function paceOf(goal, pct, today) {
    if (!goal.due || !goal.start || goal.doneAt || pct >= 100) return null;
    const total = daysBetween(goal.start, goal.due), gone = daysBetween(goal.start, today);
    if (total <= 0) return null;
    if (gone < 0) return { kind:"soon", text: L(`commence dans ${-gone} j`, `starts in ${-gone} d`) };
    if (gone > total) return { kind:"late", text: L("échéance passée : on la décale ?", "past the date: move it?") };
    const diff = pct - gone / total * 100;
    if (diff >= 8) return { kind:"ahead", text: L("en avance", "ahead") };
    if (diff <= -12) return { kind:"behind", text: L("un petit pas aiderait", "a small step would help") };
    return { kind:"ok", text: L("dans le rythme", "on track") };
}

// Ticking a task that came from a step ticks the step too (and the other way when unticked).
export function syncStep(data, task, done) {
    if (!task?.stepId) return data;
    return { ...data, longGoals:(data.longGoals || []).map(g => g.id !== task.longGoalId ? g : { ...g, steps:(g.steps || []).map(x => x.id === task.stepId ? { ...x, done } : x) }) };
}

// The old free-text "Cap" card → a real goal with steps.
export function goalFromCap(yearGoals) {
    const steps = [yearGoals.week, yearGoals.step].map(x => (x || "").trim()).filter(Boolean).map(text => ({ id:uid(), text, done:false }));
    return { id:uid(), title:yearGoals.year.trim(), why:"", theme:"self", horizon:"year", ...datesFor("year"), mode:"steps", steps };
}

// Photos stay on this computer; they are shrunk so the saved file stays light.
export async function shrinkPhoto(file, max = 720) {
    const bmp = await createImageBitmap(file);
    const k = Math.min(1, max / Math.max(bmp.width, bmp.height));
    const c = document.createElement("canvas");
    c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
    const ctx = c.getContext("2d");
    ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, c.width, c.height);
    ctx.drawImage(bmp, 0, 0, c.width, c.height);
    return c.toDataURL("image/jpeg", 0.72);
}
