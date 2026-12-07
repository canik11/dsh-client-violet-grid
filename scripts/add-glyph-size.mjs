// 一次性补丁：新增「字符大小」设置（状态持久化 + 面板滑块 + 渲染器缩放）。
// 运行方式：node scripts/add-glyph-size.mjs（工作目录 dsh-client-violet-grid）
import { readFileSync, writeFileSync } from 'node:fs';

const FILE = new URL('../client.js', import.meta.url);
let source = readFileSync(FILE, 'utf8');

function replaceOnce(from, to, label) {
  const needle = source.includes(from) ? from : from.split('\n').join('\r\n');
  const count = source.split(needle).length - 1;
  if (count !== 1) throw new Error(`${label}: expected 1 match, got ${count}`);
  source = source.replace(needle, () => to.split('\n').join('\r\n'));
}

// --- 1. 文案 ---
replaceOnce(
  "        'panel.glyphSetAria': '背景里显示的字符样式',",
  "        'panel.glyphSetAria': '背景里显示的字符样式',\n"
    + "        'panel.size': '大小',\n"
    + "        'panel.sizeAria': '背景字符的字号',",
  'zh size labels',
);
replaceOnce(
  "        'panel.glyphSetAria': 'Which characters the backdrop shows',",
  "        'panel.glyphSetAria': 'Which characters the backdrop shows',\n"
    + "        'panel.size': 'Size',\n"
    + "        'panel.sizeAria': 'Backdrop glyph size',",
  'en size labels',
);

// --- 2. 读取/保存/派发 ---
replaceOnce(
  "        const fontValue = parsed === null ? '' : String(parsed.font || '');",
  "        const fontValue = parsed === null ? '' : String(parsed.font || '');\n"
    + "        const sizeValue = parsed === null ? NaN : Number(parsed.size);",
  'read size',
);
replaceOnce(
  "          font: FONT_IDS.indexOf(fontValue) >= 0 ? fontValue : DEFAULT_FONT,",
  "          font: FONT_IDS.indexOf(fontValue) >= 0 ? fontValue : DEFAULT_FONT,\n"
    + "          size: Number.isFinite(sizeValue) ? clamp(Math.round(sizeValue), MIN_SIZE, MAX_SIZE) : DEFAULT_SIZE,",
  'read clamp',
);
replaceOnce(
  "        return { ratio: DEFAULT_RATIO, speed: DEFAULT_SPEED, color: DEFAULT_COLOR, whale: true, boost: DEFAULT_BOOST, fps: DEFAULT_FPS, glyphs: DEFAULT_GLYPHS, font: DEFAULT_FONT };",
  "        return { ratio: DEFAULT_RATIO, speed: DEFAULT_SPEED, color: DEFAULT_COLOR, whale: true, boost: DEFAULT_BOOST, fps: DEFAULT_FPS, glyphs: DEFAULT_GLYPHS, font: DEFAULT_FONT, size: DEFAULT_SIZE };",
  'read fallback',
);
replaceOnce(
  "      glyphs: initial.glyphs,\n      font: initial.font,\n    };",
  "      glyphs: initial.glyphs,\n      font: initial.font,\n      size: initial.size,\n    };",
  'state field',
);
replaceOnce(
  "          glyphs: state.glyphs,\n          font: state.font,\n        }));",
  "          glyphs: state.glyphs,\n          font: state.font,\n          size: state.size,\n        }));",
  'persist',
);
replaceOnce(
  "          listener(state.ratio, state.speed, state.color, state.whale, state.boost, state.fps, state.glyphs, state.font);",
  "          listener(state.ratio, state.speed, state.color, state.whale, state.boost, state.fps, state.glyphs, state.font, state.size);",
  'emit',
);
replaceOnce(
  "    function setFont(next) {\n"
    + "      const font = String(next || '');\n"
    + "      if (FONT_IDS.indexOf(font) < 0 || font === state.font) return;\n"
    + "      state.font = font;\n"
    + "      persist();\n"
    + "      emit();\n"
    + "    }",
  "    function setFont(next) {\n"
    + "      const font = String(next || '');\n"
    + "      if (FONT_IDS.indexOf(font) < 0 || font === state.font) return;\n"
    + "      state.font = font;\n"
    + "      persist();\n"
    + "      emit();\n"
    + "    }\n"
    + "\n"
    + "    function setSize(next) {\n"
    + "      const size = clamp(Math.round(Number(next)), MIN_SIZE, MAX_SIZE);\n"
    + "      if (!Number.isFinite(size) || size === state.size) return;\n"
    + "      state.size = size;\n"
    + "      persist();\n"
    + "      emit();\n"
    + "    }",
  'setSize',
);

