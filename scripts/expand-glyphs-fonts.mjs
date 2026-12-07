// 扩充 client.js 的字符集（GLYPH_SETS）与字体样式（FONT_STYLES），并补上中英文案。
// 运行方式：node scripts/expand-glyphs-fonts.mjs（在 dsh-client-violet-grid 目录下）
// 只做精确文本替换；任一处找不到就直接抛错，避免写坏文件。
import { readFileSync, writeFileSync } from 'node:fs';

const FILE = new URL('../client.js', import.meta.url);
let source = readFileSync(FILE, 'utf8');

function replaceOnce(from, to, label) {
  // client.js is checked out with CRLF endings, so match those explicitly.
  const lf = from.split('\n').join('\r\n');
  const needle = source.includes(from) ? from : lf;
  const count = source.split(needle).length - 1;
  if (count !== 1) throw new Error(`${label}: expected 1 match, got ${count}`);
  source = source.replace(needle, () => to.split('\n').join('\r\n'));
}

// --- 1. 字符集 ---
const glyphAnchor = "      { id: 'braille', glyphs: '⠁⠂⠄⡀⠈⠐⠠⢀⠃⠅⠘⠨⠊⠑⠡⢈' },\n";
replaceOnce(glyphAnchor, glyphAnchor + [
  "      { id: 'math', glyphs: '∀∂∃∅∇∈∉∋∏∑−∗√∝∞∠∧∨∩∪∫∬∴∵≡≢≤≥≠≈' },",
  "      { id: 'alchemy', glyphs: '☉☽☿♀♁♂♃♄♅♆♇' },",
  "      { id: 'stars', glyphs: '✶✷✸✹✺✻✼❂❉❋✵✱✦✧⋆✩✪✫✬✭' },",
  "      { id: 'arrows', glyphs: '←↑→↓↔↕↖↗↘↙↚↛↜↝↞↠↢↣⇐⇑⇒⇓⇔⇗⇘⇙⇚⇛⇜⇝' },",
  "      { id: 'runes', glyphs: 'ᚠᚢᚦᚨᚱᚲᚷᚹᚺᚾᛁᛃᛇᛈᛉᛊᛏᛒᛖᛗᛚᛜᛞᛟ' },",
  "      { id: 'cards', glyphs: '♠♣♥♦♤♧♡♢' },",
  "      { id: 'notes', glyphs: '♪♫♬♩' },",
  "      { id: 'music', glyphs: '𝄞𝄢𝄡𝄪𝄫♭♮♯' },",
  "      { id: 'chess', glyphs: '♔♕♖♗♘♙♚♛♜♝♞♟' },",
  "      { id: 'greek', glyphs: 'αβγδεζηθικλμνξοπρστυφχψω' },",
  "      { id: 'cyrillic', glyphs: 'АБВГДЕЖЗИКЛМНОПРСТУФХЦЧШЯ' },",
  "      { id: 'picto', glyphs: '☠☯☸⚓⚔⚡⚙⚛⛧✂✈✎✆✉✿❀❄❆❖❘❙❚' },",
].join('\n') + '\n', 'glyph sets');

// --- 2. 字体样式 ---
const fontStart = source.indexOf('    const FONT_STYLES = [');
const fontEnd = source.indexOf('    ];', fontStart);
if (fontStart < 0 || fontEnd < 0) throw new Error('FONT_STYLES block not found');
const fontBlock = `    const FONT_STYLES = [
      { id: 'mono', font: '600 20px "Cascadia Code", "Consolas", "MS Gothic", "Segoe UI Symbol", monospace' },
      { id: 'italic', font: 'italic 700 22px "Segoe UI Black", "Arial Black", "Cascadia Code", monospace', outline: true },
      { id: 'script', font: '600 22px "Segoe Script", "Ink Free", "Brush Script MT", cursive' },
      { id: 'flourish', font: 'italic 600 24px "Gabriola", "Monotype Corsiva", "Palatino Linotype", serif' },
      { id: 'corsiva', font: 'italic 600 21px "Monotype Corsiva", "Segoe Script", "Brush Script MT", cursive' },
      { id: 'broadway', font: '400 20px "Broadway", "Segoe UI Black", "Arial Black", Impact, sans-serif' },
      { id: 'black', font: '900 19px "Segoe UI Black", "Arial Black", "Haettenschweiler", sans-serif' },
      { id: 'impact', font: '400 21px Impact, "Haettenschweiler", "Arial Narrow Bold", sans-serif' },
      { id: 'stencil', font: '700 20px "Stencil", "Broadway", "Copperplate Gothic Bold", Georgia, serif' },
      { id: 'comic', font: '700 21px "Comic Sans MS", "Segoe Print", cursive' },
      { id: 'hand', font: '600 21px "Hand", "Ink Free", "Segoe Print", "Segoe Script", cursive' },
      { id: 'brush', font: '600 22px "Brush Script MT", "Segoe Script", cursive' },
      { id: 'decorative', font: '700 20px "Algerian", "Copperplate Gothic Bold", "Palatino Linotype", serif' },
      { id: 'bodoni', font: 'italic 700 21px "Bodoni MT", "Baskerville Old Face", Georgia, serif' },
      { id: 'bookman', font: '900 19px "Bookman Old Style", Georgia, serif' },
      { id: 'xingkai', font: '600 24px "STXingkai", "Segoe Script", "Segoe Print", cursive' },
`;
source = source.slice(0, fontStart) + fontBlock + source.slice(fontEnd);

