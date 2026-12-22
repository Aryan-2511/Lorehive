// Demo helper: opens a pull request as your GitHub App's bot account, standing
// in for an AI coding agent, so Lorehive has an agent PR to learn from.
//
// Usage:
//   node scripts/agent-pr.cjs <appId> <path-to-private-key.pem> <owner/repo> [branch] [title] [file]
//
// The PR adds sandbox/invoice-dates.ts, which imports `moment`. Push a fix to the
// branch as a person (swap it for `date-fns`) and Lorehive records the fix as
// evidence. The seeded demo never mentions either library, so this is all real. The private key only signs a short-lived token in memory; it is
// never printed or written anywhere.
const { createSign } = require('node:crypto');
const { readFileSync } = require('node:fs');

const [appId, keyPath, repo, branch = 'agent/invoice-dates', title = 'Add invoice date formatting', file = 'sandbox/invoice-dates.ts'] = process.argv.slice(2);
if (!appId || !keyPath || !repo) {
  console.error('usage: node scripts/agent-pr.cjs <appId> <keyPath> <owner/repo> [branch] [title] [file]');
  process.exit(1);
}
const API = 'https://api.github.com';

const b64url = (s) => Buffer.from(s).toString('base64').replace(/=+$/, '').replace(/\+/g, '-').replace(/\//g, '_');
function jwt() {
  const now = Math.floor(Date.now() / 1000);
  const head = b64url(JSON.stringify({ alg: 'RS256', typ: 'JWT' }));
  const body = b64url(JSON.stringify({ iat: now - 60, exp: now + 540, iss: appId }));
  const signer = createSign('RSA-SHA256');
  signer.update(`${head}.${body}`);
  return `${head}.${body}.${b64url(signer.sign(readFileSync(keyPath, 'utf8')))}`;
}

async function call(method, path, auth, data) {
  const res = await fetch(API + path, {
    method,
    headers: { Authorization: `Bearer ${auth}`, Accept: 'application/vnd.github+json', 'User-Agent': 'lorehive-demo' },
    body: data ? JSON.stringify(data) : undefined,
  });
  const text = await res.text();
  if (!res.ok) throw new Error(`${method} ${path} -> ${res.status}: ${text.slice(0, 200)}`);
  return text ? JSON.parse(text) : undefined;
}

const AGENT_CODE = `import moment from 'moment';

/** Invoice date for the PDF export, as an agent might write it. */
export function invoiceDate(d: Date): string {
  return moment(d).format('YYYY-MM-DD');
}
`;

(async () => {
  const app = jwt();
  const inst = await call('GET', `/repos/${repo}/installation`, app);
  const { token } = await call('POST', `/app/installations/${inst.id}/access_tokens`, app);
  const me = await call('GET', '/app', app);
  console.log(`Acting as ${me.slug}[bot]`);

  const meta = await call('GET', `/repos/${repo}`, token);
  const base = await call('GET', `/repos/${repo}/git/ref/heads/${meta.default_branch}`, token);
  await call('POST', `/repos/${repo}/git/refs`, token, { ref: `refs/heads/${branch}`, sha: base.object.sha });
  await call('PUT', `/repos/${repo}/contents/${file}`, token, {
    message: title,
    content: Buffer.from(AGENT_CODE).toString('base64'),
    branch,
  });
  const pr = await call('POST', `/repos/${repo}/pulls`, token, {
    title,
    head: branch,
    base: meta.default_branch,
    body: 'Opened by a GitHub App bot standing in for an AI coding agent (Lorehive demo).',
  });
  console.log(`Opened PR #${pr.number}: ${pr.html_url}`);
})().catch((e) => {
  console.error(String(e.message || e));
  process.exit(1);
});
