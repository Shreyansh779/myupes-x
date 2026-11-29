import { cleanName, firstLink, htmlToText } from './text';
import type { LmsModule, LmsSection } from './types';

/** One raw core_course_get_contents module -> our model. Pure. */
export function mapModule(m: any): LmsModule {
  const contents: any[] = Array.isArray(m?.contents) ? m.contents : [];
  const files = contents
    .filter((c) => c && c.type === 'file' && c.fileurl && c.filename && c.filename !== '.')
    .map((c) => ({ name: c.filename as string, url: c.fileurl as string }));
  // A 'url' activity keeps its target as a contents entry of type 'url'; a label
  // (text on the course page) may hold a link in its HTML.
  const urlEntry = contents.find((c) => c && c.type === 'url' && c.fileurl)?.fileurl ?? null;
  const link = m?.modname === 'url' ? urlEntry : m?.modname === 'label' ? firstLink(m?.description ?? '') : null;
  return {
    id: Number(m?.id),
    name: cleanName(m?.name ?? ''),
    kind: String(m?.modname ?? ''),
    url: m?.url ?? null,
    intro: htmlToText(m?.description ?? ''),
    files,
    link,
  };
}

/**
 * Raw sections -> what the course screen shows.
 * - A teacher's section keeps its heading and its own activities.
 * - Each 'subsection' row becomes a nested group (Unit-1, Assignment-1, …) with the
 *   activities of its delegated section — shown even when empty, so the structure is
 *   never silently lost. Nesting is followed recursively.
 * - A delegated section is linked by itemid = the subsection's instance id; if that
 *   doesn't line up, by name. Anything still unplaced is appended at the end.
 * - Labels are kept only when they carry text or a link.
 */
export function buildSections(raw: any[]): LmsSection[] {
  const sections = Array.isArray(raw) ? raw : [];
  const delegated = sections.filter((s) => s && s.component);
  const used = new Set<number>();

  const findDelegated = (m: any) =>
    delegated.find((s) => !used.has(s.id) && m?.instance != null && Number(s.itemid) === Number(m.instance)) ??
    delegated.find((s) => !used.has(s.id) && cleanName(s.name ?? '').toLowerCase() === cleanName(m?.name ?? '').toLowerCase()) ??
    null;

  const build = (s: any, depth: number): LmsSection => {
    const modules: LmsModule[] = [];
    const subsections: LmsSection[] = [];
    for (const m of Array.isArray(s?.modules) ? s.modules : []) {
      if (!m) continue;
      if (m.modname === 'subsection') {
        const sec = depth < 6 ? findDelegated(m) : null;
        if (sec) {
          used.add(sec.id);
          const child = build(sec, depth + 1);
          subsections.push({ ...child, name: cleanName(m.name ?? '') || child.name });
        }
        // no delegated section found: it will surface in the leftovers below
        continue;
      }
      const mm = mapModule(m);
      if (mm.kind === 'label' && !mm.intro && !mm.link) continue;
      modules.push(mm);
    }
    return { id: Number(s?.id), name: cleanName(s?.name ?? '') || 'Section', modules, subsections };
  };

  const top = sections.filter((s) => s && !s.component).map((s) => build(s, 0));
  // One pass, marking as we go, so a leftover's own children are never shown twice.
  const leftovers: LmsSection[] = [];
  for (const s of delegated) {
    if (used.has(s.id)) continue;
    used.add(s.id);
    leftovers.push(build(s, 1));
  }
  const hasAny = (s: LmsSection): boolean => s.modules.length > 0 || s.subsections.length > 0;
  // Top-level sections need something in them; nested groups stay even if empty.
  return [...top, ...leftovers].filter(hasAny);
}

/** Every activity in a section tree, flattened (for lookups). */
export function allModules(sections: LmsSection[]): LmsModule[] {
  return sections.flatMap((s) => [...s.modules, ...allModules(s.subsections)]);
}

/** cmid -> module detail, from core_course_get_contents (which carries files/intro). */
function moduleIndex(contents: any[]): Map<number, LmsModule> {
  const idx = new Map<number, LmsModule>();
  for (const s of Array.isArray(contents) ? contents : [])
    for (const m of Array.isArray(s?.modules) ? s.modules : []) if (m?.id != null) idx.set(Number(m.id), mapModule(m));
  return idx;
}

/**
 * Build the real course tree from core_courseformat_get_state (reliable parent/child
 * links via parentsectionid) enriched with files/intro from core_course_get_contents.
 * This is how the attendance-ios-app does it. Returns null if the state is unusable,
 * so the caller can fall back to the contents-only heuristic.
 */
export function buildFromState(stateResp: any, contents: any[]): LmsSection[] | null {
  const st = typeof stateResp?.state === 'string' ? safeParse(stateResp.state) : stateResp;
  const sections: any[] = Array.isArray(st?.section) ? st.section : [];
  const cms: any[] = Array.isArray(st?.cm) ? st.cm : [];
  if (!sections.length) return null;

  const secById = new Map<number, any>(sections.map((s) => [Number(s.id), s]));
  const cmById = new Map<number, any>(cms.map((c) => [Number(c.id), c]));
  const byId = moduleIndex(contents);
  const order: number[] = Array.isArray(st?.course?.sectionlist) ? st.course.sectionlist.map(Number) : sections.map((s) => Number(s.id));

  const childrenOf = new Map<number, any[]>();
  for (const s of sections) {
    const p = s.parentsectionid;
    if (p != null && secById.has(Number(p)) && Number(p) !== Number(s.id)) {
      const arr = childrenOf.get(Number(p)) ?? [];
      arr.push(s);
      childrenOf.set(Number(p), arr);
    }
  }

  const build = (sec: any): LmsSection => {
    const modules: LmsModule[] = [];
    for (const cmid of Array.isArray(sec.cmlist) ? sec.cmlist : []) {
      const basic = cmById.get(Number(cmid));
      if (basic && basic.uservisible === false) continue; // hidden from this student
      if (basic && /^subsection$/i.test(String(basic.modname ?? ''))) continue; // pointer row
      const m =
        byId.get(Number(cmid)) ??
        (basic
          ? { id: Number(cmid), name: cleanName(basic.name ?? ''), kind: String(basic.modname ?? '').toLowerCase(), url: basic.url ?? null, intro: '', files: [], link: null }
          : null);
      if (!m) continue;
      if (m.kind === 'label' && !m.intro && !m.link) continue;
      modules.push(m);
    }
    const subsections = (childrenOf.get(Number(sec.id)) ?? [])
      .filter((c) => c.visible !== false && c.uservisible !== false)
      .map(build);
    return { id: Number(sec.id), name: cleanName(sec.title ?? '') || 'Section', modules, subsections };
  };

  const isTop = (s: any) => s && (s.parentsectionid == null || !secById.has(Number(s.parentsectionid)) || Number(s.parentsectionid) === Number(s.id));
  const seen = new Set<number>();
  const top = order
    .map((id) => secById.get(id))
    .filter((s) => s && isTop(s) && !seen.has(Number(s.id)) && (seen.add(Number(s.id)), true))
    .filter((s) => s.visible !== false)
    .map(build);
  const hasAny = (s: LmsSection): boolean => s.modules.length > 0 || s.subsections.some(hasAny);
  return top.filter(hasAny);
}

function safeParse(s: string): any {
  try {
    return JSON.parse(s);
  } catch {
    return null;
  }
}
