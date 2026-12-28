import { addDaysKey, dayShines } from "./agenda.js";
import { growthOf, ticksOf } from "./garden.js";
import { L, _LANG } from "./i18n.js";
import { movieStatus } from "./movies.js";
import { getTodayKey } from "./utils.js";

// ── The look back at a year: everything it shows, read from the app's own data ──

// December looks back at the year that ends, January at the one that just did
export const retroYear = (today = getTodayKey()) => +today.slice(0, 4) - (today.slice(5, 7) === "01" ? 1 : 0);
export const isRetroSeason = (today = getTodayKey()) => today.slice(5) >= "12-15" || today.slice(5) <= "01-31";

const byRating = (a, b) => (b.rating || 0) - (a.rating || 0);
const spread = (list, n) => list.length <= n ? list : Array.from({ length:n }, (_, i) => list[Math.round(i * (list.length - 1) / (n - 1))]);

export function retroOf(data, year, today = getTodayKey()) {
    const y = `${year}-`, inYear = dk => (dk || "").startsWith(y) && dk <= today;
    const only = obj => Object.entries(obj || {}).filter(([dk]) => inYear(dk));
    const moods = Object.fromEntries(only(data.moods).filter(([, v]) => v));
    const months = Array.from({ length:12 }, (_, m) => { const v = Object.entries(moods).filter(([dk]) => +dk.slice(5, 7) === m + 1).map(x => x[1]); return { m, n:v.length, avg:v.length ? v.reduce((a, b) => a + b, 0) / v.length : 0 }; });
    const sweet = months.filter(x => x.n >= 5).sort((a, b) => b.avg - a.avg)[0];

    const habitDays = Object.fromEntries(only(data.habits?.days)), habitWeeks = Object.fromEntries(only(data.habits?.weeks));
    const plants = [...(data.habits?.dailyList || []).map(h => ({ habit:h, kind:"day", ticks:ticksOf(h.id, habitDays) })), ...(data.habits?.weeklyList || []).map(h => ({ habit:h, kind:"week", ticks:ticksOf(h.id, habitWeeks) }))]
        .filter(x => x.ticks).sort((a, b) => b.ticks - a.ticks).map(x => ({ ...x, growth:growthOf(x.ticks, x.kind) }));

    const movies = (data.movies || []).filter(m => movieStatus(m) === "done" && inYear(m.seenAt)).sort(byRating);
    const books = (data.books || []).filter(b => b.status === "read" && inYear(b.finishedAt)).sort(byRating);
    const pages = only(data.readingLog).reduce((n, [, v]) => n + v, 0);
    const trips = (data.travel?.trips || []).filter(x => inYear(x.start)).sort((a, b) => a.start.localeCompare(b.start));

    // moments written as such first, then the journal of the best days
    const alive = spread((data.alive || []).filter(a => inYear(a.date) && a.text?.trim()).sort((a, b) => a.date.localeCompare(b.date)), 5).map(a => ({ dk:a.date, text:a.text.trim() }));
    const happy = spread(only(data.journal).filter(([dk, x]) => x.trim().length > 20 && moods[dk] >= 5 && !alive.some(a => a.dk === dk)).sort(([a], [b]) => a.localeCompare(b)), Math.max(0, 5 - alive.length)).map(([dk, x]) => ({ dk, text:x.trim() }));
    const moments = [...alive, ...happy].sort((a, b) => a.dk.localeCompare(b.dk)).map(m => ({ ...m, text:m.text.length > 180 ? `${m.text.slice(0, 180).replace(/\s+\S*$/, "")}…` : m.text }));

    const tasks = only(data.days).reduce((n, [, d]) => n + (d.goals || []).filter(g => g.done).length, 0);
    const focus = only(data.pomodoro).reduce((n, [, v]) => n + (Array.isArray(v) ? v.reduce((a, x) => a + (x.mins || 0), 0) : +v || 0), 0);
    const written = only(data.journal).filter(([, x]) => x.trim()).length;
    let shone = 0; for (let dk = `${year}-01-01`; inYear(dk); dk = addDaysKey(dk, 1)) if (dayShines(data, dk)) shone++;
    const nf = n => n.toLocaleString(_LANG === "fr" ? "fr-FR" : "en-US"), many = (n, one, more) => n > 1 ? more : one;
    const numbers = [
        tasks && [nf(tasks), many(tasks, L("tâche faite", "task done"), L("tâches faites", "tasks done"))],
        shone && [nf(shone), many(shone, L("jour qui a brillé", "day that shone"), L("jours qui ont brillé", "days that shone"))],
        focus >= 60 && [`${nf(Math.round(focus / 60))} h`, L("de concentration", "of focus")],
        written && [nf(written), many(written, L("page de journal", "journal page"), L("pages de journal", "journal pages"))],
    ].filter(Boolean);
    const goals = (data.longGoals || []).filter(g => inYear(g.doneAt));
    return { year, over:today >= `${year}-12-31`, moods, noted:Object.keys(moods).length, sweet, plants, ticks:plants.reduce((n, p) => n + p.ticks, 0), movies, books, pages, trips, moments, numbers, goals };
}
