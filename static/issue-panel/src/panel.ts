import { invoke } from '@forge/bridge';

/* eslint-disable @typescript-eslint/no-explicit-any */
// Lesson text comes from corrections people made: always escape.
const esc = (v: unknown) =>
  String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
const link = (url: string, text: string) =>
  /^https:\/\//.test(url) ? `<a href="${esc(url)}" target="_blank" rel="noopener">${esc(text)}</a>` : esc(text);

async function main() {
  const root = document.getElementById('root')!;
  try {
    const r: any = await invoke('getLessons');
    const lessons = (r.lessons ?? [])
      .map(
        (l: any) => `<div class="lesson">
          <div class="row"><h3>${esc(l.title)}</h3>${l.seeded ? '<span class="badge seeded">seeded</span>' : ''}<span class="muted">${esc(l.id)}</span></div>
          <p>${esc(l.rule)}</p>
          ${l.citations?.length ? `<p class="muted">Evidence: ${l.citations.map((c: string, i: number) => link(c, `#${i + 1}`)).join(' · ')}</p>` : ''}
        </div>`,
      )
      .join('');
    const notes = [
      r.note,
      r.permissionsVerified === false ? "Lorehive couldn't check your access, so only seeded demo lessons are shown." : '',
      r.hidden ? `${r.hidden} lesson(s) are hidden because you can't see where they were learned.` : '',
    ].filter(Boolean);
    root.className = '';
    root.innerHTML =
      `<p class="muted">What agents working on this item are told, learned from people correcting agents.</p>` +
      lessons +
      notes.map((n) => `<p class="muted">${esc(n)}</p>`).join('');
  } catch (err) {
    console.error(err);
    root.textContent = 'Lorehive could not load lessons for this work item.';
  }
}

main();
