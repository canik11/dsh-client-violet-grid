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
const dupChars = glyphSetBlock[1].split(/\r?\n/).filter((line) => /id: '[a-zA-Z]+', glyphs:/.test(line)).map((line) => {
  const name = line.match(/id: '([a-zA-Z]+)'/)[1];
  const text = [...line.match(/glyphs: '([^']*)'/)[1]];
  const seen = new Set();
  const dup = [...new Set(text.filter((c) => seen.has(c) || !seen.add(c)))];
  return dup.length ? name + '=' + JSON.stringify(dup.join('')) + '(' + text.length + ')' : null;
}).filter(Boolean);
console.log('duplicate characters', dupChars.length ? dupChars.join(' ') : 'none');
console.log('missing labels', missing.length ? missing.join(',') : 'none');
console.log('outline plumbing', ['fontOutlineById', 'context.strokeText', 'this.outline ='].every((s) => client.includes(s)));
