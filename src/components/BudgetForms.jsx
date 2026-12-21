import { useState } from "react";
import { BUDGET_CATS, BUDGET_CATS_DATA } from "../lib/categories.js";
import { L, _LANG } from "../lib/i18n.js";
import { getTodayKey, uid } from "../lib/utils.js";

export function RecurringExpenseForm({ initialData, onSave, onCancel, s, t, COL, bt, catLabel }) {
    const [form, setForm] = useState(initialData
        ? { ...initialData, amount:String(initialData.amount) }
        : { description:"", category:BUDGET_CATS_DATA.find(c=>c.id==="abonnements")?.id || BUDGET_CATS_DATA[0]?.id, amount:"", inputCurrency:"CHF", paidBy:"moi", day:1, startDate:getTodayKey().slice(0,7)+"-01", endDate:null, note:"" });
    const up = (k, v) => setForm(f => ({ ...f, [k]:v }));
    const handleSave = () => {
        const amt = parseFloat(form.amount);
        if (!amt || amt <= 0 || !form.description.trim()) return;
        onSave({ ...form, description:form.description.trim(), amount:amt, day:Math.min(28, Math.max(1, Number(form.day)||1)) });
    };
    const lbl = { fontSize:11, color:t.textSub, display:"block", marginBottom:3 };
    const inp = { ...s.input, width:"100%", fontSize:12, padding:"5px 8px", boxSizing:"border-box" };
    return (
        <div style={{ display:"grid", gap:8, padding:"12px 0", borderTop:`1px solid ${t.divider}`, marginTop:8 }}>
            <input value={form.description} onChange={e=>up("description",e.target.value)} placeholder={L("Description (loyer, Spotify…) *","Description (rent, Spotify…) *")} style={inp} />
            <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:8 }}>
                <div>
                    <label style={lbl}>{bt("csv_category")}</label>
                    <select value={form.category} onChange={e=>up("category",e.target.value)} style={{ ...s.sel, width:"100%", fontSize:12, padding:"5px 8px" }}>
                        {BUDGET_CATS_DATA.map(c=><option key={c.id} value={c.id}>{c.icon} {catLabel(c)}</option>)}
                    </select>
                </div>
                <div>
                    <label style={lbl}>{L("Payé par","Paid by")}</label>
                    <select value={form.paidBy} onChange={e=>up("paidBy",e.target.value)} style={{ ...s.sel, width:"100%", fontSize:12, padding:"5px 8px" }}>
                        <option value="moi">🙋 {bt("me_lbl")}</option>
                        <option value="maman">💗 Maman</option>
                        <option value="papa">💙 Papa</option>
                    </select>
                </div>
            </div>
            <div style={{ display:"grid", gridTemplateColumns:"1fr auto 80px", gap:8, alignItems:"end" }}>
                <div>
                    <label style={lbl}>{L("Montant par mois","Amount per month")}</label>
                    <input type="number" min="0" step="0.01" value={form.amount} onChange={e=>up("amount",e.target.value)} style={inp} />
                </div>
                <select value={form.inputCurrency} onChange={e=>up("inputCurrency",e.target.value)} style={{ ...s.sel, fontSize:12, padding:"5px 8px" }}>
                    <option>CHF</option><option>EUR</option>
                </select>
                <div>
                    <label style={lbl}>{L("Jour","Day")}</label>
                    <input type="number" min="1" max="28" value={form.day} onChange={e=>up("day",e.target.value)} style={inp} />
                </div>
            </div>
            <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:8 }}>
                <div>
                    <label style={lbl}>{bt("since_month")}</label>
                    <input type="month" value={form.startDate?.slice(0,7)} onChange={e=>up("startDate",e.target.value+"-01")} style={inp} />
                </div>
                <div>
                    <label style={lbl}>{bt("until_month")}</label>
                    <input type="month" value={form.endDate?.slice(0,7)||""} onChange={e=>up("endDate",e.target.value?e.target.value+"-01":null)} style={inp} />
                </div>
            </div>
            <div style={{ display:"flex", gap:8, justifyContent:"flex-end" }}>
                <button onClick={onCancel} style={{ padding:"5px 12px", borderRadius:8, border:`1px solid ${t.cardBdr}`, background:"none", color:t.textSub, fontSize:11, cursor:"pointer" }}>{bt("cancel")}</button>
                <button onClick={handleSave} style={{ padding:"5px 14px", borderRadius:8, border:"none", background:COL, color:"#0f1117", fontSize:11, cursor:"pointer", fontWeight:700 }}>{initialData?bt("modify"):bt("save")}</button>
            </div>
        </div>
    );
}

