import { useEffect, useState } from "react";
import { ContribForm, ExpenseForm, FixedExpenseForm, RecurringExpenseForm, RecurringForm, ReimbForm } from "./BudgetForms.jsx";
import { EmptyState } from "./common.jsx";
import { BUDGET_I18N, exportBudgetCSV, genRecurring, genRecurringExpenses, getBudgetSemesters } from "../lib/budget.js";
import { BUDGET_CATS, BUDGET_CATS_DATA } from "../lib/categories.js";
import { L, _LANG, tr } from "../lib/i18n.js";
import { getMonthKey, getTodayKey, localDate, uid } from "../lib/utils.js";

// Stacked monthly spending by category vs the monthly budget (dashed line)
function BudgetVsActualChart({ expenses, budget, toD, fmt, t }) {
    const months = [];
    const d = new Date(); d.setDate(1);
    for (let i = 5; i >= 0; i--) { const m = new Date(d); m.setMonth(d.getMonth() - i); months.push(getMonthKey(m)); }
    const rows = months.map(mk => {
        const byCat = {};
        expenses.filter(e => e.date.startsWith(mk)).forEach(e => { byCat[e.category] = (byCat[e.category]||0) + toD(e.amount, e.inputCurrency); });
        return { mk, byCat, total:Object.values(byCat).reduce((a,b)=>a+b,0) };
    });
    const max = Math.max(budget, ...rows.map(r => r.total), 1) * 1.1;
    const H = 150;
    const loc = _LANG==="fr" ? "fr-FR" : "en-US";
    return (
        <div>
            <div style={{ display:"flex", alignItems:"flex-end", gap:10, height:H, position:"relative", padding:"0 4px", borderBottom:`1px solid ${t.divider}` }}>
                {budget > 0 && (
                    <div title={fmt(budget)} style={{ position:"absolute", left:0, right:0, bottom:budget/max*H, borderTop:"2px dashed rgba(148,163,184,0.7)", pointerEvents:"none" }}>
                        <span style={{ position:"absolute", right:0, top:-16, fontSize:9.5, color:t.textDim }}>{L("budget","budget")} {fmt(budget)}</span>
                    </div>
                )}
                {rows.map(r => {
                    const over = budget > 0 && r.total > budget;
                    return (
                        <div key={r.mk} title={`${fmt(r.total)}${budget>0?` / ${fmt(budget)}`:""}`}
                             style={{ flex:1, display:"flex", flexDirection:"column-reverse", height:"100%", justifyContent:"flex-start" }}>
                            {BUDGET_CATS_DATA.filter(c => r.byCat[c.id]).map(c => (
                                <div key={c.id} title={`${c.icon} ${_LANG==="fr"?c.fr:c.en} : ${fmt(r.byCat[c.id])}`}
                                     style={{ height:r.byCat[c.id]/max*H, background:c.color, opacity:0.85, minHeight:2 }} />
                            ))}
                            {Object.keys(r.byCat).filter(id => !BUDGET_CATS_DATA.some(c=>c.id===id)).map(id => (
                                <div key={id} style={{ height:r.byCat[id]/max*H, background:"#94a3b8", minHeight:2 }} />
                            ))}
                            <div style={{ fontSize:9.5, fontWeight:700, color:over?"#f87171":t.textSub, textAlign:"center", paddingBottom:3 }}>{r.total>0 ? Math.round(r.total) : ""}</div>
                        </div>
                    );
                })}
            </div>
            <div style={{ display:"flex", gap:10, padding:"5px 4px 0" }}>
                {rows.map(r => (
                    <div key={r.mk} style={{ flex:1, textAlign:"center", fontSize:10, color:t.textDim, textTransform:"capitalize" }}>
                        {localDate(r.mk+"-01").toLocaleDateString(loc, { month:"short" })}
                    </div>
                ))}
            </div>
        </div>
    );
}

