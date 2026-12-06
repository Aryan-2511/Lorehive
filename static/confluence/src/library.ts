import { invoke } from '@forge/bridge';

/* eslint-disable @typescript-eslint/no-explicit-any */
// Lesson text comes from corrections people made: always escape.
const esc = (v: unknown) =>
  String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
/** Escape, then show `backticked` names as code. */
const code = (v: unknown) => esc(v).replace(/`([^`]+)`/g, '<code>$1</code>');
const link = (url: string, text: string) =>
  /^https:\/\//.test(url) ? `<a href="${esc(url)}" target="_blank" rel="noopener">${esc(text)}</a>` : esc(text);

function lessonHtml(l: any): string {
  return `<div class="lesson">
    <div class="row"><h3>${esc(l.title)}</h3>${l.seeded ? '<span class="badge seeded">seeded</span>' : ''}<span class="muted">${esc(l.id)}</span></div>
    <p>${code(l.rule)}</p>
    <p class="muted">${esc(l.rationale)} Learned from ${l.evidenceCount} correction(s) by people${l.validFrom ? `, in force since ${esc(String(l.validFrom).slice(0, 10))}` : ''}.${l.supersedes ? ` Replaces ${esc(l.supersedes)}.` : ''}</p>
    ${l.citations?.length ? `<p class="muted">Evidence: ${l.citations.map((c: string, i: number) => link(c, `#${i + 1}`)).join(' · ')}</p>` : ''}
  </div>`;
}

async function main() {
  const root = document.getElementById('root')!;
  try {
    const r: any = await invoke('getLibrary');
    const intro =
      r.mode === 'library'
        ? '<h2>What our agents have learned</h2><p class="muted">Rules Lorehive learned from people correcting AI agents (Copilot, Claude, Cursor, Rovo), each backed by corrections from at least two people in two places. Agents receive them in their instruction files and through the Lorehive MCP tools.</p>'
        : `<p class="muted">Lessons agents follow that relate to ${r.pageTitle ? `"${esc(r.pageTitle)}"` : 'this page'}.</p>`;
    const notes = [
      r.notPublished
        ? "Lorehive hasn't published its lessons page yet. In the Lorehive console in Jira, click Sync now on the Delivery tab."
        : r.lessons.length
          ? ''
          : r.mode === 'library'
            ? 'No lessons have been promoted yet.'
            : 'No agent lessons relate to this page.',
      r.total > r.lessons.length ? `${r.total - r.lessons.length} more lesson(s) are in the Lorehive console.` : '',
      'Only lessons that everyone on this site may see are shown in Confluence.',
    ].filter(Boolean);
    const source = r.pageUrl ? `<p class="muted">Source: ${link(r.pageUrl, 'Lorehive: lessons our agents follow')}</p>` : '';
    root.className = '';
    root.innerHTML = intro + r.lessons.map(lessonHtml).join('') + notes.map((n) => `<p class="muted">${esc(n)}</p>`).join('') + source;
  } catch (err) {
    console.error(err);
    root.textContent = 'Lorehive could not load lessons.';
  }
}

main();
