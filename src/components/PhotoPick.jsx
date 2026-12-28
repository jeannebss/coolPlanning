import { useState } from "react";
import { shrinkPhoto } from "../lib/goals.js";
import { L } from "../lib/i18n.js";

// ── "Add a photo" button: shrinks the image and checks there is room for it ───
// hasRoom(photo) → false when the browser storage is nearly full

export function PhotoPick({ photo, onPick, hasRoom, max = 560, style }) {
    const [err, setErr] = useState("");
    const pick = async e => {
        const f = e.target.files?.[0]; e.target.value = ""; if (!f) return;
        try {
            const src = await shrinkPhoto(f, max);
            if (hasRoom && !hasRoom(src)) { setErr(L("Il n'y a plus assez de place. Retire une autre photo d'abord.", "No room left. Remove another photo first.")); return; }
            setErr(""); onPick(src);
        } catch { setErr(L("Cette image ne s'ouvre pas. Essaie un JPG ou un PNG.", "This image can't be opened. Try a JPG or PNG.")); }
    };
    return (
        <span style={{ display:"inline-flex", gap:8, alignItems:"center", flexWrap:"wrap" }}>
            <label style={{ ...style, position:"relative", cursor:"pointer" }}>{photo ? L("Changer la photo", "Change photo") : L("Mettre une photo", "Add a photo")}<input type="file" accept="image/*" onChange={pick} style={{ position:"absolute", width:1, height:1, opacity:0 }} /></label>
            {photo && <button type="button" onClick={() => onPick("")} style={{ ...style, border:"none", background:"none", cursor:"pointer" }}>{L("Retirer", "Remove")}</button>}
            {err && <span role="alert" style={{ fontSize:12, color:"#b23a48" }}>{err}</span>}
        </span>
    );
}
