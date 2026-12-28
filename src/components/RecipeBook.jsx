import { useEffect } from "react";
import { Dish } from "./Dish.jsx";
import { FlipPages, PageArrow } from "./FlipPages.jsx";
import { useFlip } from "../lib/hooks.js";
import { L, tr } from "../lib/i18n.js";
import { INK, LINE, PAPER, SERIF, SUB } from "../lib/notebook.js";
import { RECIPE_KINDS, kindOf, scaleIngredient } from "../lib/recipes.js";
import { FONT_BODY } from "../lib/theme.js";

// ── The recipes as a notebook: contents, index tabs, one recipe per spread ────

const HEIGHT = 640, WINE = "#8c2855";
const action = main => ({ minHeight:38, padding:"0 16px", borderRadius:999, border:`1px solid ${main ? "transparent" : "rgba(74,24,48,0.32)"}`, background: main ? "#6e1f42" : "transparent", color: main ? "#fff" : INK, fontSize:13, fontWeight:600, cursor:"pointer" });
const title = { margin:0, font:`400 21px ${SERIF}`, color:WINE };

function Sheet({ side, children }) {
    return <div className="wb-scroll" style={{ position:"absolute", inset:0, boxSizing:"border-box", overflowY:"auto", padding: side === "left" ? "30px 44px 26px 32px" : "30px 32px 26px 44px", background:PAPER, color:INK, fontFamily:FONT_BODY, textAlign:"left", display:"flex", flexDirection:"column", gap:16,
        boxShadow: side === "left" ? "inset -46px 0 50px -44px rgba(70,20,40,0.35)" : "inset 46px 0 50px -44px rgba(70,20,40,0.35)" }}>{children}</div>;
}

const TitlePage = ({ count }) => (
    <Sheet side="left">
        <div style={{ margin:"auto", textAlign:"center", display:"grid", gap:14, justifyItems:"center" }}>
            <span aria-hidden="true" style={{ fontSize:46 }}>🥄</span>
            <h2 style={{ margin:0, font:`400 44px/1.1 ${SERIF}`, color:"#6e1f42" }}>{L("Mes recettes", "My recipes")}</h2>
            <p style={{ margin:0, font:`italic 400 17px ${SERIF}`, color:SUB }}>{count} {count > 1 ? L("recettes", "recipes") : L("recette", "recipe")}</p>
        </div>
    </Sheet>
);

function Contents({ recipes, kinds, onGo }) {
    return (
        <Sheet side="right">
            <h3 style={{ ...title, fontSize:28 }}>{L("Sommaire", "Contents")}</h3>
            {kinds.map(([id, icon, label, color]) => (
                <section key={id}>
                    <h4 style={{ margin:"0 0 4px", display:"inline-block", padding:"3px 10px", borderRadius:4, background:color, fontSize:14, fontWeight:600 }}>{icon} {label}</h4>
                    <ul style={{ listStyle:"none", margin:0, padding:0 }}>
                        {recipes.map((r, i) => kindOf(r)[0] === id && (
                            <li key={r.id}><button type="button" onClick={() => onGo(i)} style={{ width:"100%", display:"flex", alignItems:"baseline", gap:8, padding:"7px 2px", border:"none", background:"none", color:INK, fontFamily:"inherit", fontSize:15, textAlign:"left", cursor:"pointer" }}>
                                <span style={{ overflowWrap:"anywhere" }}>{r.name}</span><span aria-hidden="true" style={{ flex:1, borderBottom:"2px dotted rgba(74,24,48,0.25)" }} /><span style={{ color:SUB }}>{i + 1}</span>
                            </button></li>
                        ))}
                    </ul>
                </section>
            ))}
        </Sheet>
    );
}

