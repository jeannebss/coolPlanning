const SCHEMA_VERSION = 1;
// A valid app-data payload is a plain object (not an array/string/number/null) — anything
// else means the persisted JSON was corrupted or came from an unrelated file.
export function isValidAppData(d) { return d !== null && typeof d === "object" && !Array.isArray(d); }

export const LS_KEY = "goalsAppV2";

export function load() {
    try {
        const parsed = JSON.parse(localStorage.getItem(LS_KEY) || "{}");
        return isValidAppData(parsed) ? parsed : {};
    } catch { return {}; }
}
// Every saved copy carries _savedAt so that, at startup, the most recent copy
// (local or file) wins.
export function stampData(d) { return { ...d, _savedAt: Date.now(), _schemaVersion: SCHEMA_VERSION }; }
// Local write is synchronous and immediate: nothing is lost if the tab/session closes.
export function writeLocal(d) {
    try { localStorage.setItem(LS_KEY, JSON.stringify(d)); return true; } catch { return false; }
}
// Remote write uses fetch (sendBeacon silently fails above ~64 KB). Resolves to true/false.
export function sendRemote(d) {
    return fetch("/api/save", { method:"POST", headers:{"Content-Type":"application/json"}, body:JSON.stringify(d) })
        .then(r => r.ok).catch(() => false);
}
// Stamp + save locally + send to file. Returns the stamped data (use it for setData).
export function save(d) {
    const stamped = stampData(d);
    writeLocal(stamped);
    sendRemote(stamped);
    return stamped;
}
// Migrations applied to any data loaded from storage / file / import.
export function migrateData(d) {
    if (!isValidAppData(d)) return d;
    // Course progress used to be stored by slot position (array) → now by slot id (object),
    // so deleting/reordering a slot no longer shifts the checkmarks.
    if (d.courseProgress && Array.isArray(d.courses)) {
        let changed = false;
        const cp = { ...d.courseProgress };
        for (const course of d.courses) {
            const weeks = cp[course.id];
            if (!weeks) continue;
            const nw = { ...weeks };
            for (const [wk, prog] of Object.entries(weeks)) {
                if (!Array.isArray(prog)) continue;
                const obj = {};
                (course.timetable || []).forEach((slot, i) => { if (prog[i]) obj[slot.id] = true; });
                nw[wk] = obj; changed = true;
            }
            cp[course.id] = nw;
        }
        if (changed) d = { ...d, courseProgress: cp };
    }
    // Before semesters existed, every course sat in one list. The first time, move those
    // courses into a history entry tied to no degree, so a new degree starts from zero.
    if (!Array.isArray(d.semesters)) {
        const courses = d.courses || [];
        if (courses.length) {
            const start = courses.map(c => c.semesterStart).filter(Boolean).sort()[0] || "";
            const y = start.slice(0, 4), m = Number(start.slice(5, 7));
            const name = y ? `${m >= 8 ? "Automne" : "Printemps"} ${y}` : "Anciens cours";
            d = { ...d, semesters:[{ id:"legacy", name, program:"", endedAt:start, courses, exams:d.exams || [], courseProgress:d.courseProgress || {} }],
                  courses:[], exams:[], courseProgress:{} };
        } else d = { ...d, semesters:[] };
    }
    return d;
}
export async function loadFromFile() {
    try {
        const res = await fetch("/api/load");
        if (!res.ok) return null;
        const text = await res.text();
        if (!text || text === "{}") return null;
        const parsed = JSON.parse(text);
        return isValidAppData(parsed) ? parsed : null;
    } catch { return null; }
}
