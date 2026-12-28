import { L, _LANG } from "./i18n.js";
import { localDate } from "./utils.js";

// ── MoviesView ────────────────────────────────────────────────────────────────

export const PLATFORMS = ["Netflix","Prime Video","Disney+","Apple TV+","Max","Canal+","Crunchyroll","Arte","Play Suisse","RTS","YouTube","Cinéma","DVD / Blu-ray"];
export const MOVIE_COL = "#fb7185";
export function movieStatus(m) { return m.status || (m.done ? "done" : "towatch"); }
export function movieStatusLabel(st, type) {
    if (st === "towatch")  return L("À voir", "To watch");
    if (st === "watching") return L("En cours", "Watching");
    if (st === "dropped")  return L("Abandonnée", "Dropped");
    return type === "series" ? L("Terminée", "Finished") : L("Vu", "Seen");
}
export function fmtShortDate(dk) {
    if (!dk) return "";
    return localDate(dk).toLocaleDateString(_LANG==="fr"?"fr-FR":"en-US", { day:"numeric", month:"short" });
}
// A heart given (or taken back) by hand wins; otherwise a top rating is enough.
export const isFavourite = m => m.fav ?? (m.rating || 0) >= 4.5;

// Colours and drawing of a poster without a picture: always the same for a given title
const LOOKS = [["#5b1a38", "#d98fa9", "#2a0716", "#fff1ea"], ["#f2b89a", "#c9607f", "#6e1f42", "#3d0f20"], ["#3b2a56", "#c77f9d", "#1d1230", "#fbe9ee"], ["#f7dcd3", "#e8a0b4", "#8c2855", "#4a1024"], ["#22454a", "#e3b08a", "#102a2e", "#fdf0df"], ["#7a2d2a", "#efb77a", "#3f1213", "#fff0dc"], ["#ecd3a0", "#d98a7a", "#7a3b63", "#4a1830"]];
export function posterLook(id) {
    const h = [...String(id)].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 11), [sky, glow, land, ink] = LOOKS[h % LOOKS.length];
    return { sky, glow, land, ink, scene:(h >>> 5) % 5 };
}
