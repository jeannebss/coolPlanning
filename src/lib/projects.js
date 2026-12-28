// Minutes of focus → "45 min", "2 h 15"
export const focusLabel = m => (m >= 60 ? `${Math.floor(m / 60)} h${m % 60 ? ` ${String(Math.round(m % 60)).padStart(2, "0")}` : ""}` : `${Math.round(m)} min`);
