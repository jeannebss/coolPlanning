import { L } from "./i18n.js";
import { dateToKey, localDate } from "./utils.js";

// ── Journal helpers: moods, and memories that come back ───────────────────────
// data.journal { "YYYY-MM-DD": text }   data.moods { "YYYY-MM-DD": 1…5 }

export const MOODS = () => [null,
    ["😫", L("dure journée", "rough day"),   "#6b4a8a"],
    ["🙁", L("bof", "meh"),                  "#a5629a"],
    ["😐", L("normal", "okay"),              "#d98fa9"],
    ["🙂", L("bien", "good"),                "#f2b89a"],
    ["😄", L("super", "great"),              "#f8dc94"],
];

const back = (dk, { y = 0, m = 0, d = 0 }) => {
    const a = localDate(dk), day = a.getDate();
    if (d) { a.setDate(day - d); return dateToKey(a); }
    const b = new Date(a.getFullYear() - y, a.getMonth() - m, 1, 12);
    b.setDate(Math.min(day, new Date(b.getFullYear(), b.getMonth() + 1, 0).getDate()));   // 31 → 30 when the month is shorter
    return dateToKey(b);
};

// The oldest anniversary (a year ago, six months ago…) that has something written.
export function memoryOf(data, today) {
    const tries = [[{ y:1 }, L("Il y a un an", "A year ago")], [{ m:6 }, L("Il y a six mois", "Six months ago")], [{ m:3 }, L("Il y a trois mois", "Three months ago")], [{ m:1 }, L("Il y a un mois", "A month ago")], [{ d:7 }, L("Il y a une semaine", "A week ago")]];
    for (const [ago, label] of tries) {
        const dk = back(today, ago);
        const alive = (data.alive || []).find(a => a.date === dk)?.text, text = alive || (data.journal?.[dk] || "").trim();
        if (text) return { dk, label, text, mood:data.moods?.[dk] || 0 };
    }
    return null;
}
