import { useState } from "react";
import { CardTitle, GlassCard } from "./DayExtras.jsx";
import { PaperSheet } from "./PaperSheet.jsx";
import { Flower, Grove } from "./Plant.jsx";
import { FLOWERS, PETALS, PLANTS_PER_TREE, flowerOf, growthOf, growthText, petalName, ticksOf } from "../lib/garden.js";
import { useDragReorder } from "../lib/hooks.js";
import { L, _LANG } from "../lib/i18n.js";
import { computeDayStreak, computeWeekStreak, habitOnDay, localDate, uid } from "../lib/utils.js";

const DOW = () => (_LANG==="fr" ? "L,M,M,J,V,S,D" : "M,T,W,T,F,S,S").split(",");
const DOW_LONG = () => (_LANG==="fr" ? "lun.,mar.,mer.,jeu.,ven.,sam.,dim." : "Mon,Tue,Wed,Thu,Fri,Sat,Sun").split(",");

// ── HabitsView: a garden. Each habit is a plant that grows when it is ticked ──

const SOIL = "#4b2a26", CREAM = "#fbeee6";
const SKY = 138, BED = 78;   // height of the sky and of the soil in each row of a flower bed

function PlantCell({ habit, idx, kind, done, off, ticks, streak, onToggle, onOpen, onReorder }) {
    const { dragOver, dragProps } = useDragReorder(idx, onReorder, `habit-${kind}`);
    const growth = growthOf(ticks, kind);
    return (
        <li {...dragProps} style={{ position:"relative", height:SKY + BED, outline: dragOver ? `2px dashed ${CREAM}` : "none", outlineOffset:-4, borderRadius:14 }}>
            <button type="button" className="plant" aria-pressed={done} onClick={() => onToggle(habit.id)} aria-label={habit.text}
                    title={`${habit.text} · ${growthText(growth)}`}
                    style={{ position:"absolute", inset:0, width:"100%", display:"block", padding:0, border:"none", background:"none", cursor:"pointer", color:CREAM, textAlign:"center" }}>
                <span style={{ position:"absolute", left:0, right:0, top:0, height:SKY + 6, display:"flex", alignItems:"flex-end", justifyContent:"center",
                    background: done ? "radial-gradient(circle at 50% 58%, rgba(255,224,170,0.42), transparent 62%)" : "none", transition:"background .5s" }}>
                    <span key={String(done)} className={done ? "plant-pop" : ""} style={{ transformOrigin:"50% 100%", opacity: off ? 0.45 : done ? 1 : 0.92, filter: done ? "none" : "saturate(.85)", transition:"opacity .4s, filter .4s" }}><Grove habit={habit} growth={growth} /></span>
                </span>
                <span style={{ position:"absolute", left:6, right:6, top:SKY + 14, display:"grid", gap:3, justifyItems:"center" }}>
                    <span style={{ fontSize:13, fontWeight:600, lineHeight:1.25, display:"-webkit-box", WebkitLineClamp:2, WebkitBoxOrient:"vertical", overflow:"hidden", overflowWrap:"anywhere" }}>{habit.icon} {habit.text}</span>
                    <span style={{ fontSize:11, color:"rgba(251,238,230,0.78)" }}>{off ? L("se repose", "resting") : ticks ? `${ticks} ×` : L("à planter", "to plant")}{growth.trees > 0 ? ` · 🌳 ${growth.trees}` : ""}{streak > 1 ? ` · 🔥 ${streak}` : ""}</span>
                </span>
                <span aria-hidden="true" style={{ position:"absolute", top:10, left:10, width:24, height:24, borderRadius:"50%", display:"grid", placeItems:"center", fontSize:12, fontWeight:800, border: done ? "none" : "2px solid rgba(251,238,230,0.5)", background: done ? "#f1cf7c" : "transparent", color:"#4a1830" }}>{done ? "✓" : ""}</span>
            </button>
            <button type="button" className="plant-more" onClick={() => onOpen(habit)} aria-label={L(`Modifier : ${habit.text}`, `Edit: ${habit.text}`)}
                    style={{ position:"absolute", top:6, right:6, width:32, height:32, border:"none", borderRadius:"50%", background:"rgba(40,12,22,0.35)", color:CREAM, cursor:"pointer", fontSize:15, lineHeight:1 }}>⋯</button>
        </li>
    );
}

