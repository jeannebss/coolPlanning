import { dayShines } from "./agenda.js";
import { progressOf } from "./goals.js";
import { L } from "./i18n.js";

// ── The film of the year: scenes built from what the app already knows ────────
// data.filmPhotos [{ id, year, date, caption, src }]     photos added for the film (kept on this computer)
// settings.filmHidden { [part]: true }                    parts switched off by the user

export const MAX_FILM_PHOTOS = 24;
const MAX_CHARS = 4_000_000;   // the browser keeps about 5 million characters; leave some room
export const hasPhotoRoom = data => JSON.stringify(data).length < MAX_CHARS;

export const FILM_PARTS = () => [["goals", L("Objectifs", "Goals")], ["books", L("Livres", "Books")], ["trips", L("Voyages", "Trips")], ["movies", L("Films", "Movies")], ["numbers", L("Petites victoires", "Small wins")], ["alive", L("Moments vivants", "Alive moments")], ["photos", L("Mes photos", "My photos")]];

// In December the film to prepare is already next year's.
export const filmYear = (now = new Date()) => now.getFullYear() + (now.getMonth() === 11 ? 1 : 0);

const plural = (n, one, many) => `${n} ${n > 1 ? many : one}`;
const best = list => [...list].sort((a, b) => (b.rating || 0) - (a.rating || 0))[0];

