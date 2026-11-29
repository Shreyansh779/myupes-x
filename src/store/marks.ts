import AsyncStorage from '@react-native-async-storage/async-storage';
import { useCallback, useEffect, useState } from 'react';
import { isoDate } from '../api/services';
import type { AttendanceCourse, ClassSlot } from '../api/types';

/**
 * Hand-marked classes ("Attended? ✓ / ✕"), like the attendance-ios-app.
 * A mark only counts until the portal's own register has that day for the
 * subject — then the real row wins and the mark is ignored.
 */
type Marks = Record<string, boolean>; // `${date}|${start}|${courseName}` -> attended
const K = 'myupesx.marks';

export const markKey = (c: ClassSlot) => `${c.date}|${c.start}|${c.courseName}`;

export function useMarks() {
  const [marks, setMarks] = useState<Marks>({});

  useEffect(() => {
    AsyncStorage.getItem(K)
      .then((raw) => {
        const all: Marks = raw ? JSON.parse(raw) : {};
        // Only today's marks matter; older days are in the register by now.
        const today = isoDate(new Date());
        setMarks(Object.fromEntries(Object.entries(all).filter(([k]) => k.startsWith(today))));
      })
      .catch(() => {});
  }, []);

  const setMark = useCallback((key: string, attended: boolean | null) => {
    setMarks((m) => {
      const next = { ...m };
      if (attended === null) delete next[key];
      else next[key] = attended;
      AsyncStorage.setItem(K, JSON.stringify(next)).catch(() => {});
      return next;
    });
  }, []);

  return { marks, setMark };
}

const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, '');

/** The attendance row for a timetable class. null is a valid answer; another subject's numbers are not. */
export function matchCourse(courses: AttendanceCourse[], name: string): AttendanceCourse | null {
  const n = norm(name);
  if (!n) return null;
  return courses.find((c) => norm(c.courseName) === n) ?? courses.find((c) => norm(c.courseName).startsWith(n) || n.startsWith(norm(c.courseName))) ?? null;
}

/** A course with today's hand marks folded in (only for days the register doesn't have yet). */
export function withMarks(course: AttendanceCourse, today: ClassSlot[], marks: Marks): AttendanceCourse {
  let { present, total } = course;
  for (const c of today) {
    const m = marks[markKey(c)];
    if (m === undefined || matchCourse([course], c.courseName) === null) continue;
    if (course.sessions.some((s) => s.date === c.date && s.time === c.start)) continue; // register already has it
    total += 1;
    if (m) present += 1;
  }
  return { ...course, present, total, percent: total ? Math.floor((present * 100) / total) : 0 };
}
