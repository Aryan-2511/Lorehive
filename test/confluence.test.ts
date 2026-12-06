import { describe, expect, it } from 'vitest';
import { fromPublished, lessonsProperty, pageBody, toPublished } from '../src/adapters/confluence';
import { lessonsFor } from '../src/core/retrieve';
import { Lesson } from '../src/core/types';

const lesson = (id: string, over: Partial<Lesson> = {}): Lesson => ({
  id, topic: 'avoid:axios', title: 'Use @org/http instead of axios', rule: 'Do not import `axios`. Use `@org/http` for HTTP calls.',
  rationale: 'Corrected twice.', status: 'promoted', appliesTo: { repos: [], projects: [], languages: [], teams: [] },
  evidenceIds: ['a', 'b'], citations: ['https://github.com/acme/a/pull/1'], recordedAt: '2026-11-20', validFrom: '2026-11-20', ...over,
});

describe('published Confluence page', () => {
  it('escapes lesson text in the page body', () => {
    const body = pageBody([lesson('L-1', { title: '<script>alert(1)</script>', rule: 'a & b "c"' })], 'https://site/console', new Date('2026-12-07T10:00:00Z'));
    expect(body).not.toContain('<script>');
    expect(body).toContain('&lt;script&gt;');
    expect(body).toContain('a &amp; b &quot;c&quot;');
  });

  it('labels seeded lessons and links only https evidence', () => {
    const body = pageBody(
      [lesson('L-1', { seeded: true, citations: ['https://github.com/acme/a/pull/1', 'javascript:alert(1)'] })],
      'https://site/console',
      new Date('2026-12-07T10:00:00Z'),
    );
    expect(body).toContain('(seeded demo)');
    expect(body).toContain('href="https://github.com/acme/a/pull/1"');
    expect(body).not.toContain('javascript:');
  });

  it('keeps the content property under the size limit', () => {
    const many = Array.from({ length: 400 }, (_, i) => lesson(`L-${i}`, { rationale: 'x'.repeat(200) }));
    const value = lessonsProperty(many);
    expect(Buffer.byteLength(JSON.stringify(value))).toBeLessThan(32_000);
    expect(value.total).toBe(400);
    expect(value.lessons.length).toBeLessThan(400);
  });

  it('round-trips so the byline can rank published lessons', async () => {
    const back = [lesson('L-1'), lesson('L-2', { title: 'Tenant checks', rule: 'Check tenant on every query.', topic: 'review:tenant' })]
      .map(toPublished)
      .map(fromPublished);
    const r = await lessonsFor(back, {}, 'HTTP client for FX rates', {});
    expect(r.lessons.map((l) => l.id)).toEqual(['L-1']);
  });
});
