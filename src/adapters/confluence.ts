/**
 * The published Confluence page (pure parts).
 *
 * Forge gives the Jira and Confluence installations separate storage, so the
 * Jira installation publishes a real page and attaches the lesson data to it
 * as a content property; the Confluence modules read it from there.
 * Anyone in the space can read the page, so it only carries lessons that
 * everyone on the site may see (the same rule as Teamwork Graph).
 */
import { Explanation } from '../core/explain';
import { Lesson } from '../core/types';

export const PAGE_TITLE = 'Lorehive: lessons our agents follow';
export const LESSONS_PROPERTY = 'lorehive-lessons';
/** Content properties are capped at 32 KB; keep well under it. */
const MAX_PROPERTY_BYTES = 28_000;

export interface PublishedLesson {
  id: string;
  topic: string;
  title: string;
  rule: string;
  rationale: string;
  validFrom?: string;
  evidenceCount: number;
  citations: string[];
  supersedes?: string;
  seeded: boolean;
  /** Lets the Librarian explain a lesson from an installation without the evidence. */
  explanation?: Explanation;
}

const esc = (s: unknown) =>
  String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

export function toPublished(l: Lesson, explanation?: Explanation): PublishedLesson {
  return {
    id: l.id,
    topic: l.topic,
    title: l.title,
    rule: l.rule,
    rationale: l.rationale,
    validFrom: l.validFrom,
    evidenceCount: l.evidenceIds.length,
    citations: l.citations.slice(0, 3),
    supersedes: l.supersedes,
    seeded: !!l.seeded,
    ...(explanation ? { explanation } : {}),
  };
}

/** The property value, trimmed so it always fits. */
export function lessonsProperty(lessons: Lesson[], explain: (l: Lesson) => Explanation | undefined = () => undefined): { lessons: PublishedLesson[]; total: number } {
  const all = lessons.map((l) => toPublished(l, explain(l)));
  const out: PublishedLesson[] = [];
  for (const l of all) {
    if (Buffer.byteLength(JSON.stringify([...out, l])) > MAX_PROPERTY_BYTES) break;
    out.push(l);
  }
  return { lessons: out, total: all.length };
}

/** Back to a Lesson, so the byline can rank lessons with lessons_for's scorer. */
export function fromPublished(p: PublishedLesson): Lesson {
  return {
    id: p.id,
    topic: p.topic,
    title: p.title,
    rule: p.rule,
    rationale: p.rationale,
    status: 'promoted',
    appliesTo: { repos: [], projects: [], languages: [], teams: [] },
    evidenceIds: Array.from({ length: p.evidenceCount }, (_, i) => String(i)),
    citations: p.citations,
    validFrom: p.validFrom,
    recordedAt: p.validFrom ?? '',
    supersedes: p.supersedes,
    seeded: p.seeded,
  };
}

/** Confluence storage-format body. Every value is escaped: lesson text comes from corrections people made. */
export function pageBody(lessons: Lesson[], consoleUrl: string, now: Date): string {
  const items = lessons
    .map((l) => {
      const seeded = l.seeded ? ' <em>(seeded demo)</em>' : '';
      const evidence = l.citations.length
        ? `<br/>Evidence: ${l.citations
            .slice(0, 3)
            .map((c, i) => (/^https:\/\//.test(c) ? `<a href="${esc(c)}">#${i + 1}</a>` : `#${i + 1}`))
            .join(' · ')}`
        : '';
      const rule = esc(l.rule).replace(/`([^`]+)`/g, '<code>$1</code>');
      return `<li><p><strong>${esc(l.title)}</strong>${seeded} <code>${esc(l.id)}</code><br/>${rule}<br/><em>${esc(l.rationale)}</em> Learned from ${l.evidenceIds.length} correction(s) by people.${evidence}</p></li>`;
    })
    .join('');
  return [
    '<p>Lorehive learns rules from people correcting AI agents (Copilot, Claude, Cursor, Rovo). A rule is promoted only when at least two people in two different places made the same correction. Agents receive these rules in their instruction files, through the Lorehive MCP tools, and in Rovo.</p>',
    lessons.length ? `<ul>${items}</ul>` : '<p><em>No lessons have been promoted yet.</em></p>',
    `<p><em>Published by Lorehive on ${esc(now.toISOString().slice(0, 16).replace('T', ' '))} UTC. Edits to this page are overwritten at the next sync. Lessons learned in repos that belong to a Jira project are not shown here; see the <a href="${esc(consoleUrl)}">Lorehive console</a>.</em></p>`,
  ].join('');
}