export function ReimbForm({ netToMaman, netToPapa, netFromMaman, netFromPapa, DCUR, bt, onSave, onCancel, s, t, COL, fmt }) {
    const opts = [];
    if (netToMaman  > 0.5) opts.push({ value:"maman", label:`💗 Maman (${fmt(netToMaman)})` });
    if (netToPapa   > 0.5) opts.push({ value:"papa",  label:`💙 Papa (${fmt(netToPapa)})` });
    if (netFromMaman> 0.5) opts.push({ value:"moi-maman", label:`🙋 ${bt("me_lbl")} ← Maman (${fmt(netFromMaman)})` });
    if (netFromPapa > 0.5) opts.push({ value:"moi-papa",  label:`🙋 ${bt("me_lbl")} ← Papa (${fmt(netFromPapa)})` });
    const [form, setForm] = useState({ to: opts[0]?.value||"maman", amount:"", note:"" });
    const up = (k,v) => setForm(f=>({...f,[k]:v}));
    const handleSave = () => {
        const amt = parseFloat(form.amount);
        if (!amt || amt <= 0) return;
        // "moi-maman" → to:"moi", from:"maman" (who reimbursed me)
        const [to, from] = form.to.split("-");
        onSave(from ? { to, from, amount:amt, note:form.note } : { to, amount:amt, note:form.note });
    };
    return (
        <div style={{ display:"grid", gap:8 }}>
            <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:8 }}>
                <div>
                    <div style={{ fontSize:10, color:t.textSub, marginBottom:3 }}>{bt("reimb_to")}</div>
                    <select value={form.to} onChange={e=>up("to",e.target.value)} style={{ ...s.sel, width:"100%", fontSize:11 }}>
                        {opts.map(o=><option key={o.value} value={o.value}>{o.label}</option>)}
                    </select>
                </div>
                <div>
                    <div style={{ fontSize:10, color:t.textSub, marginBottom:3 }}>{bt("amount")} ({DCUR})</div>
                    <input type="number" min="0" step="0.01" value={form.amount} onChange={e=>up("amount",e.target.value)}
                           placeholder="0.00" style={{ ...s.input, width:"100%", fontSize:12, padding:"5px 8px" }} />
                </div>
            </div>
            <input type="text" value={form.note} onChange={e=>up("note",e.target.value)}
                   placeholder={bt("reimb_note")} style={{ ...s.input, fontSize:12, padding:"5px 8px" }} />
            <div style={{ display:"flex", gap:8, justifyContent:"flex-end" }}>
                <button onClick={onCancel} style={{ padding:"5px 12px", borderRadius:8, border:`1px solid ${t.cardBdr}`, background:"none", color:t.textSub, fontSize:11, cursor:"pointer" }}>{bt("cancel")}</button>
                <button onClick={handleSave} style={{ padding:"5px 14px", borderRadius:8, border:"none", background:COL, color:"#0f1117", fontSize:11, cursor:"pointer", fontWeight:700 }}>{bt("save")}</button>
            </div>
        </div>
    );
}

