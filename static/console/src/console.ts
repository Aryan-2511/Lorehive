import { invoke, realtime } from '@forge/bridge';

/* eslint-disable @typescript-eslint/no-explicit-any */
type State = any;

const $ = <T extends Element = HTMLElement>(sel: string) => document.querySelector(sel) as T;
// Evidence text comes from tickets and commits: always escape.
const esc = (v: unknown) =>
  String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
const link = (url: string, text = 'link') => (/^https:\/\//.test(url) ? `<a href="${esc(url)}" target="_blank" rel="noopener">${esc(text)}</a>` : esc(text));
const seededTag = (s: boolean) => (s ? ' <span class="badge seeded">seeded</span>' : '');
const pct = (x: number) => `${(x * 100).toFixed(1)}%`;

let state: State;

async function refresh() {
  state = await invoke('getState');
  render();
}

function render() {
  const s = state;
  $('#demo-badge').classList.toggle('hidden', !s.demo);
  const lb = $('#ledger-badge');
  lb.textContent = s.ledgerOk ? `Ledger verified (${s.ledger.length} entries)` : 'Ledger chain broken';
  lb.className = `badge ${s.ledgerOk ? 'ok' : 'bad'}`;
  $('#first-run').classList.toggle('hidden', s.lessons.length > 0 || s.evidence.length > 0);
  renderFleet(s);
  renderLessons(s);
  renderFeed(s);
  renderDelivery(s);
  renderDemo(s);
}

function renderFleet(s: State) {
  const count = (st: string) => s.lessons.filter((l: any) => l.status === st).length;
  const rejected = s.evidence.filter((e: any) => e.kind === 'text_claim').length;
  $('[data-panel=fleet]').innerHTML = `
    <div class="grid">
      <div class="card"><div class="stat">${s.fleet.agents.length}</div><div class="muted">agents</div></div>
      <div class="card"><div class="stat">${s.fleet.repos.length}</div><div class="muted">repos</div></div>
      <div class="card"><div class="stat">${s.fleet.projects.length}</div><div class="muted">Jira projects</div></div>
      <div class="card"><div class="stat">${count('promoted')}</div><div class="muted">promoted lessons · ${count('candidate')} candidates</div></div>
      <div class="card"><div class="stat">${rejected}</div><div class="muted">text claims recorded, never counted</div></div>
    </div>
    <div class="card"><h2>Fleet</h2><ul class="plain">
      ${s.fleet.agents.map((a: any) => `<li><b>${esc(a.label)}</b> <span class="muted">${esc(a.id)}</span><br><span class="muted">${esc([...a.repos, ...a.projects].join(' · ') || '—')}</span></li>`).join('') || '<li class="muted">No agents yet. Start the demo, or connect GitHub and Bitbucket.</li>'}
    </ul></div>`;
}

function renderLessons(s: State) {
  const order = ['promoted', 'candidate', 'superseded', 'retired', 'vetoed'];
  const lessons = [...s.lessons].sort((a: any, b: any) => order.indexOf(a.status) - order.indexOf(b.status));
  $('[data-panel=lessons]').innerHTML =
    lessons
      .map(
        (l: any) => `
    <div class="card">
      <div class="row"><span class="status ${esc(l.status)}">${esc(l.status)}</span><h3>${esc(l.title)}</h3>${seededTag(l.seeded)}<span class="muted">${esc(l.id)}</span></div>
      <p>${esc(l.rule)}</p>
      <p class="muted">Quorum: ${l.quorum.people} people, ${l.quorum.places} places${l.quorum.missing.length ? ` · ${esc(l.quorum.missing.join('; '))}` : ''}</p>
      <p class="muted">Valid from ${esc(l.validFrom ?? '—')}${l.validTo ? ` to ${esc(l.validTo)}` : ''}${l.supersededBy ? ` · superseded by ${esc(l.supersededBy)}` : ''}${l.retiredReason ? ` · ${esc(l.retiredReason)}` : ''}</p>
      ${l.efficacy ? efficacy(l.efficacy) : ''}
      <details><summary>Evidence (${l.verdicts.length})</summary><ul class="plain">
        ${l.verdicts.map((v: any) => {
          const e = s.evidence.find((x: any) => x.id === v.evidenceId);
          return `<li><span class="${v.counted ? 'counted' : 'rejected'}">${v.counted ? '✓' : '✗'} ${esc(v.label)}</span> — ${esc(e?.summary ?? v.evidenceId)} ${e ? link(e.url, e.scope.repo ?? e.scope.project ?? 'link') : ''}</li>`;
        }).join('')}
      </ul></details>
      ${l.vetoProposal ? `<p class="rejected">Veto proposed: ${esc(l.vetoProposal.reason)}</p>` : ''}
      ${l.status === 'promoted' ? `<button class="secondary" data-veto="${esc(l.id)}">Veto</button>` : ''}
    </div>`,
      )
      .join('') || '<div class="card muted">No lessons yet.</div>';
}

function efficacy(e: any) {
  const max = Math.max(e.canaryRate, e.holdoutRate, 0.01);
  const h = (x: number) => Math.max(4, Math.round((x / max) * 80));
  return `<div class="card"><div class="row"><b>Efficacy</b><span class="badge seeded">seeded history</span><span class="muted">verdict: ${esc(e.verdict)}, change ${e.lift > 0 ? '+' : ''}${pct(e.lift)}</span></div>
    <div class="bars"><div style="height:${h(e.canaryRate)}px" title="canary"></div><div class="holdout" style="height:${h(e.holdoutRate)}px" title="holdout"></div></div>
    <p class="muted">Recurrence per agent PR: canary ${pct(e.canaryRate)} (${e.canaryPrs} PRs) vs holdout ${pct(e.holdoutRate)} (${e.holdoutPrs} PRs)</p></div>`;
}

function renderFeed(s: State) {
  $('[data-panel=feed]').innerHTML = `<div class="card"><h2>Ledger</h2><ul class="plain">
    ${s.ledger.map((e: any) => `<li><b>${esc(e.type)}</b> <span class="muted">#${e.seq} · ${esc(e.at)}</span> ${esc(e.subject)}${seededTag(!!e.payload?.seeded)}<br><span class="muted">${esc(feedLine(e))}</span></li>`).join('') || '<li class="muted">Nothing yet.</li>'}
  </ul></div>`;
}

function feedLine(e: any) {
  const p = e.payload ?? {};
  switch (e.type) {
    case 'evidence.recorded': return `${p.kind} by ${p.actor} in ${p.scope ?? '?'} (topic ${p.topic ?? '—'})`;
    case 'lesson.promoted': return `${p.title}: ${p.actors?.length} people, ${p.scopes?.length} places`;
    case 'lesson.rejected': return `candidate: ${(p.missing ?? []).join('; ')}`;
    case 'lesson.propagated': return `rev ${p.rev}: ${(p.files ?? []).map((f: any) => `${f.path} ${f.bytes}/${f.budget}B`).join(', ')}`;
    default: return JSON.stringify(p).slice(0, 160);
  }
}

function renderDelivery(s: State) {
  $('[data-panel=delivery]').innerHTML = `<div class="card"><h2>Instruction files and size budget</h2><ul class="plain">
    ${s.budgets.map((b: any) => `<li><div class="row"><b>${esc(b.path)}</b><span class="muted">${b.bytes}/${b.budget} bytes · ${b.included} lessons${b.omitted ? `, ${b.omitted} via lessons_for` : ''}</span></div>
      <div class="meter"><span style="width:${Math.min(100, (b.bytes / b.budget) * 100)}%"></span></div></li>`).join('')}
  </ul><p><button class="secondary" id="preview">Preview AGENTS.md block</button></p><pre id="preview-out" class="hidden"></pre></div>
  <div class="card"><h2>Connected repos</h2>
    ${s.webhookUrl ? `<p class="muted">GitHub webhook URL. Keep it private.</p><pre>${esc(s.webhookUrl)}</pre>` : ''}
    <ul class="plain">
    ${s.connected.map((r: any, i: number) => `<li><div class="row"><b>${esc(r.repo)}</b>
      <label><input type="checkbox" id="auto-${i}" ${r.autoPr ? 'checked' : ''}> Open lesson PRs</label>
      <label>Jira project <input type="text" size="8" id="proj-${i}" value="${esc(r.project ?? '')}"></label>
      <button class="secondary" data-repo-save="${i}">Save</button></div></li>`).join('') || '<li class="muted">No repos yet. A repo appears here when its first webhook arrives. It gets no PRs until you turn them on.</li>'}
    </ul><p class="muted">Lessons from a repo with no Jira project are visible to everyone on this site. Seeded demo lessons are never written into real repos.</p>
    <button class="secondary" id="sync">Sync now</button> <span id="sync-out" class="muted"></span></div>
  <div class="card"><h2>Confluence page</h2>
    ${s.confluence?.problem ? `<p class="rejected">${esc(s.confluence.problem)}</p>` : ''}
    ${s.confluence?.space
      ? `<p>Published ${s.confluence.lessons} lesson(s) in space ${esc(s.confluence.space)}${s.confluence.url ? `: ${link(s.confluence.url, 'Lorehive: lessons our agents follow')}` : ''}.</p>`
      : '<p class="muted">Not published yet. Install Lorehive in Confluence on this site, then click Sync now. Lorehive publishes the page in the first space it can see.</p>'}
    <p class="muted">Like Teamwork Graph, the page only carries lessons that everyone on this site may see.</p></div>
  <div class="card"><h2>Teamwork Graph</h2>
    ${s.graph.connected
      ? `<p>Connected. ${s.graph.ingested} lesson(s) are in Teamwork Graph, so Rovo Search and Chat can answer from them.</p>`
      : '<p class="muted">Not connected. An admin connects it in Atlassian Administration: Apps, your site, Connected apps, Lorehive, Connections.</p>'}
    <p class="muted">Only lessons that everyone on this site may see are sent: none whose source repo belongs to a Jira project. Seeded demo lessons are labelled "seeded demo".</p></div>
  <div class="card"><h2>MCP</h2><p>Outside agents (Claude Code, Cursor) call <code>lessons_for</code> and <code>report_outcome</code> through the Lorehive Rovo MCP server. Rovo Studio agents add the same tools.</p></div>`;
}

function renderDemo(s: State) {
  $('[data-panel=demo]').innerHTML = `<div class="card"><h2>Demo story</h2><p class="muted">Every item below is seeded and labelled as such.</p>
    <div class="row"><button class="primary" id="tour-start">Guided demo</button><button class="secondary" id="full-demo">Run whole story</button><button class="secondary" id="measure">Measure efficacy</button><button class="secondary" id="reset">Reset</button></div></div>
    ${s.steps.map((st: any, i: number) => `<div class="card"><div class="row"><b>${i + 1}. ${esc(st.title)}</b></div><p class="muted">${esc(st.narration)}</p><button class="secondary" data-step="${esc(st.id)}">Play</button> <span id="out-${esc(st.id)}" class="muted"></span></div>`).join('')}`;
}

function notice(message: string) {
  const el = $('#notice');
  el.textContent = message;
  el.classList.toggle('hidden', !message);
}

async function busy<T>(btn: HTMLButtonElement | null, fn: () => Promise<T>) {
  if (btn) btn.disabled = true;
  notice('');
  try {
    const result = await fn();
    if ((result as any)?.ok === false) notice((result as any).message);
    return result;
  } catch (err) {
    console.error(err);
    notice('That action failed. Check the app logs for details.');
    return undefined as T;
  } finally {
    if (btn) btn.disabled = false;
    await refresh();
  }
}

// ---------- guided demo ----------
/** Each step of the story and the tab that shows what it did. */
const TOUR: Array<{ id: string; tab: string }> = [
  { id: 'history', tab: 'lessons' },
  { id: 'revert-a', tab: 'feed' },
  { id: 'fixup-b', tab: 'lessons' },
  { id: 'review', tab: 'lessons' },
  { id: 'poison-text', tab: 'feed' },
  { id: 'poison-sybil', tab: 'lessons' },
  { id: 'migrate-client', tab: 'lessons' },
  { id: 'measure', tab: 'lessons' },
];
let tour: { index: number; played: boolean; result: string } | undefined;

function showTab(tab: string) {
  (document.querySelector(`[data-tab=${tab}]`) as HTMLButtonElement | null)?.click();
}

function summarise(r: any): string {
  const lines = new Set<string>();
  for (const x of r?.results ?? []) {
    if (!x.kind) lines.add('Not evidence: ignored.');
    else if (x.kind === 'text_claim') lines.add('Recorded as text only. Text in tickets can never become evidence.');
    else if (x.promoted && x.lesson) lines.add(`Quorum met: promoted "${x.lesson.title}".`);
    else if (x.lesson) lines.add(`Evidence recorded. "${x.lesson.title}" stays a candidate: ${x.missing.join('; ') || x.lesson.status}.`);
  }
  return [...lines].join(' ');
}

function renderTour() {
  const el = $('#tour');
  if (!tour) return el.classList.add('hidden');
  const step = TOUR[tour.index]!;
  const info =
    step.id === 'measure'
      ? { title: 'Prove it works', narration: 'Compare how often each mistake recurs in canary repos (lesson delivered) and holdout repos. Lessons that make things worse are retired.' }
      : state.steps.find((s: any) => s.id === step.id);
  const last = tour.index === TOUR.length - 1;
  el.classList.remove('hidden');
  el.innerHTML = `<div class="step-count">Guided demo · step ${tour.index + 1} of ${TOUR.length} · seeded data</div>
    <h2>${esc(info?.title)}</h2><p>${esc(info?.narration)}</p>
    ${tour.result ? `<p class="result">${esc(tour.result)}</p>` : ''}
    <div class="row">
      ${!tour.played ? '<button class="primary" id="tour-play">Play this step</button>' : last ? '' : '<button class="primary" id="tour-next">Next step</button>'}
      <button class="secondary" id="tour-exit">${last && tour.played ? 'Finish' : 'Exit tour'}</button>
    </div>
    ${last && tour.played ? '<p class="muted">Next: ask the Lorehive Librarian in Rovo chat "Why did our agents start using @org/http2?", or open a work item about an HTTP client to see the Lorehive lessons panel.</p>' : ''}`;
}

async function playTourStep() {
  if (!tour) return;
  const step = TOUR[tour.index]!;
  const r: any = await busy(document.getElementById('tour-play') as HTMLButtonElement, () =>
    step.id === 'measure' ? invoke('measureNow') : invoke('runDemoStep', { stepId: step.id }),
  );
  if (!r) return;
  tour.played = true;
  tour.result =
    step.id === 'measure'
      ? `Measured ${r.length} lesson(s): ${r.filter((x: any) => x.verdict === 'effective').length} effective, ${r.filter((x: any) => x.verdict === 'harmful').length} harmful and retired.`
      : summarise(r);
  showTab(step.tab);
  renderTour();
}

// ---------- live updates ----------
let refreshTimer: ReturnType<typeof setTimeout> | undefined;
let live = false;
/** Refresh soon, but never re-render under someone typing. */
function scheduleRefresh() {
  clearTimeout(refreshTimer);
  refreshTimer = setTimeout(() => {
    const typing = document.activeElement?.tagName === 'INPUT';
    if (typing) return scheduleRefresh();
    refresh().catch((err) => console.error(err));
  }, 800);
}

async function goLive() {
  try {
    await realtime.subscribeGlobal('lorehive-ledger', () => scheduleRefresh());
    live = true;
    $('#live-badge').classList.remove('hidden');
  } catch (err) {
    console.warn('Realtime unavailable, falling back to polling', err);
  }
  // Safety net if an event is missed, or Realtime isn't available.
  setInterval(() => document.visibilityState === 'visible' && scheduleRefresh(), live ? 60_000 : 15_000);
}

document.addEventListener('click', async (ev) => {
  const t = ev.target as HTMLElement;
  const btn = t.closest('button') as HTMLButtonElement | null;
  if (!btn) return;
  if (btn.dataset.tab) {
    document.querySelectorAll('.tabs button').forEach((b) => b.classList.toggle('active', b === btn));
    document.querySelectorAll('[data-panel]').forEach((p) => p.classList.toggle('hidden', (p as HTMLElement).dataset.panel !== btn.dataset.tab));
    return;
  }
  if (btn.id === 'start-demo' || btn.id === 'tour-start') {
    tour = { index: 0, played: false, result: '' };
    renderTour();
    await playTourStep();
  }
  if (btn.id === 'tour-play') await playTourStep();
  if (btn.id === 'tour-next' && tour) {
    tour = { index: tour.index + 1, played: false, result: '' };
    renderTour();
  }
  if (btn.id === 'tour-exit') {
    tour = undefined;
    renderTour();
  }
  if (btn.id === 'sync') {
    const r: any = await busy(btn, () => invoke('syncRepos'));
    const out = document.getElementById('sync-out');
    if (out && r?.ok) out.textContent = r.message;
  }
  if (btn.id === 'full-demo') await busy(btn, () => invoke('runFullDemo'));
  if (btn.id === 'measure') await busy(btn, () => invoke('measureNow'));
  if (btn.id === 'reset') {
    if (btn.dataset.armed !== '1') {
      btn.dataset.armed = '1';
      btn.textContent = 'Click again to delete all demo data';
      return;
    }
    await busy(btn, () => invoke('resetDemo'));
  }
  if (btn.dataset.step) {
    const id = btn.dataset.step;
    const r: any = await busy(btn, () => invoke('runDemoStep', { stepId: id }));
    const out = document.getElementById(`out-${id}`);
    if (out && r) out.textContent = r.results.map((x: any) => (x.promoted ? 'promoted' : x.kind === 'text_claim' ? 'recorded as text, not evidence' : x.missing.join('; ') || 'recorded')).join(' · ');
  }
  if (btn.dataset.veto) {
    const id = btn.dataset.veto;
    btn.insertAdjacentHTML('afterend', `<div class="row"><input type="text" size="40" placeholder="Why veto this lesson?" data-veto-reason="${esc(id)}"><button class="primary" data-veto-confirm="${esc(id)}">Confirm veto</button></div>`);
    btn.remove();
  }
  if (btn.dataset.vetoConfirm) {
    const id = btn.dataset.vetoConfirm;
    const reason = (document.querySelector(`[data-veto-reason="${CSS.escape(id)}"]`) as HTMLInputElement).value.trim();
    if (!reason) return notice('Enter a reason for the veto.');
    await busy(btn, () => invoke('veto', { lessonId: id, reason }));
  }
  if (btn.dataset.repoSave !== undefined) {
    const i = btn.dataset.repoSave;
    await busy(btn, () =>
      invoke('updateRepo', {
        repo: state.connected[Number(i)].repo,
        autoPr: (document.getElementById(`auto-${i}`) as HTMLInputElement).checked,
        project: (document.getElementById(`proj-${i}`) as HTMLInputElement).value,
      }),
    );
  }
  if (btn.id === 'preview') {
    const c: any = await invoke('previewFile', { format: 'agents-md' });
    const pre = $('#preview-out');
    pre.textContent = c.block;
    pre.classList.remove('hidden');
  }
});

refresh().then(goLive);
