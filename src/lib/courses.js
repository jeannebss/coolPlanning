// ── CoursesView ───────────────────────────────────────────────────────────────

// Grade of a course: the final grade if entered, otherwise its grade components (% of the
// final grade), otherwise the weighted mean of its graded exams
export function courseGrade(course, exams) {
    if (course.grade != null && course.grade !== "") return Number(course.grade);
    const parts = gradePartsStats(course.gradeParts);
    if (parts) return parts.current;
    const graded = exams.filter(e => e.courseId===course.id && e.grade != null && e.grade !== "");
    if (!graded.length) return null;
    const w = e => Number(e.weight) > 0 ? Number(e.weight) : 1;
    return graded.reduce((a,e)=>a + Number(e.grade)*w(e), 0) / graded.reduce((a,e)=>a + w(e), 0);
}
export function gradeColor(g) { return g == null ? "#94a3b8" : g >= 5 ? "#34d399" : g >= 4 ? "#fbbf24" : "#f87171"; }

// Stats of one semester: graded courses with their ECTS, weighted average, credits
export function semesterStats(courses, exams) {
    const graded = (courses || []).map(c => ({ c, g:courseGrade(c, exams || []), credits:Number(c.credits) || 0 })).filter(x => x.g != null);
    const gc = graded.reduce((a, x) => a + x.credits, 0);
    return {
        graded, count:(courses || []).length,
        credits:(courses || []).reduce((a, c) => a + (Number(c.credits) || 0), 0),
        avg: gc ? graded.reduce((a, x) => a + x.g * x.credits, 0) / gc : null,
    };
}

// A part's grade on the 1–6 scale: grades out of another total (points, /20, /100…)
// are converted linearly, 0 → 1 and full marks → 6.
export function partGrade6(p) {
    if (p.grade == null || p.grade === "") return null;
    const max = Number(p.outOf) > 0 ? Number(p.outOf) : 6;
    return max === 6 ? Number(p.grade) : 1 + 5 * Math.max(0, Math.min(1, Number(p.grade) / max));
}
// Grade components ({ name, pct, grade, outOf }): current weighted grade over the graded parts,
// total % defined, % still to come and the grade needed on it to reach `target`.
export function gradePartsStats(parts, target = 4) {
    const all = (parts || []).filter(p => Number(p.pct) > 0);
    const graded = all.filter(p => p.grade != null && p.grade !== "");
    if (!graded.length) return null;
    const pctDone = graded.reduce((a, p) => a + Number(p.pct), 0);
    const points = graded.reduce((a, p) => a + partGrade6(p) * Number(p.pct), 0);
    const total = all.reduce((a, p) => a + Number(p.pct), 0);
    const pctLeft = Math.max(0, Math.max(total, 100) - pctDone);
    const needed = pctLeft > 0 ? (target * Math.max(total, 100) - points) / pctLeft : null;
    return { current: points / pctDone, pctDone, total, pctLeft, needed };
}
