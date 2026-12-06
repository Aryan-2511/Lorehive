/**
 * Teamwork Graph connector (`graph:connector`). An admin connects it once in
 * Atlassian Administration (Connected apps > Lorehive > Connections); after
 * that every promoted lesson that is visible to everyone is kept in the graph,
 * so plain Rovo Search and Chat can answer from it.
 */
import api, { getAppContext, route } from '@forge/api';
import { graph } from '@forge/teamwork-graph';
import { batches, graphEligible, GRAPH_OBJECT_TYPE, lessonDocument } from '../adapters/teamwork-graph';
import { queues, repoConfigs, store } from './runtime';

const CONNECTION = 'twg:connection';
const INGESTED = 'twg:ingested';

interface ConnectionChange {
  action: 'CREATED' | 'UPDATED' | 'DELETED';
  name?: string;
  connectionId: string;
}

export async function onGraphConnectionChange(event: ConnectionChange | { body: ConnectionChange }) {
  const change = 'body' in event ? event.body : event;
  console.log(`Teamwork Graph connection ${change.action}: ${change.connectionId}`);
  if (change.action === 'DELETED') {
    // Atlassian deletes the connection's objects itself; just stop syncing.
    await store.setMeta(CONNECTION, '');
    await store.setMeta(INGESTED, '[]');
  } else {
    await store.setMeta(CONNECTION, change.connectionId);
    await queues.propagate.push({ body: { reason: 'graph-connected', lessonId: '' } });
  }
  return { success: true };
}

export async function consoleUrl(): Promise<string> {
  const ctx = getAppContext();
  const res = await api.asApp().requestJira(route`/rest/api/3/serverInfo`);
  const base = res.ok ? ((await res.json()) as { baseUrl: string }).baseUrl : '';
  return `${base}/jira/settings/apps/${ctx.appAri.appId}/${ctx.environmentAri.environmentId}`;
}

export async function graphStatus() {
  const connectionId = await store.getMeta(CONNECTION);
  const ingested = JSON.parse((await store.getMeta(INGESTED)) ?? '[]') as string[];
  return { connected: !!connectionId, ingested: ingested.length };
}

/** Upsert eligible lessons and delete ones that are no longer eligible. */
export async function syncGraph() {
  const connectionId = await store.getMeta(CONNECTION);
  if (!connectionId) return;
  const [lessons, repos, url] = await Promise.all([store.listLessons(), repoConfigs(), consoleUrl()]);
  const eligible = lessons.filter((l) => graphEligible(l, repos));
  const now = new Date();

  let accepted = 0;
  for (const batch of batches(eligible)) {
    const res = await graph.setObjects({ connectionId, objects: batch.map((l) => lessonDocument(l, url, now)) });
    if (!res.success) throw new Error(`Teamwork Graph setObjects failed: ${res.error ?? 'unknown error'}`);
    accepted += res.results?.accepted?.length ?? 0;
    res.results?.rejected?.forEach((r) => console.warn(`Teamwork Graph rejected ${JSON.stringify(r.key)}: ${JSON.stringify(r.errors)}`));
  }

  const before = JSON.parse((await store.getMeta(INGESTED)) ?? '[]') as string[];
  const stale = before.filter((id) => !eligible.some((l) => l.id === id));
  for (const batch of batches(stale)) {
    const res = await graph.deleteObjectsByExternalId({ connectionId, objectType: GRAPH_OBJECT_TYPE, externalIds: batch });
    if (!res.success) console.warn(`Teamwork Graph delete failed: ${res.error ?? 'unknown error'}`);
  }
  await store.setMeta(INGESTED, JSON.stringify(eligible.map((l) => l.id)));
  console.log(`Teamwork Graph sync: ${accepted} of ${eligible.length} accepted, ${stale.length} removed`);
}
