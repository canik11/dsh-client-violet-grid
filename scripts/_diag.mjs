import { readFileSync } from 'node:fs';

const client = readFileSync(new URL('../client.js', import.meta.url), 'utf8');
const quote = client.includes("'") ? "'" : '"';
const glyphSetBlock = client.match(/const GLYPH_SETS = \[([\s\S]*?)\n    \];/);
const fontBlock = client.match(/const FONT_STYLES = \[([\s\S]*?)\n    \];/);
if (!glyphSetBlock) throw new Error('GLYPH_SETS block not found');
if (!fontBlock) throw new Error('FONT_STYLES block not found');
const glyphIds = [...glyphSetBlock[1].matchAll(/id: '([a-zA-Z]+)'/g)].map((m) => m[1]);
const fontIds = [...fontBlock[1].matchAll(/id: '([a-zA-Z]+)'/g)].map((m) => m[1]);
const label = (prefix, id) => 'panel.' + prefix + id[0].toUpperCase() + id.slice(1);
const dupes = glyphIds.filter((id, index) => glyphIds.indexOf(id) !== index);
const missing = [
  ...glyphIds.map((id) => label('glyph', id)),
  ...fontIds.map((id) => label('font', id)),
].filter((k) => !client.includes(quote + k + quote));

console.log('glyph sets', glyphIds.length, glyphIds.join(','));
console.log('fonts', fontIds.length, fontIds.join(','));
console.log('duplicate glyph ids', dupes.length ? dupes.join(',') : 'none');
console.log('missing labels', missing.length ? missing.join(',') : 'none');
console.log('outline plumbing', ['fontOutlineById', 'context.strokeText', 'this.outline ='].every((s) => client.includes(s)));
