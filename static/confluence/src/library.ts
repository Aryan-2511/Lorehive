import { invoke } from '@forge/bridge';

/* eslint-disable @typescript-eslint/no-explicit-any */
// Lesson text comes from corrections people made: always escape.
const esc = (v: unknown) =>
  String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
const link = (url: string, text: string) =>
  /^https:\/\//.test(url) ? `<a href="${esc(url)}" target="_blank" rel="noopener">${esc(text)}</a>` : esc(text);

function lessonHtml(l: any): string {
  return `<div class="lesson">
    <div class="row"><h3>${esc(l.title)}</h3>${l.seeded ? '<span class="badge seeded">seeded</span>' : ''}<span class="muted">${esc(l.id)}</span></div>
    <p>${esc(l.rule)}</p>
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
      r.lessons.length ? '' : r.mode === 'library' ? 'No lessons have been promoted yet.' : 'No agent lessons relate to this page.',
      r.permissionsVerified === false ? "Lorehive couldn't check your access, so only seeded demo lessons are shown." : '',
      r.hidden ? `${r.hidden} lesson(s) are hidden because you can't see where they were learned.` : '',
    ].filter(Boolean);
    root.className = '';
    root.innerHTML = intro + r.lessons.map(lessonHtml).join('') + notes.map((n) => `<p class="muted">${esc(n)}</p>`).join('');
  } catch (err) {
    console.error(err);
    root.textContent = 'Lorehive could not load lessons.';
  }
}

main();
