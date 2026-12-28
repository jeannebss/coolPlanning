import { useState } from "react";
import { FLIP_MS, reduced } from "./notebook.js";

// ── Shared hooks/components ────────────────────────────────────────────────────

// Drag-to-reorder boilerplate shared by GoalItem, HabitRow and MovieRow.
export function useDragReorder(idx, onReorder, dataKey = "text/plain") {
    const [dragOver, setDragOver] = useState(false);
    const dragProps = {
        draggable: true,
        onDragStart: e => e.dataTransfer.setData(dataKey, String(idx)),
        onDragOver: e => { e.preventDefault(); setDragOver(true); },
        onDragLeave: () => setDragOver(false),
        onDrop: e => { e.preventDefault(); setDragOver(false); const from = +e.dataTransfer.getData(dataKey); if (from !== idx) onReorder(from, idx); },
    };
    return { dragOver, dragProps };
}

// Page turn of a book. `spread` = index of the left page; go(to) turns to another one.
export function useFlip(spread, onSpread) {
    const [flip, setFlip] = useState(null);      // { dir, from, to }
    const go = to => {
        if (flip || to === spread) return;
        if (!reduced()) { setFlip({ dir: to > spread ? "next" : "prev", from:spread, to }); setTimeout(() => setFlip(null), FLIP_MS); }
        onSpread(to);
    };
    return { flip, go };
}