// scene = { id, part, kicker, title, big, lines, photo, theme }
export function buildScenes(data, year, today) {
    const y = String(year), hidden = data.settings?.filmHidden || {};
    const inYear = dk => (dk || "").startsWith(y);
    const out = [];
    const goals = data.longGoals || [];
    const achieved = goals.filter(g => inYear(g.doneAt));
    const wished = goals.filter(g => !g.doneAt && (!g.start || g.start <= `${y}-12-31`) && (!g.due || g.due >= `${y}-01-01`));

    achieved.forEach(g => out.push({ id:`done-${g.id}`, part:"goals", kicker:L("Tu l'as fait", "You did it"), title:g.title, lines:g.why ? [g.why] : [], photo:g.photo, theme:g.theme }));
    if (wished.length) out.push({ id:"wished", part:"goals", kicker: achieved.length ? L("Et en chemin", "And on the way") : L("Tes objectifs", "Your goals"), title:L("Ce qui te fait avancer", "What keeps you going"), lines:wished.slice(0, 5).map(g => `${g.title} · ${progressOf(g, data).pct} %`), photo:wished.find(g => g.photo)?.photo, theme:"travel" });

    const read = (data.books || []).filter(b => b.status === "read" && inYear(b.finishedAt));
    const pages = Object.entries(data.readingLog || {}).filter(([dk]) => inYear(dk)).reduce((n, [, v]) => n + v, 0);
    if (read.length || pages) {
        const top = best(read);
        out.push({ id:"books", part:"books", kicker:L("Tes lectures", "Your reading"), big: read.length || pages, title: read.length ? L(read.length > 1 ? "livres terminés" : "livre terminé", read.length > 1 ? "books finished" : "book finished") : L("pages lues", "pages read"),
            lines:[top?.rating ? L(`Ton préféré : ${top.title}`, `Your favourite: ${top.title}`) : "", read.length && pages ? L(`${pages} pages lues`, `${pages} pages read`) : ""].filter(Boolean), theme:"study" });
    }

    const trips = (data.travel?.trips || []).filter(x => inYear(x.start) && (x.end || x.start) < today).sort((a, b) => a.start.localeCompare(b.start));
    if (trips.length) out.push({ id:"trips", part:"trips", kicker:L("Loin de ton bureau", "Away from your desk"), big:trips.length, title:L(trips.length > 1 ? "voyages" : "voyage", trips.length > 1 ? "trips" : "trip"), lines:trips.slice(0, 5).map(x => x.title || x.place || x.country), theme:"travel" });

    const seen = (data.movies || []).filter(m => m.done && inYear(m.seenAt));
    if (seen.length) { const top = best(seen); out.push({ id:"movies", part:"movies", kicker:L("Soirées écran", "Screen nights"), big:seen.length, title:L("films et séries vus", "movies and shows watched"), lines: top?.rating ? [L(`Ton coup de cœur : ${top.title}`, `Your favourite: ${top.title}`)] : [], theme:"create" }); }

    const mins = Object.entries(data.pomodoro || {}).filter(([dk]) => inYear(dk)).reduce((n, [, v]) => n + (Array.isArray(v) ? v.reduce((a, x) => a + (x.mins || 0), 0) : +v || 0), 0);
    const ticks = Object.entries(data.habits?.days || {}).filter(([dk]) => inYear(dk)).reduce((n, [, v]) => n + (v.done || []).length, 0);
    const dayKeys = [...new Set([...Object.keys(data.days || {}), ...Object.keys(data.habits?.days || {})])].filter(dk => inYear(dk) && dk <= today);
    const tasks = dayKeys.reduce((n, dk) => n + (data.days?.[dk]?.goals || []).filter(g => g.done).length, 0);
    const stars = dayKeys.filter(dk => dayShines(data, dk)).length;
    const wins = [tasks && plural(tasks, L("tâche faite", "task done"), L("tâches faites", "tasks done")), ticks && plural(ticks, L("habitude cochée", "habit ticked"), L("habitudes cochées", "habits ticked")), mins >= 60 && L(`${Math.round(mins / 60)} h de focus`, `${Math.round(mins / 60)} h of focus`)].filter(Boolean);
    if (wins.length) out.push({ id:"numbers", part:"numbers", kicker:L("Jour après jour", "Day after day"), ...(stars ? { big:stars, title:L(stars > 1 ? "jours qui ont brillé" : "jour qui a brillé", stars > 1 ? "days that shone" : "day that shone") } : { title:L("Tes petites victoires", "Your small wins") }), lines:wins, theme:"health" });

    const alive = (data.alive || []).filter(a => inYear(a.date));
    // spread over the year rather than the last three
    [...new Set([0, Math.floor(alive.length / 2), alive.length - 1])].filter(i => alive[i]).forEach(i => out.push({ id:`alive-${alive[i].id}`, part:"alive", kicker:L("Un moment vivant", "A moment that felt alive"), quote:alive[i].text, title:"", lines:[], theme:"self", date:alive[i].date }));

    const scenes = out.filter(x => !hidden[x.part]);
    const photos = hidden.photos ? [] : (data.filmPhotos || []).filter(p => p.year === year).sort((a, b) => (a.date || "").localeCompare(b.date || ""))
        .map(p => ({ id:`photo-${p.id}`, part:"photos", kicker:"", title:p.caption || "", lines:[], photo:p.src, date:p.date, theme:"self" }));

    // slip the photos in between the other scenes, evenly
    const mixed = [], slots = scenes.length + 1;
    let k = 0;
    for (let i = 0; i < slots; i++) {
        const upTo = Math.round((i + 1) * photos.length / slots);
        while (k < upTo) mixed.push(photos[k++]);
        if (scenes[i]) mixed.push(scenes[i]);
    }
    const over = today > `${y}-12-31` || today >= `${y}-12-01`;
    return {
        content:mixed.length,
        over,
        scenes:[
            { id:"intro", kicker:L("Le film de ton année", "The film of your year"), big:y, title:data.settings?.name || "", lines:[], theme:"travel", photo:"" },
            ...mixed,
            { id:"outro", kicker: over ? L("Merci pour cette année", "Thank you for this year") : L("La suite s'écrit encore", "Still being written"), title: over ? L(`Et ${year + 1}, tu la rêves comment ?`, `How do you dream ${year + 1}?`) : L("À toi de jouer", "Over to you"), lines:[], theme:"self" },
        ],
    };
}