export function BudgetView({ expenses, contributions, reimbursements, settings, onAddExpense, onUpdateExpense, onDeleteExpense, onAddContribution, onDeleteContribution, onUpdateSettings, onAddReimb, onDeleteReimb, visible, onShow, onHide, s, t }) {
    const COL  = "#10b981";
    const RATE = settings.rate || 1.065;
    const DCUR = settings.displayCurrency || "CHF";
    const bt   = k => (BUDGET_I18N[typeof _LANG!=="undefined"&&_LANG==="en"?"en":"fr"][k] ?? k);
    const catLabel = c => c ? (typeof _LANG!=="undefined"&&_LANG==="en" ? c.en : c.fr) : "";

    const [viewTab,          setViewTab]          = useState("overview");
    const [showExpForm,      setShowExpForm]      = useState(false);
    const [editExp,          setEditExp]          = useState(null);
    const [showContrib,      setShowContrib]      = useState(false);
    const [showRecurForm,    setShowRecurForm]    = useState(false);
    const [editRecur,        setEditRecur]        = useState(null);
    const [showRateEdit,     setShowRateEdit]     = useState(false);
    const [rateInput,        setRateInput]        = useState(String(RATE));
    const [filterCat,        setFilterCat]        = useState("all");
    const [filterPayer,      setFilterPayer]      = useState("all");
    const [semester,         setSemester]         = useState("all");
    const [expandedMonths,   setExpandedMonths]   = useState({});
    const [showReimbForm,    setShowReimbForm]     = useState(null); // null | "maman" | "papa" | "moi"
    const [showAnnualForm,   setShowAnnualForm]    = useState(false);
    const [editFixed,        setEditFixed]        = useState(null);
    const [showRecExpForm,   setShowRecExpForm]   = useState(false);
    const [editRecExp,       setEditRecExp]       = useState(null);

    // Keyboard shortcut: d → open add expense
    useEffect(() => {
        if (!visible) return;
        const handler = ev => {
            if (ev.key !== "d") return;
            if (ev.target.matches("input,textarea,select")) return;
            setViewTab("depenses"); setEditExp(null); setShowExpForm(true);
        };
        window.addEventListener("keydown", handler);
        return () => window.removeEventListener("keydown", handler);
    }, [visible]);

    const toD = (amount, inCur) => {
        if (inCur === DCUR) return amount;
        if (inCur === "CHF" && DCUR === "EUR") return amount * RATE;
        return amount / RATE;
    };

    const fmt = (n) => {
        const v = Math.abs(n).toLocaleString("fr-FR", { minimumFractionDigits:2, maximumFractionDigits:2 });
        return DCUR === "EUR" ? `${v} €` : `${v} CHF`;
    };

    const semesters = getBudgetSemesters();
    const recurringContribs = settings.recurringContribs || [];
    const virtualContribs   = genRecurring(recurringContribs);
    const allContribs       = [...contributions, ...virtualContribs];
    const categoryBudgets   = settings.categoryBudgets || {};
    // Budget per category: legacy plain number (CHF) or { amount, currency }
    const readCatBudget = id => {
        const raw = categoryBudgets[id];
        if (raw && typeof raw === "object") return { amount: Number(raw.amount) || 0, currency: raw.currency || "CHF" };
        return { amount: Number(raw) || 0, currency: "CHF" };
    };
    const catBudgetD = id => { const b = readCatBudget(id); return toD(b.amount, b.currency); };

    // Semester filter
    const semInfo = semesters.find(s => s.id === semester);
    const inSem = (dateStr) => !semInfo || (dateStr >= semInfo.start && dateStr <= semInfo.end);

    const recurringExpenses = settings.recurringExpenses || [];
    const allExpenses       = [...expenses, ...genRecurringExpenses(recurringExpenses)];
    const saveRecExp = r => {
        onUpdateSettings({ recurringExpenses: editRecExp
            ? recurringExpenses.map(x => x.id===editRecExp.id ? { ...r, id:editRecExp.id } : x)
            : [...recurringExpenses, { ...r, id:uid() }] });
        setShowRecExpForm(false); setEditRecExp(null);
    };
    const filteredExpenses = allExpenses.filter(e => inSem(e.date));
    const filteredContribs = allContribs.filter(c => inSem(c.date));

    // Totals
    const totalExp     = filteredExpenses.reduce((sum, e) => sum + toD(e.amount, e.inputCurrency), 0);
    const mamanContrib = filteredContribs.filter(c => c.from==="maman").reduce((sum, c) => sum + toD(c.amount, c.inputCurrency), 0);
    const papaContrib  = filteredContribs.filter(c => c.from==="papa").reduce((sum, c) => sum + toD(c.amount, c.inputCurrency), 0);
    const moiContrib   = filteredContribs.filter(c => c.from==="moi").reduce((sum, c) => sum + toD(c.amount, c.inputCurrency), 0);
    const totalContrib = mamanContrib + papaContrib + moiContrib;
    const remaining    = totalContrib - totalExp;
    // Papa all-time (not filtered by semester) for the budget gauge
    const papaTotal    = allContribs.filter(c => c.from==="papa").reduce((sum, c) => sum + toD(c.amount, c.inputCurrency), 0);

    // Balance (shared expenses only — maman vs papa vs moi)
    let papaDebt = 0, mamanDebt = 0, moiDebtFromMaman = 0, moiDebtFromPapa = 0;
    filteredExpenses.filter(e => e.isShared && !e.excludeFromBalance).forEach(e => {
        const amt = toD(e.amount, e.inputCurrency);
        const sm  = e.splitMaman ?? 50;
        if (e.paidBy === "maman") papaDebt        += amt * (100-sm) / 100;
        if (e.paidBy === "papa")  mamanDebt        += amt * sm / 100;
        if (e.paidBy === "moi")  { moiDebtFromMaman += amt * sm / 100; moiDebtFromPapa += amt * (100-sm) / 100; }
    });
    const netBalance = papaDebt - mamanDebt;

    // Category breakdown
    const catTotals = BUDGET_CATS.map(cat => ({
        ...cat,
        total: filteredExpenses.filter(e=>e.category===cat.id).reduce((s,e)=>s+toD(e.amount,e.inputCurrency),0),
        color: cat.color || COL,
    })).filter(c => c.total > 0).sort((a,b) => b.total-a.total);

    // Monthly grouping
    const monthMap = {};
    filteredExpenses.forEach(e => {
        const mk = e.date.slice(0,7);
        if (!monthMap[mk]) monthMap[mk] = { expenses:[], contribs:[] };
        monthMap[mk].expenses.push(e);
    });
    filteredContribs.forEach(c => {
        const mk = c.date.slice(0,7);
        if (!monthMap[mk]) monthMap[mk] = { expenses:[], contribs:[] };
        monthMap[mk].contribs.push(c);
    });
    const months = Object.keys(monthMap).sort().reverse();

    // Projection — moyenne des 3 derniers mois complets
    const curMonth = getTodayKey().slice(0,7);
    const completedMonths = months.filter(mk => mk < curMonth);
    const last3 = completedMonths.slice(0, 3);
    const avgMonthly = last3.length > 0
        ? last3.reduce((s,mk) => s + monthMap[mk].expenses.reduce((ss,e) => ss + toD(e.amount,e.inputCurrency), 0), 0) / last3.length
        : 0;
    const monthsLeft = avgMonthly > 0 && remaining > 0 ? remaining / avgMonthly : null;

    // Alert threshold
    const alertThreshold = toD(settings.alertThreshold ?? 500, "CHF");

    // Reimbursements
    const reimbs = reimbursements || [];
    const reimbToMaman = reimbs.filter(r=>r.to==="maman").reduce((s,r)=>s+toD(r.amount,r.currency),0);
    const reimbToPapa  = reimbs.filter(r=>r.to==="papa").reduce((s,r)=>s+toD(r.amount,r.currency),0);
    const sumReimb = list => list.reduce((s,r)=>s+toD(r.amount,r.currency),0);
    const reimbMoiFromMaman = sumReimb(reimbs.filter(r=>r.to==="moi" && r.from==="maman"));
    const reimbMoiFromPapa  = sumReimb(reimbs.filter(r=>r.to==="moi" && r.from==="papa"));
    // Old reimbursements to "moi" didn't record who paid: allocate them to Maman's debt first,
    // then Papa's (instead of counting them twice).
    const reimbMoiLegacy    = sumReimb(reimbs.filter(r=>r.to==="moi" && !r.from));
    const legacyOnMaman     = Math.min(reimbMoiLegacy, Math.max(0, moiDebtFromMaman - reimbMoiFromMaman));
    const netOwedToMaman = Math.max(0, netBalance - reimbToMaman);
    const netOwedToPapa  = Math.max(0, -netBalance - reimbToPapa);
    const netMoiFromMaman = Math.max(0, moiDebtFromMaman - reimbMoiFromMaman - legacyOnMaman);
    const netMoiFromPapa  = Math.max(0, moiDebtFromPapa  - reimbMoiFromPapa - (reimbMoiLegacy - legacyOnMaman));

    // Fixed expenses amortized monthly (TL, frais scolarité, etc.)
    const fixedExpenses = settings.fixedExpenses || [];
    const totalMonthlyFixed = fixedExpenses.reduce((s,f) => s + toD(f.amount, f.currency||"CHF") / (f.amortizeMonths||12), 0);
    const totalMonthlyCats  = BUDGET_CATS_DATA.reduce((s,c) => s + catBudgetD(c.id), 0);
    const totalMonthlyBudget = totalMonthlyCats + totalMonthlyFixed;

    // Number of months covered by the selected period, to compare period totals with monthly budgets
    const periodMonths = (() => {
        const todayK = getTodayKey();
        const endKey = semInfo && semInfo.end < todayK ? semInfo.end : todayK;
        const startKey = semInfo ? semInfo.start : (filteredExpenses.map(e=>e.date).sort()[0] || endKey);
        const [sy,sm] = startKey.split("-").map(Number), [ey,em] = endKey.split("-").map(Number);
        return Math.max(1, (ey-sy)*12 + (em-sm) + 1);
    })();

    const visibleExp = filteredExpenses
        .filter(e => (filterCat==="all"||e.category===filterCat) && (filterPayer==="all"||e.paidBy===filterPayer))
        .sort((a,b) => b.date.localeCompare(a.date));

    const TAB_BTN = (id, label) => (
        <button key={id} onClick={()=>setViewTab(id)}
                style={{ padding:"7px 16px", borderRadius:20, border:`1px solid ${viewTab===id?"rgba(16,185,129,0.5)":t.filterBdr}`, background:viewTab===id?"rgba(16,185,129,0.12)":"transparent", color:viewTab===id?COL:t.textSub, fontSize:12, cursor:"pointer", fontWeight:viewTab===id?700:400 }}>
            {label}
        </button>
    );

    if (!visible) return (
        <div style={{ display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center", height:"60vh", gap:16 }}>
            <div style={{ fontSize:52, filter:"blur(3px)", userSelect:"none" }}>💰</div>
            <div style={{ fontSize:16, fontWeight:700, color:t.text }}>{tr("hdr_budget")}</div>
            <div style={{ fontSize:13, color:t.textSub, textAlign:"center", maxWidth:300, lineHeight:1.7 }}>
                {bt("private_note")}
            </div>
            <button onClick={onShow}
                    style={{ padding:"11px 28px", borderRadius:12, border:`1px solid rgba(16,185,129,0.4)`, background:"rgba(16,185,129,0.12)", color:COL, fontSize:14, fontWeight:700, cursor:"pointer", marginTop:8 }}>
                {bt("show_budget")}
            </button>
        </div>
    );

    return (
        <div style={{ display:"grid", gap:16 }}>

            {/* ── Top bar ── */}
            <div style={{ display:"flex", gap:8, alignItems:"center", flexWrap:"wrap" }}>
                <button onClick={onHide}
                        style={{ padding:"7px 14px", borderRadius:10, border:`1px solid ${t.inpBdr}`, background:"transparent", color:t.textSub, fontSize:12, cursor:"pointer", fontWeight:600 }}>
                    {bt("hide_budget")}
                </button>
                <button onClick={() => onUpdateSettings({ displayCurrency: DCUR==="EUR"?"CHF":"EUR" })}
                        style={{ padding:"7px 16px", borderRadius:10, border:`1px solid rgba(16,185,129,0.4)`, background:"rgba(16,185,129,0.1)", color:COL, fontSize:13, fontWeight:700, cursor:"pointer" }}>
                    {DCUR==="EUR" ? "€ EUR → CHF" : "CHF → € EUR"}
                </button>
                <div style={{ display:"flex", alignItems:"center", gap:6, fontSize:11, color:t.textSub }}>
                    <span>{bt("exchange_rate")}</span>
                    {showRateEdit
                        ? <input autoFocus type="number" step="0.001" value={rateInput}
                                 onChange={e=>setRateInput(e.target.value)}
                                 onBlur={()=>{ const v=parseFloat(rateInput); if(v>0) onUpdateSettings({rate:v}); setShowRateEdit(false); }}
                                 onKeyDown={e=>{ if(e.key==="Enter"){const v=parseFloat(rateInput);if(v>0)onUpdateSettings({rate:v});setShowRateEdit(false);}if(e.key==="Escape")setShowRateEdit(false); }}
                                 style={{ ...s.input, width:70, fontSize:12, padding:"3px 8px" }} />
                        : <button onClick={()=>{ setRateInput(String(RATE)); setShowRateEdit(true); }}
                                  style={{ background:"none", border:`1px solid ${t.inpBdr}`, borderRadius:7, color:t.textSub, cursor:"pointer", fontSize:11, padding:"3px 9px" }}>
                            {RATE.toFixed(3)} EUR
                          </button>
                    }
                </div>
                <select value={semester} onChange={e=>setSemester(e.target.value)}
                        style={{ ...s.sel, fontSize:11, padding:"5px 10px" }}>
                    <option value="all">{bt("sem_all")}</option>
                    {semesters.map(sem=><option key={sem.id} value={sem.id}>{sem.label}</option>)}
                </select>
                <button onClick={()=>exportBudgetCSV(filteredExpenses, filteredContribs, toD, DCUR, bt)}
                        style={{ padding:"7px 12px", borderRadius:10, border:`1px solid ${t.inpBdr}`, background:"transparent", color:t.textSub, fontSize:11, cursor:"pointer", fontWeight:600, whiteSpace:"nowrap" }}>
                    {bt("export_csv")}
                </button>
                <div style={{ marginLeft:"auto", fontSize:11, color:t.textDim }}>{bt("displayed_in")} <strong style={{color:COL}}>{DCUR}</strong></div>
            </div>

            {/* ── Summary cards ── */}
            <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fill,minmax(140px,1fr))", gap:10 }}>
                {[
                    { label:bt("total_expenses"), value:totalExp,     color:"#f97316", icon:"📤" },
                    { label:"Papa",               value:papaContrib,  color:"#60a5fa", icon:"💙" },
                    { label:"Maman",              value:mamanContrib, color:"#f472b6", icon:"💗" },
                    { label:bt("my_income"),      value:moiContrib,   color:"#a78bfa", icon:"🙋" },
                    { label:bt("balance"),        value:remaining,    color:remaining>=0?COL:"#f87171", icon:"💳" },
                ].map(({ label, value, color, icon }) => (
                    <div key={label} style={{ ...s.card, padding:"13px 15px", display:"flex", flexDirection:"column", gap:5 }}>
                        <div style={{ fontSize:11, color:t.textSub }}>{icon} {label}</div>
                        <div style={{ fontSize:17, fontWeight:800, color, letterSpacing:"-0.5px", lineHeight:1.1 }}>{fmt(value)}</div>
                    </div>
                ))}
            </div>

            {/* ── Papa budget gauge ── */}
            {papaTotal > 0 && (
                <div style={{ ...s.card, padding:"14px 18px" }}>
                    <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", marginBottom:10 }}>
                        <div style={{ fontSize:12, fontWeight:700, color:t.text }}>{bt("envelope_title")}</div>
                        <div style={{ fontSize:12, fontWeight:800, color:remaining>=0?COL:"#f87171" }}>
                            {remaining>=0 ? `${fmt(remaining)} ${bt("left_lbl")}` : `${fmt(Math.abs(remaining))} ${bt("over_lbl")}`}
                        </div>
                    </div>
                    <div style={{ background:t.cardBdr, borderRadius:20, height:12, overflow:"hidden", marginBottom:8 }}>
                        <div style={{
                            width:`${Math.min(100, totalContrib>0 ? totalExp/totalContrib*100 : 0)}%`,
                            height:"100%", borderRadius:20, transition:"width 0.5s ease",
                            background: totalExp/totalContrib > 0.9 ? "#f87171" : totalExp/totalContrib > 0.75 ? "#f97316" : COL
                        }} />
                    </div>
                    <div style={{ display:"flex", justifyContent:"space-between", fontSize:11, color:t.textSub }}>
                        <span>{bt("spent_cap")} <strong style={{color:t.text}}>{fmt(totalExp)}</strong></span>
                        <span style={{ color:t.textTiny }}>{totalContrib>0?(totalExp/totalContrib*100).toFixed(0):0}{bt("of_envelope")}</span>
                        <span>{bt("received_total")} <strong style={{color:t.text}}>{fmt(totalContrib)}</strong></span>
                    </div>
                    {monthsLeft !== null && avgMonthly > 0 && (
                        <div style={{ marginTop:8, padding:"7px 10px", borderRadius:8, background: monthsLeft<2?"rgba(248,113,113,0.08)":monthsLeft<4?"rgba(249,115,22,0.08)":"rgba(16,185,129,0.06)", border:`1px solid ${monthsLeft<2?"rgba(248,113,113,0.2)":monthsLeft<4?"rgba(249,115,22,0.2)":"rgba(16,185,129,0.1)"}` }}>
                            <div style={{ fontSize:11, color:t.textSub }}>
                                📊 <strong style={{ color: monthsLeft<2?"#f87171":monthsLeft<4?"#f97316":COL }}>
                                    {monthsLeft < 1 ? bt("less_than_month") : `~${monthsLeft.toFixed(1)} ${bt("months_left_lbl")}`}
                                </strong>
                                {" "}{bt("at_rate_lbl")} ({fmt(avgMonthly)}{bt("per_month")} · {last3.length} {bt("months_short")})
                            </div>
                        </div>
                    )}
                    {(papaContrib > 0 || mamanContrib > 0 || moiContrib > 0) && (
                        <div style={{ marginTop:8, fontSize:11, color:t.textDim, borderTop:`1px solid ${t.divider}`, paddingTop:7, display:"flex", gap:12, flexWrap:"wrap" }}>
                            {papaContrib>0  && <span>💙 Papa : <strong style={{color:"#60a5fa"}}>{fmt(papaContrib)}</strong></span>}
                            {mamanContrib>0 && <span>💗 Maman : <strong style={{color:"#f472b6"}}>{fmt(mamanContrib)}</strong></span>}
                            {moiContrib>0   && <span>🙋 {bt("me_lbl")} : <strong style={{color:"#a78bfa"}}>{fmt(moiContrib)}</strong></span>}
                        </div>
                    )}
                </div>
            )}

            {/* ── Alert banner ── */}
            {totalContrib > 0 && remaining < alertThreshold && (
                <div style={{ ...s.card, padding:"12px 18px", borderLeft:`3px solid ${remaining < 0 ? "#f87171" : "#f97316"}`, display:"flex", alignItems:"center", gap:12 }}>
                    <span style={{ fontSize:22, flexShrink:0 }}>{remaining < 0 ? "🚨" : "⚠️"}</span>
                    <div style={{ flex:1 }}>
                        <div style={{ fontSize:12, fontWeight:700, color:remaining<0?"#f87171":"#f97316", marginBottom:2 }}>
                            {remaining < 0 ? bt("budget_exceeded") : bt("low_balance")}
                        </div>
                        <div style={{ fontSize:11, color:t.textSub }}>
                            {remaining < 0
                                ? bt("overspent_msg").replace("{x}", fmt(Math.abs(remaining)))
                                : bt("low_msg").replace("{x}", fmt(remaining)) + (monthsLeft ? bt("low_msg_months").replace("{n}", monthsLeft.toFixed(1)) : "") + "."
                            }
                        </div>
                    </div>
                    <button onClick={()=>onUpdateSettings({alertThreshold:(settings.alertThreshold??500)<=0?500:0})}
                            title={bt("disable_alert")}
                            style={{ background:"none", border:"none", color:t.textTiny, cursor:"pointer", fontSize:13, padding:"2px 4px", flexShrink:0, opacity:0.5 }}
                            onMouseEnter={e=>e.currentTarget.style.opacity="1"} onMouseLeave={e=>e.currentTarget.style.opacity="0.5"}>✕</button>
                </div>
            )}

            {/* ── Category breakdown — donut chart ── */}
            {catTotals.length > 0 && (() => {
                const SIZE = 130, CX = SIZE/2, CY = SIZE/2, R = 54, r = 34;
                const pToC = (cx,cy,rad,deg) => { const a=(deg-90)*Math.PI/180; return {x:cx+rad*Math.cos(a),y:cy+rad*Math.sin(a)}; };
                const arc  = (cx,cy,Ro,Ri,s,e) => {
                    const p1=pToC(cx,cy,Ro,s),p2=pToC(cx,cy,Ro,e),p3=pToC(cx,cy,Ri,e),p4=pToC(cx,cy,Ri,s);
                    const lg=e-s>180?1:0;
                    return `M${p1.x} ${p1.y} A${Ro} ${Ro} 0 ${lg} 1 ${p2.x} ${p2.y} L${p3.x} ${p3.y} A${Ri} ${Ri} 0 ${lg} 0 ${p4.x} ${p4.y}Z`;
                };
                let cur = 0;
                const slices = catTotals.map(cat => {
                    const deg = totalExp > 0 ? cat.total/totalExp*360 : 0;
                    const s = cur, e = cur + deg - 0.5;
                    cur += deg;
                    return { ...cat, s, e, deg };
                });
                return (
                    <div style={{ ...s.card, padding:"14px 18px" }}>
                        <div style={{ fontSize:12, fontWeight:700, color:t.text, marginBottom:12 }}>{bt("category_breakdown")}</div>
                        <div style={{ display:"flex", gap:20, alignItems:"center", flexWrap:"wrap" }}>
                            <svg width={SIZE} height={SIZE} viewBox={`0 0 ${SIZE} ${SIZE}`} style={{ flexShrink:0 }}>
                                {slices.map(sl => sl.deg > 0.5 && (
                                    <path key={sl.id} d={arc(CX,CY,R,r,sl.s,sl.e)} fill={sl.color} opacity={0.9} />
                                ))}
                                <circle cx={CX} cy={CY} r={r-2} fill={t.card} />
                                <text x={CX} y={CY-7} textAnchor="middle" fill={t.text} fontSize={11} fontWeight={700}>{catTotals.length}</text>
                                <text x={CX} y={CY+8} textAnchor="middle" fill={t.textSub} fontSize={9}>{bt("categories_lbl")}</text>
                            </svg>
                            <div style={{ flex:1, display:"grid", gap:7, minWidth:160 }}>
                                {catTotals.map(cat => {
                                    const pct = totalExp > 0 ? cat.total/totalExp*100 : 0;
                                    const periodBudget = catBudgetD(cat.id) * periodMonths;
                                    const over = periodBudget > 0 && cat.total > periodBudget;
                                    return (
                                        <div key={cat.id} style={{ display:"flex", alignItems:"center", gap:8 }}>
                                            <div style={{ width:10, height:10, borderRadius:3, background:cat.color, flexShrink:0 }} />
                                            <span style={{ fontSize:11, color:t.textSub, flex:1 }}>{cat.icon} {catLabel(cat)}</span>
                                            <span style={{ fontSize:11, color:over?"#f87171":t.textTiny }}>{pct.toFixed(0)}%</span>
                                            <span style={{ fontSize:12, fontWeight:700, color:over?"#f87171":t.text }}>{fmt(cat.total)}</span>
                                            {over && <span title={`${bt("budget_label")} ${fmt(catBudgetD(cat.id))} × ${periodMonths} ${bt("months_short")} = ${fmt(periodBudget)}`} style={{ fontSize:9, color:"#f87171" }}>▲</span>}
                                        </div>
                                    );
                                })}
                            </div>
                        </div>
                    </div>
                );
            })()}

            {/* ── Shared balance + reimbursements ── */}
            {(papaDebt > 0 || mamanDebt > 0 || moiDebtFromMaman > 0 || moiDebtFromPapa > 0) && (
                <div style={{ ...s.card, padding:"13px 18px", borderLeft:`3px solid ${netOwedToMaman<0.5&&netOwedToPapa<0.5&&netMoiFromMaman<0.5&&netMoiFromPapa<0.5?COL:"#f97316"}` }}>
                    <div style={{ display:"flex", alignItems:"center", gap:12 }}>
                        <span style={{ fontSize:20, flexShrink:0 }}>⚖️</span>
                        <div style={{ flex:1 }}>
                            <div style={{ fontSize:12, fontWeight:700, color:t.text, marginBottom:4 }}>{bt("shared_balance")}</div>
                            {(papaDebt > 0 || mamanDebt > 0) && (
                                netOwedToMaman < 0.5 && netOwedToPapa < 0.5
                                    ? <div style={{ fontSize:12, color:COL }}>{bt("budget_balanced")}</div>
                                    : netBalance > 0
                                        ? <div style={{ fontSize:12, color:t.textSub }}>{bt("owed_to_maman")} <strong style={{color:COL}}>{fmt(netOwedToMaman)}</strong>
                                            {reimbToMaman > 0.5 && <span style={{ color:t.textTiny }}> ({bt("already_reimbursed")}: {fmt(reimbToMaman)})</span>}
                                          </div>
                                        : <div style={{ fontSize:12, color:t.textSub }}>{bt("owed_to_papa")} <strong style={{color:COL}}>{fmt(netOwedToPapa)}</strong>
                                            {reimbToPapa > 0.5 && <span style={{ color:t.textTiny }}> ({bt("already_reimbursed")}: {fmt(reimbToPapa)})</span>}
                                          </div>
                            )}
                            {netMoiFromMaman > 0.5 && <div style={{ fontSize:12, color:t.textSub, marginTop:2 }}>💗 {bt("reimb_maman")}: <strong style={{color:"#f472b6"}}>{fmt(netMoiFromMaman)}</strong></div>}
                            {netMoiFromPapa  > 0.5 && <div style={{ fontSize:12, color:t.textSub, marginTop:2 }}>💙 {bt("reimb_papa")}: <strong style={{color:"#60a5fa"}}>{fmt(netMoiFromPapa)}</strong></div>}
                        </div>
                        <div style={{ display:"flex", flexDirection:"column", gap:4, flexShrink:0, alignItems:"flex-end" }}>
                            <div style={{ fontSize:18, fontWeight:900, color:netOwedToMaman<0.5&&netOwedToPapa<0.5?COL:"#f97316" }}>
                                {netOwedToMaman<0.5&&netOwedToPapa<0.5&&netMoiFromMaman<0.5&&netMoiFromPapa<0.5 ? "✓" : fmt(Math.max(netOwedToMaman,netOwedToPapa,netMoiFromMaman,netMoiFromPapa))}
                            </div>
                            {(netOwedToMaman>0.5||netOwedToPapa>0.5||netMoiFromMaman>0.5||netMoiFromPapa>0.5) && (
                                <button onClick={()=>setShowReimbForm(v=>v?null:"open")}
                                        style={{ padding:"4px 10px", borderRadius:8, border:`1px solid rgba(16,185,129,0.4)`, background:"rgba(16,185,129,0.08)", color:COL, fontSize:10, cursor:"pointer", fontWeight:700, whiteSpace:"nowrap" }}>
                                    {showReimbForm ? "✕" : bt("reimburse")}
                                </button>
                            )}
                        </div>
                    </div>
                    {showReimbForm === "open" && (
                        <div style={{ marginTop:10, paddingTop:10, borderTop:`1px solid ${t.divider}`, display:"grid", gap:8 }}>
                            <ReimbForm
                                netToMaman={netOwedToMaman} netToPapa={netOwedToPapa}
                                netFromMaman={netMoiFromMaman} netFromPapa={netMoiFromPapa}
                                DCUR={DCUR} bt={bt}
                                onSave={r=>{ onAddReimb({...r, id:uid(), date:getTodayKey(), currency:DCUR}); setShowReimbForm(null); }}
                                onCancel={()=>setShowReimbForm(null)} s={s} t={t} COL={COL} fmt={fmt} />
                        </div>
                    )}
                    {reimbs.length > 0 && (
                        <div style={{ marginTop:10, paddingTop:10, borderTop:`1px solid ${t.divider}` }}>
                            <div style={{ fontSize:10, fontWeight:700, color:t.textSub, marginBottom:6 }}>{bt("reimb_history")}</div>
                            {reimbs.map(r=>(
                                <div key={r.id} style={{ display:"flex", gap:8, alignItems:"center", fontSize:11, color:t.textDim, padding:"2px 0" }}>
                                    <span>{r.date}</span>
                                    <span>→ {r.to==="maman"?"💗 Maman":r.to==="papa"?"💙 Papa":`🙋 ${bt("me_lbl")}${r.from==="maman"?" ← Maman":r.from==="papa"?" ← Papa":""}`}</span>
                                    <span style={{ fontWeight:700, color:COL }}>{fmt(toD(r.amount,r.currency))}</span>
                                    {r.note && <span style={{ flex:1, fontStyle:"italic", overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap" }}>{r.note}</span>}
                                    <button onClick={()=>onDeleteReimb(r.id)} style={{ background:"none", border:"none", color:t.delColor, cursor:"pointer", fontSize:11, opacity:0.4, padding:"0 2px" }}
                                            onMouseEnter={e=>e.currentTarget.style.opacity="1"} onMouseLeave={e=>e.currentTarget.style.opacity="0.4"}>✕</button>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            )}

            {/* ── Internal tabs ── */}
            <div style={{ display:"flex", gap:6, flexWrap:"wrap" }}>
                {TAB_BTN("overview",      bt("tab_overview"))}
                {TAB_BTN("depenses",      bt("tab_expenses"))}
                {TAB_BTN("contributions", bt("tab_contribs"))}
                {TAB_BTN("previsionnel",  bt("tab_previsionnel"))}
            </div>

            {/* ── Tab: Par mois ── */}
            {viewTab==="overview" && (
                <div style={{ display:"grid", gap:8 }}>
                    {months.length===0 && <EmptyState t={t} padding={28} fontSize={13}>{bt("no_data")}</EmptyState>}
                    {months.map(mk => {
                        const { expenses:mExp, contribs:mCon } = monthMap[mk];
                        const mTotal = mExp.reduce((s,e)=>s+toD(e.amount,e.inputCurrency),0);
                        const mRecv  = mCon.reduce((s,c)=>s+toD(c.amount,c.inputCurrency),0);
                        const isOpen = expandedMonths[mk] !== false;
                        const [yr, mo] = mk.split("-");
                        const mLabel = new Date(Number(yr),Number(mo)-1,1).toLocaleDateString(_LANG==="fr"?"fr-FR":"en-US",{month:"long",year:"numeric"});
                        return (
                            <div key={mk} style={{ ...s.card, overflow:"hidden" }}>
                                <div onClick={()=>setExpandedMonths(p=>({...p,[mk]:!isOpen}))}
                                     style={{ padding:"12px 16px", display:"flex", alignItems:"center", gap:12, cursor:"pointer" }}>
                                    <span style={{ fontSize:12, fontWeight:700, color:t.text, flex:1, textTransform:"capitalize" }}>{mLabel}</span>
                                    {mRecv>0 && <span style={{ fontSize:11, color:COL, fontWeight:600 }}>+{fmt(mRecv)} {bt("received_lbl")}</span>}
                                    <span style={{ fontSize:12, fontWeight:700, color:"#f97316" }}>−{fmt(mTotal)}</span>
                                    <span style={{ fontSize:12, fontWeight:700, color:mRecv-mTotal>=0?COL:"#f87171" }}>{mRecv-mTotal>=0?"Net +":"Net −"}{fmt(Math.abs(mRecv-mTotal))}</span>
                                    <span style={{ fontSize:11, color:t.textTiny }}>{isOpen?"▲":"▼"}</span>
                                </div>
                                {isOpen && (
                                    <div style={{ borderTop:`1px solid ${t.divider}`, padding:"8px 16px 12px", display:"grid", gap:4 }}>
                                        {mCon.map(c=>{
                                            const cIcon = c.from==="maman"?"💗":c.from==="moi"?"🙋":"💙";
                                            const cName = c.from==="maman"?"Maman":c.from==="moi"?bt("me_lbl"):c.from==="papa"?"Papa":c.from;
                                            return (
                                                <div key={c.id} style={{ display:"flex", gap:8, alignItems:"center", padding:"4px 0" }}>
                                                    <span style={{ fontSize:13 }}>{cIcon}</span>
                                                    <span style={{ flex:1, fontSize:12, color:t.textSub }}>{cName}{c.note?` — ${c.note}`:""}{c.isRecurring?` (${bt("recurring_lbl")})`:""}</span>
                                                    <span style={{ fontSize:12, fontWeight:700, color:COL }}>+{fmt(toD(c.amount,c.inputCurrency))}</span>
                                                </div>
                                            );
                                        })}
                                        {mExp.map(e=>{
                                            const cat=BUDGET_CATS.find(c=>c.id===e.category);
                                            const pc=e.paidBy==="maman"?"#f472b6":e.paidBy==="papa"?"#60a5fa":COL;
                                            return (
                                                <div key={e.id} style={{ display:"flex", gap:8, alignItems:"center", padding:"4px 0" }}>
                                                    <span style={{ fontSize:13 }}>{cat?.icon||"💼"}</span>
                                                    <span style={{ flex:1, fontSize:12, color:t.text }}>{e.description}</span>
                                                    <span style={{ fontSize:10, padding:"1px 6px", borderRadius:20, background:`${pc}18`, color:pc }}>{e.paidBy==="maman"?"Maman":e.paidBy==="papa"?"Papa":bt("me_lbl")}</span>
                                                    <span style={{ fontSize:12, fontWeight:700, color:t.text }}>−{fmt(toD(e.amount,e.inputCurrency))}</span>
                                                </div>
                                            );
                                        })}
                                    </div>
                                )}
                            </div>
                        );
                    })}
                </div>
            )}

            {/* ── Tab: Dépenses ── */}
            {viewTab==="depenses" && (
                <div style={{ display:"grid", gap:10 }}>
                    <div style={{ display:"flex", alignItems:"center", gap:8, flexWrap:"wrap" }}>
                        <select value={filterCat} onChange={e=>setFilterCat(e.target.value)} style={{ ...s.sel, fontSize:11, padding:"4px 8px" }}>
                            <option value="all">{bt("all_categories")}</option>
                            {BUDGET_CATS.map(c=><option key={c.id} value={c.id}>{c.icon} {catLabel(c)}</option>)}
                        </select>
                        <select value={filterPayer} onChange={e=>setFilterPayer(e.target.value)} style={{ ...s.sel, fontSize:11, padding:"4px 8px" }}>
                            <option value="all">{bt("all_payers")}</option>
                            <option value="maman">💗 Maman</option>
                            <option value="papa">💙 Papa</option>
                            <option value="moi">🙋 {bt("me_lbl")}</option>
                        </select>
                        {(filterCat!=="all"||filterPayer!=="all") && (
                            <span style={{ fontSize:12, color:t.textSub }}>{bt("sub_total")} <strong style={{color:t.text}}>{fmt(visibleExp.reduce((s,e)=>s+toD(e.amount,e.inputCurrency),0))}</strong></span>
                        )}
                        <button onClick={()=>{ if(showExpForm&&!editExp){setShowExpForm(false);}else{setEditExp(null);setShowExpForm(true);} }}
                                style={{ padding:"5px 14px", borderRadius:8, border:`1px solid rgba(16,185,129,0.35)`, background:"rgba(16,185,129,0.08)", color:COL, fontSize:11, cursor:"pointer", fontWeight:700, whiteSpace:"nowrap", marginLeft:"auto" }}>
                            {showExpForm&&!editExp?bt("close"):bt("add_expense")}
                        </button>
                    </div>
                    <div style={{ ...s.card, padding:"12px 16px" }}>
                        <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between" }}>
                            <span style={{ fontSize:12, fontWeight:700, color:t.text }}>🔁 {L("Dépenses récurrentes (loyer, abonnements…)","Recurring expenses (rent, subscriptions…)")}</span>
                            <button onClick={()=>{ if(showRecExpForm&&!editRecExp){setShowRecExpForm(false);}else{setEditRecExp(null);setShowRecExpForm(true);} }}
                                    style={{ padding:"4px 12px", borderRadius:8, border:"1px solid rgba(16,185,129,0.35)", background:"transparent", color:COL, fontSize:11, cursor:"pointer", fontWeight:700 }}>
                                {showRecExpForm&&!editRecExp ? "✕" : "+ " + L("Ajouter","Add")}
                            </button>
                        </div>
                        {showRecExpForm && <RecurringExpenseForm key={editRecExp?.id||"new"} initialData={editRecExp} onSave={saveRecExp} onCancel={()=>{setShowRecExpForm(false);setEditRecExp(null);}} s={s} t={t} COL={COL} bt={bt} catLabel={catLabel} />}
                        {recurringExpenses.length===0 && !showRecExpForm && <div style={{ fontSize:11, color:t.textTiny, marginTop:6 }}>{L("Aucune — ajoute ton loyer ou tes abonnements pour qu'ils s'ajoutent tout seuls chaque mois.","None — add your rent or subscriptions so they are added automatically every month.")}</div>}
                        {recurringExpenses.map(r => {
                            const cat = BUDGET_CATS_DATA.find(c=>c.id===r.category);
                            const stopped = r.endDate && r.endDate.slice(0,7) < curMonth;
                            return (
                                <div key={r.id} style={{ display:"flex", alignItems:"center", gap:8, padding:"7px 0", borderTop:`1px solid ${t.divider}`, marginTop:6, opacity:stopped?0.5:1 }}>
                                    <span style={{ fontSize:15 }}>{cat?.icon||"💼"}</span>
                                    <div style={{ flex:1, minWidth:0 }}>
                                        <div style={{ fontSize:12, fontWeight:600, color:t.text }}>{r.description}</div>
                                        <div style={{ fontSize:10.5, color:t.textDim }}>{L("le","on the")} {r.day} · {r.startDate?.slice(0,7)} → {r.endDate ? r.endDate.slice(0,7) : "…"}{stopped?` (${bt("stopped_lbl")})`:""}</div>
                                    </div>
                                    <span style={{ fontSize:12, fontWeight:700, color:t.text }}>{fmt(toD(r.amount,r.inputCurrency))}{bt("per_month")}</span>
                                    <button title={bt("modify")} onClick={()=>{setEditRecExp(r);setShowRecExpForm(true);}} style={{ background:"none", border:"none", cursor:"pointer", fontSize:11, opacity:0.5 }}>✏️</button>
                                    {!r.endDate && <button title={L("Arrêter (garde les mois passés)","Stop (keeps past months)")} onClick={()=>onUpdateSettings({ recurringExpenses:recurringExpenses.map(x=>x.id===r.id?{...x,endDate:curMonth+"-01"}:x) })} style={{ background:"none", border:"none", cursor:"pointer", fontSize:11, opacity:0.5, color:t.textSub }}>⏹</button>}
                                    <button title={bt("delete_recur")} onClick={()=>{ if (window.confirm(L("Supprimer cette dépense récurrente ET tous ses mois passés ? Pour juste l'arrêter, utilise ⏹.","Delete this recurring expense AND all its past months? To just stop it, use ⏹."))) onUpdateSettings({ recurringExpenses:recurringExpenses.filter(x=>x.id!==r.id) }); }}
                                            style={{ background:"none", border:"none", cursor:"pointer", fontSize:12, color:t.delColor, opacity:0.5 }}>✕</button>
                                </div>
                            );
                        })}
                    </div>
                    {showExpForm && (
                        <ExpenseForm key={editExp?.id||"new"} initialData={editExp}
                            onSave={exp=>{ if(editExp) onUpdateExpense(editExp.id,exp); else onAddExpense({...exp,id:uid()}); setShowExpForm(false);setEditExp(null); }}
                            onCancel={()=>{setShowExpForm(false);setEditExp(null);}} s={s} t={t} COL={COL} bt={bt} />
                    )}
                    <div style={{ display:"grid", gap:6 }}>
                        {visibleExp.length===0 && <EmptyState t={t} padding={28} fontSize={13}>{filterCat!=="all"||filterPayer!=="all"?bt("no_expense_filter"):bt("no_expense")}</EmptyState>}
                        {visibleExp.map(e => {
                            const cat=BUDGET_CATS.find(c=>c.id===e.category);
                            const pc=e.paidBy==="maman"?"#f472b6":e.paidBy==="papa"?"#60a5fa":COL;
                            const pl=e.paidBy==="maman"?"Maman":e.paidBy==="papa"?"Papa":bt("me_lbl");
                            return (
                                <div key={e.id} style={{ ...s.card, padding:"10px 14px", display:"flex", gap:10, alignItems:"center" }}>
                                    <span style={{ fontSize:18, flexShrink:0 }}>{cat?.icon||"💼"}</span>
                                    <div style={{ flex:1, minWidth:0 }}>
                                        <div style={{ fontSize:12, fontWeight:600, color:t.text, overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap" }}>{e.description}</div>
                                        <div style={{ display:"flex", gap:6, marginTop:3, flexWrap:"wrap", alignItems:"center" }}>
                                            <span style={{ fontSize:10, color:t.textSub }}>{e.date}</span>
                                            <span style={{ fontSize:10, padding:"1px 7px", borderRadius:20, background:"rgba(16,185,129,0.08)", color:COL, border:"1px solid rgba(16,185,129,0.2)" }}>{catLabel(cat)||e.category}</span>
                                            <span style={{ fontSize:10, padding:"1px 7px", borderRadius:20, background:`${pc}18`, color:pc }}>{pl}</span>
                                            {e.isShared && <span style={{ fontSize:10, color:t.textTiny }}>⚖️ {e.splitMaman??50}%/{100-(e.splitMaman??50)}%{e.excludeFromBalance?` · ${bt("excluded_lbl")}`:""}</span>}
                                            {e.note && <span style={{ fontSize:10, color:t.textDim, fontStyle:"italic" }}>"{e.note}"</span>}
                                        </div>
                                    </div>
                                    <div style={{ flexShrink:0, textAlign:"right" }}>
                                        <div style={{ fontSize:13, fontWeight:800, color:t.text }}>{fmt(toD(e.amount,e.inputCurrency))}</div>
                                        {e.inputCurrency!==DCUR && <div style={{ fontSize:9, color:t.textTiny }}>{e.amount.toLocaleString("fr-FR",{minimumFractionDigits:2,maximumFractionDigits:2})} {e.inputCurrency}</div>}
                                    </div>
                                    {e.isRecurring ? (
                                        <button title={L("Dépense récurrente — modifier la règle","Recurring expense — edit the rule")}
                                                onClick={()=>{ const r=recurringExpenses.find(x=>x.id===e.recurringId); if (r) { setEditRecExp(r); setShowRecExpForm(true); } }}
                                                style={{ background:"none", border:"none", cursor:"pointer", fontSize:13, opacity:0.6, flexShrink:0 }}>🔁</button>
                                    ) : (
                                    <div style={{ display:"flex", flexDirection:"column", gap:2, flexShrink:0 }}>
                                        <button onClick={()=>{setEditExp(e);setShowExpForm(true);}}
                                                title={bt("modify")}
                                                style={{ background:"none", border:"none", color:t.textSub, cursor:"pointer", fontSize:11, opacity:0.45, padding:"2px 4px" }}
                                                onMouseEnter={el=>el.currentTarget.style.opacity="1"} onMouseLeave={el=>el.currentTarget.style.opacity="0.45"}>✏️</button>
                                        <button onClick={()=>onAddExpense({...e, id:uid(), date:getTodayKey()})}
                                                title={bt("duplicate")}
                                                style={{ background:"none", border:"none", color:t.textSub, cursor:"pointer", fontSize:11, opacity:0.4, padding:"2px 4px" }}
                                                onMouseEnter={el=>el.currentTarget.style.opacity="1"} onMouseLeave={el=>el.currentTarget.style.opacity="0.4"}>⧉</button>
                                        <button onClick={()=>onDeleteExpense(e.id)}
                                                style={{ background:"none", border:"none", color:t.delColor, cursor:"pointer", fontSize:11, opacity:0.4, padding:"2px 4px" }}
                                                onMouseEnter={el=>el.currentTarget.style.opacity="1"} onMouseLeave={el=>el.currentTarget.style.opacity="0.4"}>✕</button>
                                    </div>
                                    )}
                                </div>
                            );
                        })}
                    </div>
                </div>
            )}

            {/* ── Tab: Contributions ── */}
            {viewTab==="contributions" && (
                <div style={{ display:"grid", gap:14 }}>
                    <div style={{ ...s.card, padding:"14px 18px" }}>
                        <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", marginBottom:10 }}>
                            <div style={{ fontSize:13, fontWeight:700, color:t.text }}>{bt("recurring")}</div>
                            <button onClick={()=>{ if(showRecurForm&&!editRecur){setShowRecurForm(false);}else{setEditRecur(null);setShowRecurForm(true);} }}
                                    style={{ padding:"5px 11px", borderRadius:8, border:`1px solid rgba(16,185,129,0.35)`, background:"rgba(16,185,129,0.08)", color:COL, fontSize:11, cursor:"pointer", fontWeight:700 }}>
                                {showRecurForm&&!editRecur?"✕":bt("configure")}
                            </button>
                        </div>
                        {showRecurForm && (
                            <RecurringForm key={editRecur?.id||"new"} initialData={editRecur}
                                onSave={r=>{ if(editRecur){ onUpdateSettings({recurringContribs:(settings.recurringContribs||[]).map(x=>x.id===editRecur.id?{...r,id:editRecur.id}:x)}); } else { onUpdateSettings({recurringContribs:[...(settings.recurringContribs||[]),{...r,id:uid()}]}); } setShowRecurForm(false); setEditRecur(null); }}
                                onCancel={()=>{setShowRecurForm(false);setEditRecur(null);}} s={s} t={t} COL={COL} bt={bt}
                            />
                        )}
                        {recurringContribs.length===0&&!showRecurForm && <div style={{ fontSize:12, color:t.textTiny }}>{bt("no_recur")}</div>}
                        {recurringContribs.map(r=>(
                            <div key={r.id} style={{ display:"flex", gap:8, alignItems:"center", padding:"8px 0", borderBottom:`1px solid ${t.divider}` }}>
                                <span style={{ fontSize:14 }}>{r.from==="maman"?"💗":"💙"}</span>
                                <div style={{ flex:1 }}>
                                    <span style={{ fontSize:12, fontWeight:600, color:r.from==="maman"?"#f472b6":"#60a5fa" }}>{r.from==="maman"?"Maman":"Papa"}</span>
                                    <span style={{ fontSize:11, color:t.textSub }}> — {r.amount} {r.inputCurrency}{bt("per_month")} · {r.startDate?.slice(0,7)} → {r.endDate ? r.endDate.slice(0,7) : "…"}</span>
                                    {r.endDate && <span style={{ fontSize:10, color:t.textTiny }}> ({bt("stopped_lbl")})</span>}
                                    {r.note && <span style={{ fontSize:11, color:t.textDim }}> · {r.note}</span>}
                                </div>
                                <span style={{ fontSize:12, fontWeight:700, color:COL }}>+{fmt(toD(r.amount,r.inputCurrency))}{bt("per_month")}</span>
                                <button onClick={()=>{setEditRecur(r);setShowRecurForm(true);}}
                                        title={bt("modify")}
                                        style={{ background:"none", border:"none", color:t.textSub, cursor:"pointer", fontSize:11, opacity:0.45, padding:"2px 4px" }}
                                        onMouseEnter={e=>e.currentTarget.style.opacity="1"} onMouseLeave={e=>e.currentTarget.style.opacity="0.45"}>✏️</button>
                                {!r.endDate && (
                                    <button onClick={()=>onUpdateSettings({recurringContribs:(settings.recurringContribs||[]).map(x=>x.id===r.id?{...x,endDate:curMonth+"-01"}:x)})}
                                            title={bt("stop_recur")}
                                            style={{ background:"none", border:"none", color:t.textSub, cursor:"pointer", fontSize:11, opacity:0.45, padding:"2px 4px" }}
                                            onMouseEnter={e=>e.currentTarget.style.opacity="1"} onMouseLeave={e=>e.currentTarget.style.opacity="0.45"}>⏹</button>
                                )}
                                <button title={bt("delete_recur")} onClick={()=>{ if (window.confirm(bt("confirm_delete_recur"))) onUpdateSettings({recurringContribs:(settings.recurringContribs||[]).filter(x=>x.id!==r.id)}); }}
                                        style={{ background:"none", border:"none", color:t.delColor, cursor:"pointer", fontSize:12, opacity:0.4, padding:"2px 4px" }}
                                        onMouseEnter={e=>e.currentTarget.style.opacity="1"} onMouseLeave={e=>e.currentTarget.style.opacity="0.4"}>✕</button>
                            </div>
                        ))}
                    </div>
                    <div>
                        <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", marginBottom:8 }}>
                            <div style={{ fontSize:13, fontWeight:700, color:t.text }}>{bt("one_time")}</div>
                            <button onClick={()=>setShowContrib(v=>!v)}
                                    style={{ padding:"5px 11px", borderRadius:8, border:`1px solid rgba(16,185,129,0.35)`, background:"rgba(16,185,129,0.08)", color:COL, fontSize:11, cursor:"pointer", fontWeight:700 }}>
                                {showContrib?"✕":bt("add_contrib")}
                            </button>
                        </div>
                        {showContrib && <ContribForm onSave={c=>{onAddContribution(c);setShowContrib(false);}} onCancel={()=>setShowContrib(false)} s={s} t={t} COL={COL} bt={bt} />}
                        <div style={{ display:"grid", gap:6 }}>
                            {contributions.length===0&&!showContrib&&<div style={{ fontSize:12, color:t.textTiny, textAlign:"center", padding:"16px 0" }}>{bt("no_contrib")}</div>}
                            {[...contributions].sort((a,b)=>b.date.localeCompare(a.date)).map(c=>(
                                <div key={c.id} style={{ ...s.card, padding:"10px 13px", display:"flex", gap:8, alignItems:"center" }}>
                                    <span style={{ fontSize:16, flexShrink:0 }}>{c.from==="maman"?"💗":c.from==="moi"?"🙋":"💙"}</span>
                                    <div style={{ flex:1, minWidth:0 }}>
                                        <div style={{ fontSize:12, fontWeight:700, color:c.from==="maman"?"#f472b6":c.from==="moi"?"#a78bfa":"#60a5fa" }}>
                                            {c.from==="maman"?"Maman":c.from==="moi"?bt("me_lbl"):c.from==="papa"?"Papa":c.from}
                                            <span style={{ fontSize:10, color:t.textSub, fontWeight:400, marginLeft:5 }}>{c.type==="virement"?bt("transfer"):c.type==="revenu"?bt("income").split(" / ")[0]:bt("lump")} · {c.date}</span>
                                        </div>
                                        {c.note && <div style={{ fontSize:11, color:t.textDim, overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap" }}>{c.note}</div>}
                                    </div>
                                    <div style={{ fontSize:13, fontWeight:800, color:COL, flexShrink:0 }}>+{fmt(toD(c.amount,c.inputCurrency))}</div>
                                    <button onClick={()=>onDeleteContribution(c.id)}
                                            style={{ background:"none", border:"none", color:t.delColor, cursor:"pointer", fontSize:12, opacity:0.4, padding:"1px 3px", flexShrink:0 }}
                                            onMouseEnter={e=>e.currentTarget.style.opacity="1"} onMouseLeave={e=>e.currentTarget.style.opacity="0.4"}>✕</button>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            )}

            {/* ── Tab: Budget prévisionnel ── */}
            {viewTab==="previsionnel" && (
                <div style={{ display:"grid", gap:12 }}>
                    <div style={{ ...s.card, padding:"14px 18px" }}>
                        <div style={{ fontSize:12, fontWeight:700, color:t.text, marginBottom:22 }}>📊 {L("Dépensé vs budget — 6 derniers mois","Spent vs budget — last 6 months")}</div>
                        <BudgetVsActualChart expenses={allExpenses} budget={totalMonthlyBudget} toD={toD} fmt={fmt} t={t} />
                    </div>

                    {/* Total mensuel */}
                    {totalMonthlyBudget > 0 && (
                        <div style={{ ...s.card, padding:"14px 18px", borderLeft:`3px solid ${COL}` }}>
                            <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", marginBottom:6 }}>
                                <div style={{ fontSize:12, fontWeight:700, color:t.text }}>
                                    {typeof _LANG!=="undefined"&&_LANG==="en" ? "💶 Total monthly budget" : "💶 Budget mensuel total"}
                                </div>
                                <div style={{ fontSize:20, fontWeight:900, color:COL }}>{fmt(totalMonthlyBudget)}</div>
                            </div>
                            <div style={{ display:"flex", gap:14, flexWrap:"wrap" }}>
                                {totalMonthlyCats > 0 && <span style={{ fontSize:11, color:t.textSub }}>{typeof _LANG!=="undefined"&&_LANG==="en"?"Monthly cat.":"Catégories/mois"} : <strong style={{color:t.text}}>{fmt(totalMonthlyCats)}</strong></span>}
                                {totalMonthlyFixed > 0 && <span style={{ fontSize:11, color:t.textSub }}>{typeof _LANG!=="undefined"&&_LANG==="en"?"Fixed (amort.)":"Fixe amorti/mois"} : <strong style={{color:t.text}}>{fmt(totalMonthlyFixed)}</strong></span>}
                            </div>
                        </div>
                    )}

                    {/* Budgets mensuels par catégorie */}
                    <div style={{ fontSize:12, fontWeight:700, color:t.text }}>{bt("monthly_budget")}</div>
                    {BUDGET_CATS_DATA.map(cat => {
                        const { amount: budgetAmt, currency: budgetCur } = readCatBudget(cat.id);
                        const budget = toD(budgetAmt, budgetCur);
                        const spent  = allExpenses.filter(e=>e.category===cat.id&&e.date.startsWith(curMonth)).reduce((s,e)=>s+toD(e.amount,e.inputCurrency),0);
                        const pct    = budget>0 ? Math.min(100,spent/budget*100) : 0;
                        const over   = budget>0 && spent>budget;
                        const barCol = over?"#f87171":pct>75?"#f97316":COL;
                        return (
                            <div key={cat.id} style={{ ...s.card, padding:"12px 15px" }}>
                                <div style={{ display:"flex", alignItems:"center", gap:8, marginBottom:budget>0?7:0 }}>
                                    <span style={{ fontSize:16 }}>{cat.icon}</span>
                                    <div style={{ flex:1, fontSize:12, fontWeight:700, color:t.text }}>{catLabel(cat)}</div>
                                    <div style={{ display:"flex", alignItems:"center", gap:5 }}>
                                        <input type="number" min="0" step="10"
                                               value={budgetAmt||""}
                                               onChange={e=>onUpdateSettings({categoryBudgets:{...categoryBudgets,[cat.id]:{amount:Number(e.target.value)||0,currency:budgetCur}}})}
                                               placeholder="0"
                                               style={{ ...s.input, width:70, fontSize:12, padding:"3px 7px" }} />
                                        <select value={budgetCur}
                                                onChange={e=>onUpdateSettings({categoryBudgets:{...categoryBudgets,[cat.id]:{amount:budgetAmt,currency:e.target.value}}})}
                                                style={{ ...s.sel, fontSize:10, padding:"2px 4px", width:52 }}>
                                            <option>CHF</option><option>EUR</option>
                                        </select>
                                        <span style={{ fontSize:10, color:t.textSub }}>{bt("per_month")}</span>
                                    </div>
                                </div>
                                {budget>0 ? (
                                    <>
                                        <div style={{ background:t.cardBdr, borderRadius:20, height:7, overflow:"hidden", marginBottom:4 }}>
                                            <div style={{ width:`${pct}%`, height:"100%", borderRadius:20, background:barCol, transition:"width 0.4s ease" }} />
                                        </div>
                                        <div style={{ display:"flex", justifyContent:"space-between", fontSize:11 }}>
                                            <span style={{ color:t.textSub }}>{fmt(spent)} {bt("spent_lbl")}</span>
                                            <span style={{ color:barCol, fontWeight:700 }}>{over?`+${fmt(spent-budget)} ${bt("over_lbl")}`:`${fmt(budget-spent)} ${bt("left_lbl")}`}</span>
                                        </div>
                                    </>
                                ) : (
                                    <div style={{ fontSize:10, color:t.textTiny, marginTop:2 }}>{bt("no_budget")}</div>
                                )}
                            </div>
                        );
                    })}

                    {/* Dépenses fixes amorties */}
                    <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", marginTop:4 }}>
                        <div>
                            <div style={{ fontSize:12, fontWeight:700, color:t.text }}>{bt("annual_budget")}</div>
                            <div style={{ fontSize:10, color:t.textSub, marginTop:1 }}>
                                {typeof _LANG!=="undefined"&&_LANG==="en"
                                    ? "Annual costs ÷ months = monthly share (TL pass, school fees…)"
                                    : "Coût annuel ÷ mois = part mensuelle (abonnement TL, frais scolarité…)"}
                            </div>
                        </div>
                        <button onClick={()=>{ if(showAnnualForm&&!editFixed){setShowAnnualForm(false);}else{setEditFixed(null);setShowAnnualForm(true);} }}
                                style={{ padding:"5px 11px", borderRadius:8, border:`1px solid rgba(16,185,129,0.35)`, background:"rgba(16,185,129,0.08)", color:COL, fontSize:11, cursor:"pointer", fontWeight:700, flexShrink:0, marginLeft:10 }}>
                            {showAnnualForm&&!editFixed ? "✕" : bt("add_annual")}
                        </button>
                    </div>
                    {showAnnualForm && (
                        <FixedExpenseForm key={editFixed?.id||"new"} initialData={editFixed} bt={bt} catLabel={catLabel}
                            onSave={f=>{ if(editFixed){ onUpdateSettings({fixedExpenses:fixedExpenses.map(x=>x.id===editFixed.id?{...f,id:editFixed.id}:x)}); } else { onUpdateSettings({fixedExpenses:[...fixedExpenses,{...f,id:uid()}]}); } setShowAnnualForm(false); setEditFixed(null); }}
                            onCancel={()=>{setShowAnnualForm(false);setEditFixed(null);}} s={s} t={t} COL={COL} />
                    )}
                    {fixedExpenses.length===0&&!showAnnualForm && (
                        <div style={{ fontSize:11, color:t.textTiny, textAlign:"center", padding:"10px 0" }}>
                            {typeof _LANG!=="undefined"&&_LANG==="en"
                                ? "No fixed expenses — add your TL pass, school fees, etc."
                                : "Aucune dépense fixe — ajoute ton abonnement TL, tes frais de scolarité, etc."}
                        </div>
                    )}
                    {fixedExpenses.map(f => {
                        const cat      = BUDGET_CATS_DATA.find(c=>c.id===f.category);
                        const totalD   = toD(f.amount, f.currency||"CHF");
                        const perMonth = totalD / (f.amortizeMonths||12);
                        const lang = typeof _LANG!=="undefined"&&_LANG==="en"?"en":"fr";
                        const AL = { en:{"12":"÷12 months","9":"÷9 months (acad. yr)","6":"÷6 months","5":"÷5 months (sem.)","1":"fixed/month"},
                                     fr:{"12":"÷12 mois","9":"÷9 mois (an. acad.)","6":"÷6 mois","5":"÷5 mois (sem.)","1":"fixe/mois"} };
                        const amortLabel = AL[lang][String(f.amortizeMonths||12)]||`÷${f.amortizeMonths} ${bt("months_short")}`;
                        return (
                            <div key={f.id} style={{ ...s.card, padding:"12px 15px", display:"flex", gap:10, alignItems:"center" }}>
                                <span style={{ fontSize:16, flexShrink:0 }}>{cat?.icon||"📌"}</span>
                                <div style={{ flex:1, minWidth:0 }}>
                                    <div style={{ fontSize:12, fontWeight:700, color:t.text }}>{f.name}</div>
                                    <div style={{ fontSize:10, color:t.textSub, marginTop:2 }}>
                                        {fmt(totalD)} {amortLabel}{cat ? ` · ${catLabel(cat)}` : ""}
                                    </div>
                                </div>
                                <div style={{ textAlign:"right", flexShrink:0 }}>
                                    <div style={{ fontSize:15, fontWeight:800, color:COL }}>{fmt(perMonth)}</div>
                                    <div style={{ fontSize:9, color:t.textTiny }}>{bt("per_month")}</div>
                                </div>
                                <button onClick={()=>{setEditFixed(f);setShowAnnualForm(true);}}
                                        title={bt("modify")}
                                        style={{ background:"none", border:"none", color:t.textSub, cursor:"pointer", fontSize:11, opacity:0.45, padding:"2px 4px", flexShrink:0 }}
                                        onMouseEnter={e=>e.currentTarget.style.opacity="1"} onMouseLeave={e=>e.currentTarget.style.opacity="0.45"}>✏️</button>
                                <button onClick={()=>onUpdateSettings({fixedExpenses:fixedExpenses.filter(x=>x.id!==f.id)})}
                                        style={{ background:"none", border:"none", color:t.delColor, cursor:"pointer", fontSize:12, opacity:0.4, padding:"1px 3px", flexShrink:0 }}
                                        onMouseEnter={e=>e.currentTarget.style.opacity="1"} onMouseLeave={e=>e.currentTarget.style.opacity="0.4"}>✕</button>
                            </div>
                        );
                    })}
                </div>
            )}
        </div>
    );
}