replaceOnce(`    function fontLabelKey(id) {`, `    function fontOutlineById(id) {
      for (let index = 0; index < FONT_STYLES.length; index += 1) {
        if (FONT_STYLES[index].id === id) return FONT_STYLES[index].outline === true;
      }
      return false;
    }

    function fontLabelKey(id) {`, 'outline helper');

// --- 3. 文案 ---
const zhGlyph = "        'panel.glyphBraille': '盲文',\n";
replaceOnce(zhGlyph, zhGlyph + [
  "        'panel.glyphMath': '数学符号',",
  "        'panel.glyphAlchemy': '炼金符',",
  "        'panel.glyphStars': '星芒',",
  "        'panel.glyphArrows': '箭头',",
  "        'panel.glyphRunes': '卢恩符文',",
  "        'panel.glyphCards': '扑克花色',",
  "        'panel.glyphNotes': '音符',",
  "        'panel.glyphMusic': '乐谱记号',",
  "        'panel.glyphChess': '国际象棋',",
  "        'panel.glyphGreek': '希腊字母',",
  "        'panel.glyphCyrillic': '西里尔字母',",
  "        'panel.glyphPicto': '图符',",
].join('\n') + '\n', 'zh glyph labels');

const zhFontOld = [
  "        'panel.fontFlourish': '花体',",
  "        'panel.fontBlack': '极粗黑体',",
  "        'panel.fontImpact': '窄体冲击',",
  "        'panel.fontSerif': '衬线',",
  "        'panel.fontComic': '圆润手账',",
  "        'panel.fontKai': '楷体',",
  "        'panel.fontXingkai': '行楷书法',",
  "",
].join('\n');
replaceOnce(zhFontOld, [
  "        'panel.fontFlourish': '花体 Gabriola',",
  "        'panel.fontCorsiva': '花体 Corsiva',",
  "        'panel.fontBroadway': '装饰 Broadway',",
  "        'panel.fontBlack': '极粗黑体',",
  "        'panel.fontImpact': '窄体冲击',",
  "        'panel.fontStencil': '镂空模板',",
  "        'panel.fontComic': '圆润手账',",
  "        'panel.fontHand': '歪扭手写',",
  "        'panel.fontBrush': '毛笔刷字',",
  "        'panel.fontDecorative': '异域装饰',",
  "        'panel.fontBodoni': '夸张衬线',",
  "        'panel.fontBookman': '厚重书脊',",
  "        'panel.fontXingkai': '狂草书法',",
  "",
].join('\n'), 'zh font labels');

const enGlyph = "        'panel.glyphBraille': 'Braille',\n";
replaceOnce(enGlyph, enGlyph + [
  "        'panel.glyphMath': 'Math',",
  "        'panel.glyphAlchemy': 'Alchemy',",
  "        'panel.glyphStars': 'Stars',",
  "        'panel.glyphArrows': 'Arrows',",
  "        'panel.glyphRunes': 'Runes',",
  "        'panel.glyphCards': 'Card suits',",
  "        'panel.glyphNotes': 'Notes',",
  "        'panel.glyphMusic': 'Music symbols',",
  "        'panel.glyphChess': 'Chess',",
  "        'panel.glyphGreek': 'Greek',",
  "        'panel.glyphCyrillic': 'Cyrillic',",
  "        'panel.glyphPicto': 'Pictographs',",
].join('\n') + '\n', 'en glyph labels');

