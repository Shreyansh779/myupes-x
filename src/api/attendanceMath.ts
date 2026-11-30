/** Attendance maths (pure, so it can be unit-tested). Every subject needs 75%. */

/** Percent rounded DOWN, so 74.9 never shows as 75. */
export const pct = (present: number, total: number) => (total ? Math.floor((present * 100) / total) : 0);

/** Subject-name key: case and punctuation don't matter. */
export const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, '');

type Countable = { courseName: string; present: number; total: number; percent: number; sessions: { date: string; time: string }[] };

/**
 * Folds hand marks (`yyyy-mm-dd|HH:mm|course name` -> attended) into a subject's counts.
 * A mark counts only while the register lacks that class: the same date+time, or any
 * later day (once the register has moved past a day, what it says about it is final).
 */
export function foldMarks<C extends Countable>(course: C, marks: Record<string, boolean>): C {
  const n = norm(course.courseName);
  if (!n) return course;
  const newest = course.sessions.reduce((d, s) => (s.date > d ? s.date : d), '');
  let { present, total } = course;
  for (const [key, attended] of Object.entries(marks)) {
    const [date, time, ...name] = key.split('|');
    if (norm(name.join('|')) !== n || date < newest) continue;
    if (course.sessions.some((s) => s.date === date && s.time === time)) continue;
    total += 1;
    if (attended) present += 1;
  }
  return { ...course, present, total, percent: pct(present, total) };
}

/** Classes you can miss (safe) or must attend in a row (short) to stay at 75%. */
export function budget(present: number, total: number) {
  const spare = Math.floor((present * 100 - 75 * total) / 75);
  return spare >= 0 ? { safe: true, n: spare } : { safe: false, n: Math.ceil((75 * total - present * 100) / 25) };
}
