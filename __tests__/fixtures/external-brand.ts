import fs from 'node:fs';

// Give the bundled definition the former app key so old and new compilers both
// exercise a standalone outside brand without maintaining a second token file.
export function writeExternalBrand(file: string) {
  const source = JSON.parse(fs.readFileSync('tokens/brands/operation-santa.tokens.json', 'utf8'));
  fs.writeFileSync(file, JSON.stringify({ opsanta: source['operation-santa'] }));
}
