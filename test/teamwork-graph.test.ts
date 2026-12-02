import { describe, expect, it } from 'vitest';
import { batches, graphEligible, lessonDocument } from '../src/adapters/teamwork-graph';
import { Lesson } from '../src/core/types';

const lesson = (over: Partial<Lesson> = {}): Lesson => ({
  id: 'L-1', topic: 'avoid:axios', title: 'Use @org/http instead of axios', rule: 'Do not import `axios`.',
  rationale: 'Corrected twice.', status: 'promoted',
  appliesTo: { repos: [], projects: [], languages: ['typescript'], teams: [] },
  evidenceIds: ['a', 'b'], citations: ['https://github.com/acme/a/pull/1'], recordedAt: '2026-11-20T10:00:00Z',
  canaryRepos: ['github:acme/a', 'github:acme/b'], ...over,
});

describe('Teamwork Graph connector', () => {
  const repos = [{ repo: 'github:acme/a' }, { repo: 'github:acme/b' }, { repo: 'github:acme/secret', project: 'SEC' }];

  it('ingests promoted lessons that everyone on the site may see', () => {
    expect(graphEligible(lesson(), repos)).toBe(true);
  });

  it('never ingests a lesson whose evidence came from a repo owned by a Jira project', () => {
    expect(graphEligible(lesson({ canaryRepos: ['github:acme/a', 'github:acme/secret'] }), repos)).toBe(false);
    expect(graphEligible(lesson({ appliesTo: { repos: [], projects: ['SEC'], languages: [], teams: [] } }), repos)).toBe(false);
  });

  it('only ingests promoted lessons', () => {
    for (const status of ['candidate', 'retired', 'superseded', 'vetoed'] as const) {
      expect(graphEligible(lesson({ status }), repos)).toBe(false);
    }
  });

  it('ingests seeded demo lessons, labelled as seeded', () => {
    const l = lesson({ seeded: true, canaryRepos: ['github:acme/secret'] });
    expect(graphEligible(l, repos)).toBe(true);
    const doc = lessonDocument(l, 'https://site/jira/settings/apps/x/y', new Date('2026-12-03T00:00:00Z'));
    expect(doc.displayName).toContain('(seeded demo)');
    expect(doc['atlassian:document'].labels).toContain('seeded');
  });

  it('builds a valid document object', () => {
    const doc = lessonDocument(lesson(), 'https://site/jira/settings/apps/x/y', new Date('2026-12-03T00:00:00Z'));
    expect(doc).toMatchObject({
      schemaVersion: '2.0',
      id: 'L-1',
      displayName: 'Lorehive lesson: Use @org/http instead of axios',
      url: 'https://site/jira/settings/apps/x/y#L-1',
      createdAt: '2026-11-20T10:00:00Z',
      lastUpdatedAt: '2026-12-03T00:00:00.000Z',
      permissions: [{ accessControls: [{ principals: [{ type: 'ATLASSIAN_WORKSPACE' }] }] }],
    });
    expect(doc.updateSequenceNumber).toBe(Date.parse('2026-12-03T00:00:00Z'));
    expect(doc['atlassian:document'].content.text).toContain('Do not import `axios`.');
  });

  it('batches at 100 objects', () => {
    expect(batches(Array.from({ length: 250 }, (_, i) => i)).map((b) => b.length)).toEqual([100, 100, 50]);
    expect(batches([])).toEqual([]);
  });
});
