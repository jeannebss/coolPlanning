import { L, _LANG, tr } from "./i18n.js";

// ── Utils ─────────────────────────────────────────────────────────────────────

// Maps stored slot type (always saved as FR key) to display label
export function tSlot(type) {
    const MAP = {
        "Cours":      { en:"Lecture",   fr:"Cours"      },
        "Exercices":  { en:"Exercises", fr:"Exercices"  },
        "TP":         { en:"Lab",       fr:"TP"         },
        "Séminaire":  { en:"Seminar",   fr:"Séminaire"  },
        "Projet":     { en:"Project",   fr:"Projet"     },
        // English keys (in case user switched lang before saving)
        "Lecture":    { en:"Lecture",   fr:"Cours"      },
        "Exercises":  { en:"Exercises", fr:"Exercices"  },
        "Lab":        { en:"Lab",       fr:"TP"         },
        "Seminar":    { en:"Seminar",   fr:"Séminaire"  },
        "Project":    { en:"Project",   fr:"Projet"     },
    };
    return MAP[type]?.[_LANG] ?? type;
}


export function localDate(isoStr) { return new Date(isoStr + "T12:00:00"); }
// "today" / "tomorrow" / "in 3d" / "overdue" for a difference in days
export function relDayLabel(diff) {
    return diff < 0 ? tr("course_overdue") : diff === 0 ? tr("course_today") : diff === 1 ? tr("course_tomorrow") : `${tr("course_in")} ${diff}${tr("course_days")}`;
}
export function dateToKey(d) { return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`; }
export function getWeekKey(d = new Date()) {
    const day = d.getDay() || 7;
    const mon = new Date(d); mon.setDate(d.getDate() - day + 1);
    return dateToKey(mon);
}
export function getMonthKey(d = new Date()) { return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}`; }
export function getTodayKey() { return dateToKey(new Date()); }
export function prevDayKey(dk) { const d = localDate(dk); d.setDate(d.getDate() - 1); return dateToKey(d); }
// recale n'importe quelle date au lundi de sa semaine
export function toMonday(d) { const r = new Date(d); r.setDate(r.getDate() - ((r.getDay()+6)%7)); return r; }
export function getWeekDays(wk) {
    return Array.from({ length:7 }, (_, i) => {
        const d = localDate(wk); d.setDate(d.getDate() + i);
        return dateToKey(d);
    });
}
export function getWeekLabel(key) {
    const s = localDate(key), e = localDate(key); e.setDate(e.getDate() + 6);
    const _loc = _LANG==="fr"?"fr-FR":"en-US";
    const fmt = d => d.toLocaleDateString(_loc, { day:"2-digit", month:"short" });
    return `${fmt(s)} – ${fmt(e)}`;
}
export function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2); }
export function pc(p, t) {
    if (t?.isDark===false) return p>=75 ? "#047857" : p>=50 ? "#c2410c" : "#b91c1c";
    return p>=75 ? "#34d399" : p>=50 ? "#f97316" : "#f87171";
}

export function computeWeekStreak(habitId, hData, curWk) {
    let s = 0; let d = localDate(curWk);
    while ((hData?.weeks?.[dateToKey(d)]?.done||[]).includes(habitId)) { s++; d.setDate(d.getDate()-7); }
    return s;
}
// A daily habit can be limited to some weekdays: habit.days = [0..6], 0 = Monday.
// No days (or all seven) means every day.
export function habitOnDay(habit, dk) {
    return !habit?.days?.length || habit.days.includes((localDate(dk).getDay() + 6) % 7);
}
// Days the habit isn't planned for are skipped, so they don't break the streak.
export function computeDayStreak(habitId, hData, from, habit) {
    let s = 0; const d = localDate(from);
    for (let n = 0; n < 1000; n++, d.setDate(d.getDate()-1)) {
        const dk = dateToKey(d);
        if (habit && !habitOnDay(habit, dk)) continue;
        if (!(hData?.days?.[dk]?.done||[]).includes(habitId)) break;
        s++;
    }
    return s;
}
export function playDone(soundOn) {
    if (!soundOn) return;
    try {
        const ctx = new (window.AudioContext || window.webkitAudioContext)();
        [[523,0],[659,0.1],[784,0.2]].forEach(([freq,when]) => {
            const o = ctx.createOscillator(), g = ctx.createGain();
            o.connect(g); g.connect(ctx.destination);
            o.frequency.value = freq; o.type = "sine";
            g.gain.setValueAtTime(0.15, ctx.currentTime + when);
            g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + when + 0.3);
            o.start(ctx.currentTime + when); o.stop(ctx.currentTime + when + 0.3);
        });
    } catch { /* audio unavailable, ignore */ }
}
export function playTimerEnd(soundOn) {
    if (!soundOn) return;
    try {
        const ctx = new (window.AudioContext || window.webkitAudioContext)();
        [[523,0],[659,0.12],[784,0.24],[1047,0.38]].forEach(([freq,when]) => {
            const o = ctx.createOscillator(), g = ctx.createGain();
            o.connect(g); g.connect(ctx.destination);
            o.frequency.value = freq; o.type = "sine";
            g.gain.setValueAtTime(0.2, ctx.currentTime + when);
            g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + when + 0.55);
            o.start(ctx.currentTime + when); o.stop(ctx.currentTime + when + 0.6);
        });
    } catch { /* audio unavailable, ignore */ }
}

// ── TodoItemRow (with mini date-picker & drag) ────────────────────────────────

// "overdue" / "today" / "in 3 d" label + colour for a due date
export function dueInfo(dueDate) {
    if (!dueDate) return null;
    const diff = Math.round((localDate(dueDate) - localDate(getTodayKey())) / 86400000);
    const color = diff < 0 ? "#f87171" : diff <= 2 ? "#f97316" : diff <= 7 ? "#fbbf24" : "#94a3b8";
    const label = diff < 0 ? L(`en retard (${-diff} j)`, `overdue (${-diff} d)`) : relDayLabel(diff);
    return { diff, color, label };
}

// Status of a movie/series. Legacy entries only have `done`.
//   movie : towatch | done
//   series: towatch | watching | done | dropped
export function randomItem(arr) { return arr[Math.floor(Math.random() * arr.length)]; }