function Bed({ title, accent, right, hint, onPlant, plantLabel, children, s, t, delay }) {
    return (
        <GlassCard s={s} delay={delay} label={`${title} ${accent}`}>
            <CardTitle main={title} accent={accent} right={right} t={t} />
            {hint && <p style={{ margin:"-4px 0 12px", fontSize:13, color:t.textSub }}>{hint}</p>}
            <ul style={{ listStyle:"none", margin:0, padding:"0 8px", borderRadius:16, overflow:"hidden", display:"grid", gridTemplateColumns:"repeat(auto-fit,minmax(128px,1fr))",
                backgroundImage:`repeating-linear-gradient(180deg, #5b2a4c 0, #a4597a ${SKY * 0.6}px, #e2a48f ${SKY}px, #6a3d30 ${SKY}px, ${SOIL} ${SKY + 7}px, ${SOIL} ${SKY + BED}px)` }}>
                {children}
                <li style={{ height:SKY + BED }}>
                    <button type="button" className="plant-new" onClick={onPlant} style={{ width:"100%", height:"100%", border:"none", background:"none", color:CREAM, cursor:"pointer", display:"grid", gridTemplateRows:`${SKY}px 1fr`, justifyItems:"center", padding:0 }}>
                        <span aria-hidden="true" style={{ alignSelf:"end", marginBottom:12, width:44, height:44, borderRadius:"50%", border:"2px dashed rgba(251,238,230,0.75)", display:"grid", placeItems:"center", fontSize:22 }}>+</span>
                        <span style={{ marginTop:14, fontSize:13, fontWeight:600 }}>{plantLabel}</span>
                    </button>
                </li>
            </ul>
        </GlassCard>
    );
}

const KINDS = () => [["day", L("Chaque jour", "Daily")], ["week", L("Chaque semaine", "Weekly")], ["supp", L("Complément", "Supplement")]];

