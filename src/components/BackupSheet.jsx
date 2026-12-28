import { useEffect, useState } from "react";
import { PaperSheet } from "./PaperSheet.jsx";
import { L, _LANG } from "../lib/i18n.js";
import { FONT_EM } from "../lib/theme.js";

// ── Second copy of the data, on a USB stick or in another folder ──────────────
// settings.backupDir = the folder. The local server does the copying (see vite.config.js).

const post = body => fetch("/api/backup", { method:"POST", headers:{ "Content-Type":"application/json" }, body:JSON.stringify(body) }).then(r => r.json()).catch(() => ({ error:"offline" }));

export function BackupSheet({ dir, onDir, onClose }) {
    const [path, setPath] = useState(dir || "");
    const [info, setInfo] = useState(null);      // { drives, available, last }
    const [msg, setMsg] = useState(null);        // { ok, text }
    const [busy, setBusy] = useState(false);
    useEffect(() => {
        let on = true;
        fetch(`/api/backup`).then(r => r.json()).then(x => { if (on) setInfo(x); }).catch(() => {});
        return () => { on = false; };
    }, []);
    const run = async p => {
        const clean = p.trim().replace(/^"|"$/g, "");      // Windows "Copy as path" adds quotes
        if (!clean) return;
        setPath(clean); setBusy(true);
        const r = await post({ dir:clean });
        setBusy(false);
        if (r.ok) { onDir(clean); setInfo(x => ({ ...x, available:true, last:r.last })); }
        setMsg(r.ok ? { ok:true, text:L("C'est copié. La suite se fera toute seule.", "Copied. From now on it happens by itself.") }
            : { text: r.error === "missing" ? L("Je ne trouve pas ce dossier. La clé est-elle branchée ?", "I can't find this folder. Is the stick plugged in?")
                : r.error === "same" ? L("C'est le dossier de l'app. Choisis-en un autre, sinon la copie partirait avec.", "That's the app's own folder. Pick another one, or the copy would be lost with it.")
                    : r.error === "path" ? L("Il me faut le chemin complet, par exemple E:\\ ou D:\\Copies.", "I need the full path, for example E:\\ or D:\\Copies.")
                        : L("Je n'arrive pas à écrire dans ce dossier.", "I can't write in this folder.") });
    };
    const btn = main => ({ minHeight:40, padding:"0 16px", borderRadius:999, border: main ? "none" : "1px solid rgba(74,24,48,0.32)", background: main ? "#6e1f42" : "transparent", color: main ? "#fff" : "#4a1830", fontSize:14, fontWeight:600, cursor:"pointer" });
    const when = info?.last && new Date(info.last).toLocaleString(_LANG === "fr" ? "fr-FR" : "en-US", { weekday:"long", day:"numeric", month:"long", hour:"2-digit", minute:"2-digit" });
    return (
        <PaperSheet label={L("Copie de secours", "Backup copy")} onClose={onClose} width={520}>
            <div style={{ display:"grid", gap:16 }}>
                <h2 style={{ margin:0, font:`400 28px/1.15 ${FONT_EM}`, color:"#6e1f42" }}>{L("Copie de secours", "Backup copy")}</h2>
                <p style={{ margin:0, fontSize:14, lineHeight:1.55 }}>{L("Si ton ordi tombe en panne, tu retrouves tout sur une clé USB ou un autre disque. Rien ne part sur internet.", "If your computer dies, everything is still on a USB stick or another disk. Nothing goes on the internet.")}</p>
                {dir && <p style={{ margin:0, padding:"12px 14px", borderRadius:4, background: info && !info.available ? "#fbe3cf" : "#e3eedb", fontSize:14, lineHeight:1.5, overflowWrap:"anywhere" }}>
                    <b>{dir}</b><br />{!info ? "…" : [!info.available && L("Pas branchée en ce moment. La copie reprendra dès qu'elle revient.", "Not plugged in right now. Copies resume when it's back."), when ? L(`Dernière copie : ${when}`, `Last copy: ${when}`) : info.available && L("Pas encore de copie.", "No copy yet.")].filter(Boolean).join(" ")}
                </p>}
                {info?.drives?.length > 0 && <div style={{ display:"flex", gap:8, flexWrap:"wrap", alignItems:"center" }}>
                    <span style={{ fontSize:14 }}>{L("Disques branchés :", "Plugged-in drives:")}</span>
                    {info.drives.map(d => <button key={d} type="button" disabled={busy} onClick={() => run(d)} style={btn(false)}>{d}</button>)}
                </div>}
                <form onSubmit={e => { e.preventDefault(); run(path); }} style={{ display:"grid", gap:8 }}>
                    <label style={{ display:"grid", gap:6, fontSize:14 }}>{L("Ou un dossier de ton choix", "Or a folder of your choice")}
                        <input value={path} onChange={e => setPath(e.target.value)} placeholder="E:\Copies" style={{ padding:"11px 13px", borderRadius:8, border:"1px solid rgba(74,24,48,0.3)", background:"#fff", color:"#4a1830", fontSize:14, fontFamily:"inherit" }} />
                    </label>
                    <span style={{ fontSize:13, color:"#7c4a60" }}>{L("Dans l'explorateur : clic droit sur le dossier, « Copier en tant que chemin d'accès », puis colle ici.", "In the file explorer: right-click the folder, “Copy as path”, then paste it here.")}</span>
                    <div style={{ display:"flex", gap:8 }}>
                        <button type="submit" disabled={busy || !path.trim()} style={{ ...btn(true), opacity: path.trim() ? 1 : 0.5 }}>{dir && path === dir ? L("Copier maintenant", "Copy now") : L("Copier ici", "Copy here")}</button>
                        {dir && <button type="button" onClick={() => { onDir(""); setPath(""); setMsg(null); }} style={btn(false)}>{L("Arrêter les copies", "Stop copying")}</button>}
                    </div>
                </form>
                {msg && <p role="status" style={{ margin:0, fontSize:14, fontWeight:600, color: msg.ok ? "#2f6b45" : "#a52f42" }}>{msg.text}</p>}
            </div>
        </PaperSheet>
    );
}
