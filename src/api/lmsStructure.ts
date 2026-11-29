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
