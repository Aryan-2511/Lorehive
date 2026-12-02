/**
 * "Consult Lorehive" for Jira Automation: pick the lessons for a work item and
 * turn them into a comment that a following "Use Rovo agent" step reads.
 *
 * Anyone who can see the work item can read the comment, so the lessons are
 * filtered as if the reader can see only this work item's project: lessons
 * learned in other teams' private repos or projects never appear.
 */
import { buildRequester, lessonsFor } from './retrieve';
import { hashId } from './hash';
import { Lesson } from './types';

export interface ConsultResult {
  lessons: Array<Pick<Lesson, 'id' | 'title' | 'rule' | 'citations' | 'seeded'>>;
  /** stable fingerprint of the lesson set, to skip repeat comments */
  fingerprint: string;
}

export async function consult(
  lessons: Lesson[],
  issue: { projectKey: string; text: string },
  repos: Array<{ repo: string; project?: string }>,
  demo?: { repos: readonly string[]; projects: readonly string[] },
): Promise<ConsultResult> {
  const readers = buildRequester(
    new Set([issue.projectKey]),
    repos.filter((r) => !r.project || r.project === issue.projectKey),
    demo,
  );
  const r = await lessonsFor(lessons, { project: issue.projectKey }, issue.text, readers, { limit: 5 });
  return { lessons: r.lessons, fingerprint: hashId(r.lessons.map((l) => `${l.id}:${l.rule}`).join('|')) };
}

/** Atlassian Document Format comment listing the lessons. */
export function lessonComment(result: ConsultResult) {
  const para = (...content: unknown[]) => ({ type: 'paragraph', content });
  const text = (t: string, marks?: unknown[]) => ({ type: 'text', text: t, ...(marks ? { marks } : {}) });
  return {
    type: 'doc',
    version: 1,
    content: [
      para(text('Lorehive: lessons for agents working on this item', [{ type: 'strong' }])),
      para(text('Learned from people correcting AI agents across the organisation. Follow them when working on this item.')),
      {
        type: 'bulletList',
        content: result.lessons.map((l) => ({
          type: 'listItem',
          content: [
            para(
              text(`${l.title}. `, [{ type: 'strong' }]),
              text(l.rule.replace(/`/g, '')),
              text(` (${l.id}${l.seeded ? ', seeded demo' : ''})`),
            ),
          ],
        })),
      },
    ],
  };
}