// --- 3. 渲染器 ---
replaceOnce(
  "    const CELL = 24;\n"
    + "    const TAU = Math.PI * 2;\n"
    + "    const SPRITE = 32;\n",
  "    // Fallback pitch before the first buildCells(); the size setting drives it.\n"
    + "    const CELL = DEFAULT_SIZE;\n"
    + "    const TAU = Math.PI * 2;\n",
  'drop SPRITE const',
);
replaceOnce(
  "    function makeGlyphSprite(glyph, fill, font, outline) {\n"
    + "      const canvas = document.createElement('canvas');\n"
    + "      canvas.width = SPRITE;\n"
    + "      canvas.height = SPRITE;\n"
    + "      const context = canvas.getContext('2d');\n"
    + "      context.font = font;\n"
    + "      context.textAlign = 'center';\n"
    + "      context.textBaseline = 'middle';\n"
    + "      if (outline) {\n"
    + "        // Hollow stamps: stroke only, so italic reads as an engraved glyph.\n"
    + "        context.lineWidth = 2.4;\n"
    + "        context.strokeStyle = fill;\n"
    + "        context.strokeText(glyph, SPRITE / 2, SPRITE / 2 + 0.5);\n"
    + "        return canvas;\n"
    + "      }\n"
    + "      context.fillStyle = fill;\n"
    + "      context.fillText(glyph, SPRITE / 2, SPRITE / 2 + 0.5);\n"
    + "      return canvas;\n"
    + "    }\n"
    + "\n"
    + "    function buildGlyphAtlas(palette, glyphs, font, outline) {\n"
    + "      const atlas = { base: [], hot: [] };\n"
    + "      for (let index = 0; index < glyphs.length; index += 1) {\n"
    + "        const glyph = glyphs.charAt(index);\n"
    + "        atlas.base.push(makeGlyphSprite(glyph, palette.ink, font, outline));\n"
    + "        atlas.hot.push(makeGlyphSprite(glyph, palette.hot, font, outline));\n"
    + "      }\n"
    + "      return atlas;\n"
    + "    }",
  "    // Sprites are rasterised at the current cell size, so the size slider scales\n"
    + "    // both the grid pitch and the stamped glyph instead of just the pitch.\n"
    + "    function spriteBox(cell) {\n"
    + "      return Math.max(32, Math.round(cell * 1.35));\n"
    + "    }\n"
    + "\n"
    + "    function makeGlyphSprite(glyph, fill, font, outline, box) {\n"
    + "      const canvas = document.createElement('canvas');\n"
    + "      canvas.width = box;\n"
    + "      canvas.height = box;\n"
    + "      const context = canvas.getContext('2d');\n"
    + "      context.font = font;\n"
    + "      context.textAlign = 'center';\n"
    + "      context.textBaseline = 'middle';\n"
    + "      if (outline) {\n"
    + "        // Hollow stamps: stroke only, so italic reads as an engraved glyph.\n"
    + "        context.lineWidth = Math.max(1.6, box * 0.075);\n"
    + "        context.strokeStyle = fill;\n"
    + "        context.strokeText(glyph, box / 2, box / 2 + 0.5);\n"
    + "        return canvas;\n"
    + "      }\n"
    + "      context.fillStyle = fill;\n"
    + "      context.fillText(glyph, box / 2, box / 2 + 0.5);\n"
    + "      return canvas;\n"
    + "    }\n"
    + "\n"
    + "    function buildGlyphAtlas(palette, glyphs, font, outline, box) {\n"
    + "      const atlas = { base: [], hot: [] };\n"
    + "      for (let index = 0; index < glyphs.length; index += 1) {\n"
    + "        const glyph = glyphs.charAt(index);\n"
    + "        atlas.base.push(makeGlyphSprite(glyph, palette.ink, font, outline, box));\n"
    + "        atlas.hot.push(makeGlyphSprite(glyph, palette.hot, font, outline, box));\n"
    + "      }\n"
    + "      return atlas;\n"
    + "    }",
  'sprite builders',
);

