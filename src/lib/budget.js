import { BUDGET_CATS } from "./categories.js";
import { _LANG } from "./i18n.js";
import { getTodayKey, localDate } from "./utils.js";

export const BUDGET_I18N = {
    en:{
        tab_overview:"📅 By Month", tab_expenses:"📋 Expenses", tab_contribs:"💸 Contributions", tab_previsionnel:"🎯 Budget Plan",
        total_expenses:"Total Expenses", my_income:"My Income", balance:"Balance",
        category_breakdown:"Category Breakdown", shared_balance:"Shared expense balance",
        recurring:"🔁 Recurring Transfers", one_time:"💸 One-time Contributions",
        monthly_budget:"Monthly Budgets", annual_budget:"Fixed Expenses (monthly amortized)",
        add_expense:"+ Expense", add_contrib:"+ Add", configure:"+ Configure",
        reimburse:"✓ Log reimbursement", close:"✕ Close", save:"Save", cancel:"Cancel", modify:"Update",
        description:"Description *", amount:"Amount *", currency:"Currency", date:"Date",
        paid_by:"Paid by", category:"Category", shared:"Shared expense (both should have paid)",
        exclude_balance:"Exclude from balance", maman_share:"Maman's share %", note_opt:"Note (optional)",
        from:"From", type:"Type",
        no_data:"No data for this period", no_expense_filter:"No expenses for this filter",
        no_expense:"No expenses", no_contrib:"No one-time contributions",
        no_recur:"No recurring transfers — set up monthly transfers from your parents here",
        no_budget:"No budget set", budget_balanced:"✓ Perfectly balanced — nothing to reimburse!",
        budget_label:"Monthly budget:", spent_lbl:"spent", over_lbl:"over budget", left_lbl:"remaining",
        months_left_lbl:"months remaining", at_rate_lbl:"at current rate", of_envelope:"% of envelope",
        sem_all:"All periods", sem_automne:"Fall", sem_printemps:"Spring",
        reimb_to:"Reimburse to", reimb_note:"Note", reimb_history:"Reimbursement history",
        add_annual:"+ Fixed expense", annual_name:"Expense name", annual_year:"",
        annual_amount:"Annual amount", annual_cat:"Category (optional)",
        lump:"Lump sum", transfer:"Monthly transfer", income:"Income / Salary",
        export_csv:"📥 Export", low_balance:"Low Balance", budget_exceeded:"Budget exceeded!",
        all_categories:"All categories", all_payers:"All payers", sub_total:"Sub-total:",
        displayed_in:"Displayed in", exchange_rate:"1 CHF =",
        reimb_papa:"Papa owes you (shared paid by you)", reimb_maman:"Maman owes you (shared paid by you)",
        owed_to_maman:"Maman underpaid → reimburse her", owed_to_papa:"Papa underpaid → reimburse him",
        projection_lbl:"months remaining at current rate",
        already_reimbursed:"already reimbursed", net_owed:"net owed",
        since_month:"Since (month)", monthly_amount_ph:"Monthly amount", amount_ph:"0.00",
        contrib_note_ph:"Housing budget, fall semester…", expense_desc_ph:"Rent, registration, groceries…",
        maman_share_lbl:"Maman's share",
        csv_type:"Type", csv_date:"Date", csv_desc_note:"Description/Note", csv_category:"Category",
        csv_payer_from:"Payer/From", csv_amount_entered:"Amount entered", csv_currency_entered:"Currency entered",
        csv_amount_in:"Amount", csv_shared:"Shared", csv_split_maman:"Maman split %", csv_excl_balance:"Excluded from balance",
        contribution_lbl:"Contribution", expense_lbl:"Expense", yes_lbl:"Yes", no_lbl:"No",
        per_month:"/month",
        private_note:"This section contains personal financial information.",
        show_budget:"👁 Show budget", hide_budget:"🙈 Hide",
        envelope_title:"💙 Papa's budget — envelope tracking",
        spent_cap:"Spent:", received_total:"Total received:", received_lbl:"received",
        less_than_month:"less than a month", months_short:"months",
        overspent_msg:"You spent {x} more than you received.",
        low_msg:"Only {x} left", low_msg_months:" — about {n} months at the current rate",
        disable_alert:"Disable alert", categories_lbl:"categories", recurring_lbl:"recurring",
        me_lbl:"Me", excluded_lbl:"excluded", duplicate:"Duplicate",
        stopped_lbl:"stopped", stop_recur:"Stop this transfer (keeps past months)",
        delete_recur:"Delete (also erases past months)",
        confirm_delete_recur:"Delete this recurring transfer AND all its past months? To simply stop it, use ⏹ instead.",
        until_month:"Until (optional, included)",
    },
    fr:{
        tab_overview:"📅 Par mois", tab_expenses:"📋 Dépenses", tab_contribs:"💸 Contributions", tab_previsionnel:"🎯 Budget prévi",
        total_expenses:"Total dépenses", my_income:"Mes revenus", balance:"Solde restant",
        category_breakdown:"Répartition par catégorie", shared_balance:"Balance dépenses partagées",
        recurring:"🔁 Virements récurrents", one_time:"💸 Contributions ponctuelles",
        monthly_budget:"Budgets mensuels", annual_budget:"Dépenses fixes (amorties/mois)",
        add_expense:"+ Dépense", add_contrib:"+ Ajouter", configure:"+ Configurer",
        reimburse:"✓ Logger un remboursement", close:"✕ Fermer", save:"Enregistrer", cancel:"Annuler", modify:"Modifier",
        description:"Description *", amount:"Montant *", currency:"Devise", date:"Date",
        paid_by:"Payé par", category:"Catégorie", shared:"Dépense partagée (les deux auraient dû payer)",
        exclude_balance:"Exclure de la balance", maman_share:"Part de Maman %", note_opt:"Note (optionnel)",
        from:"De", type:"Type",
        no_data:"Aucune donnée pour cette période", no_expense_filter:"Aucune dépense pour ce filtre",
        no_expense:"Aucune dépense", no_contrib:"Aucune contribution ponctuelle",
        no_recur:"Aucun virement récurrent — configure ici les virements mensuels de ta mère par exemple",
        no_budget:"Pas de budget défini", budget_balanced:"✓ Parfaitement équilibré — rien à rembourser !",
        budget_label:"Budget mensuel :", spent_lbl:"dépensé", over_lbl:"dépassé", left_lbl:"restant",
        months_left_lbl:"mois restants", at_rate_lbl:"au rythme actuel", of_envelope:"% de l'enveloppe",
        sem_all:"Toutes périodes", sem_automne:"Automne", sem_printemps:"Printemps",
        reimb_to:"Rembourser à", reimb_note:"Note", reimb_history:"Historique remboursements",
        add_annual:"+ Dépense fixe", annual_name:"Nom de la dépense", annual_year:"",
        annual_amount:"Montant total", annual_cat:"Catégorie (optionnel)",
        lump:"Somme globale", transfer:"Virement mensuel", income:"Revenu / salaire",
        export_csv:"📥 Export", low_balance:"Solde bas", budget_exceeded:"Budget dépassé !",
        all_categories:"Toutes catégories", all_payers:"Tous payeurs", sub_total:"Sous-total :",
        displayed_in:"Affiché en", exchange_rate:"1 CHF =",
        reimb_papa:"Papa te doit (partagé payé par toi)", reimb_maman:"Maman te doit (partagé payé par toi)",
        owed_to_maman:"Papa a sous-payé → tu rembourses à Maman", owed_to_papa:"Maman a sous-payé → tu rembourses à Papa",
        projection_lbl:"mois restants au rythme actuel",
        already_reimbursed:"déjà remboursé", net_owed:"reste à rembourser",
        since_month:"Depuis (mois)", monthly_amount_ph:"Montant mensuel", amount_ph:"0,00",
        contrib_note_ph:"Budget logement, semestre automne…", expense_desc_ph:"Loyer, inscription, courses…",
        maman_share_lbl:"Part Maman",
        csv_type:"Type", csv_date:"Date", csv_desc_note:"Description/Note", csv_category:"Catégorie",
        csv_payer_from:"Payeur/De", csv_amount_entered:"Montant saisi", csv_currency_entered:"Devise saisie",
        csv_amount_in:"Montant", csv_shared:"Partagé", csv_split_maman:"Split Maman%", csv_excl_balance:"Exclu balance",
        contribution_lbl:"Contribution", expense_lbl:"Dépense", yes_lbl:"Oui", no_lbl:"Non",
        per_month:"/mois",
        private_note:"Cette section contient des informations financières personnelles.",
        show_budget:"👁 Voir le budget", hide_budget:"🙈 Masquer",
        envelope_title:"💙 Budget Papa — suivi de l'enveloppe",
        spent_cap:"Dépensé :", received_total:"Reçu au total :", received_lbl:"reçu",
        less_than_month:"moins d'un mois", months_short:"mois",
        overspent_msg:"Tu as dépensé {x} de plus que ce que tu as reçu.",
        low_msg:"Il te reste seulement {x}", low_msg_months:" — environ {n} mois au rythme actuel",
        disable_alert:"Désactiver l'alerte", categories_lbl:"catégories", recurring_lbl:"récurrent",
        me_lbl:"Moi", excluded_lbl:"exclu", duplicate:"Dupliquer",
        stopped_lbl:"arrêté", stop_recur:"Arrêter ce virement (garde les mois passés)",
        delete_recur:"Supprimer (efface aussi les mois passés)",
        confirm_delete_recur:"Supprimer ce virement récurrent ET tous ses mois passés ? Pour juste l'arrêter, utilise plutôt ⏹.",
        until_month:"Jusqu'à (optionnel, inclus)",
    }
};