function LeftPage({ recipe:r, servings, onServings }) {
    const round = { ...action(false), width:36, minHeight:36, padding:0 };
    return (
        <Sheet side="left">
            <div style={{ position:"relative", flexShrink:0, alignSelf:"center", width:"min(100%, 330px)", padding:"9px 9px 26px", boxSizing:"border-box", background:"#fff", transform:"rotate(-1.6deg)", boxShadow:"0 14px 24px -14px rgba(80,20,40,0.55)" }}>
                <Dish recipe={r} height={185} />
                <span aria-hidden="true" style={{ position:"absolute", top:-10, left:"50%", width:88, height:22, marginLeft:-44, background:"rgba(240,190,170,0.75)", transform:"rotate(2deg)" }} />
            </div>
            <div style={{ display:"flex", alignItems:"center", gap:10, flexWrap:"wrap" }}>
                <h3 style={{ ...title, flex:1 }}>{tr("ingredients_lbl")}</h3>
                {r.servings && <span style={{ display:"inline-flex", alignItems:"center", gap:8, fontSize:13 }}>
                    <button type="button" onClick={() => onServings(r.id, Math.max(1, servings - 1))} aria-label={L("Une portion de moins", "One serving less")} style={round}>−</button>
                    {servings} {servings > 1 ? L("portions", "servings") : L("portion", "serving")}
                    <button type="button" onClick={() => onServings(r.id, servings + 1)} aria-label={L("Une portion de plus", "One serving more")} style={round}>+</button>
                </span>}
            </div>
            {r.ingredients.length ? <ul style={{ listStyle:"none", margin:0, padding:0 }}>{r.ingredients.map((x, i) => <li key={i} style={{ padding:"7px 0", borderBottom:`1px solid ${LINE}`, fontSize:15 }}>{r.servings ? scaleIngredient(x, servings / r.servings) : x}</li>)}</ul>
                : <p style={{ margin:0, fontSize:14, color:SUB }}>{L("Pas encore d'ingrédients.", "No ingredients yet.")}</p>}
        </Sheet>
    );
}

function RightPage({ recipe:r, number, onCook, onOpen, onKind }) {
    return (
        <Sheet side="right">
            <div>
                <h2 style={{ margin:0, font:`400 32px/1.15 ${SERIF}`, color:"#6e1f42", overflowWrap:"anywhere" }}>{r.name}</h2>
                <p style={{ margin:"6px 0 0", fontSize:13, color:SUB }}>{[r.prepTime && `${r.prepTime} min`, ...(r.tags || [])].filter(Boolean).join(" · ")}</p>
            </div>
            {!kindOf(r)[0] && <div style={{ display:"grid", gap:8, padding:"12px 14px", borderRadius:4, background:"#fdeee4" }}>
                <span style={{ fontSize:13 }}>{L("Où la ranger ?", "Where does it go?")}</span>
                <span style={{ display:"flex", gap:6, flexWrap:"wrap" }}>{RECIPE_KINDS().map(([id, icon, label, color]) => <button key={id} type="button" onClick={() => onKind(r.id, id)} style={{ minHeight:34, padding:"0 11px", border:"none", borderRadius:4, background:color, color:INK, fontSize:13, cursor:"pointer" }}>{icon} {label}</button>)}</span>
            </div>}
            <h3 style={title}>{tr("steps_lbl")}</h3>
            {r.steps.length ? <ol style={{ listStyle:"none", margin:0, padding:0, display:"grid", gap:14 }}>
                {r.steps.map((x, i) => <li key={i} style={{ display:"flex", gap:14, fontSize:15, lineHeight:1.55 }}><span aria-hidden="true" style={{ font:`400 26px/1 ${SERIF}`, color:WINE, minWidth:20 }}>{i + 1}</span><span style={{ minWidth:0, overflowWrap:"anywhere" }}>{x}</span></li>)}
            </ol> : <p style={{ margin:0, fontSize:14, color:SUB }}>{L("Pas encore d'étapes. Ajoute-les depuis la fiche.", "No steps yet. Add them from the recipe card.")}</p>}
            {r.note && <p style={{ alignSelf:"flex-start", margin:"4px 0", padding:"12px 16px", background:"#f7b9cb", borderRadius:3, transform:"rotate(-1deg)", font:`italic 400 16px/1.4 ${SERIF}`, whiteSpace:"pre-wrap" }}>{r.note}</p>}
            <div style={{ marginTop:"auto", paddingTop:10, display:"flex", gap:8, alignItems:"center" }}>
                {r.steps.length > 0 && <button type="button" onClick={() => onCook(r.id)} style={action(true)}>{r.kind === "drink" ? L("Préparer", "Make it") : L("Cuisiner", "Cook")}</button>}
                <button type="button" onClick={() => onOpen(r.id)} style={action(false)}>{L("Fiche complète", "Full card")}</button>
                <span style={{ marginLeft:"auto", font:`400 15px ${SERIF}`, color:SUB }}>{number}</span>
            </div>
        </Sheet>
    );
}