export function FixedExpenseForm({ initialData, bt, catLabel, onSave, onCancel, s, t, COL }) {
    const isEn = typeof _LANG!=="undefined"&&_LANG==="en";
    const PERIODS = isEn
        ? [["12","Annual (÷12 months)"],["9","Academic year EPFL (÷9 months)"],["5","Semester (÷5 months)"],["6","Half-year (÷6 months)"],["1","Already monthly"]]
        : [["12","Annuelle (÷12 mois)"],["9","Année académique EPFL (÷9 mois)"],["5","Semestre (÷5 mois)"],["6","Semestriel (÷6 mois)"],["1","Déjà mensuel"]];
    const [form, setForm] = useState(initialData ? { ...initialData, amount:String(initialData.amount) } : { name:"", category:"", amount:"", currency:"CHF", amortizeMonths:12 });
    const up = (k,v) => setForm(f=>({...f,[k]:v}));
    const handleSave = () => {
        const amt = parseFloat(form.amount);
        if (!form.name.trim() || !amt || amt<=0) return;
        onSave({ ...form, amount:amt, amortizeMonths:Number(form.amortizeMonths) });
    };
    const preview = form.amount && Number(form.amount)>0 ? Number(form.amount)/Number(form.amortizeMonths) : null;
    return (
        <div style={{ ...s.card, padding:"13px 16px", display:"grid", gap:9, border:`1px solid rgba(16,185,129,0.2)` }}>
            <div>
                <div style={{ fontSize:10, color:t.textSub, marginBottom:3 }}>{isEn?"Expense name *":"Nom de la dépense *"}</div>
                <input autoFocus value={form.name} onChange={e=>up("name",e.target.value)}
                       placeholder={isEn?"TL annual pass, School fees…":"Abonnement TL, Frais de scolarité…"}
                       style={{ ...s.input, width:"100%" }} />
            </div>
            <div style={{ display:"grid", gridTemplateColumns:"1fr 80px", gap:8 }}>
                <div>
                    <div style={{ fontSize:10, color:t.textSub, marginBottom:3 }}>{isEn?"Total amount *":"Montant total *"}</div>
                    <input type="number" min="0" step="10" value={form.amount} onChange={e=>up("amount",e.target.value)}
                           placeholder="0" style={{ ...s.input, width:"100%" }} />
                </div>
                <div>
                    <div style={{ fontSize:10, color:t.textSub, marginBottom:3 }}>{bt("currency")}</div>
                    <select value={form.currency} onChange={e=>up("currency",e.target.value)} style={{ ...s.sel, width:"100%" }}>
                        <option>CHF</option><option>EUR</option>
                    </select>
                </div>
            </div>
            <div>
                <div style={{ fontSize:10, color:t.textSub, marginBottom:3 }}>{isEn?"Spread over":"Étaler sur"}</div>
                <select value={form.amortizeMonths} onChange={e=>up("amortizeMonths",e.target.value)} style={{ ...s.sel, width:"100%" }}>
                    {PERIODS.map(([v,l])=><option key={v} value={v}>{l}</option>)}
                </select>
            </div>
            <div>
                <div style={{ fontSize:10, color:t.textSub, marginBottom:3 }}>{bt("annual_cat")}</div>
                <select value={form.category} onChange={e=>up("category",e.target.value)} style={{ ...s.sel, width:"100%" }}>
                    <option value="">{isEn?"No category":"Sans catégorie"}</option>
                    {BUDGET_CATS_DATA.map(c=><option key={c.id} value={c.id}>{c.icon} {catLabel(c)}</option>)}
                </select>
            </div>
            {preview !== null && (
                <div style={{ padding:"8px 12px", borderRadius:8, background:"rgba(16,185,129,0.08)", fontSize:12, color:"#10b981", fontWeight:700 }}>
                    {isEn?"→ Monthly share:":"→ Part mensuelle :"} {preview.toLocaleString("fr-FR",{minimumFractionDigits:2,maximumFractionDigits:2})} {form.currency}{bt("per_month")}
                </div>
            )}
            <div style={{ display:"flex", gap:8, justifyContent:"flex-end" }}>
                <button onClick={onCancel} style={{ padding:"5px 12px", borderRadius:8, border:`1px solid ${t.cardBdr}`, background:"none", color:t.textSub, fontSize:11, cursor:"pointer" }}>{bt("cancel")}</button>
                <button onClick={handleSave} style={{ padding:"5px 14px", borderRadius:8, border:"none", background:COL, color:"#0f1117", fontSize:11, cursor:"pointer", fontWeight:700 }}>{initialData?bt("modify"):bt("save")}</button>
            </div>
        </div>
    );
}