export function getBudgetSemesters() {
    const isEn = typeof _LANG !== "undefined" && _LANG === "en";
    const y = new Date().getFullYear();
    const sems = [];
    for (let yr = y - 1; yr <= y + 1; yr++) {
        sems.push({ id:`${yr}-automne`,   label:`${isEn?"Fall":"Automne"} ${yr}`,   start:`${yr}-09-01`,   end:`${yr+1}-01-31` });
        sems.push({ id:`${yr}-printemps`, label:`${isEn?"Spring":"Printemps"} ${yr}`, start:`${yr}-02-01`, end:`${yr}-06-30` });
    }
    return sems.sort((a,b) => a.start.localeCompare(b.start));
}

export function genRecurring(recurring) {
    const result = [];
    const today = getTodayKey();
    (recurring || []).forEach(r => {
        let d = new Date(r.startDate + "T12:00:00");
        d.setDate(1);
        // Generated up to today, or up to the end month (included) if the transfer was stopped
        const lastKey = r.endDate && r.endDate < today ? r.endDate : today;
        const endD = new Date(lastKey + "T12:00:00");
        while (d <= endD) {
            const dk = d.toISOString().slice(0,7) + "-01";
            result.push({ id:`rec_${r.id}_${dk}`, from:r.from, type:"virement", amount:r.amount, inputCurrency:r.inputCurrency, date:dk, note:r.note, isRecurring:true, recurringId:r.id });
            d.setMonth(d.getMonth() + 1);
        }
    });
    return result;
}

