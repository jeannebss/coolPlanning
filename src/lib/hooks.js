import { useEffect, useState } from "react";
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

// ← → turn the pages of a book, except while typing or when something is open on top of it.
export function useBookKeys(spread, last, go) {
    useEffect(() => {
        const onKey = e => {
            const step = { ArrowRight:2, ArrowLeft:-2 }[e.key], to = spread + step;
            if (!step || e.defaultPrevented || e.ctrlKey || e.altKey || e.metaKey || e.shiftKey || to < 0 || to > last) return;
            if (e.target.closest?.("input,textarea,select,[contenteditable]") || document.querySelector('[aria-modal="true"]')) return;
            e.preventDefault();
            go(to);
        };
        window.addEventListener("keydown", onKey);
        return () => window.removeEventListener("keydown", onKey);
    });
}
