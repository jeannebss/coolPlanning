import { _LANG, tr } from "./i18n.js";

export const DAYS_FR   = tr("days");
export const MONTHS_FR = tr("months");

export const WEEKLY_HABITS = [];
export const DAILY_HABITS = [];
export const EXAM_TYPES = _LANG === "fr"
    ? [
        { id:"exam",   label:"Examen",     color:"#f87171", emoji:"📋" },
        { id:"rendu",  label:"Rendu",      color:"#f97316", emoji:"📤" },
        { id:"projet", label:"Projet",     color:"#a78bfa", emoji:"💡" },
        { id:"oral",   label:"Oral",       color:"#38bdf8", emoji:"🎤" },
        { id:"quiz",   label:"Quiz",       color:"#34d399", emoji:"✏️" },
    ]
    : [
        { id:"exam",   label:"Exam",       color:"#f87171", emoji:"📋" },
        { id:"rendu",  label:"Assignment",  color:"#f97316", emoji:"📤" },
        { id:"projet", label:"Project",     color:"#a78bfa", emoji:"💡" },
        { id:"oral",   label:"Oral",        color:"#38bdf8", emoji:"🎤" },
        { id:"quiz",   label:"Quiz",        color:"#34d399", emoji:"✏️" },
    ];
export const COURSE_COLORS = ["#818cf8","#f472b6","#34d399","#f97316","#38bdf8","#a78bfa","#fb923c","#4ade80","#60a5fa","#c084fc","#fbbf24","#2dd4bf"];
export const TIMETABLE_TYPES = tr("slot_types_arr");
export const LEVEL_COLORS = { 1:"#34d399", 2:"#f97316", 3:"#f87171" };
// Keyboard shortcuts → tab id (also displayed in the sidebar)
export const TAB_SHORTCUTS = { "1":"home", "2":"month", "3":"habits", "4":"todo", "5":"history", "6":"analytics", "7":"recipes", "8":"cours", "9":"projets", "0":"budget", "m":"movies", "w":"day" };
export const SCORE_TARGET = 8;
export const SCORE_MIN_L3 = 2;
export const SCORE_MIN_L2 = 0;
export const SCORE_MIN_L1 = 0;