// `recipes` come sorted by kind; spread 0 is the contents, then one spread per recipe.
export function RecipeBook({ recipes, kinds, at, onAt, servings, onServings, onOpen, onCook, onKind, t }) {
    const index = recipes.findIndex(r => r.id === at), spread = (index + 1) * 2, last = recipes.length * 2;
    const { flip, go } = useFlip(spread, to => onAt(to ? recipes[to / 2 - 1].id : null));
    // ← → turn the pages, except while typing or when something is open on top of the book
    useEffect(() => {
        const onKey = e => {
            const step = { ArrowRight:2, ArrowLeft:-2 }[e.key], to = spread + step;
            if (!step || e.ctrlKey || e.altKey || e.metaKey || e.shiftKey || to < 0 || to > last) return;
            if (e.target.closest?.("input,textarea,select,[contenteditable]") || document.querySelector('[aria-modal="true"]')) return;
            e.preventDefault();
            go(to);
        };
        window.addEventListener("keydown", onKey);
        return () => window.removeEventListener("keydown", onKey);
    });
    const render = (i, side, still) => {
        const n = Math.floor(i / 2), r = recipes[n - 1], key = `${n}${side}${still ? "s" : ""}`;
        if (!r) return side === "left" ? <TitlePage key={key} count={recipes.length} /> : <Contents key={key} recipes={recipes} kinds={kinds} onGo={k => go((k + 1) * 2)} />;
        return side === "left" ? <LeftPage key={key} recipe={r} servings={servings(r)} onServings={onServings} /> : <RightPage key={key} recipe={r} number={n} onCook={onCook} onOpen={onOpen} onKind={onKind} />;
    };
    const current = index < 0 ? null : kindOf(recipes[index])[0];
    const tab = (id, label, color, to) => (
        <button key={String(id)} type="button" aria-current={current === id ? "page" : undefined} onClick={() => go(to)}
                style={{ height: current === id ? 42 : 34, padding:"0 14px", border:"none", borderRadius:"9px 9px 0 0", background:color, color:INK, fontSize:13, fontWeight: current === id ? 700 : 500, cursor:"pointer", whiteSpace:"nowrap", transition:"height .2s" }}>{label}</button>
    );
    return (
        <div style={{ display:"flex", alignItems:"center", gap:14 }}>
            <PageArrow dir="prev" on={spread > 0} label={L("Recette précédente", "Previous recipe")} onClick={() => go(spread - 2)} t={t} />
            <div style={{ flex:1, minWidth:0 }}>
                <nav aria-label={L("Intercalaires", "Index tabs")} style={{ display:"flex", gap:4, alignItems:"flex-end", padding:"0 22px", minHeight:42, flexWrap:"wrap" }}>
                    {tab(null, L("Sommaire", "Contents"), "#fff6ef", 0)}
                    {kinds.map(([id, icon, label, color]) => tab(id, `${icon} ${label}`, color, (recipes.findIndex(r => kindOf(r)[0] === id) + 1) * 2))}
                </nav>
                <FlipPages spread={spread} flip={flip} render={render} height={HEIGHT} />
                <p style={{ margin:"10px 0 0", textAlign:"center", fontSize:12, color:t.textDim }}>{L("← → pour tourner les pages", "← → to turn the pages")}</p>
            </div>
            <PageArrow dir="next" on={spread < last} label={L("Recette suivante", "Next recipe")} onClick={() => go(spread + 2)} t={t} />
        </div>
    );
}
