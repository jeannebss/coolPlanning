import { addDaysKey, dowOf } from "./agenda.js";
import { L } from "./i18n.js";

// ── Quick add: one sentence → several entries ─────────────────────────────────
// Plain text parsing (FR + EN), everything stays local. Returns a list of actions:
//   { kind:"task", text, dk }               { kind:"event", title, date, time, repeat }
//   { kind:"water", n }                      { kind:"sleep", h }
//   { kind:"habit", id }                     { kind:"shopping", items:[…] }
//   { kind:"note", text }                    { kind:"todo", text }
//   { kind:"expense", amount, currency, description, category }
//   { kind:"movie", title, type }            { kind:"soft" }      { kind:"mood", v }

const norm = s => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[’']/g, "'");
const cap  = s => { s = s.trim(); return s.charAt(0).toUpperCase() + s.slice(1); };

const DOW = { lundi:0, lun:0, monday:0, mon:0, mardi:1, mar:1, tuesday:1, tue:1, tues:1, mercredi:2, mer:2, wednesday:2, wed:2,
    jeudi:3, jeu:3, thursday:3, thu:3, thurs:3, vendredi:4, ven:4, friday:4, fri:4, samedi:5, sam:5, saturday:5, sat:5, dimanche:6, dim:6, sunday:6, sun:6 };
const DOW_RX = /\b(lundi|mardi|mercredi|jeudi|vendredi|samedi|dimanche|lun|mar|mer|jeu|ven|sam|dim|monday|tuesday|wednesday|thursday|friday|saturday|sunday|mon|tues|tue|wed|thurs|thu|fri|sat|sun)s?\b/g;
const MONTHS = { janvier:0, janv:0, jan:0, january:0, fevrier:1, fevr:1, fev:1, feb:1, february:1, mars:2, march:2, avril:3, avr:3, apr:3, april:3, mai:4, may:4,
    juin:5, june:5, jun:5, juillet:6, juil:6, july:6, jul:6, aout:7, august:7, aug:7, septembre:8, sept:8, sep:8, september:8, octobre:9, oct:9, october:9,
    novembre:10, nov:10, november:10, decembre:11, dec:11, december:11 };
const MONTH_RX = new RegExp(`\\b(\\d{1,2})(?:er)?\\s+(${Object.keys(MONTHS).join("|")})\\b\\.?`);
const DAY_NAMES = () => L("lun,mar,mer,jeu,ven,sam,dim", "Mon,Tue,Wed,Thu,Fri,Sat,Sun").split(",");

function parseTime(s) {
    let m = s.match(/\b(\d{1,2})\s*h\s*(\d{2})?\b/);                       // 16h, 16h30, 16 h
    if (m && +m[1] < 24) return { time: `${m[1].padStart(2,"0")}:${m[2] || "00"}`, raw: m[0] };
    m = s.match(/\b(\d{1,2}):(\d{2})\b/);                                   // 16:30
    if (m && +m[1] < 24) return { time: `${m[1].padStart(2,"0")}:${m[2]}`, raw: m[0] };
    m = s.match(/\b(\d{1,2})(?::(\d{2}))?\s*(am|pm)\b/);                    // 4pm
    if (m && +m[1] <= 12) { let h = +m[1] % 12; if (m[3] === "pm") h += 12; return { time: `${String(h).padStart(2,"0")}:${m[2] || "00"}`, raw: m[0] }; }
    m = s.match(/\bat\s+(\d{1,2})\b(?!\s*(?:min|h\b))/);                    // at 6
    if (m && +m[1] < 24) { let h = +m[1]; if (h >= 1 && h <= 7) h += 12; return { time: `${String(h).padStart(2,"0")}:00`, raw: m[0] }; }
    return null;
}

function parseDate(s, today) {
    if (/\b(apres[- ]demain|day after tomorrow)\b/.test(s)) return addDaysKey(today, 2);
    if (/\b(demain|tomorrow)\b/.test(s)) return addDaysKey(today, 1);
    if (/\b(aujourd'hui|ce soir|ce matin|today|tonight)\b/.test(s)) return today;
    let m = s.match(MONTH_RX);
    if (m) return futureDate(today, MONTHS[m[2]], +m[1]);
    m = s.match(/\b(\d{1,2})[/.](\d{1,2})\b/);
    if (m && +m[2] >= 1 && +m[2] <= 12) return futureDate(today, +m[2] - 1, +m[1]);
    m = s.match(/\b(?:le|on the)\s+(\d{1,2})(?:er|st|nd|rd|th)?\b(?!\s*(?:h\b|:))/);
    if (m && +m[1] >= 1 && +m[1] <= 31) {
        const [y, mo] = today.split("-").map(Number);
        let dk = `${y}-${String(mo).padStart(2,"0")}-${String(+m[1]).padStart(2,"0")}`;
        if (dk < today) dk = futureDate(today, mo % 12, +m[1], mo === 12 ? y + 1 : y);
        return dk;
    }
    m = [...s.matchAll(DOW_RX)][0];
    if (m) { const w = DOW[m[1]]; return addDaysKey(today, (w - dowOf(today) + 7) % 7); }
    return null;
}
function futureDate(today, month, day, year) {
    const y = year ?? +today.slice(0, 4);
    let dk = `${y}-${String(month + 1).padStart(2,"0")}-${String(day).padStart(2,"0")}`;
    if (year == null && dk < today) dk = `${y + 1}-${dk.slice(5)}`;
    return dk;
}

function parseRepeat(s) {
    if (/\b(tous les jours|chaque jour|quotidien(ne)?|every day|daily)\b/.test(s)) return [0,1,2,3,4,5,6];
    if (/\b(en semaine|weekdays)\b/.test(s)) return [0,1,2,3,4];
    if (/\b(le week-?end|les week-?ends|weekends)\b/.test(s)) return [5,6];
    if (/\b(tous les|toutes les|chaque|every|each)\b/.test(s)) {
        const days = [...new Set([...s.matchAll(DOW_RX)].map(m => DOW[m[1]]))].sort();
        return days.length ? days : null;
    }
    return null;
}

const STRIP_WORDS = /\b(aujourd'hui|apres[- ]demain|demain|ce soir|ce matin|today|tonight|tomorrow|tous les jours|chaque jour|tous les|toutes les|chaque|every day|every|each|daily|en semaine|weekdays|le week-?end|weekends|a|à|at|on|le|la|les|et|and|de|du)\b/gi;
function cleanTitle(original, tm) {
    let s = original;
    if (tm) s = s.replace(new RegExp(tm.raw.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i"), " ");
    s = s.replace(new RegExp(MONTH_RX.source, "i"), " ").replace(/\b\d{1,2}[/.]\d{1,2}\b/, " ").replace(/\b(le|on the)\s+\d{1,2}(er|st|nd|rd|th)?\b/i, " ");
    s = s.replace(new RegExp(DOW_RX.source, "gi"), " ");
    // remove connecting words only at the edges ("dentiste à" → "dentiste")
    let prev;
    do { prev = s; s = s.replace(/\s+/g, " ").trim().replace(new RegExp(`^(${STRIP_WORDS.source})\\s*`, "i"), "").replace(new RegExp(`\\s*(${STRIP_WORDS.source})$`, "i"), "").replace(/^(?:à|a)\s+/i, "").replace(/\s+(?:à|a)$/i, "").replace(/^[\s,.;:–-]+|[\s,.;:–-]+$/g, ""); } while (prev !== s);
    s = s.replace(/\b(aujourd'hui|demain|apres-demain|après-demain|tomorrow|today|tous les jours|every day|daily)\b/gi, " ").replace(/\s+/g, " ").trim();
    return cap(s || original);
}

const EXPENSE_CATS = [
    [/\b(resto|restaurant|cafe|café|courses|migros|coop|lidl|aldi|denner|manger|lunch|dinner|diner|dejeuner|pizza|sushi|food|groceries|boulangerie)\b/, "bouffe"],
    [/\b(train|cff|sbb|bus|metro|tram|essence|uber|taxi|billet|ticket|parking)\b/, "transport"],
    [/\b(loyer|rent|charges|electricite)\b/, "logement"],
    [/\b(netflix|spotify|abonnement|subscription|forfait|swisscom|salt|sunrise)\b/, "abonnements"],
    [/\b(pharmacie|medecin|docteur|dentiste|sante|pharmacy|doctor)\b/, "sante"],
    [/\b(livre|cours|epfl|polycopie|book|tuition)\b/, "etudes"],
    [/\b(cinema|concert|bar|soiree|sortie|cine|movie|party|verre)\b/, "loisirs"],
];

export function parseQuickAdd(text, { today, day, habits = [], budgetCats = [] }) {
    const out = [];
    const chunks = text.split(/\s*(?:[;\n]|,(?!\d)|\bpuis\b|\bthen\b|\band then\b)\s*/i).map(c => c.trim()).filter(Boolean);
    for (const raw of chunks) {
        const s = norm(raw);
        let m;

        if ((m = raw.match(/^(?:note|idee|idée|idea|pensee|pensée)s?\s*[:-]?\s+(.+)/i))) { out.push({ kind:"note", text:cap(m[1]) }); continue; }
        if ((m = raw.match(/^(?:todo|to-do|un jour|someday|backlog)\s*[:-]?\s+(.+)/i))) { out.push({ kind:"todo", text:cap(m[1]) }); continue; }
        if ((m = raw.match(/^(film|movie|serie|série|series|show)\s*[:-]?\s+(.+)/i))) {
            out.push({ kind:"movie", title:cap(m[2]), type: /^(film|movie)$/i.test(m[1]) ? "movie" : "series" }); continue;
        }

        // expense: "resto 25 chf", "12.50€ pharmacie"
        m = s.match(/(\d+(?:[.,]\d{1,2})?)\s*(chf|fr\.?|francs?|€|eur|euros?)(?=\s|$)/) || s.match(/(?:^|\s)(chf|€)\s*(\d+(?:[.,]\d{1,2})?)/);
        if (m) {
            const amtStr = /\d/.test(m[1]) ? m[1] : m[2], cur = /\d/.test(m[1]) ? m[2] : m[1];
            const amount = parseFloat(amtStr.replace(",", "."));
            if (amount > 0) {
                const desc = raw.replace(/(\d+(?:[.,]\d{1,2})?)\s*(chf|fr\.?|francs?|€|eur|euros?)(?=\s|$)/i, " ").replace(/(?:^|\s)(chf|€)\s*\d+(?:[.,]\d{1,2})?/i, " ").replace(/\s+/g, " ").trim();
                let category = (EXPENSE_CATS.find(([rx]) => rx.test(s)) || [null, "autre"])[1];
                if (budgetCats.length && !budgetCats.includes(category)) category = budgetCats.includes("autre") ? "autre" : budgetCats[0];
                out.push({ kind:"expense", amount, currency: /€|eur/.test(cur) ? "EUR" : "CHF", description: cap(desc || L("Dépense","Expense")), category });
                continue;
            }
        }

        // sleep: "dormi 7h30", "slept 7.5 hours", "7h de sommeil"
        if ((m = s.match(/\b(?:dormi|slept|nuit de|sommeil)\s+(\d+)(?:\s*h\s*(\d{2})|[.,](\d+))?|(\d+(?:[.,]\d+)?)\s*h(?:eures?|ours?|rs?)?\s+(?:de\s+|of\s+)?(?:sommeil|sleep)/))) {
            const h = m[1] ? +m[1] + (m[2] ? +m[2] / 60 : m[3] ? parseFloat("0." + m[3]) : 0) : parseFloat(m[4].replace(",", "."));
            out.push({ kind:"sleep", h: Math.min(14, Math.round(h * 2) / 2) }); continue;
        }
        // habit: "vitamines prises", "lecture faite", or just the habit's name
        const words = h => norm(h.text).split(/[^a-z0-9]+/).filter(w => w.length >= 4);
        const hab = habits.find(h => words(h).some(w => s.includes(w)) || norm(h.text) === s);
        if (hab && (/\b(faite?s?|prise?s?|lue?s?|finie?s?|done|took|did|read|finished|ok|check)\b/.test(s) || norm(hab.text) === s)) { out.push({ kind:"habit", id:hab.id, text:hab.text }); continue; }

        const tm = parseTime(s), dt = parseDate(s, today), rep = parseRepeat(s);

        if (!tm && !rep) {
            // shopping: "acheter lait et œufs", "buy milk"
            if ((m = raw.match(/^(?:acheter|achète|achete|courses\s*:|buy|get|grab|pick up)\s+(.+)/i))) {
                const items = m[1].split(/\s*(?:,|\bet\b|\band\b|&|\+)\s*/i).map(cap).filter(Boolean);
                out.push({ kind:"shopping", items }); continue;
            }
            // water: "2 verres d'eau", "+1 eau", "water"
            if (/\b(eau|water|verres?|glass(es)?|gourdes?|bottles?)\b/.test(s) && !/\b(acheter|buy)\b/.test(s)) {
                m = s.match(/([+-]?\d+)\s*(?:grands?\s+)?(?:verres?|glass(?:es)?|gourdes?|bottles?|cups?|l\b)?/);
                out.push({ kind:"water", n: m ? +m[1] : 1 }); continue;
            }
            // mood → gentle day
            if (/\b(fatiguee?|crevee?|epuisee?|stressee?|malade|deborde|debordee|tired|exhausted|stressed|sick|overwhelmed|rough day|journee difficile)\b/.test(s)) { out.push({ kind:"soft" }); continue; }
            if (/\b(en forme|super journee|motivee?|heureuse|heureux|great day|energized|feeling great|happy)\b/.test(s)) { out.push({ kind:"mood", v:5 }); continue; }
        }

        const title = cleanTitle(raw, tm);
        if (tm || rep) {
            const date = rep ? (dt && dt > today ? dt : today) : (dt || day);
            out.push({ kind:"event", title, date, time: tm?.time || "", repeat: rep });
        } else {
            out.push({ kind:"task", text: title, dk: dt || day });
        }
    }
    return out;
}

// Human-readable line for the "Noted" card
export function describeAction(a, { today, fmtDay }) {
    const when = dk => dk === today ? L("aujourd'hui","today") : dk === addDaysKey(today,1) ? L("demain","tomorrow") : fmtDay(dk);
    switch (a.kind) {
        case "task":     return { icon:"✓", text:`${a.text} → ${when(a.dk)}` };
        case "event":    return { icon:"◷", text:`${a.title} → ${a.repeat ? (a.repeat.length===7 ? L("tous les jours","every day") : L("chaque ","every ") + a.repeat.map(i=>DAY_NAMES()[i]).join(", ")) : when(a.date)}${a.time ? ", " + a.time : ""}` };
        case "water":    return { icon:"💧", text: L(`Eau ${a.n>=0?"+":""}${a.n}`, `Water ${a.n>=0?"+":""}${a.n}`) };
        case "sleep":    return { icon:"☾", text: L(`Nuit : ${a.h} h`, `Sleep: ${a.h} h`) };
        case "habit":    return { icon:"✓", text: L(`${a.text} cochée`, `${a.text} ticked`) };
        case "shopping": return { icon:"🛒", text: L("Courses : ","Groceries: ") + a.items.join(", ") };
        case "note":     return { icon:"✎", text: L("Note : ","Note: ") + a.text };
        case "todo":     return { icon:"📌", text: "To-Do : " + a.text };
        case "expense":  return { icon:"💰", text: `${a.description} · ${a.amount.toFixed(2)} ${a.currency}` };
        case "movie":    return { icon:"🎬", text: `${a.type==="movie" ? L("Film","Movie") : L("Série","Series")} : ${a.title}` };
        case "soft":     return { icon:"☁", text: L("Journée douce activée : 3 tâches, pas plus","Gentle day on: three tasks, no more") };
        case "mood":     return { icon:"☀", text: L("Humeur : au top","Mood: great") };
        default:         return { icon:"·", text:"" };
    }
}