// Add or edit a habit. `sheet` = { kind, habit? }; an existing weekly habit stays weekly.
function HabitSheet({ sheet, info, onSave, onRemove, onClose }) {
    const { habit } = sheet;
    const [kind, setKind] = useState(sheet.kind);
    const [text, setText] = useState(habit?.text || "");
    const [icon, setIcon] = useState(habit?.icon || (sheet.kind === "supp" ? "💊" : "🌱"));
    const [days, setDays] = useState(habit?.days?.length ? habit.days : [0,1,2,3,4,5,6]);
    const [look, setLook] = useState(() => { const f = flowerOf(habit || { id:uid() }); return { flower:f.kind, petal:f.petal }; });
    const pick = on => ({ width:44, height:44, padding:0, display:"grid", placeItems:"center", borderRadius:12, border:`2px solid ${on ? "#6e1f42" : "transparent"}`, background: on ? "rgba(110,31,66,0.1)" : "transparent", cursor:"pointer" });
    const field = { padding:"10px 12px", borderRadius:10, border:"1px solid rgba(74,24,48,0.3)", background:"rgba(255,255,255,0.7)", color:"#4a1830", fontSize:15, fontFamily:"inherit", colorScheme:"light" };
    const chip = on => ({ minHeight:36, padding:"0 14px", borderRadius:999, border:"1px solid rgba(74,24,48,0.3)", background: on ? "#6e1f42" : "transparent", color: on ? "#fff" : "#4a1830", fontSize:13, fontWeight:600, cursor:"pointer" });
    const flip = d => setDays(cur => { const next = cur.includes(d) ? cur.filter(x => x !== d) : [...cur, d].sort(); return next.length ? next : cur; });   // at least one day
    const submit = e => { e.preventDefault(); if (text.trim()) onSave(kind, { text:text.trim(), icon:icon.trim() || "🌱", ...look, ...(kind === "week" ? {} : { days: days.length === 7 ? [] : days, supp: kind === "supp" }) }); };
    const kinds = habit ? (sheet.kind === "week" ? [] : KINDS().filter(k => k[0] !== "week")) : KINDS();
    return (
        <PaperSheet label={habit ? habit.text : L("Planter une habitude", "Plant a habit")} onClose={onClose} width={460}>
            <form onSubmit={submit} style={{ display:"grid", gap:16 }}>
                <h2 style={{ margin:0, fontSize:20, fontWeight:600 }}>{habit ? L("Ta plante", "Your plant") : L("Planter une habitude", "Plant a habit")}</h2>
                {habit && (
                    <div style={{ display:"flex", alignItems:"center", gap:16, padding:"6px 14px", borderRadius:14, background:"rgba(110,31,66,0.07)" }}>
                        <span style={{ flexShrink:0 }}><Grove habit={{ ...habit, ...look }} growth={info} scale={0.85} /></span>
                        <p style={{ margin:0, fontSize:14, lineHeight:1.5 }}>{L("Cochée", "Ticked")} <strong>{info.ticks} ×</strong>{L(" : ", ": ")}{growthText(info)}.<br />
                            {info.level === null ? L("La prochaine fois, une nouvelle pousse sort à côté.", "Next time, a new sprout comes up beside it.") : L(`Encore ${info.next} et elle grandit.`, `${info.next} more and it grows.`)}
                            {info.plants > 0 && <><br />{L(`${PLANTS_PER_TREE} plantes fleuries font un arbre.`, `${PLANTS_PER_TREE} plants in bloom make a tree.`)}</>}
                            {info.streak > 1 && <><br />🔥 {info.streak} {info.kind === "week" ? L("semaines de suite", "weeks in a row") : L("jours de suite", "days in a row")}</>}</p>
                    </div>
                )}
                <div style={{ display:"flex", gap:8 }}>
                    <input value={icon} onChange={e => setIcon(e.target.value)} aria-label={L("Icône", "Icon")} style={{ ...field, width:54, textAlign:"center", fontSize:18 }} />
                    <input value={text} onChange={e => setText(e.target.value)} autoFocus={!habit} aria-label={L("Nom de l'habitude", "Habit name")} placeholder={kind === "supp" ? L("Vitamine D, magnésium…", "Vitamin D, magnesium…") : L("Lire dix minutes, marcher…", "Read ten minutes, walk…")} style={{ ...field, flex:1, minWidth:0 }} />
                </div>
                {kinds.length > 0 && <div role="group" aria-label={L("Rythme", "Rhythm")} style={{ display:"flex", gap:6, flexWrap:"wrap" }}>
                    {kinds.map(([id, lbl]) => <button key={id} type="button" aria-pressed={kind === id} onClick={() => { setKind(id); if (id === "supp" && icon === "🌱") setIcon("💊"); }} style={chip(kind === id)}>{lbl}</button>)}
                </div>}
                {kind !== "week" && <div role="group" aria-label={L("Quels jours ?", "Which days?")} style={{ display:"flex", gap:6, alignItems:"center", flexWrap:"wrap" }}>
                    {DOW().map((lbl, d) => <button key={d} type="button" aria-pressed={days.includes(d)} aria-label={DOW_LONG()[d]} onClick={() => flip(d)} style={{ ...chip(days.includes(d)), width:36, padding:0 }}>{lbl}</button>)}
                </div>}
                <div style={{ display:"grid", gap:4 }}>
                    <div role="group" aria-label={L("Fleur", "Flower")} style={{ display:"flex", gap:4, flexWrap:"wrap" }}>
                        {FLOWERS().map((name, i) => <button key={name} type="button" aria-pressed={look.flower === i} aria-label={name} title={name} onClick={() => setLook(l => ({ ...l, flower:i }))} style={pick(look.flower === i)}><Flower kind={i} color={PETALS[look.petal]} /></button>)}
                    </div>
                    <div role="group" aria-label={L("Couleur", "Colour")} style={{ display:"flex", gap:4, flexWrap:"wrap" }}>
                        {PETALS.map((c, i) => <button key={c} type="button" aria-pressed={look.petal === i} aria-label={petalName(i)} title={petalName(i)} onClick={() => setLook(l => ({ ...l, petal:i }))} style={pick(look.petal === i)}><span style={{ width:24, height:24, borderRadius:"50%", background:c }} /></button>)}
                    </div>
                    {habit && !info.trees && !info.plants && info.level < 3 && <p style={{ margin:"2px 0 0", fontSize:12 }}>{L("Tu verras sa couleur dès le bouton, sa fleur ensuite.", "Its colour shows from the bud, its flower after that.")}</p>}
                </div>
                <div style={{ display:"flex", gap:10, alignItems:"center" }}>
                    <button type="submit" disabled={!text.trim()} style={{ ...chip(true), minHeight:42, padding:"0 22px", border:"none", opacity: text.trim() ? 1 : 0.5 }}>{habit ? L("Enregistrer", "Save") : L("Planter", "Plant")}</button>
                    {habit && <button type="button" onClick={onRemove} style={{ marginLeft:"auto", border:"none", background:"none", color:"#b23a48", fontSize:13, cursor:"pointer", padding:"10px 4px" }}>{L("Déterrer", "Dig up")}</button>}
                </div>
            </form>
        </PaperSheet>
    );
}