export function RecurringForm({ initialData, onSave, onCancel, s, t, COL, bt }) {
    const [form, setForm] = useState(initialData ? { ...initialData, amount:String(initialData.amount) } : { from:"maman", amount:"", inputCurrency:"CHF", startDate:getTodayKey().slice(0,7)+"-01", note:"" });
    const up = (k, v) => setForm(f => ({ ...f, [k]:v }));
    const handleSave = () => {
        const amt = parseFloat(form.amount);
        if (!amt || amt <= 0) return;
        onSave({ ...form, amount:amt });
    };
    return (
        <div style={{ display:"grid", gap:8, padding:"12px 0", borderTop:`1px solid ${t.divider}`, marginTop:8 }}>
            <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:8 }}>
                <div>
                    <label style={{ fontSize:11, color:t.textSub, display:"block", marginBottom:3 }}>{bt("from")}</label>
                    <select value={form.from} onChange={e=>up("from",e.target.value)} style={{ ...s.sel, width:"100%", fontSize:12, padding:"5px 8px" }}>
                        <option value="maman">💗 Maman</option>
                        <option value="papa">💙 Papa</option>
                    </select>
                </div>
                <div>
                    <label style={{ fontSize:11, color:t.textSub, display:"block", marginBottom:3 }}>{bt("since_month")}</label>
                    <input type="month" value={form.startDate?.slice(0,7)} onChange={e=>up("startDate",e.target.value+"-01")}
                           style={{ ...s.input, width:"100%", fontSize:12, padding:"5px 8px", boxSizing:"border-box" }} />
                </div>
            </div>
            <div>
                <label style={{ fontSize:11, color:t.textSub, display:"block", marginBottom:3 }}>{bt("until_month")}</label>
                <input type="month" value={form.endDate?.slice(0,7)||""} onChange={e=>up("endDate",e.target.value?e.target.value+"-01":null)}
                       style={{ ...s.input, width:"100%", fontSize:12, padding:"5px 8px", boxSizing:"border-box" }} />
            </div>
            <div style={{ display:"grid", gridTemplateColumns:"1fr auto", gap:8 }}>
                <input type="number" min="0" step="0.01" value={form.amount} onChange={e=>up("amount",e.target.value)}
                       placeholder={bt("monthly_amount_ph")} style={{ ...s.input, fontSize:12, padding:"5px 8px" }} />
                <select value={form.inputCurrency} onChange={e=>up("inputCurrency",e.target.value)} style={{ ...s.sel, fontSize:12, padding:"5px 8px" }}>
                    <option>CHF</option><option>EUR</option>
                </select>
            </div>
            <input type="text" value={form.note} onChange={e=>up("note",e.target.value)}
                   placeholder={bt("note_opt")} style={{ ...s.input, fontSize:12, padding:"5px 8px" }} />
            <div style={{ display:"flex", gap:8, justifyContent:"flex-end" }}>
                <button onClick={onCancel} style={{ padding:"5px 12px", borderRadius:8, border:`1px solid ${t.cardBdr}`, background:"none", color:t.textSub, fontSize:11, cursor:"pointer" }}>{bt("cancel")}</button>
                <button onClick={handleSave} style={{ padding:"5px 14px", borderRadius:8, border:"none", background:COL, color:"#0f1117", fontSize:11, cursor:"pointer", fontWeight:700 }}>{initialData?bt("modify"):bt("save")}</button>
            </div>
        </div>
    );
}