const enFontOld = [
  "        'panel.fontFlourish': 'Flourish',",
  "        'panel.fontBlack': 'Heavy black',",
  "        'panel.fontImpact': 'Impact',",
  "        'panel.fontSerif': 'Serif',",
  "        'panel.fontComic': 'Handwritten round',",
  "        'panel.fontKai': 'Kai',",
  "        'panel.fontXingkai': 'Xingkai brush',",
  "",
].join('\n');
replaceOnce(enFontOld, [
  "        'panel.fontFlourish': 'Flourish Gabriola',",
  "        'panel.fontCorsiva': 'Flourish Corsiva',",
  "        'panel.fontBroadway': 'Deco Broadway',",
  "        'panel.fontBlack': 'Heavy black',",
  "        'panel.fontImpact': 'Impact',",
  "        'panel.fontStencil': 'Stencil',",
  "        'panel.fontComic': 'Handwritten round',",
  "        'panel.fontHand': 'Crooked hand',",
  "        'panel.fontBrush': 'Brush stroke',",
  "        'panel.fontDecorative': 'Exotic',",
  "        'panel.fontBodoni': 'Dramatic serif',",
  "        'panel.fontBookman': 'Heavy book',",
  "        'panel.fontXingkai': 'Wild calligraphy',",
  "",
].join('\n'), 'en font labels');

// --- 4. 渲染器：字形精灵支持空心描边 ---
replaceOnce(`    function makeGlyphSprite(glyph, fill, font) {`, `    function makeGlyphSprite(glyph, fill, font, outline) {`, 'sprite signature');
replaceOnce(`      context.font = font;
      context.textAlign = 'center';
      context.textBaseline = 'middle';
      context.fillStyle = fill;
      context.fillText(glyph, SPRITE / 2, SPRITE / 2 + 0.5);`, [
  "      context.font = font;",
  "      context.textAlign = 'center';",
  "      context.textBaseline = 'middle';",
  "      if (outline) {",
  "        // Hollow stamps: stroke only, so italic reads as an engraved glyph.",
  "        context.lineWidth = 2.4;",
  "        context.strokeStyle = fill;",
  "        context.strokeText(glyph, SPRITE / 2, SPRITE / 2 + 0.5);",
  "        return canvas;",
  "      }",
  "      context.fillStyle = fill;",
  "      context.fillText(glyph, SPRITE / 2, SPRITE / 2 + 0.5);",
].join('\n'), 'sprite body');

replaceOnce(`    function buildGlyphAtlas(palette, glyphs, font) {`, `    function buildGlyphAtlas(palette, glyphs, font, outline) {`, 'atlas signature');
replaceOnce(`        atlas.base.push(makeGlyphSprite(glyph, palette.ink, font));
        atlas.hot.push(makeGlyphSprite(glyph, palette.hot, font));`, `        atlas.base.push(makeGlyphSprite(glyph, palette.ink, font, outline));
        atlas.hot.push(makeGlyphSprite(glyph, palette.hot, font, outline));`, 'atlas body');

replaceOnce(`        this.font = fontById(state.font);
        this.atlas = buildGlyphAtlas(this.palette, this.glyphs, this.font);`, `        this.font = fontById(state.font);
        this.outline = fontOutlineById(state.font);
        this.atlas = buildGlyphAtlas(this.palette, this.glyphs, this.font, this.outline);`, 'renderer ctor');

replaceOnce(`        this.palette = makePalette(color);
        this.atlas = buildGlyphAtlas(this.palette, this.glyphs, this.font);`, `        this.palette = makePalette(color);
        this.atlas = buildGlyphAtlas(this.palette, this.glyphs, this.font, this.outline);`, 'setColor');

replaceOnce(`        this.glyphs = glyphs;
        this.atlas = buildGlyphAtlas(this.palette, this.glyphs, this.font);`, `        this.glyphs = glyphs;
        this.atlas = buildGlyphAtlas(this.palette, this.glyphs, this.font, this.outline);`, 'setGlyphs');

replaceOnce(`      setFont(id) {
        const font = fontById(id);
        if (font === this.font) return;
        this.font = font;
        this.atlas = buildGlyphAtlas(this.palette, this.glyphs, this.font);`, `      setFont(id) {
        const font = fontById(id);
        if (font === this.font) return;
        this.font = font;
        this.outline = fontOutlineById(id);
        this.atlas = buildGlyphAtlas(this.palette, this.glyphs, this.font, this.outline);`, 'setFont');

writeFileSync(FILE, source, 'utf8');
console.log('ok: glyph sets + font styles expanded');