// Recurring expenses (rent, subscriptions…): one virtual expense per month on the chosen day,
// from the start month until today (or the end month, included).
export function genRecurringExpenses(list) {
    const result = [];
    const today = getTodayKey();
    (list || []).forEach(r => {
        const d = localDate((r.startDate || today).slice(0,7) + "-01");
        const lastKey = r.endDate && r.endDate.slice(0,7) < today.slice(0,7) ? r.endDate.slice(0,7) + "-31" : today;
        const day = Math.min(28, Math.max(1, Number(r.day) || 1));
        for (;;) {
            const dk = `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(day).padStart(2,"0")}`;
            if (dk > lastKey) break;
            result.push({ id:`recx_${r.id}_${dk.slice(0,7)}`, description:r.description, category:r.category, amount:r.amount, inputCurrency:r.inputCurrency,
                paidBy:r.paidBy, date:dk, note:r.note, isShared:!!r.isShared, splitMaman:r.splitMaman, isRecurring:true, recurringId:r.id });
            d.setMonth(d.getMonth() + 1);
        }
    });
    return result;
}

export function exportBudgetCSV(filteredExp, allContribs, toD, DCUR, bt) {
    const rows = [[bt("csv_type"),bt("csv_date"),bt("csv_desc_note"),bt("csv_category"),bt("csv_payer_from"),bt("csv_amount_entered"),bt("csv_currency_entered"),`${bt("csv_amount_in")} (${DCUR})`,bt("csv_shared"),bt("csv_split_maman"),bt("csv_excl_balance")]];
    [...allContribs].sort((a,b)=>a.date.localeCompare(b.date)).forEach(c => {
        const fromLabel = c.from==="maman"?"Maman":c.from==="moi"?bt("me_lbl"):c.from==="papa"?"Papa":c.from;
        rows.push([bt("contribution_lbl"),c.date,c.note||"","",fromLabel,c.amount,c.inputCurrency,toD(c.amount,c.inputCurrency).toFixed(2),"","",""]);
    });
    [...filteredExp].sort((a,b)=>a.date.localeCompare(b.date)).forEach(e => {
        const catObj = BUDGET_CATS.find(c=>c.id===e.category);
        const cat = (catObj ? (typeof _LANG!=="undefined"&&_LANG==="en" ? catObj.en : catObj.fr) : null) || e.category;
        const payer = e.paidBy==="maman"?"Maman":e.paidBy==="papa"?"Papa":bt("me_lbl");
        rows.push([bt("expense_lbl"),e.date,e.description||"",cat,payer,e.amount,e.inputCurrency,toD(e.amount,e.inputCurrency).toFixed(2),e.isShared?bt("yes_lbl"):bt("no_lbl"),e.isShared?(e.splitMaman??50):"",e.isShared&&e.excludeFromBalance?bt("yes_lbl"):""]);
    });
    const csv = rows.map(r=>r.map(v=>`"${String(v).replace(/"/g,'""')}"`).join(",")).join("\n");
    const blob = new Blob(["﻿"+csv],{type:"text/csv;charset=utf-8;"});
    const a = document.createElement("a"); a.href=URL.createObjectURL(blob); a.download="budget_etudes.csv"; a.click();
}
