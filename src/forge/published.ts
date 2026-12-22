/**
 * Read the lessons the Jira installation publishes in Confluence.
 *
 * Forge gives the Jira and Confluence installations separate storage, and Rovo
 * may run an action in either one. So anything that can run outside the Jira
 * installation reads lessons from the published page, as the user, which keeps
 * Confluence page permissions in force.
 */
import api, { route } from '@forge/api';
import { LESSONS_PROPERTY, PAGE_TITLE, PublishedLesson } from '../adapters/confluence';

type Json = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any

export async function confluenceAsUser(path: ReturnType<typeof route>): Promise<Json | undefined> {
  const res = await api.asUser().requestConfluence(path, { headers: { Accept: 'application/json' } });
  return res.ok ? ((await res.json()) as Json) : undefined;
}

export interface Published {
  lessons: PublishedLesson[];
  total: number;
  pageUrl?: string;
}

/** The published lessons and a link to their page, or undefined if nothing is published. */
export async function published(): Promise<Published | undefined> {
  const found = await confluenceAsUser(route`/wiki/api/v2/pages?title=${PAGE_TITLE}&status=current&limit=1`);
  const page = found?.results?.[0];
  if (!page) return undefined;
  const props = await confluenceAsUser(route`/wiki/api/v2/pages/${page.id}/properties?key=${LESSONS_PROPERTY}`);
  const value = props?.results?.[0]?.value as { lessons?: PublishedLesson[]; total?: number } | undefined;
  const base = found?._links?.base ?? '';
  return {
    lessons: value?.lessons ?? [],
    total: value?.total ?? value?.lessons?.length ?? 0,
    pageUrl: page._links?.webui ? `${base}${page._links.webui}` : undefined,
  };
}
