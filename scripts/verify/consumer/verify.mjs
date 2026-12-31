// Copied into a temporary app so these imports can only use the public package.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import { buildBrand } from 'style-dictionary-dlite-tokens';
import catalog from 'style-dictionary-dlite-tokens/web/manifest.json' with { type: 'json' };

const cli = (...args) => execFileSync('./node_modules/.bin/dlite-tokens', args, { encoding: 'utf8', stdio: 'pipe' });
assert.equal(cli('--version').trim(), process.argv[2]);

const parents = new Set(catalog.brands.map(b => b.path.split('/')[0]));
const children = Object.fromEntries([...parents].map(name => [`child-${name}`, { $extends: `{${name}}` }]));
fs.writeFileSync('children.tokens.json', JSON.stringify(children));
cli('build', '--brand', 'children.tokens.json', '--out', 'children');
cli('build', '--brand', 'opsanta.tokens.json', '--out', 'opsanta');

if (process.argv.includes('--current')) {
  for (const { path } of catalog.brands) {
    const base = `style-dictionary-dlite-tokens/rn/${path}`;
    const { tokens } = await import(base);
    for (const mode of ['light', 'dark']) {
      const single = await import(`${base}/${mode}`);
      assert.deepEqual(tokens[mode], single[mode]);
      const file = mode === 'light' ? 'variables.css' : 'variables.dark.css';
      const css = fs.readFileSync(`node_modules/style-dictionary-dlite-tokens/dist/web/${path}/${file}`, 'utf8');
      assert(css.includes(`--tk-dlite-semantic-color-text-primary: ${tokens[mode].tkDliteSemanticColorTextPrimary};`));
    }
  }
  cli('scaffold', 'component', 'order-card', '--out', 'components');
  assert.deepEqual(fs.readdirSync('components/order-card').sort(), ['order-card.css', 'order-card.html']);
  cli('scaffold', 'brand', 'acme', '--out', 'brands');
  const brandFile = 'brands/acme.tokens.json';
  assert.equal(JSON.parse(fs.readFileSync(brandFile)).acme.$extends, '{global}');
  const build = { brand: brandFile, out: 'generated' };
  fs.writeFileSync('dlite.config.json', JSON.stringify({ build }));
  cli('build');
  cli('check');
  const css = 'generated/web/acme/default/variables.css';
  cli('lint', '--css', css);
  cli('lint', '--css', 'generated/web/acme/default/variables.dark.css');
  await buildBrand({ brandFile, outDir: 'api', quiet: true });
  const original = fs.readFileSync(css);
  fs.appendFileSync(css, '/* drift */');
  assert.throws(() => cli('check'), { status: 1, stderr: /Changed .*variables\.css/ });
  fs.writeFileSync(css, original);
  cli('check');
}
