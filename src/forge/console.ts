/**
 * Resolver for the Lorehive console (Custom UI). The console is an admin page,
 * so only site admins can call the mutating functions.
 */
import { webTrigger } from '@forge/api';
import Resolver from '@forge/resolver';
import { evaluateTopic, REJECT_LABELS } from '../core/promote';
import { measure } from '../core/efficacy';
import { verifyChain } from '../core/ledger';
import { compileBlock, TARGETS } from '../core/compile';
import { DEMO_PROJECTS, DEMO_REPOS, DEMO_STEPS, FLEET, seededActivity } from '../demo/seed';
import { resetDemo, runDemoStep, runFullDemo } from '../demo/runner';
import { engine, queues, repoConfigs, store } from './runtime';
import { graphStatus } from './graph';

const resolver = new Resolver();

/** The GitHub webhook URL for this install: reuse an existing one, otherwise create it. */
async function githubWebhookUrl(): Promise<string | undefined> {
  try {
    const existing = await webTrigger.queryUrls('github-webhook');
    return existing[0]?.url ?? (await webTrigger.getUrl('github-webhook'));
  } catch (err) {
    console.warn('Could not get the GitHub webhook URL', err);
    return undefined;
  }
}

resolver.define('getState', async () => {
  const webhookUrl = await githubWebhookUrl();
  const [lessons, evidence, ledger, demo, repos, graph] = await Promise.all([
    store.listLessons(),
    store.listEvidence(100),
    store.listLedger(100),
    store.getMeta('demo'),
    repoConfigs(),
    graphStatus(),
  ]);

  const enriched = await Promise.all(
    lessons.map(async (l) => {
      const ev = evidence.filter((e) => e.topic === l.topic && !!e.seeded === !!l.seeded);
      const decision = evaluateTopic(l.topic, await store.evidenceByTopic(l.topic, !!l.seeded));
      const vetoProposal = await store.getMeta(`veto-proposal:${l.id}`);
      return {
        ...l,
        quorum: { people: decision.distinctActors.length, places: decision.distinctScopes.length, missing: decision.missing },
        verdicts: decision.verdicts.map((v) => ({ ...v, label: v.counted ? 'Counted' : REJECT_LABELS[v.reason] })),
        efficacy: l.seeded && l.status !== 'candidate' ? measure(l.canaryRepos ?? [], seededActivity(l.topic)) : undefined,
        vetoProposal: vetoProposal ? JSON.parse(vetoProposal) : undefined,
        evidenceCount: ev.length,
      };
    }),
  );

  const promoted = lessons.filter((l) => l.status === 'promoted');
  const budgets = Object.values(TARGETS).map((t) => {
    const c = compileBlock(promoted, t, 0);
    return { path: t.path, bytes: c.bytes, budget: t.budget, included: c.included.length, omitted: c.omitted.length };
  });

  return {
    demo: demo === 'on',
    fleet: demo === 'on'
      ? { agents: FLEET.map((f) => ({ id: f.agent.id, label: f.label, vendor: f.agent.vendor, repos: f.repos, projects: f.projects ?? [] })), repos: [...DEMO_REPOS], projects: [...DEMO_PROJECTS] }
      : { agents: [], repos: repos.map((r) => r.repo), projects: [...new Set(repos.map((r) => r.project).filter(Boolean))] },
    lessons: enriched,
    evidence,
    ledger,
    ledgerOk: verifyChain(ledger).ok,
    budgets,
    connected: repos.map(({ repo, project, autoPr, formats }) => ({ repo, project, autoPr: !!autoPr, formats })),
    webhookUrl,
    graph,
    steps: DEMO_STEPS.map(({ id, title, narration }) => ({ id, title, narration })),
  };
});

resolver.define('runDemoStep', async ({ payload }) => {
  await store.setMeta('demo', 'on');
  const { step, results } = await runDemoStep(engine({ demo: true }), String(payload.stepId));
  return {
    step: step.id,
    results: results.map((r) => ({
      kind: r.evidence?.kind,
      promoted: r.decision?.promote ?? false,
      missing: r.decision?.missing ?? [],
      people: r.decision?.distinctActors.length ?? 0,
      lesson: r.lesson && { id: r.lesson.id, title: r.lesson.title, status: r.lesson.status },
    })),
  };
});

resolver.define('runFullDemo', async () => {
  try {
    await runFullDemo(store, engine({ demo: true }));
    return { ok: true };
  } catch (err) {
    return { ok: false, message: String((err as Error).message) };
  }
});

resolver.define('resetDemo', async () => {
  try {
    await resetDemo(store);
    return { ok: true };
  } catch (err) {
    return { ok: false, message: String((err as Error).message) };
  }
});

resolver.define('measureNow', async () => {
  const results = await engine({ demo: true }).measureAll(async (l) => seededActivity(l.topic));
  return results.map((r) => ({ id: r.lesson.id, verdict: r.result.verdict }));
});

resolver.define('veto', async ({ payload, context }) => {
  await engine().veto(String(payload.lessonId), context.accountId ?? 'admin', String(payload.reason ?? 'Vetoed by admin'));
  return { ok: true };
});

resolver.define('previewFile', async ({ payload }) => {
  const target = TARGETS[payload.format as keyof typeof TARGETS] ?? TARGETS['agents-md'];
  const lessons = (await store.listLessons()).filter((l) => l.status === 'promoted');
  return compileBlock(lessons, target, 1);
});

resolver.define('syncRepos', async () => {
  const enabled = (await repoConfigs()).filter((r) => r.autoPr);
  const { connected } = await graphStatus();
  if (!enabled.length && !connected) {
    return { ok: false, message: 'Turn on "Open lesson PRs" for a repo, or connect Lorehive to Teamwork Graph, first.' };
  }
  await queues.propagate.push({ body: { reason: 'manual', lessonId: '' } });
  const parts = [enabled.length ? `${enabled.length} repo(s)` : '', connected ? 'Teamwork Graph' : ''].filter(Boolean);
  return { ok: true, message: `Syncing ${parts.join(' and ')}. This takes about a minute.` };
});

resolver.define('updateRepo', async ({ payload }) => {
  const project = String(payload.project ?? '').trim().toUpperCase();
  if (project && !/^[A-Z][A-Z0-9_]*$/.test(project)) return { ok: false, message: `"${project}" is not a Jira project key.` };
  const repos = await repoConfigs();
  const repo = repos.find((r) => r.repo === payload.repo);
  if (!repo) return { ok: false, message: 'Unknown repo.' };
  repo.autoPr = !!payload.autoPr;
  repo.project = project || undefined;
  await store.setMeta('config:repos', JSON.stringify(repos));
  return { ok: true };
});

export const handler = resolver.getDefinitions();
