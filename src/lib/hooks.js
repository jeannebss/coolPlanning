import { useState } from "react";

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
