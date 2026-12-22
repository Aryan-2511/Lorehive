/**
 * Confluence modules: what agents learned, for people who don't read AGENTS.md.
 *  - global page "Lorehive lessons": the library of published lessons
 *  - byline item "Agent lessons" on every page: lessons that match the page
 *
 * These run in the Confluence installation, whose storage is separate from the
 * Jira installation's. They read the lessons the Jira installation publishes on
 * the "Lorehive: lessons our agents follow" page, as the viewer, so Confluence
 * page permissions apply too.
 */
import { route } from '@forge/api';
import Resolver from '@forge/resolver';
import { fromPublished } from '../adapters/confluence';
import { lessonsFor } from '../core/retrieve';
import { confluenceAsUser, published } from './published';

const resolver = new Resolver();

interface ConfluenceContext {
  extension?: { content?: { id?: string } };
}

resolver.define('getLibrary', async ({ context }) => {
  const contentId = (context as ConfluenceContext).extension?.content?.id;
  const pub = await published();
  if (!pub) {
    return {
      mode: contentId ? 'page' : 'library',
      lessons: [],
      notPublished: true,
    };
  }

  if (!contentId) {
    return { mode: 'library', lessons: pub.lessons, total: pub.total, pageUrl: pub.pageUrl };
  }

  // Byline: lessons that match what this page is about.
  const page = await confluenceAsUser(route`/wiki/api/v2/pages/${contentId}?body-format=storage`);
  const text = `${page?.title ?? ''} ${String(page?.body?.storage?.value ?? '').replace(/<[^>]+>/g, ' ').slice(0, 4000)}`;
  const lessons = pub.lessons.map(fromPublished);
  const result = await lessonsFor(lessons, {}, text, {}, { limit: 5 });
  const byId = new Map(pub.lessons.map((l) => [l.id, l]));
  return {
    mode: 'page',
    pageTitle: page?.title,
    lessons: result.lessons.map((l) => byId.get(l.id)!),
    pageUrl: pub.pageUrl,
  };
});

export const handler = resolver.getDefinitions();
