import { _LANG, tr } from "./i18n.js";

export function generatePDFHtml(data) {
    const today = new Date().toLocaleDateString(_LANG==="fr"?"fr-FR":"en-US",{weekday:"long",day:"numeric",month:"long",year:"numeric"});
    const allDayGoals = Object.values(data.days||{}).flatMap(d=>d.goals||[]);
    const totalTasks = allDayGoals.length, doneTasks = allDayGoals.filter(g=>g.done).length;
    const journalEntries = Object.entries(data.journal||{}).filter(([,tx])=>tx.trim()).sort(([a],[b])=>b.localeCompare(a)).slice(0,30);
    const reviews = Object.entries(data.weekReviews||{}).filter(([,r])=>r.q1||r.q2||r.q3||r.q4).sort(([a],[b])=>b.localeCompare(a)).slice(0,10);
    const esc = s => String(s||"").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;");
    return `<!DOCTYPE html><html lang="${_LANG==="fr"?"fr":"en"}"><head><meta charset="UTF-8"><title>CoolPlanning — Export</title>
<style>body{font-family:Georgia,serif;max-width:800px;margin:40px auto;padding:0 20px;color:#1a1a2e;font-size:14px;line-height:1.7}h1{color:#6d28d9;font-size:28px;margin-bottom:4px}.sub{color:#666;margin-bottom:32px;font-size:13px}h2{color:#5b21b6;font-size:18px;margin-top:36px;border-bottom:2px solid #ede9fe;padding-bottom:8px}h3{color:#7c3aed;font-size:15px;margin:20px 0 8px}.stats{display:flex;gap:20px;flex-wrap:wrap;margin:16px 0}.stat{background:#f5f3ff;border-radius:10px;padding:12px 18px;text-align:center}.sv{font-size:28px;font-weight:800;color:#6d28d9}.sl{font-size:11px;color:#666}.entry{margin:16px 0;padding:14px 18px;background:#fafaf9;border-radius:8px;border-left:3px solid #8b5cf6}.ed{font-size:11px;color:#888;font-weight:600;text-transform:uppercase;margin-bottom:6px}.et{white-space:pre-wrap;color:#333}.review{margin:16px 0;padding:14px 18px;background:#fff7ed;border-radius:8px;border-left:3px solid #f97316}.ql{font-size:11px;font-weight:700;color:#f97316;margin-bottom:4px;margin-top:10px}.qt{color:#333;font-size:13px;white-space:pre-wrap}@media print{body{margin:20px}}</style>
</head><body>
<h1>🎯 CoolPlanning</h1><div class="sub">${tr("pdf_export_of")} ${esc(today)}</div>
<h2>${tr("pdf_stats")}</h2><div class="stats"><div class="stat"><div class="sv">${totalTasks}</div><div class="sl">${tr("pdf_total_tasks")}</div></div><div class="stat"><div class="sv">${doneTasks}</div><div class="sl">${tr("pdf_done_tasks")}</div></div><div class="stat"><div class="sv">${totalTasks>0?Math.round(doneTasks/totalTasks*100):0}%</div><div class="sl">${tr("pdf_rate")}</div></div><div class="stat"><div class="sv">${journalEntries.length}</div><div class="sl">${tr("pdf_journal_count")}</div></div></div>
${journalEntries.length?`<h2>📝 Journal</h2>${journalEntries.map(([dk,tx])=>`<div class="entry"><div class="ed">${new Date(dk+"T12:00:00").toLocaleDateString(_LANG==="fr"?"fr-FR":"en-US",{weekday:"long",day:"numeric",month:"long",year:"numeric"})}</div><div class="et">${esc(tx)}</div></div>`).join("")}`:""}
${reviews.length?`<h2>${tr("pdf_reviews_title")}</h2>${reviews.map(([wk,r])=>`<div class="review"><h3>${tr("pdf_week_of")} ${new Date(wk+"T12:00:00").toLocaleDateString(_LANG==="fr"?"fr-FR":"en-US",{day:"2-digit",month:"long",year:"numeric"})}</h3>${r.q1?`<div class="ql">${tr("pdf_accomplished")}</div><div class="qt">${esc(r.q1)}</div>`:""}${r.q2?`<div class="ql">${tr("pdf_worked")}</div><div class="qt">${esc(r.q2)}</div>`:""}${r.q3?`<div class="ql">${tr("pdf_differently")}</div><div class="qt">${esc(r.q3)}</div>`:""}${r.q4?`<div class="ql">${tr("pdf_next_prio")}</div><div class="qt">${esc(r.q4)}</div>`:""}</div>`).join("")}`:""}
</body></html>`;
}
