import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSyncExternalStore } from 'react';
import { foldMarks, norm } from '../api/attendanceMath';
import { isoDate } from '../api/services';
import type { AttendanceCourse, ClassSlot } from '../api/types';

/**
 * Hand-marked classes ("Attended? ✓ / ✕"), like the attendance-ios-app.
 * A mark counts on every screen until the portal's own register has that
 * class (see foldMarks) — then the real row wins and the mark is ignored.
 * One shared store, so marking on Today updates Attendance immediately.
 */
type Marks = Record<string, boolean>; // `${date}|${start}|${courseName}` -> attended
const K = 'myupesx.marks';

export const markKey = (c: ClassSlot) => `${c.date}|${c.start}|${c.courseName}`;

let marks: Marks = {};
let loaded = false;
const subs = new Set<() => void>();
const emit = () => subs.forEach((f) => f());

function load() {
  if (loaded) return;
  loaded = true;
  AsyncStorage.getItem(K)
    .then((raw) => {
      const all: Marks = raw ? JSON.parse(raw) : {};
      // shortcut: keep 30 days of marks; the register catches up long before that.
      const cutoff = isoDate(new Date(Date.now() - 30 * 864e5));
      marks = { ...Object.fromEntries(Object.entries(all).filter(([k]) => k.slice(0, 10) >= cutoff)), ...marks };
      emit();
    })
    .catch(() => {});
}

const subscribe = (f: () => void) => {
  load();
  subs.add(f);
  return () => {
    subs.delete(f);
  };
};

function setMark(key: string, attended: boolean | null) {
  const next = { ...marks };
  if (attended === null) delete next[key];
  else next[key] = attended;
  marks = next;
  AsyncStorage.setItem(K, JSON.stringify(next)).catch(() => {});
  emit();
}

export function useMarks() {
  return { marks: useSyncExternalStore(subscribe, () => marks), setMark };
}

/** The attendance row for a timetable class. null is a valid answer; another subject's numbers are not. */
export function matchCourse(courses: AttendanceCourse[], name: string): AttendanceCourse | null {
  const n = norm(name);
  if (!n) return null;
  return courses.find((c) => norm(c.courseName) === n) ?? null;
}

/** A course with hand marks folded in (only for classes the register doesn't have yet). */
export const withMarks = (course: AttendanceCourse, m: Marks): AttendanceCourse => foldMarks(course, m);
