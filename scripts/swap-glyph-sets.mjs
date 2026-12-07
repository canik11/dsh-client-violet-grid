// 把 3 套字符集（星芒/扑克花色/乐谱记号）换成其它语言集合，并同步中英文案。
// 运行方式：node scripts/swap-glyph-sets.mjs（工作目录 dsh-client-violet-grid）
import { readFileSync, writeFileSync } from 'node:fs';

const FILE = new URL('../client.js', import.meta.url);
let source = readFileSync(FILE, 'utf8');

function replaceOnce(from, to, label) {
  const needle = source.includes(from) ? from : from.split('\n').join('\r\n');
  const count = source.split(needle).length - 1;
  if (count !== 1) throw new Error(`${label}: expected 1 match, got ${count}`);
  source = source.replace(needle, () => to.split('\n').join('\r\n'));
}

// 1. 字符集：stars / cards / music -> hangul / hebrew / thai
const OLD_SETS = [
  { id: 'stars', glyphs: '✶✷✸✹✺✻✼❂❉❋✵✱✦✧⋆✩✪✫✬✭' },
  { id: 'cards', glyphs: '♠♣♥♦♤♧♡♢' },
  { id: 'music', glyphs: '𝄞𝄢𝄡𝄪𝄫♭♮♯' },
];
const NEW_SETS = [
  { id: 'hangul', glyphs: '가나다라마바사아자차카타파하고노도로모보소오조초코토포호구누두루무부수우주추쿠투푸후' },
  { id: 'hebrew', glyphs: 'אבגדהוזחטיכלמנסעפצקרשת' },
  { id: 'thai', glyphs: 'กขฃคฅฆงจฉชซฌญฎฏฐฑฒณดตถทธนบปผฝพฟภมยรลวศษสหฬอฮ' },
];

for (let index = 0; index < OLD_SETS.length; index += 1) {
  const { id, glyphs } = OLD_SETS[index];
  const next = NEW_SETS[index];
  replaceOnce(
    `{ id: '${id}', glyphs: '${glyphs}' },`,
    `{ id: '${next.id}', glyphs: '${next.glyphs}' },`,
    `glyph set ${id}`,
  );
}

// 2. 文案：键名和文字一起换
const LABELS = [
  ['panel.glyphStars', '星芒', 'panel.glyphHangul', '韩文字母'],
  ['panel.glyphCards', '扑克花色', 'panel.glyphHebrew', '希伯来字母'],
  ['panel.glyphMusic', '乐谱记号', 'panel.glyphThai', '泰文字母'],
];
for (const [oldKey, oldText, newKey, newText] of LABELS) {
  replaceOnce(`'${oldKey}': '${oldText}',`, `'${newKey}': '${newText}',`, `zh ${oldKey}`);
}
const LABELS_EN = [
  ['panel.glyphStars', 'Stars', 'panel.glyphHangul', 'Hangul'],
  ['panel.glyphCards', 'Card suits', 'panel.glyphHebrew', 'Hebrew'],
  ['panel.glyphMusic', 'Music symbols', 'panel.glyphThai', 'Thai'],
];
for (const [oldKey, oldText, newKey, newText] of LABELS_EN) {
  replaceOnce(`'${oldKey}': '${oldText}',`, `'${newKey}': '${newText}',`, `en ${oldKey}`);
}

writeFileSync(FILE, source, 'utf8');
console.log('ok: swapped 3 glyph sets');
