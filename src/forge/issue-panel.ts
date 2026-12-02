/**
 * "Lessons applied here": the lessons an agent working on this work item gets
 * from lessons_for, shown on the work item itself. Reads the item as the
 * signed-in user and uses the same permission filter as the MCP tool.
 */
import api, { route } from '@forge/api';
import Resolver from '@forge/resolver';
import { lessonsFor } from '../core/retrieve';
import { adfText } from './jira-handlers';
import { requesterFor, store } from './runtime';

const resolver = new Resolver();

interface PanelContext {
  extension?: { issue?: { key?: string }; project?: { key?: string } };
}

resolver.define('getLessons', async ({ context }) => {
  const ext = (context as PanelContext).extension;
  const key = ext?.issue?.key;
  if (!key) return { lessons: [], note: 'Open this panel on a work item.' };

  const res = await api.asUser().requestJira(route`/rest/api/3/issue/${key}?fields=summary,description,project,labels,components`);
  if (!res.ok) return { lessons: [], note: `Could not read ${key} (${res.status}).` };
  const issue = (await res.json()) as {
    fields: { summary?: string; description?: unknown; project?: { key: string }; labels?: string[]; components?: Array<{ name: string }> };
  };
  const f = issue.fields;
  const task = [f.summary, adfText(f.description), ...(f.labels ?? []), ...(f.components ?? []).map((c) => c.name)].join(' ');

  const requester = await requesterFor();
  const result = await lessonsFor(await store.listLessons(), { project: f.project?.key ?? ext?.project?.key }, task, requester, { limit: 5 });
  return {
    issueKey: key,
    lessons: result.lessons,
    permissionsVerified: requester.permissionsVerified,
    hidden: result.filteredByPermission,
    note: result.lessons.length ? '' : 'No organisation lessons match this work item yet.',
  };
});

export const handler = resolver.getDefinitions();
