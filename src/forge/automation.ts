/**
 * Jira Automation step "Consult Lorehive". Put it before "Use Rovo agent":
 * it comments the lessons for the work item, and the agent reads them as
 * context. Automation ignores an action's return value, so the comment is
 * the hand-off. A rule that fires often doesn't repeat the same comment:
 * the last lesson set is remembered on the work item.
 */
import api, { route } from '@forge/api';
import { consult, lessonComment } from '../core/consult';
import { adfText } from './jira-handlers';
import { repoConfigs, store } from './runtime';

const PROPERTY = 'lorehive-consulted';

export async function consultLorehiveAction(event: { issueKey?: string; payload?: { issueKey?: string } }) {
  const issueKey = String(event?.issueKey ?? event?.payload?.issueKey ?? '').trim();
  if (!/^[A-Z][A-Z0-9_]*-\d+$/.test(issueKey)) {
    return { errors: [{ message: `Consult Lorehive needs a work item key; got "${issueKey}". Set it to {{issue.key}}.` }] };
  }

  const res = await api.asApp().requestJira(route`/rest/api/3/issue/${issueKey}?fields=summary,description,project,labels,components`);
  if (!res.ok) return { errors: [{ message: `Lorehive could not read ${issueKey} (${res.status}).` }] };
  const f = ((await res.json()) as {
    fields: { summary?: string; description?: unknown; project: { key: string }; labels?: string[]; components?: Array<{ name: string }> };
  }).fields;

  const demo = (await store.getMeta('demo')) === 'on' ? await import('../demo/seed') : undefined;
  const result = await consult(
    await store.listLessons(),
    {
      projectKey: f.project.key,
      text: [f.summary, adfText(f.description), ...(f.labels ?? []), ...(f.components ?? []).map((c) => c.name)].join(' '),
    },
    await repoConfigs(),
    demo && { repos: demo.DEMO_REPOS, projects: demo.DEMO_PROJECTS },
  );
  if (!result.lessons.length) {
    console.log(`Consult Lorehive: no lessons for ${issueKey}`);
    return;
  }

  const prev = await api.asApp().requestJira(route`/rest/api/3/issue/${issueKey}/properties/${PROPERTY}`);
  if (prev.ok && ((await prev.json()) as { value?: { fingerprint?: string } }).value?.fingerprint === result.fingerprint) {
    console.log(`Consult Lorehive: ${issueKey} already has these lessons`);
    return;
  }

  const posted = await api.asApp().requestJira(route`/rest/api/3/issue/${issueKey}/comment`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    // Always an internal note: in a service space a public comment would show
    // engineering lessons to customers. Ignored in spaces without customers.
    body: JSON.stringify({ body: lessonComment(result), properties: [{ key: 'sd.public.comment', value: { internal: true } }] }),
  });
  if (!posted.ok) return { errors: [{ message: `Lorehive could not comment on ${issueKey} (${posted.status}).` }] };

  await api.asApp().requestJira(route`/rest/api/3/issue/${issueKey}/properties/${PROPERTY}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ fingerprint: result.fingerprint, at: new Date().toISOString() }),
  });
  console.log(`Consult Lorehive: commented ${result.lessons.length} lesson(s) on ${issueKey}`);
}