replaceOnce(
  "        this.renderer.ratio = state.ratio;\n"
    + "          this.renderer.setGlyphs(state.glyphs);\n"
    + "          this.renderer.setFont(state.font);",
  "        this.renderer.ratio = state.ratio;\n"
    + "          this.renderer.setGlyphs(state.glyphs);\n"
    + "          this.renderer.setFont(state.font);\n"
    + "          this.renderer.setSize(state.size);",
  'backdrop subscribe',
);

replaceOnce(
  "        this.glyphs = glyphSetById(state.glyphs).glyphs;\n"
    + "        this.font = fontById(state.font);\n"
    + "        this.outline = fontOutlineById(state.font);\n"
    + "        this.atlas = buildGlyphAtlas(this.palette, this.glyphs, this.font, this.outline);",
  "        this.glyphs = glyphSetById(state.glyphs).glyphs;\n"
    + "        this.fontId = state.font;\n"
    + "        this.outline = fontOutlineById(state.font);\n"
    + "        this.cell = state.size;\n"
    + "        this.font = fontCssOf(this.fontId, this.cell * 0.84);\n"
    + "        this.atlas = buildGlyphAtlas(this.palette, this.glyphs, this.font, this.outline, spriteBox(this.cell));",
  'ctor atlas',
);

replaceOnce(
  "      setColor(color) {\n"
    + "        this.palette = makePalette(color);\n"
    + "        this.atlas = buildGlyphAtlas(this.palette, this.glyphs, this.font, this.outline);",
  "      setColor(color) {\n"
    + "        this.palette = makePalette(color);\n"
    + "        this.atlas = buildGlyphAtlas(this.palette, this.glyphs, this.font, this.outline, spriteBox(this.cell));",
  'setColor',
);

replaceOnce(
  "        this.glyphs = glyphs;\n"
    + "        this.atlas = buildGlyphAtlas(this.palette, this.glyphs, this.font, this.outline);",
  "        this.glyphs = glyphs;\n"
    + "        this.atlas = buildGlyphAtlas(this.palette, this.glyphs, this.font, this.outline, spriteBox(this.cell));",
  'setGlyphs',
);

replaceOnce(
  "      setFont(id) {\n"
    + "        const font = fontById(id);\n"
    + "        if (font === this.font) return;\n"
    + "        this.font = font;\n"
    + "        this.outline = fontOutlineById(id);\n"
    + "        this.atlas = buildGlyphAtlas(this.palette, this.glyphs, this.font, this.outline);\n"
    + "        if (this.reduced) this.draw(performance.now());\n"
    + "      }",
  "      setFont(id) {\n"
    + "        if (id === this.fontId) return;\n"
    + "        this.fontId = id;\n"
    + "        this.outline = fontOutlineById(id);\n"
    + "        this.font = fontCssOf(id, this.cell * 0.84);\n"
    + "        this.atlas = buildGlyphAtlas(this.palette, this.glyphs, this.font, this.outline, spriteBox(this.cell));\n"
    + "        if (this.reduced) this.draw(performance.now());\n"
    + "      }\n"
    + "\n"
    + "      setSize(size) {\n"
    + "        const next = clamp(Math.round(Number(size)), MIN_SIZE, MAX_SIZE);\n"
    + "        if (!Number.isFinite(next) || next === this.cell) return;\n"
    + "        // The grid pitch and the sprite box are the same scale, so a rebuild\n"
    + "        // keeps every cell aligned to the new pitch.\n"
    + "        this.cell = next;\n"
    + "        this.font = fontCssOf(this.fontId, next * 0.84);\n"
    + "        this.atlas = buildGlyphAtlas(this.palette, this.glyphs, this.font, this.outline, spriteBox(next));\n"
    + "        if (this.width >= 2 && this.height >= 2) this.buildCells();\n"
    + "        if (this.reduced) this.draw(performance.now());\n"
    + "      }",
  'setFont + setSize',
);

