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
import api, { route } from '@forge/api';
import Resolver from '@forge/resolver';
import { fromPublished, LESSONS_PROPERTY, PAGE_TITLE, PublishedLesson } from '../adapters/confluence';
import { lessonsFor } from '../core/retrieve';

const resolver = new Resolver();

type Json = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any

async function asUser(path: ReturnType<typeof route>): Promise<Json | undefined> {
  const res = await api.asUser().requestConfluence(path, { headers: { Accept: 'application/json' } });
  return res.ok ? ((await res.json()) as Json) : undefined;
}

/** The published lessons and a link to the page they come from. */
async function published(): Promise<{ lessons: PublishedLesson[]; total: number; pageUrl?: string } | undefined> {
  const found = await asUser(route`/wiki/api/v2/pages?title=${PAGE_TITLE}&status=current&limit=1`);
  const page = found?.results?.[0];
  if (!page) return undefined;
  const props = await asUser(route`/wiki/api/v2/pages/${page.id}/properties?key=${LESSONS_PROPERTY}`);
  const value = props?.results?.[0]?.value as { lessons?: PublishedLesson[]; total?: number } | undefined;
  const base = found?._links?.base ?? '';
  return {
    lessons: value?.lessons ?? [],
    total: value?.total ?? value?.lessons?.length ?? 0,
    pageUrl: page._links?.webui ? `${base}${page._links.webui}` : undefined,
  };
}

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
  const page = await asUser(route`/wiki/api/v2/pages/${contentId}?body-format=storage`);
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