export function ContribForm({ onSave, onCancel, s, t, COL, bt }) {
    const [form, setForm] = useState({ from:"papa", type:"somme", amount:"", inputCurrency:"CHF", date:getTodayKey(), note:"" });
    const up = (k, v) => setForm(f => ({ ...f, [k]:v }));
    const handleSave = () => {
        const amt = parseFloat(form.amount);
        if (!amt || amt <= 0) return;
        onSave({ id:uid(), ...form, amount:amt });
    };
    return (
        <div style={{ ...s.card, padding:"14px", display:"grid", gap:10, border:`1px solid rgba(16,185,129,0.2)` }}>
            <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:8 }}>
                <div>
                    <div style={{ fontSize:10, color:t.textSub, marginBottom:3 }}>{bt("from")}</div>
                    <select value={form.from} onChange={e=>up("from",e.target.value)} style={{ ...s.sel, width:"100%" }}>
                        <option value="papa">💙 Papa</option>
                        <option value="maman">💗 Maman</option>
                        <option value="moi">🙋 {bt("me_lbl")} ({bt("income").split(" / ")[0]})</option>
                    </select>
                </div>
                <div>
                    <div style={{ fontSize:10, color:t.textSub, marginBottom:3 }}>{bt("type")}</div>
                    <select value={form.type} onChange={e=>up("type",e.target.value)} style={{ ...s.sel, width:"100%" }}>
                        <option value="somme">{bt("lump")}</option>
                        <option value="virement">{bt("transfer")}</option>
                        {form.from==="moi" && <option value="revenu">{bt("income")}</option>}
                    </select>
                </div>
            </div>
            <div style={{ display:"grid", gridTemplateColumns:"1fr 80px 1fr", gap:8 }}>
                <div>
                    <div style={{ fontSize:10, color:t.textSub, marginBottom:3 }}>{bt("amount")}</div>
                    <input autoFocus type="number" min="0" step="0.01" value={form.amount} onChange={e=>up("amount",e.target.value)}
                           onKeyDown={e=>{ if(e.key==="Enter") handleSave(); if(e.key==="Escape") onCancel(); }}
                           placeholder={bt("amount_ph")} style={{ ...s.input, width:"100%" }} />
                </div>
                <div>
                    <div style={{ fontSize:10, color:t.textSub, marginBottom:3 }}>{bt("currency")}</div>
                    <select value={form.inputCurrency} onChange={e=>up("inputCurrency",e.target.value)} style={{ ...s.sel, width:"100%" }}>
                        <option value="CHF">CHF</option>
                        <option value="EUR">EUR</option>
                    </select>
                </div>
                <div>
                    <div style={{ fontSize:10, color:t.textSub, marginBottom:3 }}>{bt("date")}</div>
                    <input type="date" value={form.date} onChange={e=>up("date",e.target.value)} style={{ ...s.input, width:"100%" }} />
                </div>
            </div>
            <div>
                <div style={{ fontSize:10, color:t.textSub, marginBottom:3 }}>{bt("note_opt")}</div>
                <input value={form.note} onChange={e=>up("note",e.target.value)}
                       onKeyDown={e=>{ if(e.key==="Enter") handleSave(); if(e.key==="Escape") onCancel(); }}
                       placeholder={bt("contrib_note_ph")} style={{ ...s.input, width:"100%" }} />
            </div>
            <div style={{ display:"flex", gap:8, justifyContent:"flex-end" }}>
                <button onClick={onCancel} style={{ padding:"7px 14px", borderRadius:8, border:`1px solid ${t.inpBdr}`, background:"transparent", color:t.textSub, fontSize:12, cursor:"pointer" }}>{bt("cancel")}</button>
                <button onClick={handleSave} style={{ padding:"7px 18px", borderRadius:8, border:`1px solid rgba(16,185,129,0.4)`, background:"rgba(16,185,129,0.12)", color:COL, fontSize:12, fontWeight:700, cursor:"pointer" }}>{bt("save")}</button>
            </div>
        </div>
    );
}

