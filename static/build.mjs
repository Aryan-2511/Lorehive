// Bundles each Custom UI page into static/<page>/build (referenced by manifest.yml).
// Pages share the console's stylesheet so they look like one product.
import { build } from 'esbuild';
import { copyFileSync, mkdirSync } from 'node:fs';

const root = new URL('.', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1');
const PAGES = [
  { dir: 'console', entry: 'console.ts' },
  { dir: 'issue-panel', entry: 'panel.ts' },
  { dir: 'confluence', entry: 'library.ts' },
  { dir: 'automation-config', entry: 'config.ts' },
];

for (const page of PAGES) {
  const out = `${root}${page.dir}/build`;
  mkdirSync(out, { recursive: true });
  await build({
    entryPoints: [`${root}${page.dir}/src/${page.entry}`],
    bundle: true,
    minify: true,
    outfile: `${out}/${page.entry.replace(/\.ts$/, '.js')}`,
    target: 'es2020',
  });
  copyFileSync(`${root}${page.dir}/src/index.html`, `${out}/index.html`);
  copyFileSync(`${root}console/src/console.css`, `${out}/console.css`);
  console.log(`${page.dir} built`);
}
