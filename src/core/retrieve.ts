/**
 * Retrieval for `lessons_for(scope, task)`.
 *
 * Forge has no vector search, so: hard scope + permission filter, then a
 * BM25-style keyword score, then (optionally) an LLM rerank of the top N
 * through the `Reranker` interface.
 */
import { Lesson, Scope } from './types';

export interface Requester {
  /** repos/projects the requesting agent's user can currently access */
  accessibleRepos?: ReadonlySet<string>;
  accessibleProjects?: ReadonlySet<string>;
}

/**
 * Build a requester from the Jira projects the user can browse.
 * `browsable` is undefined when that could not be checked, and access then
 * fails closed: only seeded demo data stays visible, never a real repo or project.
 */
export function buildRequester(
  browsable: ReadonlySet<string> | undefined,
  repos: Array<{ repo: string; project?: string }>,
  demo?: { repos: readonly string[]; projects: readonly string[] },
): Requester & { permissionsVerified: boolean } {
  const accessibleRepos = new Set(
    browsable ? repos.filter((r) => !r.project || browsable.has(r.project)).map((r) => r.repo) : [],
  );
  const accessibleProjects = new Set(browsable ?? []);
  demo?.repos.forEach((r) => accessibleRepos.add(r));
  demo?.projects.forEach((p) => accessibleProjects.add(p));
  return { accessibleRepos, accessibleProjects, permissionsVerified: browsable !== undefined };
}

export interface Reranker {
  rerank(task: string, lessons: Lesson[]): Promise<Lesson[]>;
}

export function appliesTo(l: Lesson, scope: Scope): boolean {
  const a = l.appliesTo;
  if (a.repos.length && !(scope.repo && a.repos.includes(scope.repo))) return false;
  if (a.projects.length && !(scope.project && a.projects.includes(scope.project))) return false;
  if (a.teams.length && !(scope.team && a.teams.includes(scope.team))) return false;
  if (a.languages.length && scope.languages?.length && !a.languages.some((x) => scope.languages!.includes(x))) return false;
  return true;
}

/**
 * Permission filter: a lesson is visible only if the requester can access
 * every place its evidence came from (citations would otherwise leak).
 */
export function visibleTo(l: Lesson, r: Requester): boolean {
  const sources = l.canaryRepos ?? [];
  if (r.accessibleRepos && sources.some((s) => !r.accessibleRepos!.has(s))) return false;
  if (r.accessibleProjects && l.appliesTo.projects.some((p) => !r.accessibleProjects!.has(p))) return false;
  return true;
}

// Function words, plus verbs that appear in almost every task or rule ("add",
// "write", "always") and so carry no signal about which lesson applies.
/** Evidence names a repo or project, so it follows the same rule as the lesson it supports. */
export function evidenceVisibleTo(e: { scope: Scope }, r: Requester): boolean {
  if (e.scope.repo) return !r.accessibleRepos || r.accessibleRepos.has(e.scope.repo);
  if (e.scope.project) return !r.accessibleProjects || r.accessibleProjects.has(e.scope.project);
  return true;
}

const STOP = new Set(
  (
    'a an the to of in on for and or with is are be this that it as at by from use using ' +
    'add adding write make create new update change get when every must never always not do dont ' +
    'instead before after same into its their our your than then also only just like need needs'
  ).split(' '),
);

/**
 * Small, generic engineering synonyms, applied to the task only. They widen
 * the keyword stage; the LLM reranker handles meaning beyond this.
 */
const SYNONYMS: Record<string, string[]> = {
  api: ['http'],
  rest: ['http'],
  fetch: ['http'],
  request: ['http'],
  endpoint: ['http', 'api'],
  enqueue: ['queue'],
  job: ['queue'],
  price: ['money', 'cent'],
  amount: ['money', 'cent'],
  charge: ['payment'],
  card: ['payment'],
  db: ['database'],
  postgres: ['sql', 'database'],
  mysql: ['sql', 'database'],
  log: ['logger'],
  secret: ['key', 'token'],
  translate: ['i18n'],
};

