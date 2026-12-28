import { flushSync } from "react-dom";
import { Suspense, lazy, useEffect, useMemo, useRef, useState } from "react";
import { BackupSheet } from "./components/BackupSheet.jsx";
import { Retro } from "./components/Retro.jsx";
import { AnalyticsView } from "./components/AnalyticsView.jsx";
import { BooksView } from "./components/BooksView.jsx";
import { BudgetView } from "./components/BudgetView.jsx";
import { CategoriesModal } from "./components/CategoriesModal.jsx";
import { CoursesView } from "./components/CoursesView.jsx";
import { DayBook } from "./components/DayBook.jsx";
import { DayView } from "./components/DayView.jsx";
import { HomeView } from "./components/HomeView.jsx";
import { NotedCard, StarCelebration } from "./components/DayExtras.jsx";
import { GoalsView } from "./components/GoalsView.jsx";
import { HabitsView } from "./components/HabitsView.jsx";
import { HistoryView } from "./components/HistoryView.jsx";
import { MoreMenu } from "./components/MoreMenu.jsx";
import { MonthView } from "./components/MonthView.jsx";
import { MoviesView } from "./components/MoviesView.jsx";
import { NotesPanel } from "./components/NotesPanel.jsx";
import { PomodoroWidget } from "./components/PomodoroWidget.jsx";
import { ProjectsView } from "./components/ProjectsView.jsx";
import { QuickAddModal } from "./components/QuickAddModal.jsx";
import { RecipesView } from "./components/RecipesView.jsx";
import { SearchOverlay } from "./components/SearchOverlay.jsx";
import { TodoView } from "./components/TodoView.jsx";
import { WeekView } from "./components/WeekView.jsx";
import { WeekBook, WeekModeSwitch } from "./components/WeekBook.jsx";
// The travel page carries the world map: loaded only when opened.
const TravelView = lazy(() => import("./components/TravelView.jsx").then(m => ({ default: m.TravelView })));
import { addPages, currentBook, pagesOn } from "./lib/books.js";
import { goalFromCap, syncStep } from "./lib/goals.js";
import { hasPhotoRoom } from "./lib/yearFilm.js";
import { WATER_GOAL, addDaysKey, dayPoints, dayShines } from "./lib/agenda.js";
import { describeAction, parseQuickAdd } from "./lib/quickadd.js";
import { BUDGET_CATS_DATA, CATEGORIES, DEFAULT_BUDGET_CATS, DEFAULT_TASK_CATS, PRIORITIES, applyBudgetCategories, applyTaskCategories, catLabelOf, defaultCatId } from "./lib/categories.js";
import { DAILY_HABITS, DAYS_FR, MONTHS_FR, SCORE_MIN_L1, SCORE_MIN_L2, SCORE_MIN_L3, SCORE_TARGET, TAB_SHORTCUTS, WEEKLY_HABITS } from "./lib/constants.js";
import { generatePDFHtml } from "./lib/exportPdf.js";
import { L, _LANG, tr } from "./lib/i18n.js";
import { isRetroSeason, retroYear } from "./lib/retro.js";
import { LS_KEY, isValidAppData, load, loadFromFile, migrateData, save, sendRemote, stampData, writeLocal } from "./lib/storage.js";
import { FONT_BODY, FONT_HEAD, SKINS, getTheme, makeCSS, mkS, themeVars } from "./lib/theme.js";
import { habitOnDay, dateToKey, getTodayKey, getWeekDays, getWeekKey, localDate, playDone, prevDayKey, toMonday, uid } from "./lib/utils.js";

// Seasonal snow (December → February), positions drawn once at load
const FLAKES = Array.from({ length:26 }, () => ({ x:(Math.random()*100).toFixed(1), s:(2+Math.random()*3).toFixed(1), t:(16+Math.random()*18).toFixed(1), d:(-Math.random()*30).toFixed(1) }));
const SNOW_SEASON = [11,0,1].includes(new Date().getMonth());

// ── App ───────────────────────────────────────────────────────────────────────