export function ExpenseForm({ initialData, onSave, onCancel, s, t, COL, bt }) {
    const catLabel = c => c ? (typeof _LANG!=="undefined"&&_LANG==="en" ? c.en : c.fr) : "";
    const empty = { description:"", date:getTodayKey(), amount:"", inputCurrency:"CHF", category:"bouffe", paidBy:"maman", isShared:false, splitMaman:50, excludeFromBalance:false, note:"" };
    const [form, setForm] = useState(initialData ? { ...initialData, amount:String(initialData.amount) } : empty);
    const up = (k, v) => setForm(f => ({ ...f, [k]:v }));
    const handleSave = () => {
        const amt = parseFloat(form.amount);
        if (!form.description.trim() || !amt || amt <= 0) return;
        onSave({ ...form, amount:amt, splitMaman:form.isShared ? Number(form.splitMaman) : 50 });
    };
    return (
        <div style={{ ...s.card, padding:"16px", display:"grid", gap:12, border:`1px solid rgba(16,185,129,0.2)` }}>
            <div>
                <div style={{ fontSize:10, color:t.textSub, marginBottom:3 }}>{bt("description")}</div>
                <input autoFocus value={form.description} onChange={e=>up("description",e.target.value)}
                       onKeyDown={e=>{ if(e.key==="Enter") handleSave(); if(e.key==="Escape") onCancel(); }}
                       placeholder={bt("expense_desc_ph")} style={{ ...s.input, width:"100%" }} />
            </div>
            <div style={{ display:"grid", gridTemplateColumns:"1fr 80px 1fr 1fr", gap:8 }}>
                <div>
                    <div style={{ fontSize:10, color:t.textSub, marginBottom:3 }}>{bt("amount")}</div>
                    <input type="number" min="0" step="0.01" value={form.amount} onChange={e=>up("amount",e.target.value)}
                           placeholder={bt("amount_ph")} style={{ ...s.input, width:"100%" }} />
                </div>
                <div>
                    <div style={{ fontSize:10, color:t.textSub, marginBottom:3 }}>{bt("currency")}</div>
                    <select value={form.inputCurrency} onChange={e=>up("inputCurrency",e.target.value)} style={{ ...s.sel, width:"100%" }}>
                        <option value="CHF">CHF</option>
                        <option value="EUR">EUR</option>
                    </select>
                </div>
                <div>
                    <div style={{ fontSize:10, color:t.textSub, marginBottom:3 }}>{bt("date")}</div>
                    <input type="date" value={form.date} onChange={e=>up("date",e.target.value)} style={{ ...s.input, width:"100%" }} />
                </div>
                <div>
                    <div style={{ fontSize:10, color:t.textSub, marginBottom:3 }}>{bt("paid_by")}</div>
                    <select value={form.paidBy} onChange={e=>up("paidBy",e.target.value)} style={{ ...s.sel, width:"100%" }}>
                        <option value="maman">💗 Maman</option>
                        <option value="papa">💙 Papa</option>
                        <option value="moi">🙋 {bt("me_lbl")}</option>
                    </select>
                </div>
            </div>
            <div>
                <div style={{ fontSize:10, color:t.textSub, marginBottom:6 }}>{bt("category")}</div>
                <div style={{ display:"flex", gap:6, flexWrap:"wrap" }}>
                    {BUDGET_CATS.map(c => (
                        <button key={c.id} onClick={()=>up("category",c.id)}
                                style={{ padding:"5px 12px", borderRadius:20, border:`1px solid ${form.category===c.id?"rgba(16,185,129,0.5)":t.filterBdr}`, background:form.category===c.id?"rgba(16,185,129,0.12)":"transparent", color:form.category===c.id?COL:t.textSub, fontSize:11, cursor:"pointer", fontWeight:form.category===c.id?700:400 }}>
                            {c.icon} {catLabel(c)}
                        </button>
                    ))}
                </div>
            </div>
            <div style={{ display:"flex", alignItems:"center", gap:14, flexWrap:"wrap" }}>
                <label style={{ display:"flex", alignItems:"center", gap:6, cursor:"pointer", fontSize:12, color:t.textSub, userSelect:"none" }}>
                    <input type="checkbox" checked={form.isShared} onChange={e=>up("isShared",e.target.checked)}
                           style={{ accentColor:COL, width:14, height:14 }} />
                    {bt("shared")}
                </label>
                {form.isShared && (
                    <>
                        <div style={{ display:"flex", alignItems:"center", gap:6, fontSize:12, color:t.textSub }}>
                            <span>{bt("maman_share_lbl")}</span>
                            <input type="number" min="0" max="100" value={form.splitMaman}
                                   onChange={e=>up("splitMaman",Math.max(0,Math.min(100,Number(e.target.value))))}
                                   style={{ ...s.input, width:55, padding:"3px 7px", fontSize:12 }} />
                            <span>% — Papa {100-(Number(form.splitMaman)||0)}%</span>
                        </div>
                        <label style={{ display:"flex", alignItems:"center", gap:6, cursor:"pointer", fontSize:12, color:t.textSub, userSelect:"none" }}>
                            <input type="checkbox" checked={form.excludeFromBalance} onChange={e=>up("excludeFromBalance",e.target.checked)}
                                   style={{ accentColor:"#f97316", width:14, height:14 }} />
                            {bt("exclude_balance")}
                        </label>
                    </>
                )}
            </div>
            <div style={{ display:"flex", gap:8, justifyContent:"flex-end" }}>
                <button onClick={onCancel} style={{ padding:"7px 14px", borderRadius:8, border:`1px solid ${t.inpBdr}`, background:"transparent", color:t.textSub, fontSize:12, cursor:"pointer" }}>{bt("cancel")}</button>
                <button onClick={handleSave} style={{ padding:"7px 20px", borderRadius:8, border:`1px solid rgba(16,185,129,0.4)`, background:"rgba(16,185,129,0.12)", color:COL, fontSize:12, fontWeight:700, cursor:"pointer" }}>
                    {initialData ? bt("modify") : bt("add_expense")}
                </button>
            </div>
        </div>
    );
}
