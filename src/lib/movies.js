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