export default function App() {
    const [data, setData] = useState(() => migrateData(load()));
    const [fileLoaded, setFileLoaded] = useState(false);
    useEffect(() => {
        loadFromFile().then(fileData => {
            let localData = null;
            try { const parsed = JSON.parse(localStorage.getItem(LS_KEY) || "null"); localData = isValidAppData(parsed) ? parsed : null; } catch { /* corrupted local data, ignore */ }

            const fileTs  = fileData?._savedAt  || 0;
            const localTs = localData?._savedAt || 0;

            // The local copy is the reference: it is always shown when it exists.
            // The file is only a fallback (empty browser storage) and a backup.
            if (localData) {
                // A migration changed the data → save the migrated copy everywhere.
                if (migrateData(localData) !== localData) setData(save(migrateData(localData)));
                // The file is behind (e.g. session closed before the upload finished) → catch it up.
                else if (localTs !== fileTs) sendRemote(localData);
            } else if (fileData) {
                const migrated = migrateData(fileData);
                setData(migrated);
                writeLocal(migrated);
            }
            setFileLoaded(true);
        });
    }, []);
    const [tab,         setTab]         = useState("home");
    const [selectedDay, setSelectedDay] = useState(getTodayKey());
    const [showDayPre,  setShowDayPre]  = useState(true);
    const [skin,        setSkin]        = useState(() => { try { return localStorage.getItem("skin") || "bordeaux"; } catch { return "bordeaux"; } });
    const [showTheme,   setShowTheme]   = useState(false);
    const [showMore,    setShowMore]    = useState(false);
    const [retro,       setRetro]       = useState(null);     // year being looked back at
    const [showBackup,  setShowBackup]  = useState(false);
    const [noted,       setNoted]       = useState(null);   // { lines, prev } after a quick add
    const [cele,        setCele]        = useState(null);   // star count when today starts to shine
    const [undo,        setUndo]        = useState(null);
    const [showSearch,  setShowSearch]  = useState(false);
    const [searchQ,     setSearchQ]     = useState("");
    const [showQuickAdd, setShowQuickAdd] = useState(false);
    const [qaTab,        setQaTab]        = useState("day");
    const [soundOn,     setSoundOn]     = useState(true);
    const [sideWeekOff, setSideWeekOff] = useState(0);
    const [pomoOpen,    setPomoOpen]    = useState(false);
    const [openGoal,    setOpenGoal]    = useState(null);
    const [bilanSub,    setBilanSub]    = useState("history");
    const [journalDay,  setJournalDay]  = useState(null);   // the journal page to open at
    const [sideClosed,  setSideClosed]  = useState(() => { try { return JSON.parse(localStorage.getItem("sideClosed") || "[]"); } catch { return []; } });
    const [budgetVisible, setBudgetVisible] = useState(false);
    const [showCats,    setShowCats]    = useState(false);
    // user-defined categories → module-level lists read by every view
    applyTaskCategories(data.settings?.taskCategories);
    applyBudgetCategories(data.budget?.settings?.categories);
    const undoTimerRef     = useRef(null);
    const dataRef          = useRef(data);
    useEffect(() => { dataRef.current = data; });
    const importRef        = useRef(null);
    const searchInputRef   = useRef(null);
    const pomoElapsedRef   = useRef(0); // minutes work écoulées dans le pomodoro en cours (0 si pas lancé)
    const pomoResetRef     = useRef(null); // fonction reset() du PomodoroWidget

    const t = getTheme(skin);
    const s = mkS(t);

    const getSettings     = ()         => ({ scoreTarget: SCORE_TARGET, scoreMinL3: SCORE_MIN_L3, scoreMinL2: SCORE_MIN_L2, scoreMinL1: SCORE_MIN_L1, ...data.settings });
    const updateSettings  = patch      => persist({ ...data, settings: { ...getSettings(), ...patch } });

    const weekKey  = getWeekKey();
    const weekDays = getWeekDays(weekKey);
    const todayKey = getTodayKey();
    const sideWeekStart = (() => { const d = localDate(weekKey); d.setDate(d.getDate() + sideWeekOff*7); return dateToKey(d); })();
    const sideWeekDays  = getWeekDays(sideWeekStart);

const [saveStatus, setSaveStatus] = useState("saved");
const saveTimerRef = useRef(null);

const persist = nd => {
    const stamped = stampData(nd);
    setData(stamped);
    dataRef.current = stamped;
    // Local copy immediately — never wait for the network.
    const localOk = writeLocal(stamped);
    setSaveStatus(localOk ? "pending" : "error");
    if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    saveTimerRef.current = setTimeout(async () => {
        setSaveStatus("saving");
        const ok = await sendRemote(dataRef.current);
        setSaveStatus(ok ? "saved" : "error");
    }, 800);
};

useEffect(() => {
    const handle = () => {
        writeLocal(dataRef.current);
        // Best effort only (sendBeacon is size-limited); the local copy is already up to date
        // and is pushed to the file at the next startup if it is newer.
        navigator.sendBeacon?.("/api/save", new Blob([JSON.stringify(dataRef.current)], { type:"application/json" }));
    };
    window.addEventListener("beforeunload", handle);
    return () => window.removeEventListener("beforeunload", handle);
}, []);

const hasDoingTask = useMemo(
    () => Object.values(data.days||{}).some(day=>(day.goals||[]).some(g=>g.doing&&!g.done)),
    [data.days]
);

    // ── Data accessors ──
    const getDayGoals     = dk      => data.days?.[dk]?.goals || [];
    const setDayGoals     = (dk,gs) => persist({ ...data, days:{ ...data.days, [dk]:{ ...data.days?.[dk], goals:gs } } });
    const getDayJournal      = dk      => data.journal?.[dk] || "";
    // Save immediately (bypasses the persist debounce) from the freshest data.
    const commitData = nd => { const stamped = save(nd); dataRef.current = stamped; setData(stamped); };
    const setDayJournal = (dk,tx) => commitData({ ...dataRef.current, journal:{ ...dataRef.current.journal, [dk]:tx } });
    const getDayMood         = dk      => data.moods?.[dk] || 0;
    const setDayMood         = (dk,v)  => { const d = dataRef.current; persist({ ...d, moods:{ ...d.moods, [dk]:v } }); };
    const logPomodoro = (mins, linkedTaskId) => {
        const dk = getTodayKey();
        const d = dataRef.current;
        const existing = data.pomodoro?.[dk];
        const sessions = Array.isArray(existing) ? existing
            : typeof existing === "number" && existing > 0 ? [{ id:uid(), mins:existing, at:"" }]
                : [];
        const sess = { id:uid(), mins, at:new Date().toLocaleTimeString(_LANG==="fr"?"fr-FR":"en-US",{hour:"2-digit",minute:"2-digit"}) };
        // créditer uniquement la tâche liée (cherche dans tous les jours)
        let newDays = { ...data.days };
        if (linkedTaskId) {
            for (const [dayKey, dayVal] of Object.entries(newDays)) {
                const goals = dayVal?.goals || [];
                if (goals.some(g => g.id === linkedTaskId)) {
                    newDays = { ...newDays, [dayKey]: { ...dayVal, goals: goals.map(g =>
                                g.id === linkedTaskId ? { ...g, pomodoroMins: (g.pomodoroMins || 0) + mins } : g
                            )}};
                    break;
                }
            }
        }
        persist({ ...d, pomodoro: { ...d.pomodoro, [dk]: [...sessions, sess] }, days: newDays });
    };
    // Minutes of an unfinished session (task finished or changed before the bell) still count as focus.
    const withFocus = (d, mins) => {
        if (!(mins > 0)) return d;
        const dk = getTodayKey(), cur = d.pomodoro?.[dk];
        const sessions = Array.isArray(cur) ? cur : typeof cur === "number" && cur > 0 ? [{ id:uid(), mins:cur, at:"" }] : [];
        return { ...d, pomodoro:{ ...d.pomodoro, [dk]:[...sessions, { id:uid(), mins, at:new Date().toLocaleTimeString(_LANG==="fr"?"fr-FR":"en-US",{hour:"2-digit",minute:"2-digit"}) }] } };
    };
    const deletePomodoro = (dk, sid) => {
        const existing = data.pomodoro?.[dk];
        const sessions = Array.isArray(existing) ? existing : [];
        const filtered = sessions.filter(s => s.id !== sid);
        const next = { ...data.pomodoro };
        if (filtered.length === 0) delete next[dk]; else next[dk] = filtered;
        persist({ ...data, pomodoro:next });
    };
    // Delete an item from a top-level list with an "Undo" toast (re-inserted at the same place).
    const removeWithUndo = (key, id, label) => {
        const list = data[key] || [];
        const idx = list.findIndex(x => x.id === id); if (idx < 0) return;
        const item = list[idx];
        persist({ ...data, [key]: list.filter(x => x.id !== id) });
        triggerUndo(() => {
            const d = dataRef.current; const cur = [...(d[key] || [])];
            cur.splice(Math.min(idx, cur.length), 0, item);
            commitData({ ...d, [key]: cur });
        }, `"${label(item)}" ${tr("deleted")}`);
    };
    // ── Recipes ──
    const getRecipes    = ()        => data.recipes || [];
    const changeList    = (key, f) => { const d = dataRef.current; persist({ ...d, [key]:f(d[key] || []) }); };
    const hasRoom       = photo => hasPhotoRoom({ data:dataRef.current, photo });
    const addRecipe     = r         => changeList("recipes", list => [...list, r]);
    const updateRecipe  = (id,patch)=> changeList("recipes", list => list.map(r=>r.id===id?{...r,...patch}:r));
    const deleteRecipe  = id        => removeWithUndo("recipes", id, r => r.name);
    const changeMeals   = (dk,f)    => { const d = dataRef.current; persist({ ...d, meals:{ ...d.meals, [dk]:f(d.meals?.[dk] || []) } }); };
    const getMeals      = dk        => data.meals?.[dk] || [];
    const addMeal       = (dk,entry)=> changeMeals(dk, list => [...list, entry]);
    const removeMeal    = (dk,id)   => changeMeals(dk, list => list.filter(m=>m.id!==id));
    // ── Movies & Series ──
    const getMovies      = ()        => data.movies || [];
    const addMovie       = ({ title, type="movie", platform="", recommendedBy="" }) => { if (!title?.trim()) return; persist({ ...data, movies:[...getMovies(), { id:uid(), title:title.trim(), type, status:"towatch", done:false, platform, recommendedBy, addedAt:getTodayKey() }] }); };
    const removeMovie    = id        => removeWithUndo("movies", id, m => m.title);
    // status: towatch | watching | done | dropped (done flag kept in sync for older code paths)
    const setMovieStatus = (id,status) => persist({ ...data, movies: getMovies().map(m => {
        if (m.id !== id) return m;
        const finished = status==="done" || status==="dropped";
        return { ...m, status, done:finished,
            seenAt: finished ? (m.seenAt || getTodayKey()) : null,
            startedAt: status==="watching" ? (m.startedAt || getTodayKey()) : status==="towatch" ? null : m.startedAt };
    }) });
    const reorderMovies  = (from,to) => { const arr=[...getMovies()]; const [item]=arr.splice(from,1); arr.splice(to,0,item); persist({ ...data, movies:arr }); };
    const updateMovie    = (id,patch)=> changeList("movies", list => list.map(m=>m.id===id?{...m,...patch}:m));
    // ── Budget ──
    const getBudgetData       = ()          => data.budget || {};
    const getBudgetExpenses   = ()          => getBudgetData().expenses || [];
    const getBudgetContribs   = ()          => getBudgetData().contributions || [];
    const getBudgetSettings   = ()          => ({ rate:1.065, displayCurrency:"CHF", ...getBudgetData().settings });
    const updateBudget        = patch       => persist({ ...data, budget:{ ...getBudgetData(), ...patch } });
    const addBudgetExpense    = exp         => updateBudget({ expenses:[...getBudgetExpenses(), exp] });
    const updateBudgetExpense = (id,patch)  => updateBudget({ expenses:getBudgetExpenses().map(e=>e.id===id?{...e,...patch}:e) });
    const deleteBudgetExpense = id          => updateBudget({ expenses:getBudgetExpenses().filter(e=>e.id!==id) });
    const addBudgetContrib       = c    => updateBudget({ contributions:[...getBudgetContribs(), c] });
    const deleteBudgetContrib    = id   => updateBudget({ contributions:getBudgetContribs().filter(c=>c.id!==id) });
    const updateBudgetSettings   = patch=> updateBudget({ settings:{ ...getBudgetSettings(), ...patch } });
    const getBudgetReimbs        = ()   => getBudgetData().reimbursements || [];

    // ── Categories (tasks + budget) ──
    const countBy = (list, key) => list.reduce((acc, x) => { acc[x[key]] = (acc[x[key]]||0) + 1; return acc; }, {});
    const getTaskCatUsage = () => countBy([...Object.values(data.days||{}).flatMap(dv => dv.goals||[]), ...(data.todo||[])], "cat");
    const saveCategories = ({ tasks, budget, removedTask, removedBudget }) => {
        const taskList = tasks || DEFAULT_TASK_CATS, budgetList = budget || DEFAULT_BUDGET_CATS;
        // items of a deleted category move to the first category of the list
        const goneT = new Set([...removedTask, ...CATEGORIES.map(c=>c.id).filter(id => !taskList.some(x=>x.id===id))]);
        const goneB = new Set([...removedBudget, ...BUDGET_CATS_DATA.map(c=>c.id).filter(id => !budgetList.some(x=>x.id===id))]);
        const fixT = x => goneT.has(x.cat) ? { ...x, cat:taskList[0].id } : x;
        const fixB = e => goneB.has(e.category) ? { ...e, category:budgetList[0].id } : e;
        const days = Object.fromEntries(Object.entries(data.days||{}).map(([dk,dv]) => [dk, dv.goals ? { ...dv, goals:dv.goals.map(fixT) } : dv]));
        const b = getBudgetData(), bs = b.settings || {};
        persist({ ...data, days, todo:getTodoItems().map(fixT), todoDone:(data.todoDone||[]).map(fixT),
            settings:{ ...data.settings, taskCategories:tasks },
            budget:{ ...b, expenses:(b.expenses||[]).map(fixB),
                settings:{ ...bs, categories:budget, fixedExpenses:(bs.fixedExpenses||[]).map(fixB), recurringExpenses:(bs.recurringExpenses||[]).map(fixB) } } });
        setShowCats(false);
    };
    const addBudgetReimb         = r    => updateBudget({ reimbursements:[...getBudgetReimbs(), r] });
    const deleteBudgetReimb      = id   => updateBudget({ reimbursements:getBudgetReimbs().filter(r=>r.id!==id) });

    // ── Courses ──
    const getCourses        = ()          => data.courses || [];
    const addCourse         = c           => persist({ ...data, courses: [...getCourses(), c] });
    const updateCourse      = (id,patch)  => persist({ ...data, courses: getCourses().map(c=>c.id===id?{...c,...patch}:c) });
    const deleteCourse      = id          => removeWithUndo("courses", id, c => c.name);
    // Progress is stored per slot id: courseProgress[courseId][weekNum][slotId] = true
    const toggleCourseSession = (cid,wk,slotId) => {
        const prev = data.courseProgress?.[cid]?.[String(wk)];
        const obj = prev && !Array.isArray(prev) ? { ...prev } : {};
        if (obj[slotId]) delete obj[slotId]; else obj[slotId] = true;
        persist({ ...data, courseProgress: { ...data.courseProgress, [cid]: { ...data.courseProgress?.[cid], [String(wk)]: obj } } });
    };
    // ── Exams ──
    const getExams          = ()          => data.exams || [];
    // Revision tasks before an exam: D-7, D-5, D-3, D-1 (only future days, never duplicated)
    const withRevisionTasks = (base, exam) => {
        const course = getCourses().find(c=>c.id===exam.courseId);
        const today = getTodayKey();
        const days = { ...base.days };
        [7,5,3,1].forEach(n => {
            const d = localDate(exam.date); d.setDate(d.getDate() - n);
            const dk = dateToKey(d);
            if (dk < today) return;
            const goals = days[dk]?.goals || [];
            if (goals.some(g => g.examId===exam.id && g.revDay===n)) return;
            const text = `📚 ${L("Réviser","Review")} ${exam.name}${course && !exam.name.includes(course.name) ? ` (${course.name})` : ""} — ${L("J","D")}-${n}`;
            days[dk] = { ...days[dk], goals:[...goals, { id:uid(), text, cat:defaultCatId(), priority:n<=3?"high":"mid", done:false, createdAt:dk, courseId:exam.courseId||null, examId:exam.id, revDay:n }] };
        });
        return { ...base, days, exams:(base.exams||[]).map(e => e.id===exam.id ? { ...e, revisionsPlanned:true } : e) };
    };
    const addExam           = (e, planRevisions=false) => { const nd = { ...data, exams: [...getExams(), e] }; persist(planRevisions ? withRevisionTasks(nd, e) : nd); };
    const planExamRevisions = exam        => persist(withRevisionTasks(data, exam));
    const deleteExam        = id          => removeWithUndo("exams", id, e => e.name);
    const updateExam        = (id,patch)  => persist({ ...data, exams: getExams().map(e=>e.id===id?{...e,...patch}:e) });
    // ── Semesters: archive the current one, keep the degree average ──
    const getSemesters    = () => data.semesters || [];
    const currentSemester = data.settings?.currentSemester || {};
    const endSemester = ({ name, program, nextName, nextProgram }) => {
        const d = dataRef.current;
        const archived = { id:uid(), name, program, endedAt:todayKey, courses:d.courses || [], exams:d.exams || [], courseProgress:d.courseProgress || {} };
        persist({ ...d, semesters:[...(d.semesters || []), archived], courses:[], exams:[], courseProgress:{},
            settings:{ ...d.settings, currentSemester:{ name:nextName, program:nextProgram } } });
        triggerUndo(() => commitData(d), L(`Semestre "${name}" archivé`, `Semester "${name}" archived`));
    };
    const updateCurrentSemester = patch => updateSettings({ currentSemester:{ ...currentSemester, ...patch } });
    const updateArchivedCourse = (semId, courseId, patch) => persist({ ...data, semesters:getSemesters().map(x => x.id !== semId ? x : { ...x, courses:x.courses.map(c => c.id === courseId ? { ...c, ...patch } : c) }) });
    const updateSemester = (semId, patch) => persist({ ...data, semesters:getSemesters().map(x => x.id === semId ? { ...x, ...patch } : x) });
    const deleteSemester = id => removeWithUndo("semesters", id, x => x.name);
    // ── Projects ──
    const getProjects       = ()          => data.projects || [];
    const addProject        = p           => persist({ ...data, projects: [...getProjects(), p] });
    const updateProject     = (id,patch)  => persist({ ...data, projects: getProjects().map(p=>p.id===id?{...p,...patch}:p) });
    const deleteProject     = id          => removeWithUndo("projects", id, p => p.name);
    // ── Course sessions for a given day ──
    const getCourseSessions = (dk) => {
        if (!dk) return [];
        const d = localDate(dk);
        const dow = (d.getDay() + 6) % 7;
        const sessions = [];
        for (const course of getCourses()) {
            if (!course.semesterStart) continue;
            const start = toMonday(localDate(course.semesterStart));
            for (let si = 0; si < (course.timetable||[]).length; si++) {
                const slot = course.timetable[si];
                if (slot.day !== dow) continue;
                const diffDays = Math.floor((d - start) / 86400000);
                const weekNum = Math.floor(diffDays / 7) + 1;
                if (weekNum < 1 || weekNum > (course.totalWeeks || 14)) continue;
                const prog = data.courseProgress?.[course.id]?.[String(weekNum)] || {};
                sessions.push({ courseId:course.id, courseName:course.name, courseColor:course.color, courseEmoji:course.emoji, slotIdx:si, slotId:slot.id, weekNum, startTime:slot.startTime, endTime:slot.endTime, type:slot.type, done:!!prog[slot.id] });
            }
        }
        return sessions.sort((a,b)=>a.startTime.localeCompare(b.startTime));
    };

    const getWeekReview      = wk      => data.weekReviews?.[wk] || { q1:"", q2:"", q3:"", q4:"" };
    const setWeekReview      = (wk,patch) => persist({ ...data, weekReviews:{ ...data.weekReviews, [wk]:{ ...getWeekReview(wk), ...patch } } });
    const getMonthTasks   = mk      => dataRef.current.months?.[mk]?.tasks || [];
    const setMonthTasks   = (mk,tasks) => { const d = dataRef.current; persist({ ...d, months:{ ...d.months, [mk]:{ ...d.months?.[mk], tasks } } }); };
    const getWeekHabits   = (wk=weekKey) => data.habits?.weeks?.[wk]?.done || [];
    const getDayHabits    = dk      => data.habits?.days?.[dk]?.done || [];

    // ── Yesterday suggestions ──
    const getGlobalDismissed = () => data.globalDismissed || [];
    const getPendingSuggestions = dk => {
        const yk = prevDayKey(dk);
        const dismissed = getGlobalDismissed();
        const currGoals = getDayGoals(dk);
        return getDayGoals(yk).filter(g =>
            !g.done && !dismissed.includes(g.id) &&
            !currGoals.some(tg => tg.carriedFrom === g.id)
        );
    };
    const acceptSuggestion = (dk, task) => {
        const carried = { ...task, id: uid(), createdAt: task.createdAt || prevDayKey(dk) };
        const newGoals = [...getDayGoals(dk), carried];
        const dismissed = [...getGlobalDismissed(), task.id];
        persist({ ...data, globalDismissed: dismissed, days: { ...data.days, [dk]: { ...data.days?.[dk], goals: newGoals } } });
    };
    const dismissSuggestion = (dk, taskId) => {
        // dismiss permanent — ne reviendra plus jamais comme suggestion
        const dismissed = [...getGlobalDismissed(), taskId];
        persist({ ...data, globalDismissed: dismissed });
    };
    const markSuggestionDone = (dk, task) => {
        const yk = prevDayKey(dk);
        const prevGoals = getDayGoals(yk).map(g => g.id === task.id ? { ...g, done: true, doing: false } : g);
        const dismissed = [...getGlobalDismissed(), task.id];
        persist({ ...data, globalDismissed: dismissed, days: { ...data.days, [yk]: { ...data.days?.[yk], goals: prevGoals } } });
    };
    const acceptAllSuggestions = dk => {
        const suggs = getPendingSuggestions(dk);
        const newGoals = [...getDayGoals(dk), ...suggs.map(sg => ({ ...sg, id: uid(), createdAt: sg.createdAt || prevDayKey(dk) }))];
        const dismissed = [...getGlobalDismissed(), ...suggs.map(g => g.id)];
        persist({ ...data, globalDismissed: dismissed, days: { ...data.days, [dk]: { ...data.days?.[dk], goals: newGoals } } });
    };
    const dismissAllSuggestions = dk => {
        const suggs = getPendingSuggestions(dk);
        const dismissed = [...getGlobalDismissed(), ...suggs.map(g => g.id)];
        persist({ ...data, globalDismissed: dismissed });
    };

    // ── Auto-carry all non-done tasks from previous day ──
    useEffect(() => {
        if (!fileLoaded) return;
        const today = getTodayKey();
        const d = dataRef.current;

        // On récupère les clés des jours existants pour trouver le dernier jour d'activité
        const allDayKeys = Object.keys(d.days || {})
            .filter(k => k < today) // Uniquement les jours passés
            .sort();

        if (!allDayKeys.length) return;

        // On prend UNIQUEMENT le dernier jour où l'utilisateur a eu des tâches
        const lastActiveDayKey = allDayKeys[allDayKeys.length - 1];

        // Si le dernier jour d'activité est déjà hier ou plus vieux, on carry vers AUJOURD'HUI
        const prevGoals = d.days[lastActiveDayKey]?.goals || [];
        const currGoals = d.days[today]?.goals || [];

        // Filtrer pour ne prendre que les tâches non faites
        // ET qui n'ont pas déjà été reportées aujourd'hui
        const toCarry = prevGoals.filter(g =>
            !g.done &&
            !g.carriedOver && // Évite de carry une tâche déjà marquée comme "reportée"
            !currGoals.some(tg => tg.carriedFrom === g.id)
        );

        if (toCarry.length === 0) return;

        // Préparation des versions "neuves" pour aujourd'hui
        const carried = toCarry.map(g => ({
            ...g,
            id: uid(),
            carriedFrom: g.id,
            createdAt: g.createdAt || lastActiveDayKey, // On garde la date de création originale
            done: false,
            doing: false,
            elapsedMins: 0,
            pomodoroMins: 0,
            startTime: null,
            duration: null,
        }));

        // On marque les anciennes tâches comme "reportées" (pour ne plus les toucher)
        const updatedPrev = prevGoals.map(g =>
            toCarry.some(c => c.id === g.id) ? { ...g, carriedOver: true } : g
        );

        const nd = {
            ...d,
            days: {
                ...d.days,
                [lastActiveDayKey]: { ...d.days[lastActiveDayKey], goals: updatedPrev },
                [today]: { ...d.days[today], goals: [...currGoals, ...carried] },
            }
        };

        commitData(nd);
    }, [fileLoaded]); // S'exécute une fois au chargement


    // ── Undo ──
    const triggerUndo = (restore, msg) => {
        if (undoTimerRef.current) clearTimeout(undoTimerRef.current);
        setUndo({ msg, restore });
        undoTimerRef.current = setTimeout(() => setUndo(null), 4500);
    };
    const doUndo = () => { if (undo) { undo.restore(); setUndo(null); clearTimeout(undoTimerRef.current); } };

    // ── Day goal handlers ──
    const addDayGoal      = (dk,text,cat=defaultCatId(),pri="mid") => { if (!text.trim()) return; setDayGoals(dk,[...getDayGoals(dk),{id:uid(),text:text.trim(),cat,priority:pri,done:false,createdAt:dk}]); };
    const toggleDayGoal = (dk,id) => {
        const gs = getDayGoals(dk), g = gs.find(x => x.id === id); if (!g) return;
        let patch;
        const focused = !g.done ? (pomoElapsedRef.current || 0) : 0;
        const switchBonus = (!g.doing && !g.done) ? (pomoElapsedRef.current || 0) : 0;
        if (!g.doing && !g.done)      { patch = { doing:true,  done:false, startedAt:new Date().toISOString(), pomodoroMins: g.pomodoroMins||0 }; pomoResetRef.current?.(); pomoElapsedRef.current=0; setPomoOpen(true); }
        else if (g.doing && !g.done)  { const bonus=pomoElapsedRef.current||0; pomoElapsedRef.current=0; pomoResetRef.current?.(); patch = { doing:false, done:true, startedAt:g.startedAt, elapsedMins:(g.pomodoroMins||0)+bonus }; playDone(soundOn); closePomo(); }
        else                           patch = { doing:false, done:false, startedAt:null, elapsedMins:null, pomodoroMins:null };
        // une seule tâche en cours à la fois : sauvegarder le temps partiel sur l'ancienne
        const updated = gs.map(x => {
            if (x.id===id) return {...x,...patch};
            if (!g.doing && !g.done && x.doing && !x.done) return {...x, doing:false, startedAt:null, pomodoroMins:(x.pomodoroMins||0)+switchBonus};
            return x;
        });
        // si la tâche vient d'être marquée done dans un jour passé, supprimer les copies portées dans les jours suivants
        const becomingDone = g.doing && !g.done; // cycle: doing → done
        if (becomingDone) {
            const d = dataRef.current;
            const updatedDays = { ...d.days, [dk]: { ...d.days?.[dk], goals: updated } };
            Object.entries(d.days||{}).forEach(([otherDk, dv]) => {
                if (otherDk <= dk) return;
                const filtered = (dv.goals||[]).filter(tg => tg.carriedFrom !== id);
                if (filtered.length !== (dv.goals||[]).length) updatedDays[otherDk] = { ...dv, goals: filtered };
            });
            const nd = syncStep(withFocus({ ...d, days: updatedDays }, focused), g, true);
            commitData(nd);
        } else {
            {
            const nd = withFocus({ ...data, days:{ ...data.days, [dk]:{ ...data.days?.[dk], goals:updated } } }, focused);
            persist(g.done ? syncStep(nd, g, false) : nd);
            }
        }
    };
    // one click = done / not done; a task in progress goes through toggleDayGoal so its time is kept
    const checkGoal = (dk, g) => {
        if (g.doing && !g.done) { toggleDayGoal(dk, g.id); return; }
        if (!g.done) playDone(soundOn);
        updateDayGoal(dk, g.id, { done:!g.done, doing:false });
    };
    const removeDayGoal = (dk,id) => {
        const g = getDayGoals(dk).find(x => x.id === id);
        const snap = getDayGoals(dk);
        setDayGoals(dk, snap.filter(x => x.id !== id));
        triggerUndo(() => { const d = dataRef.current; commitData({...d,days:{...d.days,[dk]:{...d.days?.[dk],goals:[...(d.days?.[dk]?.goals||[]),g]}}}); }, `"${g?.text}" ${tr("deleted")}`);
    };
    const updateDayGoal  = (dk,id,patch) => {
        const list = getDayGoals(dk), nd = { ...data, days:{ ...data.days, [dk]:{ ...data.days?.[dk], goals:list.map(g => g.id===id ? {...g,...patch} : g) } } };
        persist("done" in patch ? syncStep(nd, list.find(g => g.id===id), !!patch.done) : nd);
    };
    const addDayGoalSubtask = (dk, goalId, text) => {
        if (!text.trim()) return;
        const g = getDayGoals(dk).find(x=>x.id===goalId); if (!g) return;
        updateDayGoal(dk, goalId, { subtasks: [...(g.subtasks||[]), {id:uid(), text:text.trim(), done:false}] });
    };
    const toggleDayGoalSubtask = (dk, goalId, subId) => {
        const g = getDayGoals(dk).find(x=>x.id===goalId); if (!g) return;
        updateDayGoal(dk, goalId, { subtasks: (g.subtasks||[]).map(s=>s.id===subId?{...s,done:!s.done}:s) });
    };
    const removeDayGoalSubtask = (dk, goalId, subId) => {
        const g = getDayGoals(dk).find(x=>x.id===goalId); if (!g) return;
        updateDayGoal(dk, goalId, { subtasks: (g.subtasks||[]).filter(s=>s.id!==subId) });
    };
    const reorderDayGoals = (dk,from,to)  => {
        const arr=[...getDayGoals(dk)]; const [item]=arr.splice(from,1); arr.splice(to,0,item); setDayGoals(dk,arr);
    };

    // ── Wellness (water + sleep), gentle days, "me" task, postpone ──
    const getWellness   = dk => data.wellness?.[dk] || {};
    const waterGoal     = data.settings?.waterGoal || WATER_GOAL;
    const setWellness   = (dk, patch) => { const d = dataRef.current; persist({ ...d, wellness:{ ...d.wellness, [dk]:{ ...d.wellness?.[dk], ...patch } } }); };
    const addWater      = (dk, n) => setWellness(dk, { water: Math.max(0, Math.min(30, (getWellness(dk).water || 0) + n)) });
    const toggleSoftDay = dk => { const sd = { ...data.softDays }; if (sd[dk]) delete sd[dk]; else sd[dk] = true; persist({ ...data, softDays:sd }); };
    const moveGoalsToTomorrow = (dk, ids) => {
        const d = dataRef.current, next = addDaysKey(dk, 1);
        const moving = (d.days?.[dk]?.goals || []).filter(g => ids.includes(g.id));
        if (!moving.length) return;
        const nd = { ...d, days:{ ...d.days,
            [dk]:   { ...d.days?.[dk],   goals:(d.days?.[dk]?.goals || []).filter(g => !ids.includes(g.id)) },
            [next]: { ...d.days?.[next], goals:[...(d.days?.[next]?.goals || []), ...moving.map(g => ({ ...g, doing:false, startTime:null }))] } } };
        persist(nd);
        triggerUndo(() => commitData(d), moving.length === 1 ? L(`"${moving[0].text}" reporté à demain`, `"${moving[0].text}" moved to tomorrow`) : L(`${moving.length} tâches reportées à demain`, `${moving.length} tasks moved to tomorrow`));
    };
    const addMeGoal = (dk, text) => setDayGoals(dk, [{ id:uid(), text, cat:defaultCatId(), priority:"mid", done:false, createdAt:dk, me:true }, ...getDayGoals(dk)]);

    // ── Agenda events ──
    const getEvents   = () => data.events || [];
    const addEvent    = ev => persist({ ...data, events:[...getEvents(), { id:uid(), skip:[], ...ev }] });
    const skipEvent   = (id, dk) => persist({ ...data, events:getEvents().map(e => e.id === id ? { ...e, skip:[...(e.skip || []), dk] } : e) });
    const deleteEvent = id => removeWithUndo("events", id, e => e.title);

    // ── Notes ──
    const getNotes   = () => data.notes || [];
    const addNote    = text => persist({ ...data, notes:[...getNotes(), { id:uid(), text, done:false, at:Date.now() }] });
    const toggleNote = id => persist({ ...data, notes:getNotes().map(n => n.id === id ? { ...n, done:!n.done } : n) });
    const removeNote = id => removeWithUndo("notes", id, n => n.text);
    const clearDoneNotes = () => { const d = dataRef.current; persist({ ...d, notes:(d.notes || []).filter(n => !n.done) }); triggerUndo(() => commitData(d), L("Notes cochées supprimées", "Ticked notes cleared")); };

    // ── Books ──
    const getBooks   = () => data.books || [];
    const setBooks   = books => { const d = dataRef.current; persist({ ...d, books }); };
    const setSettingsNow = patch => { const d = dataRef.current; persist({ ...d, settings:{ ...d.settings, ...patch } }); };
    const readPages  = (id, n) => {
        const before = dataRef.current, after = addPages(before, id, n, getTodayKey());
        if (after === before) return;
        persist(after);
        const b = after.books.find(x => x.id === id), was = before.books.find(x => x.id === id);
        if (b.status === "read" && was.status !== "read") triggerUndo(() => commitData({ ...dataRef.current, books:(dataRef.current.books || []).map(x => x.id === id ? was : x), readingLog:before.readingLog || {} }), L(`"${b.title}" terminé, bravo !`, `"${b.title}" finished, well done!`));
    };
    const deleteBook = id => removeWithUndo("books", id, b => b.title);
    // ── Focus timer ──
    const pomoMins   = data.settings?.pomoMins || 25;
    const focusGoal  = data.settings?.focusGoal || 60;
    const todayFocus = (() => { const v = data.pomodoro?.[todayKey]; return Array.isArray(v) ? v.reduce((n, x) => n + (x.mins || 0), 0) : typeof v === "number" ? v : 0; })();
    const closePomo  = () => { setPomoOpen(false); };
    // ── Day notebook: priorities + intention ──
    const getDayPriorities = dk => data.dayPriorities?.[dk] || [];
    const setDayPriorities = (dk, list) => { const d = dataRef.current; persist({ ...d, dayPriorities:{ ...(d.dayPriorities || {}), [dk]:list } }); };
    const getIntention = dk => data.intentions?.[dk] || "";
    const setIntention = (dk, text) => { const d = dataRef.current; persist({ ...d, intentions:{ ...(d.intentions || {}), [dk]:text } }); };

    // ── Long-term goals ──
    const weekMode = data.settings?.weekMode || "list";
    const getLongGoals = () => data.longGoals || [];
    const setLongGoals = f => { const d = dataRef.current; persist({ ...d, longGoals:f(d.longGoals || []) }); };
    const capGoal      = (() => { const live = getLongGoals().filter(g => !g.doneAt); return live.find(g => g.id === data.settings?.capGoal) || live[0] || null; })();
    const yearGoals    = data.settings?.yearGoals || {};   // text of the former "Cap" card
    const setFilmPhotos = f => { const d = dataRef.current; persist({ ...d, filmPhotos:f(d.filmPhotos || []) }); };
    const filmLinks = {
        onAddPhotos:list => setFilmPhotos(old => [...old, ...list]),
        onPatchPhoto:(id, patch) => setFilmPhotos(old => old.map(p => p.id === id ? { ...p, ...patch } : p)),
        onRemovePhoto:id => removeWithUndo("filmPhotos", id, () => L("Photo", "Photo")),
        onTogglePart:id => { const h = dataRef.current.settings?.filmHidden || {}; setSettingsNow({ filmHidden:{ ...h, [id]:!h[id] } }); },
    };
    const goalLinks = {
        goals:getLongGoals(), cap:capGoal, oldCap: yearGoals.converted ? "" : (yearGoals.year || "").trim(),
        onConvert:() => { const g = goalFromCap(yearGoals); setLongGoals(list => [g, ...list]); setSettingsNow({ capGoal:g.id, yearGoals:{ ...yearGoals, converted:true } }); },
        inDay:stepId => getDayGoals(todayKey).some(g => g.stepId === stepId),
        onStepToDay:(goal, step) => setDayGoals(todayKey, [...getDayGoals(todayKey), { id:uid(), text:step.text, cat:defaultCatId(), priority:"mid", done:false, createdAt:todayKey, longGoalId:goal.id, stepId:step.id }]),
    };

    // ── Quick add: one sentence → several entries, with a "Noted" card and undo ──
    const quickAdd = (text, day = todayKey) => {
        const prev = dataRef.current;
        const actions = parseQuickAdd(text, { today:todayKey, day:day, habits:getDailyHabitsList(), budgetCats:BUDGET_CATS_DATA.map(c => c.id) });
        if (!actions.length) return false;
        let d = prev;
        const dayGoals = dk => d.days?.[dk]?.goals || [];
        for (const a of actions) {
            if (a.kind === "task")     d = { ...d, days:{ ...d.days, [a.dk]:{ ...d.days?.[a.dk], goals:[...dayGoals(a.dk), { id:uid(), text:a.text, cat:defaultCatId(), priority:"mid", done:false, createdAt:a.dk }] } } };
            if (a.kind === "event")    d = { ...d, events:[...(d.events || []), { id:uid(), title:a.title, date:a.date, time:a.time, cat:defaultCatId(), repeat:a.repeat, skip:[] }] };
            if (a.kind === "water")    { const w = d.wellness?.[day] || {}; d = { ...d, wellness:{ ...d.wellness, [day]:{ ...w, water:Math.max(0, (w.water || 0) + a.n) } } }; }
            if (a.kind === "sleep")    d = { ...d, wellness:{ ...d.wellness, [day]:{ ...d.wellness?.[day], sleep:a.h } } };
            if (a.kind === "habit")    { const done = d.habits?.days?.[day]?.done || []; if (!done.includes(a.id)) d = { ...d, habits:{ ...d.habits, days:{ ...d.habits?.days, [day]:{ done:[...done, a.id] } } } }; }
            if (a.kind === "shopping") { const sh = d.shopping || {}; d = { ...d, shopping:{ ...sh, extras:[...(sh.extras || []), ...a.items.map(it => ({ id:uid(), text:it, done:false }))] } }; }
            if (a.kind === "note")     d = { ...d, notes:[...(d.notes || []), { id:uid(), text:a.text, done:false, at:Date.now() }] };
            if (a.kind === "todo")     d = { ...d, todo:[...(d.todo || []), { id:uid(), text:a.text, cat:defaultCatId(), priority:"mid", createdAt:todayKey }] };
            if (a.kind === "movie")    d = { ...d, movies:[...(d.movies || []), { id:uid(), title:a.title, type:a.type, status:"towatch", done:false, platform:"", recommendedBy:"", addedAt:todayKey }] };
            if (a.kind === "expense")  { const b = d.budget || {}; d = { ...d, budget:{ ...b, expenses:[...(b.expenses || []), { id:uid(), description:a.description, date:day, amount:a.amount, inputCurrency:a.currency, category:a.category, paidBy:"moi", isShared:false, splitMaman:50, excludeFromBalance:false, note:"" }] } }; }
            if (a.kind === "soft")     d = { ...d, softDays:{ ...d.softDays, [day]:true }, moods:{ ...d.moods, [day]:2 } };
            if (a.kind === "mood")     d = { ...d, moods:{ ...d.moods, [day]:a.v } };
        }
        persist(d);
        const fmtDay = dk => localDate(dk).toLocaleDateString(_LANG==="fr"?"fr-FR":"en-US", { weekday:"short", day:"numeric", month:"short" });
        setNoted({ lines: actions.map(a => describeAction(a, { today:todayKey, fmtDay })), prev });
        return true;
    };
    useEffect(() => {
        if (!noted) return;
        const id = setTimeout(() => setNoted(null), Math.max(6000, noted.lines.length * 1600));
        return () => clearTimeout(id);
    }, [noted]);

    // ── Celebrate when today starts to shine (3 small things done) ──
    const shinesToday = dayShines(data, todayKey);
    const prevShineRef = useRef(null);
    useEffect(() => {
        if (prevShineRef.current === false && shinesToday) {
            const [y, m] = todayKey.split("-");
            const n = new Date(+y, +m, 0).getDate();
            let c = 0; for (let i = 1; i <= n; i++) { const dk = `${y}-${m}-${String(i).padStart(2,"0")}`; if (dk <= todayKey && dayPoints(dataRef.current, dk) >= 3) c++; }
            setCele(c);
            const id = setTimeout(() => setCele(null), 3400);
            prevShineRef.current = shinesToday;
            return () => clearTimeout(id);
        }
        prevShineRef.current = shinesToday;
    }, [shinesToday, todayKey]);

    const changeSkin = id => {
        const run = () => { setSkin(id); try { localStorage.setItem("skin", id); } catch { /* storage unavailable */ } };
        if (document.startViewTransition && !matchMedia("(prefers-reduced-motion: reduce)").matches) document.startViewTransition(() => flushSync(run)); else run();   // flushSync: the new colours must be on the page before the browser fades to it
    };

    // ── Month handlers ──
    const addMonthTask    = (mk,text) => { const ts=getMonthTasks(mk); if(!text.trim()||ts.length>=3) return; setMonthTasks(mk,[...ts,{id:uid(),text:text.trim(),done:false}]); };
    const toggleMonthTask = (mk,id) => setMonthTasks(mk,getMonthTasks(mk).map(x=>x.id===id?{...x,done:!x.done}:x));
    const removeMonthTask = (mk,id) => setMonthTasks(mk,getMonthTasks(mk).filter(x=>x.id!==id));

    // ── Todo (backlog) handlers ──
    const getTodoItems   = ()       => data.todo || [];
    // f changes { todo, todoDone, days… } from the latest data, so quick clicks never overwrite each other
    const changeTodo     = f => persist({ ...dataRef.current, ...f(dataRef.current) });
    const addTodoItem    = (text, cat, pri, extra={}) => { if (!text.trim()) return; changeTodo(d => ({ todo:[...(d.todo||[]), { id:uid(), text:text.trim(), cat, priority:pri, createdAt:getTodayKey(), ...extra }] })); };
    const removeTodoItem = id => removeWithUndo("todo", id, x => x.text);
    const updateTodoItem = (id, patch) => changeTodo(d => ({ todo:(d.todo||[]).map(x=>x.id===id?{...x,...patch}:x) }));
    const finishTodo     = id => changeTodo(d => {
        const item = (d.todo||[]).find(x=>x.id===id);
        return item ? { todo:d.todo.filter(x=>x.id!==id), todoDone:[{ ...item, doneAt:getTodayKey() }, ...(d.todoDone||[])] } : {};
    });
    const restoreTodo    = id => changeTodo(d => {
        const found = (d.todoDone||[]).find(x=>x.id===id); if (!found) return {};
        const item = { ...found }; delete item.doneAt;
        return { todoDone:d.todoDone.filter(x=>x.id!==id), todo:[...(d.todo||[]), item] };
    });
    const scheduleTodoToDay = (id, dk) => {
        const item = (dataRef.current.todo||[]).find(x=>x.id===id);
        if (!item) return;
        const taskId = uid(), setGoals = (d, goals) => ({ ...d.days, [dk]:{ ...d.days?.[dk], goals } });
        changeTodo(d => ({
            days:setGoals(d, [...(d.days?.[dk]?.goals||[]), { id:taskId, text:item.text, cat:item.cat, priority:item.priority, done:false, createdAt:dk, ...(item.projectId ? { projectId:item.projectId } : {}), ...(item.dueDate ? { dueDate:item.dueDate } : {}) }]),
            todo:d.todo.filter(x=>x.id!==id),
        }));
        triggerUndo(() => { const d = dataRef.current; commitData({ ...d, days:setGoals(d, (d.days?.[dk]?.goals||[]).filter(g=>g.id!==taskId)), todo:[...(d.todo||[]), item] }); },
            `"${item.text}" → ${localDate(dk).toLocaleDateString(_LANG==="fr"?"fr-FR":"en-US",{ weekday:"long", day:"numeric" })}`);
    };

    // ── Habit handlers ──
    const getWeeklyHabitsList = () => data.habits?.weeklyList ?? WEEKLY_HABITS;
    const getDailyHabitsList  = () => data.habits?.dailyList  ?? DAILY_HABITS;
    const getDayHabitsList    = dk => getDailyHabitsList().filter(h => habitOnDay(h, dk));

    const toggleWeekHabit = (id, wk=weekKey) => {
        const done=getWeekHabits(wk), next=done.includes(id)?done.filter(x=>x!==id):[...done,id];
        persist({ ...data, habits:{ ...data.habits, weeks:{ ...data.habits?.weeks, [wk]:{ done:next } } } });
    };
    const toggleDayHabit = (dk,id) => {
        const done=getDayHabits(dk), next=done.includes(id)?done.filter(x=>x!==id):[...done,id];
        persist({ ...data, habits:{ ...data.habits, days:{ ...data.habits?.days, [dk]:{ done:next } } } });
    };
    const addWeeklyHabit = (text, icon, extra = {}) => {
        const list = getWeeklyHabitsList();
        const id = "wh_" + uid();
        persist({ ...data, habits:{ ...data.habits, weeklyList:[...list,{ id, text, icon, ...extra }] } });
    };
    const removeHabitWithUndo = (listKey, defaults, id) => {
        const list = data.habits?.[listKey] ?? defaults;
        const idx = list.findIndex(h => h.id === id); if (idx < 0) return;
        const item = list[idx];
        persist({ ...data, habits:{ ...data.habits, [listKey]:list.filter(h=>h.id!==id) } });
        triggerUndo(() => {
            const d = dataRef.current; const cur = [...(d.habits?.[listKey] ?? defaults)];
            cur.splice(Math.min(idx, cur.length), 0, item);
            commitData({ ...d, habits:{ ...d.habits, [listKey]:cur } });
        }, `"${item.text}" ${tr("deleted")}`);
    };
    const removeWeeklyHabit = id => removeHabitWithUndo("weeklyList", WEEKLY_HABITS, id);
    const updateWeeklyHabit = (id, patch) => {
        const list = getWeeklyHabitsList().map(h=>h.id===id?{...h,...patch}:h);
        persist({ ...data, habits:{ ...data.habits, weeklyList:list } });
    };
    const reorderWeeklyHabits = (from, to) => {
        const list = [...getWeeklyHabitsList()];
        const [item] = list.splice(from,1); list.splice(to,0,item);
        persist({ ...data, habits:{ ...data.habits, weeklyList:list } });
    };

    const addDailyHabit = (text, icon, extra = {}) => {
        const list = getDailyHabitsList();
        const id = "dh_" + uid();
        persist({ ...data, habits:{ ...data.habits, dailyList:[...list,{ id, text, icon, ...extra }] } });
    };
    const removeDailyHabit = id => removeHabitWithUndo("dailyList", DAILY_HABITS, id);
    const updateDailyHabit = (id, patch) => {
        const list = getDailyHabitsList().map(h=>h.id===id?{...h,...patch}:h);
        persist({ ...data, habits:{ ...data.habits, dailyList:list } });
    };
    const reorderDailyHabits = (from, to) => {
        const list = [...getDailyHabitsList()];
        const [item] = list.splice(from,1); list.splice(to,0,item);
        persist({ ...data, habits:{ ...data.habits, dailyList:list } });
    };

    // ── Notifications ──
    useEffect(() => {
        if (!("Notification" in window)) return;
        if (Notification.permission === "default") Notification.requestPermission();
        const check = () => {
            if (Notification.permission !== "granted") return;
            const now = new Date(), h = now.getHours(), dk = getTodayKey();
            if (h === 21) {
                const flag = `notif_journal_${dk}`;
                if (!(data.journal?.[dk]||"").trim() && !sessionStorage.getItem(flag)) {
                    sessionStorage.setItem(flag, "1");
                    new Notification(tr("journal_title"), { body:tr("notif_journal_body") });
                }
            }
            if (now.getDay() === 0 && h === 20) {
                const wk = getWeekKey(), r = data.weekReviews?.[wk]||{}, flag=`notif_review_${wk}`;
                if (!(r.q1||r.q2||r.q3||r.q4) && !sessionStorage.getItem(flag)) {
                    sessionStorage.setItem(flag, "1");
                    new Notification(tr("review_title"), { body:tr("notif_review_body") });
                }
            }
        };
        const id = setInterval(check, 60000);
        return () => clearInterval(id);
    }, [data]);

    // "Today" always opens on today, whatever day was selected elsewhere
    const openTab = id => { if (id === "today") setSelectedDay(getTodayKey()); setTab(id); };

    // ── Keyboard shortcuts ──
    useEffect(() => {
        const handler = e => {
            const tag = document.activeElement?.tagName;
            const typing = ["INPUT","TEXTAREA","SELECT"].includes(tag);
            if ((e.key==="/" || (e.key==="k"&&(e.ctrlKey||e.metaKey))) && !typing) {
                e.preventDefault(); setShowSearch(true); setTimeout(() => searchInputRef.current?.focus(), 50);
            }
            if (e.key==="Escape") { setShowSearch(false); setSearchQ(""); setShowQuickAdd(false); setShowTheme(false); setNoted(null); setCele(null); }
            if (e.key==="n" && !typing && !showSearch) { e.preventDefault(); setShowQuickAdd(true); }
            if (e.key==="z"&&(e.ctrlKey||e.metaKey)&&!e.shiftKey) { e.preventDefault(); doUndo(); }
            if (!e.ctrlKey&&!e.metaKey&&!e.altKey&&!typing) {
                if (TAB_SHORTCUTS[e.key]) openTab(TAB_SHORTCUTS[e.key]);
            }
        };
        window.addEventListener("keydown", handler);
        return () => window.removeEventListener("keydown", handler);
    }, [undo]); // eslint-disable-line

    // ── Computed ──
    const now      = new Date();

    const groups = [
        ["hq",      L("Quotidien","Every day"), [["home","🏠",L("Accueil","Home")],["today","📖",L("Aujourd'hui","Today")],["day","🗓️",L("Semaine","Week")],["month","📆",tr("tab_month")],["todo","📌","To-Do"]]],
        ["studies", L("Études","Studies"),      [["cours","🎓",tr("tab_courses")],["projets","📁",tr("tab_projects")]]],
        ["well",    L("Bien-être","Wellbeing"), [["goals","🎯",L("Objectifs","Goals")],["habits","🔄",tr("tab_habits")],["bilan","📊",L("Bilan","Review")]]],
        ["life",    L("Ma vie","My life"),      [["books","📚",L("Livres","Books")],["movies","🎬",tr("tab_movies")],["recipes","🍽️",tr("tab_recipes")],["travel","✈️",L("Voyages","Travel")]]],
        ["money",   L("Finances","Money"),      [["budget","💰",tr("tab_budget")]]],
    ];
    const toggleGroup = id => setSideClosed(cur => { const next = cur.includes(id) ? cur.filter(x => x !== id) : [...cur, id]; try { localStorage.setItem("sideClosed", JSON.stringify(next)); } catch { /* storage unavailable */ } return next; });

    // big clickable header that folds a sidebar group; a dot marks the open page when it is folded away
    const groupHead = (id, label, open, hasActive) => (
        <button type="button" className="sb" onClick={() => toggleGroup(id)} aria-expanded={open}
                style={{ display:"flex", alignItems:"center", gap:8, width:"100%", minHeight:40, border:"none", borderRadius:12, background:"transparent", cursor:"pointer", padding:"8px 12px", color:t.text, fontFamily:FONT_HEAD, fontSize:14, fontWeight:600, textAlign:"left" }}>
            {label}
            {hasActive && <span aria-hidden="true" style={{ width:7, height:7, borderRadius:"50%", background:`rgb(${t.accMid})` }} />}
            <svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16" fill="none" stroke={t.textSub} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ marginLeft:"auto", transform: open ? "rotate(90deg)" : "none", transition:"transform .2s" }}><path d="M6 3l5 5-5 5" /></svg>
        </button>
    );

    // ── Export / Import ──
    const exportData = () => {
        const blob = new Blob([JSON.stringify(data, null, 2)], {type:"application/json"});
        const a = document.createElement("a"); a.href=URL.createObjectURL(blob); a.download="coolplanning.json"; a.click();
    };
    const exportCSV = () => {
        const rows = [[tr("csv_date"),tr("csv_type"),tr("csv_text"),tr("csv_cat"),tr("csv_pri"),tr("csv_done_hdr"),tr("csv_created")]];
        Object.entries(data.days||{}).sort().forEach(([dk,dv]) => {
            (dv.goals||[]).forEach(g => rows.push([dk,tr("csv_task"),g.text,catLabelOf(g.cat),PRIORITIES.find(p=>p.id===g.priority)?.label||g.priority,g.done?tr("csv_done_hdr"):tr("no_lbl"),g.createdAt||dk]));
        });
        const csv = rows.map(r=>r.map(v=>`"${String(v).replace(/"/g,'""')}"`).join(",")).join("\n");
        const blob = new Blob(["\uFEFF"+csv],{type:"text/csv;charset=utf-8;"});
        const a = document.createElement("a"); a.href=URL.createObjectURL(blob); a.download="coolplanning.csv"; a.click();
    };
    const exportPDF = () => {
        const html = generatePDFHtml(data);
        const w = window.open("","_blank");
        if (!w) { alert(tr("popup_blocked")); return; }
        w.document.write(html); w.document.close(); w.focus();
        setTimeout(()=>w.print(), 400);
    };
    const importData = e => {
        const file = e.target.files[0]; if (!file) return;
        const reader = new FileReader();
        reader.onload = ev => {
            try {
                const parsed = JSON.parse(ev.target.result);
                if (!isValidAppData(parsed)) throw new Error("invalid shape");
                persist(migrateData(parsed));
            } catch { alert(tr("invalid_file")); }
        };
        reader.readAsText(file); e.target.value = "";
    };

    const H = (t.skin==="bordeaux"||t.skin==="rose") ? new Proxy({}, { get:()=>`rgb(${t.accHi})` }) : t.isDark
        ? { day:"#60a5fa", week:"#c4b5fd", month:"#f472b6", habits:"#34d399", todo:"#a78bfa", history:"#f97316", analytics:"#38bdf8", hist2:"#f97316", cours:"#4ade80", projets:"#60a5fa", budget:"#34d399", movies:"#fb7185", travel:"#f0abfc" }
        : { day:"#1d4ed8", week:"#5b21b6", month:"#9d174d", habits:"#047857", todo:"#6d28d9", history:"#c2410c", analytics:"#0369a1", recipes:"#b45309", hist2:"#c2410c", cours:"#047857", projets:"#1d4ed8", budget:"#059669", movies:"#be123c", travel:"#9d174d" };
    const headerTitle = () => {
        if (tab==="home")      return <span style={{ color:H.day }}>{L("Accueil","Home")}</span>;
        if (tab==="day")       { const sd = localDate(selectedDay); return <span style={{ color:H.day }}>{L("Semaine","Week")} · {DAYS_FR[(sd.getDay()+6)%7]} {sd.toLocaleDateString(_LANG==="fr"?"fr-FR":"en-US",{day:"2-digit",month:"long"})}</span>; }
        if (tab==="month")     return <span style={{ color:H.month }}>📆 {tr("hdr_month")}</span>;
        if (tab==="habits")    return <span style={{ color:H.habits }}>{tr("hdr_habits")}</span>;
        if (tab==="todo")      return <span style={{ color:H.todo }}>To-Do — {getTodoItems().length} {getTodoItems().length!==1?tr("idea_pl"):tr("idea_sg")}</span>;
        if (tab==="today")     return <span style={{ color:H.day }}>📖 {L("Aujourd'hui","Today")}</span>;
        if (tab==="bilan")     return <span style={{ color:H.history }}>📊 {L("Bilan","Review")}</span>;
        if (tab==="goals")     return <span style={{ color:H.day }}>🎯 {L("Mes objectifs","My goals")}</span>;
        if (tab==="books")     return <span style={{ color:H.day }}>📚 {L("Livres","Books")} — {getBooks().length} {getBooks().length>1?L("livres","books"):L("livre","book")}</span>;
        if (tab==="recipes")   return <span style={{ color:H.recipes }}>{tr("hdr_recipes")} — {getRecipes().length} {getRecipes().length!==1?tr("recipe_pl"):tr("recipe_sg")}</span>;
        if (tab==="movies")    return <span style={{ color:H.movies }}>{tr("hdr_movies")} — {getMovies().filter(m=>!m.done).length} {tr("to_watch_lbl").toLowerCase()}</span>;
        if (tab==="cours")     return <span style={{ color:H.cours }}>{tr("hdr_courses")} — {getCourses().length} {getCourses().length!==1?tr("subject_pl"):tr("subject_sg")}</span>;
        if (tab==="projets")   return <span style={{ color:H.projets }}>{tr("hdr_projects")}</span>;
        if (tab==="travel")    return <span style={{ color:H.travel }}>✈️ {L("Voyages","Travel")}</span>;
        if (tab==="budget")    return <span style={{ color:H.budget }}>💰 {tr("hdr_budget")}</span>;
    };

    const btnStyle = (active) => ({ ...s.iconBtn, borderColor: active ? "rgba(var(--acc),0.4)" : t.inpBdr, background: active ? "rgba(var(--acc),0.12)" : "transparent", color: active ? "rgb(var(--acc-hi))" : t.textSub });

    return (
        <>
            <style>{makeCSS()}</style>
            <div data-theme={t.isDark?"dark":"light"} data-skin={t.skin} id="app-root" style={{ ...themeVars(t), display:"flex", height:"100vh", background:t.bg, backgroundImage:t.bgImg, fontFamily:FONT_BODY, color:t.text, overflow:"hidden", position:"relative" }}>

                <div className="orb"  style={{ position:"absolute", width:620, height:620, borderRadius:"50%", background:`radial-gradient(circle,${t.orb1} 0%,transparent 70%)`, top:"-18%", left:"-10%", zIndex:0, pointerEvents:"none", filter:"blur(30px)" }} />
                <div className="orb2" style={{ position:"absolute", width:520, height:520, borderRadius:"50%", background:`radial-gradient(circle,${t.orb2} 0%,transparent 70%)`, bottom:"-12%", right:"-6%", zIndex:0, pointerEvents:"none", filter:"blur(30px)" }} />
                <div className="orb"  style={{ position:"absolute", width:700, height:480, borderRadius:"50%", background:`radial-gradient(circle,${t.orb3} 0%,transparent 70%)`, top:"30%", left:"35%", zIndex:0, pointerEvents:"none", filter:"blur(40px)", animationDelay:"-9s" }} />
                {SNOW_SEASON && data.settings?.snow !== false && (
                    <div className="flakes" aria-hidden="true">
                        {FLAKES.map((f, i) => <i key={i} style={{ left:`${f.x}%`, width:`${f.s}px`, height:`${f.s}px`, animationDuration:`${f.t}s`, animationDelay:`${f.d}s` }} />)}
                    </div>
                )}

                {/* ── Sidebar ── */}
                <div id="sidebar" style={{ position:"relative", zIndex:10, width:238, background:t.glass, borderRight:`1px solid ${t.glassBdr}`, backdropFilter:"blur(24px)", WebkitBackdropFilter:"blur(24px)", display:"flex", flexDirection:"column", flexShrink:0 }}>
                    <div className="side-header" style={{ padding:"22px 18px 16px", borderBottom:`1px solid ${t.divider}` }}>
                        <div style={{ fontSize:17, fontWeight:500, fontFamily:FONT_HEAD, color:t.text, letterSpacing:"-0.02em" }}>cool<span className="em" style={{ fontSize:20 }}>Planning</span></div>
                        <div style={{ fontSize:11, color:t.textDim, marginTop:4 }}>{now.toLocaleDateString(_LANG==="fr"?"fr-FR":"en-US",{weekday:"long",day:"numeric",month:"long"})}</div>
                    </div>
                    <div style={{ flex:1, padding:"10px", overflowY:"auto" }}>
                        {groups.map(([gid, glabel, items]) => {
                            const open = !sideClosed.includes(gid);
                            return (
                                <div key={gid} style={{ marginBottom:4 }}>
                                    {groupHead(gid, glabel, open, !open && items.some(([id]) => id === tab))}
                                    {open && <div className="tab-list" style={{ display:"flex", flexDirection:"column" }}>
                                        {items.map(([id,ico,lbl]) => (
                                            <button key={id} className="sb" style={s.sideBtn(tab===id)} onClick={()=>openTab(id)}>
                                                <span style={{ fontSize:14 }}>{ico}</span>{lbl}
                                                <span style={{ fontSize:9, marginLeft:"auto", color:t.textTiny, fontFamily:"monospace" }}>{ (Object.entries(TAB_SHORTCUTS).find(([,v])=>v===id)?.[0]||"").toUpperCase() }</span>
                                            </button>
                                        ))}
                                    </div>}
                                </div>
                            );
                        })}
                        <div style={{ height:1, background:t.divider, margin:"10px 8px 6px" }} />
                        {groupHead("week", tr("week_lbl"), !sideClosed.includes("week"), false)}
                        {!sideClosed.includes("week") && <>
                        <div style={{ display:"flex", alignItems:"center", gap:4, padding:"2px 10px 6px" }}>
                            <button className="bt" onClick={()=>setSideWeekOff(o=>o-1)} style={{ ...btnStyle(false), width:24, height:24, fontSize:11, flexShrink:0 }}>◀</button>
                            <button style={{ flex:1, background:"none", border:"none", cursor:"pointer", fontSize:10, color:sideWeekOff===0?"rgb(var(--acc))":t.textSub, fontWeight:sideWeekOff===0?700:400, textAlign:"center", padding:"2px 0" }}
                                    onClick={()=>setSideWeekOff(0)}>
                                {sideWeekOff===0 ? tr("this_week") : (() => { const [,m,d]=sideWeekDays[0].split("-"); return `${+d} ${MONTHS_FR[+m-1].slice(0,4).toLowerCase()}`; })()}
                            </button>
                            <button className="bt" onClick={()=>setSideWeekOff(o=>o+1)} style={{ ...btnStyle(false), width:24, height:24, fontSize:11, flexShrink:0 }}>▶</button>
                        </div>
                        <div className="day-list">
                            {DAYS_FR.map((d,i) => {
                                const dk=sideWeekDays[i], dg=getDayGoals(dk);
                                const dgCommitted=dg.filter(g=>!g.isBonus), dd=dgCommitted.filter(g=>g.done).length;
                                const dh=getDayHabits(dk), isToday=dk===todayKey, isFuture=dk>todayKey;
                                const isActive=(tab==="day"||tab==="habits"||tab==="today")&&selectedDay===dk;
                                const dailyTotal=getDayHabitsList(dk).length, habitsAllDone=dailyTotal>0&&dh.length>=dailyTotal;
                                const dayScoreTarget = getSettings().scoreTarget;
                                const dayEarned = dg.filter(g=>g.done&&g.level&&!g.isBonus).reduce((s,g)=>s+g.level,0);
                                const scoreReached = dg.some(g=>g.level) && dayEarned >= dayScoreTarget;
                                const taskColor = dgCommitted.length>0&&dd===dgCommitted.length ? "#34d399" : scoreReached ? "#4ade80" : "#f97316";
                                return (
                                    <button key={dk} className="sb" style={{ ...s.sideBtn(isActive), borderLeft:isToday?"2px solid rgb(var(--acc))":isFuture?"2px solid rgba(var(--acc),0.25)":"2px solid transparent" }}
                                            onClick={()=>{ if(tab!=="habits"&&tab!=="today") setTab("day"); setSelectedDay(dk); }}
                                            onDragOver={e=>e.preventDefault()}
                                            onDrop={e=>{ e.preventDefault(); const todoId=e.dataTransfer.getData("todoId"); if(todoId) scheduleTodoToDay(todoId,dk); }}>
                                        <span style={{ fontSize:10, fontWeight:600, width:22, color:isFuture?t.textSub:undefined }}>{d.slice(0,3)}</span>
                                        <span style={{ flex:1, fontSize:11 }}>{localDate(dk).toLocaleDateString(_LANG==="fr"?"fr-FR":"en-US",{day:"2-digit",month:"2-digit"})}</span>
                                        <span style={{ display:"flex", flexDirection:"column", alignItems:"flex-end", gap:1 }}>
                      {dgCommitted.length>0 && <span style={{ fontSize:9, color:taskColor, fontWeight:700 }}>{dd}/{dgCommitted.length}</span>}
                                            {habitsAllDone
                                                ? <span style={{ fontSize:11, color:"#34d399" }}>✓</span>
                                                : dh.length>0 && <span style={{ fontSize:9, color:"rgb(var(--acc))", fontWeight:700 }}>🔄{dh.length}</span>}
                    </span>
                                        {isToday && <span style={{ fontSize:8, color:"rgb(var(--acc))", fontWeight:800 }}>{tr("today_badge")}</span>}
                                        {isFuture && !dg.length && <span style={{ fontSize:8, color:t.textTiny }}>+</span>}
                                    </button>
                                );
                            })}
                        </div>
                        </>}
                    </div>
                </div>

                {/* ── Main ── */}
                <div style={{ position:"relative", zIndex:1, flex:1, display:"flex", flexDirection:"column", overflow:"hidden", minWidth:0 }}>
                    <div id="main-header" style={{ position:"relative", zIndex:showTheme||showMore?20:"auto", padding:"12px 24px", borderBottom:`1px solid ${t.glassBdr}`, display:"flex", alignItems:"center", justifyContent:"space-between", background:t.glass, backdropFilter:"blur(20px)", WebkitBackdropFilter:"blur(20px)", flexShrink:0, gap:10 }}>
                        <div style={{ display:"flex", alignItems:"center", gap:10, minWidth:0 }}>
                            <div style={{ fontSize:17, fontWeight:500, fontFamily:FONT_HEAD, letterSpacing:"-0.02em", whiteSpace:"nowrap" }}>{headerTitle()}</div>
                        </div>
                        <div style={{ display:"flex", gap:6, alignItems:"center", flexShrink:0 }}>
                        <div style={{ display:"flex", alignItems:"center", gap:6, fontSize:11, color: saveStatus==="error" ? "#f87171" : saveStatus==="saving" || saveStatus==="pending" ? "#f97316" : "#34d399", flexShrink:0 }}>
                            {saveStatus==="pending"  && <><span style={{width:6,height:6,borderRadius:"50%",background:"#f97316",display:"inline-block"}}/> {tr("save_pending")}</>}
                            {saveStatus==="saving"   && <><span style={{width:6,height:6,borderRadius:"50%",background:"#fbbf24",display:"inline-block"}}/> {tr("save_saving")}</>}
                            {saveStatus==="saved"    && <><span style={{width:6,height:6,borderRadius:"50%",background:"#34d399",display:"inline-block"}}/> {tr("save_saved")}</>}
                            {saveStatus==="error"    && <><span style={{width:6,height:6,borderRadius:"50%",background:"#f87171",display:"inline-block"}}/> {tr("save_error")}</>}
                            <button
                                onClick={async () => {
                                    setSaveStatus("saving");
                                    writeLocal(dataRef.current);
                                    const ok = await sendRemote(dataRef.current);
                                    setSaveStatus(ok ? "saved" : "error");
                                }}
                                style={{ padding:"4px 10px", borderRadius:8, border:`1px solid ${saveStatus==="error"?"rgba(248,113,113,0.5)":"rgba(52,211,153,0.4)"}`, background:saveStatus==="error"?"rgba(248,113,113,0.1)":"rgba(52,211,153,0.1)", color:saveStatus==="error"?"#f87171":"#34d399", fontSize:11, cursor:"pointer", fontWeight:600, whiteSpace:"nowrap" }}>
                                {tr("save_force")}
                            </button>
                        </div>
                            <button className="bt" onClick={()=>{ setShowSearch(true); setTimeout(()=>searchInputRef.current?.focus(),50); }} style={btnStyle(showSearch)} title={tr("tip_search")}>🔍</button>
                            <button className="bt" onClick={()=>setSoundOn(v=>!v)} style={btnStyle(!soundOn)} title={soundOn?tr("tip_sound_on"):tr("tip_sound_off")}>{soundOn?"🔊":"🔇"}</button>
                            <input ref={importRef} type="file" accept=".json" style={{ display:"none" }} onChange={importData} />
                            <button className="bt" onClick={()=>setShowCats(true)} style={btnStyle(showCats)} title={L("Catégories","Categories")}>🏷️</button>
                            <button className="bt" onClick={()=>{ if (pomoOpen && !hasDoingTask) { if (pomoElapsedRef.current > 0) logPomodoro(pomoElapsedRef.current, ""); closePomo(); } else { setPomoOpen(true); } }} style={btnStyle(pomoOpen)} title="Pomodoro">⏱</button>
                            {tab==="day" && (
                                <button className="bt" onClick={()=>setShowDayPre(!showDayPre)}
                                        style={{ padding:"7px 12px", borderRadius:10, border:`1px solid ${showDayPre?"rgba(var(--acc),0.5)":t.inpBdr}`, background:showDayPre?t.filterActive:"transparent", color:showDayPre?"rgb(var(--acc-hi))":t.textSub, fontSize:12, cursor:"pointer", fontWeight:500, height:34 }}>
                                    {tr("presets_btn")}
                                </button>
                            )}
                            <button className="bt" onClick={()=>{ try{ localStorage.setItem("lang",_LANG==="fr"?"en":"fr"); }catch{ /* storage unavailable, ignore */ } window.location.reload(); }} title="Switch language" style={{ padding:"7px 11px", borderRadius:10, border:`1px solid ${t.inpBdr}`, background:"transparent", color:t.textSub, fontSize:12, cursor:"pointer", fontWeight:600 }}>{tr("lang_toggle")}</button>
                            <div style={{ position:"relative" }}>
                                <button className="bt" onClick={()=>{ setShowTheme(v=>!v); setShowMore(false); }} aria-expanded={showTheme} title={L("Thème et réglages","Theme and settings")}
                                        style={{ ...btnStyle(showTheme), borderColor:t.inpBdr }}>
                                    <span style={{ width:18, height:18, borderRadius:"50%", background:SKINS.find(x=>x[0]===t.skin)?.[2], border:`1px solid ${t.cardBdr}` }} />
                                </button>
                                {showTheme && (
                                    <div className="up" style={{ position:"absolute", right:0, top:42, zIndex:50, width:270, padding:16, borderRadius:20, background:t.pane, border:`1px solid ${t.cardBdr}`, boxShadow:`0 24px 60px -20px ${t.shadow}`, backdropFilter:"blur(20px)", WebkitBackdropFilter:"blur(20px)", display:"grid", gap:12 }}>
                                        <div style={{ fontSize:12, fontWeight:600, color:t.textSub }}>{L("Thème","Theme")}</div>
                                        <div style={{ display:"flex", gap:10, flexWrap:"wrap" }}>
                                            {SKINS.map(([id, lbl, sw]) => (
                                                <button key={id} type="button" onClick={()=>changeSkin(id)} aria-pressed={t.skin===id}
                                                        style={{ display:"grid", justifyItems:"center", gap:4, background:"none", border:"none", cursor:"pointer", color:t.skin===id?t.text:t.textSub, fontSize:11, minWidth:48 }}>
                                                    <i style={{ width:36, height:36, borderRadius:"50%", background:sw, border:`1px solid ${t.cardBdr}`, outline:t.skin===id?`2px solid rgb(${t.accMid})`:"none", outlineOffset:2 }} />
                                                    {lbl}
                                                </button>
                                            ))}
                                        </div>
                                        <label style={{ display:"grid", gap:4, fontSize:12, color:t.textSub }}>{L("Ton prénom (pour l'accueil)","Your name (for the greeting)")}
                                            <input defaultValue={data.settings?.name || ""} onBlur={e=>{ const v=e.target.value.trim(); if (v!==(data.settings?.name||"")) updateSettings({ name:v }); }} style={s.input} />
                                        </label>
                                        <label style={{ display:"grid", gap:4, fontSize:12, color:t.textSub }}>{L("Objectif d'eau (verres par jour)","Water goal (glasses a day)")}
                                            <input type="number" min="1" max="20" defaultValue={waterGoal} onBlur={e=>{ const n=Math.max(1,Math.min(20,Math.round(+e.target.value||WATER_GOAL))); if (n!==waterGoal) updateSettings({ waterGoal:n }); }} style={s.input} />
                                        </label>
                                        {SNOW_SEASON && (
                                            <label style={{ display:"flex", alignItems:"center", gap:8, fontSize:12, color:t.textSub, cursor:"pointer" }}>
                                                <input type="checkbox" checked={data.settings?.snow !== false} onChange={e=>updateSettings({ snow:e.target.checked })} style={{ accentColor:`rgb(${t.accMid})` }} />
                                                {L("Neige de saison","Seasonal snow")}
                                            </label>
                                        )}
                                    </div>
                                )}
                            </div>
                            <MoreMenu open={showMore} onOpen={v=>{ setShowMore(v); if (v) setShowTheme(false); }} btnStyle={btnStyle(showMore)} t={t} items={[
                                ["💾", L("Sauvegarder une copie","Save a copy"), L("Un fichier avec tout, à garder","One file with everything, to keep"), exportData],
                                ["🛟", L("Copie de secours","Backup copy"), data.settings?.backupDir ? L("Automatique","Automatic") : L("Sur une clé USB, toute seule","On a USB stick, by itself"), ()=>setShowBackup(true)],
                                ["📂", L("Reprendre une copie","Load a copy"), L("Remplace ce qui est affiché","Replaces what is shown"), ()=>importRef.current?.click()],
                                ["📊", L("Tableau pour Excel","Table for Excel"), L("Tes tâches en CSV","Your tasks as CSV"), exportCSV],
                                ["🖨️", L("Version à imprimer","Printable version"), L("PDF ou papier","PDF or paper"), exportPDF],
                            ]} />
                        </div>
                    </div>

                    <div id="main-content" style={{ flex:1, overflowY:"auto", padding:"22px 26px" }}>
                        {tab==="day" && weekMode==="book" && <WeekBook selectedDay={selectedDay} onSelectDay={setSelectedDay} onMode={m=>updateSettings({ weekMode:m })} t={t} d={{
                            getGoals:getDayGoals, events:getEvents(), getSessions:getCourseSessions,
                            onCheck:checkGoal,
                            onAddGoal:(dk,text)=>addDayGoal(dk,text), onAddEvent:addEvent, onDeleteEvent:deleteEvent, onSkipEvent:skipEvent,
                            onOpenDay:dk=>{ setSelectedDay(dk); updateSettings({ weekMode:"list" }); },
                            getPriorities:wk=>data.weekPriorities?.[wk] || [], onPriorities:(wk,list)=>persist({ ...data, weekPriorities:{ ...(data.weekPriorities||{}), [wk]:list } }),
                        }} />}
                        {tab==="day" && weekMode!=="book" && <div style={{ display:"flex", justifyContent:"flex-end", marginBottom:12 }}><WeekModeSwitch mode="list" onChange={m=>updateSettings({ weekMode:m })} t={t} /></div>}
                        {tab==="day" && weekMode!=="book" && <DayView goals={getDayGoals(selectedDay)} dayKey={selectedDay} todayKey={todayKey} onAdd={(tx,cat,pri)=>addDayGoal(selectedDay,tx,cat,pri)} onToggle={id=>toggleDayGoal(selectedDay,id)} onRemove={id=>removeDayGoal(selectedDay,id)} onUpdate={(id,p)=>updateDayGoal(selectedDay,id,p)} onReorder={(f,to)=>reorderDayGoals(selectedDay,f,to)} showPresets={showDayPre} habits={getDayHabitsList(selectedDay)} habitsDone={getDayHabits(selectedDay)} habitsData={data.habits} onToggleHabit={id=>toggleDayHabit(selectedDay,id)} journal={getDayJournal(selectedDay)} onJournalChange={tx=>setDayJournal(selectedDay,tx)} suggestions={getPendingSuggestions(selectedDay)} onAcceptSugg={task=>acceptSuggestion(selectedDay,task)} onDismissSugg={id=>dismissSuggestion(selectedDay,id)} onMarkSuggDone={task=>markSuggestionDone(selectedDay,task)} onAcceptAllSugg={()=>acceptAllSuggestions(selectedDay)} onDismissAllSugg={()=>dismissAllSuggestions(selectedDay)} weekDoneTasks={weekDays.reduce((sum,dk)=>{const gs=getDayGoals(dk);return sum+gs.filter(g=>g.done).length;},0)} monthTasks={getMonthTasks()} todoCount={getTodoItems().length} weekReview={getWeekReview(getWeekKey(new Date(selectedDay+"T12:00:00")))} onWeekReviewChange={(patch)=>setWeekReview(getWeekKey(new Date(selectedDay+"T12:00:00")),patch)} onAddSubtask={(goalId,text)=>addDayGoalSubtask(selectedDay,goalId,text)} onToggleSubtask={(goalId,subId)=>toggleDayGoalSubtask(selectedDay,goalId,subId)} onRemoveSubtask={(goalId,subId)=>removeDayGoalSubtask(selectedDay,goalId,subId)} mood={getDayMood(selectedDay)} onMoodChange={v=>setDayMood(selectedDay,v)} meals={getMeals(selectedDay)} onRemoveMeal={id=>removeMeal(selectedDay,id)} projects={getProjects()} courses={getCourses()} courseSessions={getCourseSessions(selectedDay)} upcomingExams={getExams().filter(e=>{ const diff=Math.round((new Date(e.date+"T12:00:00")-new Date(selectedDay+"T12:00:00"))/86400000); return diff>=0&&diff<=14; }).sort((a,b)=>a.date.localeCompare(b.date))} settings={getSettings()} onUpdateSettings={updateSettings} onGoToMonth={()=>setTab("month")}
                            extras={{ soft:!!data.softDays?.[selectedDay], onToggleSoft:()=>toggleSoftDay(selectedDay), onMoveRest:ids=>moveGoalsToTomorrow(selectedDay,ids),
                                onPostpone:id=>moveGoalsToTomorrow(selectedDay,[id]), onAddMe:text=>addMeGoal(selectedDay,text),
                                weekStrip:<WeekView data={data} selectedDay={selectedDay} todayKey={todayKey} getCourseSessions={getCourseSessions} onSelectDay={setSelectedDay} s={s} t={t} /> }}
                            s={s} t={t} />}
                        {tab==="home"      && <HomeView s={s} t={t} h={{
                            retro:isRetroSeason() && data.settings?.retroHidden!==retroYear() ? { year:retroYear(), onOpen:()=>setRetro(retroYear()), onHide:()=>setSettingsNow({ retroHidden:retroYear() }) } : null,
                            name:data.settings?.name, onQuickAdd:text=>quickAdd(text, todayKey), dayKey:todayKey, data,
                            goals:getDayGoals(todayKey), soft:!!data.softDays?.[todayKey], onToggleSoft:()=>toggleSoftDay(todayKey),
                            onCheck:g=>checkGoal(todayKey, g), onStart:id=>toggleDayGoal(todayKey, id),
                            onPostpone:id=>moveGoalsToTomorrow(todayKey,[id]), onMoveRest:ids=>moveGoalsToTomorrow(todayKey,ids),
                            onAddGoal:text=>addDayGoal(todayKey,text), onAddMe:text=>addMeGoal(todayKey,text), onPlan:()=>{ setSelectedDay(todayKey); setTab("day"); },
                            events:getEvents(), sessions:getCourseSessions(todayKey), onOpenDay:()=>openTab("today"),
                            water:getWellness(todayKey).water||0, waterGoal, onWater:n=>addWater(todayKey,n), sleep:getWellness(todayKey).sleep ?? null, onSleep:h=>setWellness(todayKey,{ sleep:h }),
                            habits:getDayHabitsList(todayKey), habitsDone:getDayHabits(todayKey), onToggleHabit:id=>toggleDayHabit(todayKey,id), onManageHabits:()=>setTab("habits"),
                            onPickDay:dk=>{ setSelectedDay(dk); setTab("day"); },
                            cap:{ ...goalLinks, onOpen:id=>{ setOpenGoal(id); setTab("goals"); }, onOpenAll:()=>{ setOpenGoal(null); setTab("goals"); } },
                            reminders:data.settings?.reminders, onReminders:list=>updateSettings({ reminders:list }),
                            monthThemes:data.settings?.monthThemes||{}, onMonthTheme:(mk,v)=>updateSettings({ monthThemes:{ ...(data.settings?.monthThemes||{}), [mk]:v } }),
                            alive:data.alive||[], onAddAlive:(text,date)=>persist({ ...data, alive:[...(data.alive||[]), { id:uid(), date, text }] }), onOpenPage:dk=>{ setJournalDay(dk); setBilanSub("history"); setTab("bilan"); }, onOpenAlive:()=>{ setBilanSub("history"); setTab("bilan"); },
                            books:getBooks(), currentBook:currentBook(getBooks(), data.settings), pagesToday:pagesOn(data, todayKey), pagesGoal:data.settings?.pagesGoal, onPages:readPages, onOpenBooks:()=>setTab("books"),
                            supps:getDayHabitsList(todayKey).filter(h=>h.supp), hasSupps:getDailyHabitsList().some(h=>h.supp), onAddSupp:text=>addDailyHabit(text,"💊",{ supp:true }),
                        }} />}
                        {tab==="today"     && <DayBook selectedDay={selectedDay} onSelectDay={setSelectedDay} t={t} d={{
                            getGoals:getDayGoals, events:getEvents(), getSessions:getCourseSessions,
                            onCheck:checkGoal,
                            onAddGoal:(dk,text)=>addDayGoal(dk,text), onAddEvent:addEvent, onDeleteEvent:deleteEvent, onSkipEvent:skipEvent,
                            onStart:(dk,g)=>toggleDayGoal(dk, g.id), getPriorities:getDayPriorities, onPriorities:setDayPriorities, getIntention, onIntention:setIntention,
                            getHabits:getDayHabitsList, getHabitsDone:getDayHabits, onToggleHabit:(dk,id)=>toggleDayHabit(dk,id),
                            getJournal:getDayJournal, onJournal:setDayJournal,
                        }} />}
                        {tab==="goals"     && <GoalsView {...goalLinks} film={filmLinks} data={data} openId={openGoal} onOpenId={setOpenGoal} habits={getDailyHabitsList()}
                            onSave={g=>setLongGoals(list=>list.some(x=>x.id===g.id)?list.map(x=>x.id===g.id?g:x):[g,...list])} onUpdate={(id,patch)=>setLongGoals(list=>list.map(x=>x.id===id?{...x,...patch}:x))}
                            onDelete={id=>removeWithUndo("longGoals",id,g=>g.title)} onCap={id=>setSettingsNow({ capGoal:id })} s={s} t={t} />}
                        {tab==="books"     && <BooksView books={getBooks()} log={data.readingLog||{}} settings={data.settings} dayKey={todayKey} onBooks={setBooks} onSettings={setSettingsNow} onPages={readPages} onDelete={deleteBook} s={s} t={t} />}
                        {tab==="month"     && <MonthView data={data} onAdd={addMonthTask} onToggle={toggleMonthTask} onRemove={removeMonthTask} onPickDay={dk=>{ setSelectedDay(dk); setTab("today"); }}
                            onTheme={(mk,v)=>setSettingsNow({ monthThemes:{ ...(dataRef.current.settings?.monthThemes||{}), [mk]:v } })} />}
                        {tab==="habits"    && <HabitsView weekDone={getWeekHabits(getWeekKey(new Date(selectedDay+"T12:00:00")))} dayDone={getDayHabits(selectedDay)} onToggleWeek={id=>toggleWeekHabit(id,getWeekKey(new Date(selectedDay+"T12:00:00")))} onToggleDay={id=>toggleDayHabit(selectedDay,id)} habitsData={data.habits} weekKey={getWeekKey(new Date(selectedDay+"T12:00:00"))} selectedDay={selectedDay} weeklyHabits={getWeeklyHabitsList()} dailyHabits={getDailyHabitsList()} onAddWeekly={addWeeklyHabit} onRemoveWeekly={removeWeeklyHabit} onUpdateWeekly={updateWeeklyHabit} onReorderWeekly={reorderWeeklyHabits} onAddDaily={addDailyHabit} onRemoveDaily={removeDailyHabit} onUpdateDaily={updateDailyHabit} onReorderDaily={reorderDailyHabits} s={s} t={t} />}
                        {tab==="todo"      && <TodoView items={getTodoItems()} done={data.todoDone||[]} onDone={finishTodo} onRestore={restoreTodo} onForget={id=>removeWithUndo("todoDone",id,x=>x.text)} projects={getProjects().filter(p=>!p.archived)} onAdd={addTodoItem} onRemove={removeTodoItem} onUpdate={updateTodoItem} onScheduleToDay={scheduleTodoToDay} s={s} t={t} />}
                        {tab==="todo"      && <div style={{ marginTop:28 }}><NotesPanel notes={getNotes()} onAdd={addNote} onToggle={toggleNote} onRemove={removeNote} onClearDone={clearDoneNotes} s={s} t={t} /></div>}
                        {tab==="bilan"     && <div style={{ display:"flex", alignItems:"center", gap:12, flexWrap:"wrap", marginBottom:16 }}><div role="tablist" style={{ display:"inline-flex", padding:3, borderRadius:999, border:`1px solid ${t.inpBdr}`, background:t.card  }}>
                            {[["history",L("📝 Historique","📝 History")],["analytics",L("📈 Statistiques","📈 Stats")]].map(([id,lbl]) => (
                                <button key={id} type="button" role="tab" aria-selected={bilanSub===id} onClick={()=>setBilanSub(id)}
                                        style={{ padding:"8px 18px", borderRadius:999, border:"none", background:bilanSub===id?t.btn:"transparent", color:bilanSub===id?t.btnInk:t.textSub, fontWeight:600, fontSize:13, cursor:"pointer" }}>{lbl}</button>
                            ))}
                        </div>
                            <button type="button" className="pill" onClick={()=>setRetro(retroYear())} style={{ marginLeft:"auto", minHeight:40, padding:"0 18px", borderRadius:999, border:"none", background:"linear-gradient(100deg,#8c2855,#d9778f 60%,#f2b89a)", color:"#fff", fontSize:14, fontWeight:600, cursor:"pointer" }}>{L("Ta rétro","Your")} {retroYear()}{L(""," in review")}</button>
                        </div>}
                        {tab==="bilan" && bilanSub==="history" && <HistoryView data={data} openDay={journalDay} onMood={setDayMood} onDeletePomodoro={deletePomodoro} onJournalChange={(dk,tx)=>setDayJournal(dk,tx)} onRemoveAlive={id=>persist({ ...data, alive:(data.alive||[]).filter(m=>m.id!==id) })} onDeleteGoal={(dk,id)=>removeDayGoal(dk,id)} s={s} t={t} />}
                        {tab==="bilan" && bilanSub==="analytics" && <AnalyticsView data={data} onDeleteGoal={(dk,id)=>removeDayGoal(dk,id)} onOpenJournal={()=>setBilanSub("history")} s={s} t={t} />}
                        {tab==="recipes"   && <RecipesView recipes={getRecipes()} hasRoom={hasRoom} meals={data.meals||{}} shopping={data.shopping||{}} onAdd={addRecipe} onUpdate={updateRecipe} onDelete={deleteRecipe} onAddMeal={addMeal} onRemoveMeal={removeMeal} onUpdateShopping={patch=>persist({ ...data, shopping:{ ...(data.shopping||{}), ...patch } })} s={s} t={t} />}
                        {tab==="travel"    && <Suspense fallback={null}><TravelView travel={data.travel||{}} onChange={patch=>persist({ ...data, travel:{ ...(data.travel||{}), ...patch } })} s={s} t={t} /></Suspense>}
                        {tab==="movies"    && <MoviesView movies={getMovies()} hasRoom={hasRoom} onAdd={addMovie} onRemove={removeMovie} onSetStatus={setMovieStatus} onReorder={reorderMovies} onUpdate={updateMovie} s={s} t={t} />}
                        {tab==="cours"     && <CoursesView courses={getCourses()} courseProgress={data.courseProgress||{}} exams={getExams()} onAddCourse={addCourse} onUpdateCourse={updateCourse} onDeleteCourse={deleteCourse} onToggleSession={toggleCourseSession} onAddExam={addExam} onPlanRevisions={planExamRevisions} onUpdateExam={updateExam} onDeleteExam={deleteExam} data={data}
                            semesters={getSemesters()} sem={{ current:currentSemester, onEnd:endSemester, onUpdateCurrent:updateCurrentSemester, onUpdateArchivedCourse:updateArchivedCourse, onDelete:deleteSemester, onUpdate:updateSemester }} s={s} t={t} />}
                        {tab==="projets"   && <ProjectsView projects={getProjects()} data={data}
                            onAddStep={(pid,text,dk)=>dk ? changeTodo(d=>({ days:{ ...d.days, [dk]:{ ...d.days?.[dk], goals:[...(d.days?.[dk]?.goals||[]), { id:uid(), text, cat:defaultCatId(), priority:"mid", done:false, createdAt:getTodayKey(), projectId:pid }] } } })) : addTodoItem(text, defaultCatId(), "mid", { projectId:pid })}
                            onCheckStep={x=>x.sourceKey ? checkGoal(x.sourceKey, x) : (x.done ? restoreTodo : finishTodo)(x.id)} onAddProject={addProject} onUpdateProject={updateProject} onDeleteProject={deleteProject} s={s} t={t} />}
                        {tab==="budget"    && <BudgetView expenses={getBudgetExpenses()} contributions={getBudgetContribs()} reimbursements={getBudgetReimbs()} settings={getBudgetSettings()} onAddExpense={addBudgetExpense} onUpdateExpense={updateBudgetExpense} onDeleteExpense={deleteBudgetExpense} onAddContribution={addBudgetContrib} onDeleteContribution={deleteBudgetContrib} onUpdateSettings={updateBudgetSettings} onAddReimb={addBudgetReimb} onDeleteReimb={deleteBudgetReimb} visible={budgetVisible} onShow={()=>setBudgetVisible(true)} onHide={()=>setBudgetVisible(false)} s={s} t={t} />}
                    </div>
                </div>

                {retro && <Retro data={data} year={retro} onClose={()=>setRetro(null)} onNext={()=>{ setRetro(null); setOpenGoal(null); setTab("goals"); }} />}
                {showBackup && <BackupSheet dir={data.settings?.backupDir || ""} onDir={dir=>setSettingsNow({ backupDir:dir })} onClose={()=>setShowBackup(false)} />}

                {/* ── Search overlay ── */}
                {showSearch && (
                    <SearchOverlay
                        data={data} t={t} s={s}
                        searchQ={searchQ} setSearchQ={setSearchQ}
                        searchInputRef={searchInputRef}
                        onClose={()=>{ setShowSearch(false); setSearchQ(""); }}
                        onGoTo={(tb,dk)=>{ if (dk) setSelectedDay(dk); setTab(tb); }}
                    />
                )}

                {showCats && (
                    <CategoriesModal taskUsage={getTaskCatUsage()} budgetUsage={countBy(getBudgetExpenses(), "category")}
                                     onSave={saveCategories} onClose={()=>setShowCats(false)} s={s} t={t} />
                )}

                {/* ── Quick Add Modal ── */}
                {showQuickAdd && (
                    <QuickAddModal
                        tab={qaTab} setTab={setQaTab}
                        onClose={() => setShowQuickAdd(false)}
                        onAddDay={(text,cat,pri) => addDayGoal(todayKey,text,cat,pri)}
                        onAddTodo={(text,cat,pri) => addTodoItem(text,cat,pri)}
                        s={s} t={t}
                    />
                )}

                {/* ── Undo toast ── */}
                {undo && (
                    <div style={{ position:"fixed", bottom:24, left:"50%", transform:"translateX(-50%)", zIndex:1000, background:t.glass, border:`1px solid ${t.glassBdr}`, borderRadius:12, padding:"11px 18px", backdropFilter:"blur(20px)", WebkitBackdropFilter:"blur(20px)", display:"flex", alignItems:"center", gap:12, boxShadow:"0 8px 32px rgba(0,0,0,0.4)", animation:"toastIn 0.3s ease", whiteSpace:"nowrap" }}>
                        <span style={{ fontSize:13, color:t.text }}>{undo.msg}</span>
                        <button onClick={doUndo} style={{ padding:"5px 14px", borderRadius:8, border:"1px solid rgba(var(--acc),0.5)", background:"rgba(var(--acc),0.15)", color:"rgb(var(--acc-hi))", fontSize:12, fontWeight:700, cursor:"pointer" }}>{tr("undo_lbl")}</button>
                        <span style={{ fontSize:10, color:t.textDim }}>{tr("ctrl_z")}</span>
                        <button onClick={()=>setUndo(null)} style={{ background:"none", border:"none", color:t.textSub, cursor:"pointer", fontSize:14 }}>✕</button>
                    </div>
                )}
                {noted && <NotedCard lines={noted.lines} onUndo={()=>{ commitData(noted.prev); setNoted(null); }} onClose={()=>setNoted(null)} t={t} />}
                {cele != null && <StarCelebration count={cele} onClose={()=>setCele(null)} t={t} />}
                {(pomoOpen || hasDoingTask) && <PomodoroWidget soundOn={soundOn} onClose={closePomo} onWorkComplete={logPomodoro} workMins={pomoMins} onWorkMins={m=>setSettingsNow({ pomoMins:m })} todayMins={todayFocus} focusGoal={focusGoal} pinned={hasDoingTask} allTasks={getDayGoals(todayKey).filter(g=>!g.done)} doingTasks={getDayGoals(todayKey).filter(g=>g.doing&&!g.done)} elapsedRef={pomoElapsedRef} resetRef={pomoResetRef} t={t} />}
            </div>
        </>
    );
}
