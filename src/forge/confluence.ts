/**
 * Confluence: what agents learned, for people who don't read AGENTS.md.
 *  - global page "Lorehive lessons": the library of promoted lessons
 *  - byline item "Agent lessons" on every page: lessons that match the page
 * Both show only lessons the viewer may see (the same filter as lessons_for).
 */
import api, { route } from '@forge/api';
import Resolver from '@forge/resolver';
import { lessonsFor, visibleTo } from '../core/retrieve';
import { Lesson } from '../core/types';
import { requesterFor, store } from './runtime';

const resolver = new Resolver();

const describe = (l: Lesson) => ({
  id: l.id,
  title: l.title,
  rule: l.rule,
  rationale: l.rationale,
  validFrom: l.validFrom,
  evidenceCount: l.evidenceIds.length,
  citations: l.citations,
  supersedes: l.supersedes,
  seeded: !!l.seeded,
});

interface ConfluenceContext {
  moduleKey?: string;
  extension?: { content?: { id?: string } };
}

resolver.define('getLibrary', async ({ context }) => {
  const ctx = context as ConfluenceContext;
  const requester = await requesterFor();
  const lessons = (await store.listLessons()).filter((l) => l.status === 'promoted');
  const contentId = ctx.extension?.content?.id;

  if (!contentId) {
    const visible = lessons.filter((l) => visibleTo(l, requester));
    return {
      mode: 'library',
      lessons: visible.map(describe),
      hidden: lessons.length - visible.length,
      permissionsVerified: requester.permissionsVerified,
    };
  }

  // Byline: lessons that match what this page is about.
  const res = await api.asUser().requestConfluence(route`/wiki/api/v2/pages/${contentId}?body-format=storage`);
  const page = res.ok ? ((await res.json()) as { title?: string; body?: { storage?: { value?: string } } }) : {};
  const text = `${page.title ?? ''} ${(page.body?.storage?.value ?? '').replace(/<[^>]+>/g, ' ').slice(0, 4000)}`;
  const result = await lessonsFor(lessons, {}, text, requester, { limit: 5 });
  const byId = new Map(lessons.map((l) => [l.id, l]));
  return {
    mode: 'page',
    pageTitle: page.title,
    lessons: result.lessons.map((l) => describe(byId.get(l.id)!)),
    hidden: result.filteredByPermission,
    permissionsVerified: requester.permissionsVerified,
  };
});

export const handler = resolver.getDefinitions();