replaceOnce(
  "        const columns = Math.ceil(this.width / CELL) + 1;\n"
    + "        const rows = Math.ceil(this.height / CELL) + 1;",
  "        const cell = this.cell;\n"
    + "        const columns = Math.ceil(this.width / cell) + 1;\n"
    + "        const rows = Math.ceil(this.height / cell) + 1;",
  'buildCells pitch',
);
replaceOnce(
  "              x: column * CELL + CELL / 2,\n"
    + "              y: row * CELL + CELL / 2,",
  "              x: column * cell + cell / 2,\n"
    + "              y: row * cell + cell / 2,",
  'buildCells centre',
);
replaceOnce(
  "              sizeSquare: 4 + hash2(column, row, 23) * 4.4,",
  "              sizeSquare: cell * (0.17 + hash2(column, row, 23) * 0.18),",
  'square scale',
);
replaceOnce(
  "              sizeGlyph: 19 + hash2(column, row, 61) * 4.2,",
  "              sizeGlyph: cell * (0.80 + hash2(column, row, 61) * 0.17),",
  'glyph scale',
);
replaceOnce(
  "        const span = this.rows * CELL;",
  "        const span = this.rows * this.cell;",
  'column span',
);
// --- 4. 面板 ---
replaceOnce(
  "      const [fontStyle, setLocalFontStyle] = React.useState(state.font);",
  "      const [fontStyle, setLocalFontStyle] = React.useState(state.font);\n"
    + "      const [size, setLocalSize] = React.useState(state.size);",
  'panel state',
);
replaceOnce(
  "      React.useEffect(() => subscribe((nextRatio, nextSpeed, nextColor, showWhale, nextBoost, nextFps, nextGlyphs, nextFont) => {",
  "      React.useEffect(() => subscribe((nextRatio, nextSpeed, nextColor, showWhale, nextBoost, nextFps, nextGlyphs, nextFont, nextSize) => {",
  'panel subscribe args',
);
replaceOnce(
  "        setLocalFontStyle(nextFont);\n      }), []);",
  "        setLocalFontStyle(nextFont);\n        setLocalSize(nextSize);\n      }), []);",
  'panel subscribe body',
);
replaceOnce(
  "          }, FONT_STYLES.map((style) => h('option', {\n"
    + "            key: style.id,\n"
    + "            value: style.id,\n"
    + "          }, translate(fontLabelKey(style.id))))),\n"
    + "        ]),",
  "          }, FONT_STYLES.map((style) => h('option', {\n"
    + "            key: style.id,\n"
    + "            value: style.id,\n"
    + "          }, translate(fontLabelKey(style.id))))),\n"
    + "        ]),\n"
    + "        h('div', { className: 'vg-panel__row vg-panel__row--size', key: 'size-row' }, [\n"
    + "          h('span', { className: 'vg-panel__tag vg-panel__tag--wide', key: 'size-left' }, translate('panel.size') + ' ' + size + ' px'),\n"
    + "          h('input', {\n"
    + "            key: 'size-range',\n"
    + "            className: 'vg-panel__range',\n"
    + "            type: 'range',\n"
    + "            min: MIN_SIZE,\n"
    + "            max: MAX_SIZE,\n"
    + "            step: 1,\n"
    + "            value: size,\n"
    + "            'aria-label': translate('panel.sizeAria'),\n"
    + "            onChange: (event) => setSize(event.target.value),\n"
    + "          }),\n"
    + "        ]),",
  'panel size row',
);
replaceOnce(
  "              setFont(DEFAULT_FONT);\n            },",
  "              setFont(DEFAULT_FONT);\n              setSize(DEFAULT_SIZE);\n            },",
  'panel reset',
);

writeFileSync(FILE, source, 'utf8');
console.log('ok: glyph size setting added');
