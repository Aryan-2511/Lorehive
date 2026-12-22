/**
 * Runs in the Jira installation: publish (create or update) the Lorehive page
 * in Confluence on the same site, with the lesson data as a content property.
 */
import api, { route } from '@forge/api';
import { explainTopic, Explanation } from '../core/explain';
import { graphEligible } from '../adapters/teamwork-graph';
import { LESSONS_PROPERTY, lessonsProperty, PAGE_TITLE, pageBody } from '../adapters/confluence';
import { consoleUrl } from './graph';
import { repoConfigs, store } from './runtime';

type Json = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any

async function confluence(method: string, path: ReturnType<typeof route>, body?: unknown): Promise<Json> {
  const res = await api.asApp().requestConfluence(path, {
    method,
    headers: { Accept: 'application/json', ...(body ? { 'Content-Type': 'application/json' } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  if (!res.ok) throw new Error(`Confluence ${method} -> ${res.status}: ${(await res.text()).slice(0, 300)}`);
  return res.status === 204 ? {} : ((await res.json()) as Json);
}

/**
 * The configured space, else the first non-personal space the app can see.
 * Newer sites create collaboration and knowledge-base spaces, not only "global" ones.
 */
async function targetSpace(): Promise<{ id: string; key: string } | undefined> {
  const key = await store.getMeta('confluence:spaceKey');
  const res = key
    ? await confluence('GET', route`/wiki/api/v2/spaces?keys=${key}&limit=1`)
    : await confluence('GET', route`/wiki/api/v2/spaces?status=current&limit=25`);
  const spaces = (res.results ?? []) as Json[];
  console.log(`Confluence page: app can see ${spaces.length} space(s): ${spaces.map((s) => `${s.key}/${s.type}`).join(', ') || 'none'}`);
  const s = spaces.find((x) => x.type !== 'personal');
  return s && { id: String(s.id), key: String(s.key) };
}

export async function publishConfluencePage() {
  const space = await targetSpace();
  if (!space) {
    await store.setMeta(
      'confluence:page:problem',
      'Lorehive can see no Confluence space to publish in. Create a space, or check that apps may access it in the space permissions, then click Sync now.',
    );
    console.log('Confluence page: no space to publish in');
    return;
  }
  await store.setMeta('confluence:page:problem', '');
  const [lessons, repos, url] = await Promise.all([store.listLessons(), repoConfigs(), consoleUrl()]);
  const visible = lessons.filter((l) => graphEligible(l, repos));
  const body = { representation: 'storage', value: pageBody(visible, url, new Date()) };

  const found = await confluence('GET', route`/wiki/api/v2/pages?space-id=${space.id}&title=${PAGE_TITLE}&status=current&limit=1`);
  let page = found.results?.[0] as Json | undefined;
  if (page) {
    page = await confluence('PUT', route`/wiki/api/v2/pages/${page.id}`, {
      id: page.id,
      status: 'current',
      title: PAGE_TITLE,
      body,
      version: { number: Number(page.version?.number ?? 1) + 1, message: 'Lorehive sync' },
    });
  } else {
    page = await confluence('POST', route`/wiki/api/v2/pages`, { spaceId: space.id, status: 'current', title: PAGE_TITLE, body });
  }

  // Evidence from repos or projects not everyone may see stays out, like the lessons themselves.
  const owned = new Set(repos.filter((r) => r.project).map((r) => r.repo));
  const explanations = new Map<string, Explanation>();
  for (const l of visible) {
    const evidence = (await store.evidenceByTopic(l.topic, !!l.seeded)).filter(
      (e) => l.seeded || (!!e.scope.repo && !owned.has(e.scope.repo)),
    );
    explanations.set(l.id, explainTopic(l.topic, evidence));
  }
  const value = lessonsProperty(visible, (l) => explanations.get(l.id));
  const props = await confluence('GET', route`/wiki/api/v2/pages/${page.id}/properties?key=${LESSONS_PROPERTY}`);
  const existing = props.results?.[0] as Json | undefined;
  if (existing) {
    await confluence('PUT', route`/wiki/api/v2/pages/${page.id}/properties/${existing.id}`, {
      key: LESSONS_PROPERTY,
      value,
      version: { number: Number(existing.version?.number ?? 1) + 1 },
    });
  } else {
    await confluence('POST', route`/wiki/api/v2/pages/${page.id}/properties`, { key: LESSONS_PROPERTY, value });
  }

  const link = page._links?.base && page._links?.webui ? `${page._links.base}${page._links.webui}` : '';
  await store.setMeta('confluence:page', JSON.stringify({ space: space.key, url: link, lessons: value.lessons.length, at: new Date().toISOString() }));
  console.log(`Confluence page: published ${value.lessons.length} lesson(s) in space ${space.key}`);
}

export async function confluencePageStatus() {
  const [raw, problem] = await Promise.all([store.getMeta('confluence:page'), store.getMeta('confluence:page:problem')]);
  const page = raw ? (JSON.parse(raw) as { space: string; url: string; lessons: number; at: string }) : undefined;
  return page || problem ? { ...page, problem: problem || undefined } : undefined;
}
