import { WATER_GOAL, addDaysKey, dowOf } from "./agenda.js";
import { L, _LANG } from "./i18n.js";
import { habitOnDay, localDate } from "./utils.js";

// ── What the numbers say, in sentences. Plain averages, computed here. ────────
// Two groups of days are compared only when both have enough days and the gap is clear.

const MIN_DAYS = 5, WINDOW = 180;
const mean = a => a.reduce((x, y) => x + y, 0) / a.length;
export const fmt1 = n => n.toFixed(1).replace(".", _LANG === "fr" ? "," : ".");
export const fmtHours = h => { const m = Math.round(h * 60); return `${Math.floor(m / 60)}\u00a0h${m % 60 ? `\u00a0${String(m % 60).padStart(2, "0")}` : ""}`; };
const minutes = h => { const m = Math.round(h * 12) * 5; return m >= 60 ? fmtHours(m / 60) : `${m}\u00a0min`; };

// → [{ id, icon, text, rows:[{ label, value, shown }], max, days }], the clearest first
export function insightsOf(data, today) {
    const out = [];
    const days = Array.from({ length:WINDOW }, (_, i) => addDaysKey(today, i - WINDOW));     // up to yesterday
    const mood = dk => data.moods?.[dk] || null, sleep = dk => data.wellness?.[dk]?.sleep || null;
    const values = (list, get) => list.map(get).filter(v => v != null);
    const compare = ({ id, icon, a, b, gap, text, labels, max, show, min = MIN_DAYS, onlyUp }) => {
        if (a.length < min || b.length < MIN_DAYS) return;
        const A = mean(a), B = mean(b), diff = A - B;
        if (Math.abs(diff) < gap || (onlyUp && diff < 0)) return;
        out.push({ id, icon, text:text(diff), max, days:a.length + b.length, strength:Math.abs(diff) / gap, rows:[{ label:labels[0], value:A, shown:show(A) }, { label:labels[1], value:B, shown:show(B) }] });
    };
    const moodShow = v => `${fmt1(v)} / 5`;

    (data.habits?.dailyList || []).forEach(h => {
        const on = dk => (data.habits.days?.[dk]?.done || []).includes(h.id), first = days.find(on);
        if (!first) return;
        const known = days.filter(dk => dk >= first && habitOnDay(h, dk)), yes = known.filter(on), no = known.filter(dk => !on(dk));
        const labels = [L("avec", "with"), L("sans", "without")], name = `« ${h.text} »`;
        compare({ id:`m-${h.id}`, icon:h.icon || "🌱", a:values(yes, mood), b:values(no, mood), gap:0.3, max:5, labels, show:moodShow,
            text:d => d > 0 ? L(`Tu es de meilleure humeur les jours avec ${name}.`, `You're in a better mood on days with ${name}.`) : L(`Ton humeur est un peu plus basse les jours avec ${name}.`, `Your mood is a bit lower on days with ${name}.`) });
        // sleep is written down the next morning
        const next = dk => sleep(addDaysKey(dk, 1));
        compare({ id:`s-${h.id}`, icon:"🌙", a:values(yes, next), b:values(no, next), gap:0.4, max:10, labels, show:fmtHours,
            text:d => L(`Après un jour avec ${name}, tu dors ${minutes(Math.abs(d))} de ${d > 0 ? "plus" : "moins"}.`, `After a day with ${name}, you sleep ${minutes(Math.abs(d))} ${d > 0 ? "more" : "less"}.`) });
    });

    const slept = days.filter(dk => sleep(dk));
    compare({ id:"sleep", icon:"😴", a:values(slept.filter(dk => sleep(dk) >= 7), mood), b:values(slept.filter(dk => sleep(dk) < 7), mood), gap:0.3, max:5, show:moodShow, labels:[L("7 h ou plus", "7 h or more"), L("moins de 7 h", "under 7 h")],
        onlyUp:true, text:() => L("Une nuit de 7 h ou plus, et ta journée est meilleure.", "A night of 7 h or more makes a better day.") });

    const goal = data.settings?.waterGoal || WATER_GOAL, water = dk => data.wellness?.[dk]?.water || 0, drank = days.filter(water);
    compare({ id:"water", icon:"💧", a:values(drank.filter(dk => water(dk) >= goal), mood), b:values(drank.filter(dk => water(dk) < goal), mood), gap:0.3, max:5, show:moodShow, labels:[L("objectif atteint", "goal reached"), L("pas atteint", "not reached")],
        onlyUp:true, text:() => L("Les jours où tu bois assez, ton humeur est meilleure.", "On days you drink enough, your mood is better.") });

    const dayName = i => localDate(addDaysKey("2024-01-01", i)).toLocaleDateString(_LANG === "fr" ? "fr-FR" : "en-US", { weekday:"long" });   // 2024-01-01 is a Monday
    const best = (id, icon, get, gap, max, show, text) => {
        const known = days.filter(dk => get(dk) != null), by = Array.from({ length:7 }, (_, i) => known.filter(dk => dowOf(dk) === i).map(get));
        const top = by.map((a, i) => ({ i, a })).filter(x => x.a.length >= 4).sort((x, y) => mean(y.a) - mean(x.a))[0];
        if (top) compare({ id, icon, min:4, a:top.a, b:known.filter(dk => dowOf(dk) !== top.i).map(get), gap, max:max || Math.max(1, mean(top.a)), show, labels:[dayName(top.i), L("les autres jours", "other days")], text:() => text(dayName(top.i)) });
    };
    best("wd-mood", "☀️", mood, 0.3, 5, moodShow, d => L(`Ton jour préféré, c'est le ${d}.`, `Your favourite day is ${d}.`));
    best("wd-tasks", "✅", dk => (data.days?.[dk]?.goals || []).length ? data.days[dk].goals.filter(g => g.done).length : null, 0.7, 0, v => L(`${fmt1(v)} tâches`, `${fmt1(v)} tasks`), d => L(`C'est le ${d} que tu avances le plus.`, `${d} is when you get the most done.`));

    const last = values(days.slice(-30), mood), before = values(days.slice(-60, -30), mood);
    compare({ id:"trend", icon:"📈", a:last, b:before, gap:0.25, max:5, show:moodShow, labels:[L("ces 30 jours", "last 30 days"), L("les 30 d'avant", "the 30 before")],
        text:d => d > 0 ? L("Ton mois est plus doux que le précédent.", "This month is gentler than the last one.") : L("Ce mois-ci est un peu plus lourd que le précédent. Vas-y doucement.", "This month is a bit heavier than the last one. Go easy.") });

    return out.sort((x, y) => y.strength - x.strength).slice(0, 6);
}

// Tasks that keep being put off: [{ …goal, dk, waiting }]
export function postponedOf(data, today) {
    const seen = new Map();
    Object.entries(data.days || {}).forEach(([dk, d]) => (d.goals || []).forEach(g => {
        if (g.done || !g.createdAt || g.carriedOver) return;
        const waiting = Math.round((localDate(today) - localDate(g.createdAt)) / 86400000);
        if (waiting >= 2 && waiting > (seen.get(g.text)?.waiting || 0)) seen.set(g.text, { ...g, dk, waiting });
    }));
    return [...seen.values()].sort((a, b) => b.waiting - a.waiting).slice(0, 5);
}