/** Light stemming so plurals and simple verb forms match ("dates" ~ "date", "calls" ~ "call"). */
export function stem(t: string): string {
  if (t.length <= 4 || /[@/._-]/.test(t)) return t;
  if (t.endsWith('ies')) return t.slice(0, -3) + 'y';
  if (t.endsWith('ing') && t.length > 6) return t.slice(0, -3);
  if (t.endsWith('ed') && t.length > 5) return t.slice(0, -2);
  if (t.endsWith('es') && /(ss|x|ch|sh)es$/.test(t)) return t.slice(0, -2);
  if (t.endsWith('s') && !t.endsWith('ss')) return t.slice(0, -1);
  return t;
}

export function tokens(s: string): string[] {
  return s
    .toLowerCase()
    .replace(/['`]/g, '')
    .split(/[^a-z0-9@/._-]+/)
    .flatMap((t) => [t, ...t.split(/[/._-]/)])
    .filter((t) => t.length > 1 && !STOP.has(t))
    .map(stem);
}

function queryTokens(task: string): string[] {
  const base = tokens(task);
  return [...base, ...base.flatMap((t) => SYNONYMS[t] ?? [])];
}

export function keywordScore(task: string, lessons: Lesson[]): Map<string, number> {
  const docs = lessons.map((l) => ({ id: l.id, toks: tokens(`${l.title} ${l.rule} ${l.topic}`) }));
  const N = docs.length || 1;
  const df = new Map<string, number>();
  for (const d of docs) for (const t of new Set(d.toks)) df.set(t, (df.get(t) ?? 0) + 1);
  const avg = docs.reduce((s, d) => s + d.toks.length, 0) / N || 1;
  const q = new Set(queryTokens(task));
  const k1 = 1.2;
  const b = 0.75;
  const scores = new Map<string, number>();
  for (const d of docs) {
    let s = 0;
    for (const t of q) {
      const tf = d.toks.filter((x) => x === t).length;
      if (!tf) continue;
      const idf = Math.log(1 + (N - (df.get(t) ?? 0) + 0.5) / ((df.get(t) ?? 0) + 0.5));
      s += idf * ((tf * (k1 + 1)) / (tf + k1 * (1 - b + (b * d.toks.length) / avg)));
    }
    scores.set(d.id, s);
  }
  return scores;
}

export interface LessonsForResult {
  lessons: Array<Pick<Lesson, 'id' | 'title' | 'rule' | 'citations' | 'seeded'>>;
  considered: number;
  filteredByPermission: number;
}

export async function lessonsFor(
  all: Lesson[],
  scope: Scope,
  task: string,
  requester: Requester,
  opts: { limit?: number; reranker?: Reranker } = {},
): Promise<LessonsForResult> {
  const limit = opts.limit ?? 5;
  const inScope = all.filter((l) => l.status === 'promoted' && appliesTo(l, scope));
  const visible = inScope.filter((l) => visibleTo(l, requester));
  const scores = keywordScore(task, visible);
  // Only lessons that share a term with the task: returning unrelated lessons
  // just adds noise to an agent's context.
  let ranked = visible
    .filter((l) => (scores.get(l.id) ?? 0) > 0)
    .sort((a, b) => (scores.get(b.id) ?? 0) - (scores.get(a.id) ?? 0) || b.evidenceIds.length - a.evidenceIds.length);
  if (opts.reranker && ranked.length > 1) ranked = await opts.reranker.rerank(task, ranked.slice(0, limit * 3));
  return {
    lessons: ranked.slice(0, limit).map(({ id, title, rule, citations, seeded }) => ({ id, title, rule, citations, seeded })),
    considered: inScope.length,
    filteredByPermission: inScope.length - visible.length,
  };
}
