// ── Books: reading list, page progress, ratings and reviews ───────────────────
// data.books        [{ id, title, author, total, page, status, rating, review, color, addedAt, startedAt, finishedAt }]
// data.readingLog   { "YYYY-MM-DD": pagesReadThatDay }
// settings.currentBook  id of the book shown on the home page
// settings.pagesGoal    pages a day (default 20)

export const PAGES_GOAL = 20;

// cover colours, picked to sit well with the bordeaux / rosé palette
export const COVERS = ["#8c2855", "#c97a9a", "#6e1f42", "#b8924a", "#d98fa9", "#7a4a5e", "#a8546f", "#c9a86a"];
export const coverOf = b => b.color || COVERS[[...(b.title || "")].reduce((n, c) => n + c.charCodeAt(0), 0) % COVERS.length];

export const currentBook = (books, settings) => {
    const reading = books.filter(b => b.status === "reading");
    return reading.find(b => b.id === settings?.currentBook) || reading[0] || null;
};

// Move a book forward (or back) by n pages and log the pages read today.
// Reaching the last page marks the book as read.
export function addPages(data, id, n, dk) {
    const books = data.books || [];
    const b = books.find(x => x.id === id);
    if (!b) return data;
    const max = b.total > 0 ? b.total : Infinity;
    const page = Math.max(0, Math.min(max, (b.page || 0) + n));
    const delta = page - (b.page || 0);
    if (!delta) return data;
    const done = b.total > 0 && page >= b.total;
    const log = { ...(data.readingLog || {}) };
    log[dk] = Math.max(0, (log[dk] || 0) + delta);
    return {
        ...data,
        readingLog: log,
        books: books.map(x => x.id !== id ? x : {
            ...x, page,
            status: done ? "read" : x.status === "toread" ? "reading" : x.status,
            startedAt: x.startedAt || dk,
            finishedAt: done ? (x.finishedAt || dk) : x.finishedAt,
        }),
    };
}

export const pagesOn = (data, dk) => data.readingLog?.[dk] || 0;
