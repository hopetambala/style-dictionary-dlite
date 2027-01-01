// Build a Vercel function from the published npm release. Only the standalone
// build output goes to Vercel. Run from a tagged checkout in a fresh directory.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import pkg from '../package.json' with { type: 'json' };
import lock from '../package-lock.json' with { type: 'json' };

if (!process.argv[2]) throw new Error('Provide the path to a fresh Vercel work directory');
const output = path.resolve(process.argv[2], '.vercel/output');
const fn = path.join(output, 'functions/mcp.func');
if (fs.existsSync(output)) throw new Error('Build output already exists. Use a fresh directory.');
fs.mkdirSync(fn, { recursive: true });
const peers = Object.fromEntries(Object.keys(pkg.peerDependencies).map(name =>
  [name, lock.packages['node_modules/' + name].version]));
fs.writeFileSync(path.join(fn, 'package.json'), JSON.stringify({
  private: true, dependencies: { [pkg.name]: pkg.version, ...peers },
}));
execFileSync('npm', ['install', '--ignore-scripts', '--no-audit', '--no-fund', '--omit=dev',
  '--registry=https://registry.npmjs.org'], { cwd: fn, stdio: 'inherit' });
fs.copyFileSync(new URL('./handler.mjs', import.meta.url), path.join(fn, 'handler.mjs'));
fs.writeFileSync(path.join(fn, '.vc-config.json'), JSON.stringify({
  runtime: 'nodejs24.x', handler: 'handler.mjs', launcherType: 'Nodejs', supportsResponseStreaming: true,
}));
fs.writeFileSync(path.join(output, 'config.json'), JSON.stringify({
  version: 3, routes: [{ src: '/healthz', dest: '/mcp' }, { handle: 'filesystem' }],
}));
