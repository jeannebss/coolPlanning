// ── Offline city search ───────────────────────────────────────────────────────
// src/data/cities.json: the 34k cities of more than 15,000 people from GeoNames
// (geonames.org, CC BY 4.0), as rows [name, country, lat, lon, population/1000,
// "other|names"]; other names (French ones included) only for big cities.
// Loaded on first search so it never weighs on the rest of the app.

let cache = null;
export async function loadCities() {
    if (!cache) cache = (await import("../data/cities.json")).default;
    return cache;
}

const norm = s => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

// Best matches first: exact name, then names starting with the query, then
// names containing it; bigger cities first within each group.
export function searchCities(list, query, max = 8) {
    const q = norm(query.trim());
    if (q.length < 2 || !list) return [];
    const res = [];
    for (const r of list) {
        let score = 0, label = r[0];
        const official = norm(r[0]);
        if (official === q) score = 4;   // the real name beats a nickname of another city
        else if (official.startsWith(q)) score = 2;
        else if (official.includes(q)) score = 1;
        if (score < 4 && r[5]) {
            for (const alt of r[5].split("|")) {
                const a = norm(alt);
                const s = a === q ? 3 : a.startsWith(q) ? 2 : 0;
                if (s > score) { score = s; label = alt; }
            }
        }
        if (score) res.push({ score, pop:r[4], name:label, official:r[0], cc:r[1], lat:r[2], lon:r[3] });
    }
    res.sort((a, b) => b.score - a.score || b.pop - a.pop);
    return res.slice(0, max);
}

// The closest listed city to a point picked on the globe (to suggest a name).
export function nearestCity(list, lon, lat) {
    const rad = Math.PI / 180, cl = Math.cos(lat * rad);
    let best = null, bestD = Infinity;
    for (const r of list) {
        const dx = (r[3] - lon) * cl, dy = r[2] - lat, d = dx * dx + dy * dy;
        if (d < bestD) { bestD = d; best = r; }
    }
    return best && { name:best[0], cc:best[1], lat:best[2], lon:best[3], km: Math.sqrt(bestD) * 111 };
}
