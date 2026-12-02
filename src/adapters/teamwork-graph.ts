/**
 * Teamwork Graph connector (pure parts): which lessons may be ingested, and
 * how a lesson becomes an `atlassian:document` that Rovo Search and Chat can
 * surface with no per-agent setup.
 *
 * Without end-user auth, an ingested object is visible to everyone on the
 * site. Lorehive's own rule is that a lesson is only shown to someone who can
 * access every place its evidence came from, so only lessons that are already
 * visible to everyone are ingested: no owning Jira project on the lesson or
 * on any of its source repos. Seeded demo lessons are ingested and labelled.
 */
import type { types } from '@forge/teamwork-graph';
import { Lesson } from '../core/types';

export const GRAPH_OBJECT_TYPE = 'atlassian:document';

export function graphEligible(lesson: Lesson, repos: Array<{ repo: string; project?: string }>): boolean {
  if (lesson.status !== 'promoted') return false;
  if (lesson.seeded) return true;
  if (lesson.appliesTo.projects.length) return false;
  const owned = new Map(repos.map((r) => [r.repo, r.project]));
  return (lesson.canaryRepos ?? []).every((r) => !owned.get(r));
}

export function lessonDocument(lesson: Lesson, consoleUrl: string, now: Date): types.DocumentObject {
  const label = lesson.seeded ? ' (seeded demo)' : '';
  const text = [
    `Lorehive lesson ${lesson.id}${label}: ${lesson.title}.`,
    lesson.rule,
    lesson.rationale ? `Why: ${lesson.rationale}` : '',
    `Learned from ${lesson.evidenceIds.length} corrections by people, promoted ${lesson.validFrom ?? lesson.recordedAt}.`,
    lesson.citations.length ? `Evidence: ${lesson.citations.join(' , ')}` : '',
    'Agents get this lesson through AGENTS.md / copilot-instructions.md and the Lorehive lessons_for MCP tool.',
  ]
    .filter(Boolean)
    .join('\n');
  return {
    schemaVersion: '2.0',
    id: lesson.id,
    updateSequenceNumber: now.getTime(),
    displayName: `Lorehive lesson: ${lesson.title}${label}`,
    description: lesson.rule,
    url: `${consoleUrl}#${lesson.id}`,
    createdAt: lesson.recordedAt,
    lastUpdatedAt: now.toISOString(),
    permissions: [{ accessControls: [{ principals: [{ type: 'ATLASSIAN_WORKSPACE' }] }] }],
    'atlassian:document': {
      type: { category: 'DOCUMENT' },
      content: { mimeType: 'text/plain', text },
      labels: ['lorehive', 'agent-lesson', ...(lesson.seeded ? ['seeded'] : [])],
    },
  };
}

/** Split into batches the SDK accepts (1 to 100 objects per call). */
export function batches<T>(items: T[], size = 100): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < items.length; i += size) out.push(items.slice(i, i + size));
  return out;
}
