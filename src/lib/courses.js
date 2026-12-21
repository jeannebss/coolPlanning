// ── CoursesView ───────────────────────────────────────────────────────────────

// Grade of a course: the final grade if entered, otherwise the weighted mean of its graded exams
export function courseGrade(course, exams) {
    if (course.grade != null && course.grade !== "") return Number(course.grade);
    const graded = exams.filter(e => e.courseId===course.id && e.grade != null && e.grade !== "");
    if (!graded.length) return null;
    const w = e => Number(e.weight) > 0 ? Number(e.weight) : 1;
    return graded.reduce((a,e)=>a + Number(e.grade)*w(e), 0) / graded.reduce((a,e)=>a + w(e), 0);
}
export function gradeColor(g) { return g == null ? "#94a3b8" : g >= 5 ? "#34d399" : g >= 4 ? "#fbbf24" : "#f87171"; }
