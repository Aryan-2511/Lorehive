import { describe, expect, it } from 'vitest';
import { consult, lessonComment } from '../src/core/consult';
import { Lesson } from '../src/core/types';

const lesson = (id: string, title: string, rule: string, over: Partial<Lesson> = {}): Lesson => ({
  id, topic: `t:${id}`, title, rule, rationale: '', status: 'promoted',
  appliesTo: { repos: [], projects: [], languages: [], teams: [] },
  evidenceIds: ['a', 'b'], citations: [], recordedAt: '2026-11-01', ...over,
});

const LESSONS = [
  lesson('L-http', 'Use @org/http instead of axios', 'Do not import `axios`. Use `@org/http` for HTTP calls.', { canaryRepos: ['github:acme/open'] }),
  lesson('L-secret', 'HTTP clients set the payroll header', 'Payroll HTTP calls must send X-Payroll.', { canaryRepos: ['github:acme/payroll'] }),
  lesson('L-hr', 'HR tickets need a manager', 'HR HTTP requests need manager approval.', { appliesTo: { repos: [], projects: ['HR'], languages: [], teams: [] } }),
];
const REPOS = [{ repo: 'github:acme/open' }, { repo: 'github:acme/payroll', project: 'PAYROLL' }];

describe('Consult Lorehive (Jira Automation)', () => {
  it("returns lessons for the work item, never ones learned in another project's private sources", async () => {
    const r = await consult(LESSONS, { projectKey: 'PAY', text: 'add an HTTP client for FX rates' }, REPOS);
    expect(r.lessons.map((l) => l.id)).toEqual(['L-http']);
  });

  it('includes lessons from repos the same project owns', async () => {
    const r = await consult(LESSONS, { projectKey: 'PAYROLL', text: 'add an HTTP client for payroll' }, REPOS);
    expect(r.lessons.map((l) => l.id).sort()).toEqual(['L-http', 'L-secret']);
  });

  it('gives the same fingerprint for the same lessons, so repeat runs skip the comment', async () => {
    const a = await consult(LESSONS, { projectKey: 'PAY', text: 'HTTP client' }, REPOS);
    const b = await consult(LESSONS, { projectKey: 'PAY', text: 'call an HTTP API' }, REPOS);
    expect(a.fingerprint).toBe(b.fingerprint);
  });

  it('writes a readable ADF comment', async () => {
    const r = await consult(LESSONS, { projectKey: 'PAY', text: 'HTTP client' }, REPOS);
    const doc = lessonComment(r) as any;
    expect(doc.type).toBe('doc');
    const item = JSON.stringify(doc.content[2]);
    expect(item).toContain('Use @org/http instead of axios');
    expect(item).not.toContain('`');
  });
});
