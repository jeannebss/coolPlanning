import { dateToKey, localDate } from "./utils.js";

// ── Agenda (calendar events) ──────────────────────────────────────────────────
// event = { id, title, date:"YYYY-MM-DD", time:"HH:MM"|"", cat, repeat:null|[dow…] (Mon=0), skip:[dk…] }

export const dowOf = dk => (localDate(dk).getDay() + 6) % 7; // Mon=0 … Sun=6

export function eventsOn(events, dk) {
    const dow = dowOf(dk);
    return (events || [])
        .filter(e => e.repeat?.length
            ? e.repeat.includes(dow) && dk >= e.date && !(e.skip || []).includes(dk)
            : e.date === dk)
        .sort((a, b) => (a.time || "99").localeCompare(b.time || "99"));
}

export function addDaysKey(dk, n) { const d = localDate(dk); d.setDate(d.getDate() + n); return dateToKey(d); }

// ── "Day that shines": three small things done (tasks, habits, water goal) ──
export const WATER_GOAL = 8;

export function dayPoints(data, dk) {
    const goals = data.days?.[dk]?.goals || [];
    const habits = data.habits?.days?.[dk]?.done || [];
    const w = data.wellness?.[dk]?.water || 0;
    const goal = data.settings?.waterGoal || WATER_GOAL;
    return goals.filter(g => g.done).length + habits.length + (w >= goal ? 1 : 0);
}
export const dayShines = (data, dk) => dayPoints(data, dk) >= 3;
