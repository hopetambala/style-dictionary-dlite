import { execFileSync } from 'node:child_process';
import { lstatSync, readdirSync, readFileSync, readlinkSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

// Scan this check and its tests too. Match scoped packages, plugins, CDNs,
// framework directives and the custom properties left in compiled styles.
const framework = 'tail' + 'wind';
const forbidden = new RegExp(framework + '|--' + 'tw-', 'i');

function checkFile(file: string) {
  const source = lstatSync(file).isSymbolicLink() ? readlinkSync(file) : readFileSync(file, 'utf8');
  if (forbidden.test(file) || forbidden.test(source)) {
    throw new Error(`Forbidden style framework in ${file}. Use dLite tokens and plain CSS or React Native.`);
  }
}

export function checkStyleTree(root: string) {
  for (const file of readdirSync(root, { recursive: true, withFileTypes: true })) {
    if (!file.isDirectory()) checkFile(join(file.parentPath, file.name));
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  // Git covers every workspace, lockfile, dotfile and document without scanning
  // unrelated example projects shipped inside third-party development tools.
  const files = execFileSync('git', ['ls-files', '-co', '--exclude-standard', '-z'], { encoding: 'utf8' });
  for (const file of files.split('\0').filter(Boolean)) checkFile(file);
  checkFile('node_modules/.package-lock.json');
  for (const root of process.argv.slice(2)) checkStyleTree(root);
  console.log('Style policy passed for repository, resolved dependencies and build outputs.');
}
