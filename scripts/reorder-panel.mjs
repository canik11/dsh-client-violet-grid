// 一次性补丁：
//   1) 韩文汉字 -> 稀有字母（扩展拉丁字母），简体常用字 -> 生僻字（叠字/复杂字）
//   2) 把设置面板的行重排成：字符集 / 字体样式 / 大小 / 方格比例 / 速度 / 加速 / 帧率 / 颜色 / 鲸鱼 / 底部
// 做法：截取面板 return 里的行数组，按 key 重排后再写回，避免大段文本锚点。
import { readFileSync, writeFileSync } from 'node:fs';

const FILE = new URL('../client.js', import.meta.url);
let source = readFileSync(FILE, 'utf8');

function replaceOnce(from, to, label) {
  const needle = source.includes(from) ? from : from.split('\n').join('\r\n');
  const count = source.split(needle).length - 1;
  if (count !== 1) throw new Error(`${label}: expected 1 match, got ${count}`);
  source = source.replace(needle, () => to.split('\n').join('\r\n'));
}

// --- 1. 两套字符集 ---
const hanjaOld = source.match(/\{ id: 'koreanHanja', glyphs: '[^']*' \},/);
if (!hanjaOld) throw new Error('koreanHanja set not found');
source = source.replace(hanjaOld[0], () => "{ id: 'rareLetters', glyphs: 'ÀÁÂÃÄÅÆÇÈÉÊËÌÍÎÏÐÑÒÓÔÕÖØŒŠŸÞÝßŊəɪʊɐŋɲɳɻɽʈɖʂʐɫɭɮʎ' },");

const chineseOld = source.match(/\{ id: 'chineseSimple', glyphs: '[^']*' \},/);
if (!chineseOld) throw new Error('chineseSimple set not found');
source = source.replace(chineseOld[0], () => "{ id: 'rareHanzi', glyphs: '鑫淼焱垚犇骉猋羴麤龘靐齉齾爨爩灪鱻麣饢驫厵郁彧昶昉晛曌珺堃廙夔灏赟燚鞥耄耋饕餮魑魅魍魉黼黻黼黻酆鄠邺郓鮨鮥鮃' },");

// --- 2. 文案 ---
replaceOnce("        'panel.glyphKoreanHanja': '韩文汉字',", "        'panel.glyphRareLetters': '稀有字母',", 'zh rare letters');
replaceOnce("        'panel.glyphChineseSimple': '汉字（简体常用）',", "        'panel.glyphRareHanzi': '生僻字',", 'zh rare hanzi');
replaceOnce("        'panel.glyphKoreanHanja': 'Hanja',", "        'panel.glyphRareLetters': 'Rare letters',", 'en rare letters');
replaceOnce("        'panel.glyphChineseSimple': 'Chinese (common)',", "        'panel.glyphRareHanzi': 'Rare characters',", 'en rare hanzi');

// --- 3. 面板重排 ---
const startMarker = "      return h('section', { className: 'vg-panel' }, [\r\n";
const startIndex = source.indexOf(startMarker);
if (startIndex < 0) throw new Error('panel return not found');
const rowsStart = source.indexOf("        h('div', { className: 'vg-panel__row", startIndex);
const rowsEndMarker = "      ]);\r\n    }\r\n\r\n    function VioletPanelIcon";
const rowsEnd = source.indexOf(rowsEndMarker, rowsStart);
if (rowsStart < 0 || rowsEnd < 0) throw new Error('panel rows not found');

const head = source.slice(startIndex + startMarker.length, rowsStart);
const body = source.slice(rowsStart, rowsEnd);

// 按 "        h('div'/" 切行块（每个块是单行，因为每一行都写在一行里）
const rowStartRe = /^        h\('div',/;
const lines = body.split(/\r?\n/);
const rows = [];
let current = null;
let prefix = [];
for (const line of lines) {
  if (rowStartRe.test(line)) {
    if (current !== null) rows.push(current);
    current = [line];
  } else if (current === null) {
    prefix.push(line);
  } else {
    current.push(line);
  }
}
if (current !== null) rows.push(current);

const blockOf = (arr) => arr.join('\n').trimEnd();
const parsed = rows.map((arr) => {
  const text = blockOf(arr);
  const keyMatch = text.match(/key: '([a-zA-Z-]+)'/);
  if (!keyMatch) throw new Error('row without key: ' + text.slice(0, 80));
  return { key: keyMatch[1], text };
});
const byKey = Object.fromEntries(parsed.map((row) => [row.key, row]));
const order = [
  'glyphs-row',
  'font-row',
  'size-row',
  'row',
  'speed-row',
  'boost-row',
  'fps-row',
  'color-row',
  'whale-row',
  'meta',
];
for (const key of order) {
  if (!byKey[key]) throw new Error('missing panel row: ' + key);
}
if (parsed.length !== order.length) {
  throw new Error('panel row count changed: ' + parsed.map((row) => row.key).join(','));
}

const rebuiltRows = order.map((key) => byKey[key].text).join('\n');
const rebuiltPrefix = prefix.filter((line) => line.trim() !== '').join('\n');
const headText = head.trimEnd();
const rebuilt = `      return h('section', { className: 'vg-panel' }, [\n`
  + headText + '\n'
  + rebuiltPrefix + '\n'
  + rebuiltRows + '\n'
  + '      ]);\n    }\n\n    function VioletPanelIcon';

source = source.slice(0, startIndex) + rebuilt + source.slice(rowsEnd + rowsEndMarker.length);

writeFileSync(FILE, source, 'utf8');
console.log('ok: glyph sets swapped + panel rows reordered');