export function HabitsView({ weekDone, dayDone, onToggleWeek, onToggleDay, habitsData, weekKey, selectedDay, weeklyHabits, dailyHabits, onAddWeekly, onRemoveWeekly, onUpdateWeekly, onReorderWeekly, onAddDaily, onRemoveDaily, onUpdateDaily, onReorderDaily, s, t }) {
    const [sheet, setSheet] = useState(null);
    const kindOf = kind => (kind === "week" ? "week" : "day");
    const ticks = (h, kind) => ticksOf(h.id, kind === "week" ? habitsData?.weeks : habitsData?.days);
    const streak = (h, kind) => kind === "week" ? computeWeekStreak(h.id, habitsData, weekKey) : computeDayStreak(h.id, habitsData, selectedDay, h);

    // supplements are daily habits too, with their own bed; `idx` = place in the full list, needed to reorder
    const daily = dailyHabits.map((h, idx) => ({ h, idx }));
    const plain = daily.filter(x => !x.h.supp), supps = daily.filter(x => x.h.supp);
    const weekly = weeklyHabits.map((h, idx) => ({ h, idx }));

    const cells = (list, kind) => list.map(({ h, idx }) => {
        const isWeek = kind === "week";
        return <PlantCell key={h.id} habit={h} idx={idx} kind={kindOf(kind)} done={(isWeek ? weekDone : dayDone).includes(h.id)} off={!isWeek && !habitOnDay(h, selectedDay)}
                          ticks={ticks(h, kind)} streak={streak(h, kind)} onToggle={isWeek ? onToggleWeek : onToggleDay} onOpen={habit => setSheet({ kind, habit })} onReorder={isWeek ? onReorderWeekly : onReorderDaily} />;
    });
    const count = list => { const due = list.filter(x => habitOnDay(x.h, selectedDay)); return due.length ? `${due.filter(x => dayDone.includes(x.h.id)).length}/${due.length}` : ""; };
    const day = localDate(selectedDay).toLocaleDateString(_LANG==="fr" ? "fr-FR" : "en-US", { weekday:"long", day:"numeric", month:"long" });

    const save = (kind, patch) => {
        const { habit } = sheet;
        if (habit) (sheet.kind === "week" ? onUpdateWeekly : onUpdateDaily)(habit.id, patch);
        else if (kind === "week") onAddWeekly(patch.text, patch.icon, { flower:patch.flower, petal:patch.petal });
        else onAddDaily(patch.text, patch.icon, { days:patch.days, supp:patch.supp, flower:patch.flower, petal:patch.petal });
        setSheet(null);
    };
    const info = sheet?.habit && (() => { const n = ticks(sheet.habit, sheet.kind), k = kindOf(sheet.kind); return { ...growthOf(n, k), kind:k, streak:streak(sheet.habit, sheet.kind) }; })();

    return (
        <>
            <div className="fi" style={{ display:"grid", gap:16 }}>
                <Bed title={L("Le jardin", "The garden")} accent={L("du jour", "of the day")} right={[day, count(plain)].filter(Boolean).join(" · ")} plantLabel={L("Planter", "Plant")} onPlant={() => setSheet({ kind:"day" })} s={s} t={t}
                     hint={L("Clique sur une plante pour la cocher : elle grandit. Un jour manqué ne lui fait rien, et une fois fleurie, une autre pousse à côté.", "Click a plant to tick it: it grows. A missed day does it no harm, and once in bloom another sprouts beside it.")}>{cells(plain, "day")}</Bed>
                <Bed title={L("Le potager", "The patch")} accent={L("de la semaine", "of the week")} right={weekly.length ? `${weekDone.filter(id => weeklyHabits.some(h => h.id === id)).length}/${weekly.length}` : ""} plantLabel={L("Planter", "Plant")} onPlant={() => setSheet({ kind:"week" })} s={s} t={t} delay={80}>{cells(weekly, "week")}</Bed>
                <Bed title={L("Les", "The")} accent={L("compléments", "supplements")} right={count(supps)} plantLabel={L("Ajouter", "Add")} onPlant={() => setSheet({ kind:"supp" })} s={s} t={t} delay={160}>{cells(supps, "supp")}</Bed>
            </div>
            {sheet && <HabitSheet sheet={sheet} info={info} onSave={save} onRemove={() => { (sheet.kind === "week" ? onRemoveWeekly : onRemoveDaily)(sheet.habit.id); setSheet(null); }} onClose={() => setSheet(null)} />}
        </>
    );
}
