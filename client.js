/**
 * Violet Grid — a living digital-grid theme for DSH.
 *
 * The theme owns three things:
 *   1. an animated canvas backdrop inside the conversation column, painted
 *      from a drifting noise field: small squares and hex glyphs whose
 *      brightness breathes and parts around the pointer;
 *   2. the DSH colour tokens, remapped to a deep, muted violet palette;
 *   3. a ratio slider (0 = all glyphs, 100 = all squares) on the bundle page;
 *   4. a busier variant of the field while any session is running.
 */
window.__ModuleLoader__.load({
  id: '@local/dsh-client-violet-grid',
  factory(require) {
    const React = require('react');
    const h = React.createElement;

    const PACKAGE_ID = '@local/dsh-client-violet-grid';
    const STORAGE_KEY = 'dsh.violet-grid.v1';
    const DEFAULT_RATIO = 50;
    const MOTION_QUERY = '(prefers-reduced-motion: reduce)';

    // Live "the agent is running" signal. BusyBridge publishes it from the
    // session status hook; every backdrop renderer consumes it each frame.
    const busy = { running: false };
    const busyListeners = new Set();
    const setBusy = (running) => {
      if (busy.running === running) return;
      busy.running = running;
      for (const listener of busyListeners) listener(running);
    };

    const LOCALE = {
      zh: {
        'panel.title': '暗紫数码方格',
        'panel.desc': '背景由小方格与十六进制字符拼成，会缓慢流动；鼠标移动会把附近的方格和字符向两边挤开。有任务运行时背景会切换成更亮的忙碌效果。拖动滑杆调整两者的比例。',
        'panel.squares': '方格',
        'panel.chars': '字符',
        'panel.ratioAria': '方格与字符的比例',
        'panel.hint': '改动即时生效，并保存在本机浏览器里。',
        'panel.reset': '恢复五五开',
      },
      en: {
        'panel.title': 'Violet Grid',
        'panel.desc': 'The backdrop mixes small squares with hex glyphs, drifts slowly and parts around the pointer. While a task is running it switches to a busier variant. Drag the slider to set the mix.',
        'panel.squares': 'Squares',
        'panel.chars': 'Glyphs',
        'panel.ratioAria': 'Squares to glyphs ratio',
        'panel.hint': 'Changes apply immediately and are saved in this browser.',
        'panel.reset': 'Reset to 50/50',
      },
    };

    const CSS = [
      'body[data-violet-grid="on"] {',
      '  color-scheme: dark;',
      '  background:',
      '    radial-gradient(1100px 720px at 78% 58%, rgba(86, 52, 160, 0.18), transparent 68%),',
      '    radial-gradient(900px 600px at 18% 12%, rgba(52, 30, 104, 0.12), transparent 70%),',
      '    linear-gradient(135deg, #08040d 0%, #0e0718 55%, #120a20 100%) !important;',
      '  --dsw-alias-bg-base: transparent !important;',
      '  --dsw-alias-bg-layer-1: rgba(22, 15, 36, 0.74) !important;',
      '  --dsw-alias-bg-layer-2: rgba(31, 21, 50, 0.80) !important;',
      '  --dsw-alias-bg-layer-3: rgba(41, 29, 66, 0.84) !important;',
      '  --dsw-alias-bg-overlay: rgba(12, 8, 21, 0.96) !important;',
      '  --dsw-specific-sidebar-fill: rgba(12, 8, 21, 0.90) !important;',
      '  --dsw-alias-label-primary: #e9e1f7 !important;',
      '  --dsw-alias-label-primary-dimmed: #dbd0f0 !important;',
      '  --dsw-alias-label-secondary: #ac9ccb !important;',
      '  --dsw-alias-label-tertiary: #82709e !important;',
      '  --dsw-alias-label-caption: #82709e !important;',
      '  --dsw-alias-label-primary-inverted: #14101f !important;',
      '  --dsw-alias-border-l1: rgba(150, 124, 214, 0.20) !important;',
      '  --dsw-alias-border-l2-darkmode-thin: rgba(150, 124, 214, 0.26) !important;',
      '  --dsw-alias-border-l2: rgba(150, 124, 214, 0.32) !important;',
      '  --dsw-alias-border-l3: rgba(150, 124, 214, 0.42) !important;',
      '  --dsw-alias-brand-primary: #7f55e8 !important;',
      '  --dsw-alias-brand-text: #e9e1f7 !important;',
      '  --dsw-alias-brand-primary-new-colorprimary-new-color: #7f55e8 !important;',
      '  --dsw-alias-button-primary-fill: #6a41d8 !important;',
      '  --dsw-alias-button-primary-hover: #7f5ce8 !important;',
      '  --dsw-alias-button-info-fill: #7f55e8 !important;',
      '  --dsw-alias-button-info-hover: #9672f2 !important;',
      '  --dsw-alias-state-business-primary: #9672f2 !important;',
      '  --dsw-alias-state-error-primary: #ff6e9c !important;',
      '  --dsw-alias-state-success-primary: #5fe0c0 !important;',
      '  --dsw-alias-state-warn-primary: #ffc46b !important;',
      '  --dsw-alias-state-idle-primary: #74649c !important;',
      '  --dsw-alias-interactive-bg-hover: rgba(127, 85, 232, 0.14) !important;',
      '  --dsw-alias-interactive-bg-active: rgba(127, 85, 232, 0.22) !important;',
      '  --dsw-alias-interactive-bg-hover-solid: rgba(41, 29, 66, 0.92) !important;',
      '  --dsw-alias-button-elevated-fill: rgba(31, 21, 50, 0.95) !important;',
      '  --dsw-alias-button-floating-fill: rgba(41, 29, 66, 0.95) !important;',
      '  --dsw-alias-button-floating-hover: rgba(56, 39, 88, 0.98) !important;',
      '  --dsw-alias-bg-module-platform: rgba(31, 21, 50, 0.90) !important;',
      '  --dsw-alias-bg-multi-select: rgba(41, 29, 66, 0.90) !important;',
      '  --dsw-alias-bg-document-preview: rgba(22, 15, 36, 0.90) !important;',
      '  --dsw-specific-bubble: rgba(44, 30, 74, 0.80) !important;',
      '  --dsw-specific-input-major: rgba(17, 11, 29, 0.84) !important;',
      '  --dsw-specific-menu: rgba(28, 19, 46, 0.97) !important;',
      '  --dsw-specific-selector: rgba(31, 21, 50, 0.94) !important;',
      '  --dsw-menu-surface-fill: rgba(28, 19, 46, 0.97) !important;',
      '  --dsw-alias-menu-icon: #ac9ccb !important;',
      '  --dsw-alias-menu-group-header-fill: rgba(41, 29, 66, 0.80) !important;',
      '  --dsw-alias-markdown-citation: rgba(31, 21, 50, 0.88) !important;',
      '  --dsw-alias-markdown-code-block-banner: rgba(22, 15, 36, 0.92) !important;',
      '  --dsw-alias-markdown-code-block: rgba(17, 11, 29, 0.92) !important;',
      '  --dsw-alias-markdown-code-segment-selected: rgba(41, 29, 66, 0.95) !important;',
      '  --dsw-alias-markdown-code-segment-unselected: rgba(22, 15, 36, 0.92) !important;',
      '  --dsw-alias-markdown-inline-code: rgba(41, 29, 66, 0.95) !important;',
      '  --dsw-alias-markdown-placeholder: rgba(22, 15, 36, 0.92) !important;',
      '  --dsw-alias-markdown-tag: rgba(41, 29, 66, 0.95) !important;',
      '}',
      'body[data-violet-grid="on"] > #root { background: transparent !important; }',
      'body[data-violet-grid="on"] #root [data-pane="conversation"],',
      'body[data-violet-grid="on"] #root [class*="centerCol"] {',
      '  position: relative;',
      '  background: transparent !important;',
      '}',
      'body[data-violet-grid="on"] #root [data-pane="conversation"] > :not(.vg-backdrop),',
      'body[data-violet-grid="on"] #root [class*="centerCol"] > :not(.vg-backdrop) {',
      '  position: relative;',
      '}',
      'body[data-violet-grid="on"] #root :is([data-pane="conversation"], [class*="centerCol"]) > :is([style*="display: contents"], [style*="display:contents"]) > section[class$="_page"] {',
      '  position: relative;',
      '}',
      'body[data-violet-grid="on"] > [role="dialog"][aria-modal="true"][class*="_overlay"] {',
      '  background: #0a0612 !important;',
      '}',
      '.vg-backdrop {',
      '  position: absolute;',
      '  z-index: 0;',
      '  inset: 0;',
      '  overflow: hidden;',
      '  pointer-events: none;',
      '  background: #080410;',
      '}',
      '.vg-backdrop__canvas {',
      '  position: absolute;',
      '  inset: 0;',
      '  display: block;',
      '  width: 100%;',
      '  height: 100%;',
      '}',
      '.vg-panel {',
      '  margin: 14px 0 6px;',
      '  padding: 18px 20px 16px;',
      '  border: 1px solid rgba(150, 124, 214, 0.22);',
      '  border-radius: 14px;',
      '  background: linear-gradient(150deg, rgba(33, 22, 54, 0.82), rgba(16, 10, 27, 0.88));',
      '  color: var(--dsw-alias-label-primary, #e9e1f7);',
      '  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.04);',
      '}',
      '.vg-panel__head { display: flex; gap: 14px; align-items: flex-start; }',
      '.vg-panel__glyph { display: grid; grid-template-columns: repeat(2, 9px); gap: 4px; padding-top: 4px; }',
      '.vg-panel__glyph span { display: block; width: 9px; height: 9px; background: #7f55e8; box-shadow: 0 0 9px rgba(127, 85, 232, 0.55); }',
      '.vg-panel__glyph span:nth-child(2) { background: transparent; border: 1px solid #7f55e8; box-shadow: none; }',
      '.vg-panel__glyph span:nth-child(3) { background: transparent; border: 1px solid rgba(127, 85, 232, 0.55); box-shadow: none; }',
      '.vg-panel__title { margin: 0; font-size: 14px; line-height: 20px; letter-spacing: 0.02em; }',
      '.vg-panel__desc { margin: 4px 0 0; font-size: 12px; line-height: 18px; color: var(--dsw-alias-label-secondary, #ac9ccb); }',
      '.vg-panel__row { display: flex; align-items: center; gap: 12px; margin-top: 16px; }',
      '.vg-panel__tag { flex: none; min-width: 66px; font-family: "Cascadia Code", "Consolas", monospace; font-size: 12px; color: var(--dsw-alias-label-secondary, #ac9ccb); }',
      '.vg-panel__tag + .vg-panel__tag { text-align: right; }',
      '.vg-panel__range { flex: 1 1 auto; accent-color: #7f55e8; height: 4px; cursor: pointer; }',
      '.vg-panel__range::-webkit-slider-runnable-track { height: 4px; border-radius: 2px; background: linear-gradient(90deg, #6a41d8, #a684ff); }',
      '.vg-panel__range::-webkit-slider-thumb { -webkit-appearance: none; appearance: none; width: 16px; height: 16px; margin-top: -6px; border: 2px solid #a684ff; border-radius: 50%; background: #18102a; box-shadow: 0 0 10px rgba(127, 85, 232, 0.7); }',
      '.vg-panel__range::-moz-range-track { height: 4px; border-radius: 2px; background: linear-gradient(90deg, #6a41d8, #a684ff); }',
      '.vg-panel__range::-moz-range-thumb { width: 14px; height: 14px; border: 2px solid #a684ff; border-radius: 50%; background: #18102a; box-shadow: 0 0 10px rgba(127, 85, 232, 0.7); }',
      '.vg-panel__meta { display: flex; align-items: center; justify-content: space-between; gap: 12px; margin-top: 12px; }',
      '.vg-panel__hint { font-size: 11px; line-height: 16px; color: var(--dsw-alias-label-tertiary, #82709e); }',
      '.vg-panel__reset { flex: none; padding: 0; border: 0; background: none; font-size: 12px; line-height: 18px; color: var(--dsw-alias-brand-primary, #7f55e8); cursor: pointer; }',
      '.vg-panel__reset:hover { text-decoration: underline; }',
    ].join('\n');

    const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

    function readRatio() {
      try {
        const raw = window.localStorage.getItem(STORAGE_KEY);
        const parsed = raw === null ? null : JSON.parse(raw);
        const value = parsed === null ? NaN : Number(parsed.ratio);
        if (!Number.isFinite(value)) return DEFAULT_RATIO;
        return clamp(Math.round(value), 0, 100);
      } catch (error) {
        return DEFAULT_RATIO;
      }
    }

    const state = { ratio: readRatio() };
    const listeners = new Set();

    function subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    }

    function setRatio(next) {
      const ratio = clamp(Math.round(Number(next)), 0, 100);
      if (!Number.isFinite(ratio) || ratio === state.ratio) return;
      state.ratio = ratio;
      try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ ratio }));
      } catch (error) {
        /* localStorage can be unavailable in hardened webviews; state still applies. */
      }
      for (const listener of listeners) {
        try {
          listener(state.ratio);
        } catch (error) {
          console.error('[violet-grid] listener failed', error);
        }
      }
    }

    /* ------------------------------------------------------------------ */
    /* field maths                                                         */
    /* ------------------------------------------------------------------ */

    const GLYPHS = '0123456789ABCDEFHJKLMNPRSTUVWXYZ<>/\\|+=*#';
    const CELL = 24;
    const TAU = Math.PI * 2;
    const SPRITE = 32;
    const SPRITE_FONT = '600 20px "Cascadia Code", "Consolas", "SFMono-Regular", monospace';
    const SQ_INK = 'rgb(148, 110, 216)';
    const SQ_HOT = 'rgb(214, 190, 255)';
    // 30 fps is enough for a slow field and keeps the main thread quiet.
    const FRAME_MS = 33;
    // radius (px) inside which the pointer pushes cells away from itself
    const PUSH_RADIUS = 85;
    const PUSH_RADIUS2 = PUSH_RADIUS * PUSH_RADIUS;
    const PUSH_MAX = 17;

    function hash2(x, y, seed) {
      let n = Math.imul(x + 1, 0x27d4eb2d) ^ Math.imul(y + 1, 0x165667b1) ^ Math.imul(seed + 1, 0x9e3779b1);
      n = Math.imul(n ^ (n >>> 15), 0x85ebca6b);
      n = Math.imul(n ^ (n >>> 13), 0xc2b2ae35);
      n ^= n >>> 16;
      return (n >>> 0) / 4294967296;
    }

    function noise2(x, y) {
      const xi = Math.floor(x);
      const yi = Math.floor(y);
      const xf = x - xi;
      const yf = y - yi;
      const u = xf * xf * (3 - 2 * xf);
      const v = yf * yf * (3 - 2 * yf);
      const a = hash2(xi, yi, 7);
      const b = hash2(xi + 1, yi, 7);
      const c = hash2(xi, yi + 1, 7);
      const d = hash2(xi + 1, yi + 1, 7);
      return (a + (b - a) * u) * (1 - v) + (c + (d - c) * u) * v;
    }

    function fbm2(x, y) {
      return noise2(x, y) * 0.55
        + noise2(x * 2.13 + 7.31, y * 2.13 + 3.17) * 0.30
        + noise2(x * 4.37 + 11.71, y * 4.37 + 5.93) * 0.15;
    }

    function makeGlyphSprite(glyph, fill) {
      const canvas = document.createElement('canvas');
      canvas.width = SPRITE;
      canvas.height = SPRITE;
      const context = canvas.getContext('2d');
      context.font = SPRITE_FONT;
      context.textAlign = 'center';
      context.textBaseline = 'middle';
      context.fillStyle = fill;
      context.fillText(glyph, SPRITE / 2, SPRITE / 2 + 0.5);
      return canvas;
    }

    function buildGlyphAtlas() {
      const atlas = { base: [], hot: [] };
      for (let index = 0; index < GLYPHS.length; index += 1) {
        const glyph = GLYPHS.charAt(index);
        atlas.base.push(makeGlyphSprite(glyph, 'rgb(150, 122, 196)'));
        atlas.hot.push(makeGlyphSprite(glyph, 'rgb(216, 192, 255)'));
      }
      return atlas;
    }

    /* ------------------------------------------------------------------ */
    /* animated renderer                                                   */
    /* ------------------------------------------------------------------ */

    const COLUMN_SELECTORS = ['[data-pane="conversation"]', '[class*="centerCol"]'];

    function findColumn() {
      for (const selector of COLUMN_SELECTORS) {
        const column = document.querySelector(selector);
        if (column !== null) return column;
      }
      return null;
    }

    class Renderer {
      constructor(canvas) {
        this.canvas = canvas;
        this.context = canvas.getContext('2d');
        this.width = 0;
        this.height = 0;
        this.dpr = 1;
        this.cells = [];
        this.atlas = buildGlyphAtlas();
        this.ratio = state.ratio;
        this.pointer = { x: -9999, y: -9999, active: false };
        this.trail = [];
        this.startedAt = performance.now();
        this.lastFrameTime = 0;
        this.raf = 0;
        this.reduced = typeof window.matchMedia === 'function'
          && window.matchMedia(MOTION_QUERY).matches;

        this.onPointerMove = (event) => {
          if (this.reduced) return;
          const rect = this.canvas.getBoundingClientRect();
          const x = event.clientX - rect.left;
          const y = event.clientY - rect.top;
          this.pointer.x = x;
          this.pointer.y = y;
          this.pointer.active = true;
          const now = performance.now();
          if (now - this.lastTrail > 50) {
            this.lastTrail = now;
            this.trail.push({ x, y, t: now, strength: 1 });
            if (this.trail.length > 6) this.trail.shift();
          }
        };
        this.onPointerLeave = () => {
          this.pointer.active = false;
        };
        this.onVisibility = () => {
          if (document.hidden) this.stop();
          else this.start();
        };
        this.lastTrail = 0;
      }

      resize() {
        const width = this.canvas.clientWidth;
        const height = this.canvas.clientHeight;
        if (width < 2 || height < 2) return;
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        this.width = width;
        this.height = height;
        this.dpr = dpr;
        this.canvas.width = Math.max(1, Math.round(width * dpr));
        this.canvas.height = Math.max(1, Math.round(height * dpr));
        this.buildCells();
      }

      buildCells() {
        const cells = [];
        const columns = Math.ceil(this.width / CELL) + 1;
        const rows = Math.ceil(this.height / CELL) + 1;
        for (let row = 0; row < rows; row += 1) {
          for (let column = 0; column < columns; column += 1) {
            cells.push({
              x: column * CELL + CELL / 2,
              y: row * CELL + CELL / 2,
              column,
              squareNoise: hash2(column, row, 11),
              hollow: hash2(column, row, 83) < 0.30,
              sizeSquare: 4 + hash2(column, row, 23) * 4.4,
              alphaSeed: 0.10 + hash2(column, row, 31) * 0.44,
              hot: hash2(column, row, 43) > 0.92,
              glyph: Math.floor(hash2(column, row, 57) * GLYPHS.length),
              sizeGlyph: 19 + hash2(column, row, 61) * 4.2,
              phase: hash2(column, row, 67) * TAU,
              speed: 0.45 + hash2(column, row, 71) * 0.55,
            });
          }
        }
        this.cells = cells;
        this.columns = columns;
        this.rows = rows;
      }

      start() {
        if (!this.canvas.isConnected) return;
        this.resize();
        window.addEventListener('pointermove', this.onPointerMove, { passive: true });
        document.addEventListener('pointerleave', this.onPointerLeave);
        document.addEventListener('visibilitychange', this.onVisibility);
        if (this.reduced) {
          this.draw(performance.now());
          return;
        }
        if (this.raf !== 0) return;
        this.lastFrameTime = 0;
        this.raf = window.requestAnimationFrame((now) => this.frame(now));
      }

      stop() {
        if (this.raf !== 0) {
          window.cancelAnimationFrame(this.raf);
          this.raf = 0;
        }
      }

      frame(now) {
        if (now - this.lastFrameTime >= FRAME_MS) {
          this.lastFrameTime = now;
          this.draw(now);
        }
        this.raf = window.requestAnimationFrame((next) => this.frame(next));
      }

      draw(now) {
        const width = this.width;
        const height = this.height;
        if (width < 2 || height < 2) return;
        const context = this.context;
        const dpr = this.dpr;
        context.setTransform(dpr, 0, 0, dpr, 0, 0);
        context.globalAlpha = 1;
        const t = (now - this.startedAt) / 1000;
        const squareChance = this.ratio / 100;

        /* ground */
        const base = context.createLinearGradient(0, 0, width, height);
        base.addColorStop(0, '#08040e');
        base.addColorStop(0.55, '#0e0719');
        base.addColorStop(1, '#120a20');
        context.fillStyle = base;
        context.fillRect(0, 0, width, height);

        /* two drifting violet hazes */
        const hx1 = width * (0.68 + 0.06 * Math.sin(t * 0.11));
        const hy1 = height * (0.58 + 0.08 * Math.cos(t * 0.09));
        const haze1 = context.createRadialGradient(hx1, hy1, 0, hx1, hy1, Math.max(width, height) * 0.70);
        haze1.addColorStop(0, busy.running ? 'rgba(122, 80, 204, 0.19)' : 'rgba(108, 68, 188, 0.13)');
        haze1.addColorStop(0.55, 'rgba(58, 32, 104, 0.05)');
        haze1.addColorStop(1, 'rgba(0, 0, 0, 0)');
        context.fillStyle = haze1;
        context.fillRect(0, 0, width, height);

        const hx2 = width * (0.20 + 0.05 * Math.cos(t * 0.13 + 2.0));
        const hy2 = height * (0.30 + 0.06 * Math.sin(t * 0.10 + 1.2));
        const haze2 = context.createRadialGradient(hx2, hy2, 0, hx2, hy2, Math.max(width, height) * 0.55);
        haze2.addColorStop(0, busy.running ? 'rgba(90, 54, 164, 0.12)' : 'rgba(78, 46, 146, 0.08)');
        haze2.addColorStop(1, 'rgba(0, 0, 0, 0)');
        context.fillStyle = haze2;
        context.fillRect(0, 0, width, height);

        /* vignette */
        const shade = context.createLinearGradient(0, 0, 0, height);
        shade.addColorStop(0, 'rgba(4, 2, 8, 0.46)');
        shade.addColorStop(0.5, 'rgba(4, 2, 8, 0.12)');
        shade.addColorStop(1, 'rgba(4, 2, 8, 0.40)');
        context.fillStyle = shade;
        context.fillRect(0, 0, width, height);

        /* glyph cells */
        const cells = this.cells;
        const pointer = this.pointer;
        const trail = this.trail;
        const atlas = this.atlas;
        for (let index = 0; index < cells.length; index += 1) {
          const cell = cells[index];
          const x = cell.x;
          const y = cell.y;

          // slow breathing field: a drifting cloud modulates every cell
          const busyRunning = busy.running;
          const cloud = fbm2(
            x * 0.0042 + t * (busyRunning ? 0.16 : 0.07),
            y * 0.0045 - t * (busyRunning ? 0.12 : 0.05),
          );
          const flowWave = 0.85 + 0.15 * Math.sin(x * 0.015 + y * 0.008 - t * (busyRunning ? 3.2 : 1.6) + cell.phase * 0.5);
          const breath = 0.85 + 0.15 * Math.sin(t * (busyRunning ? 1.6 : 0.9) + cell.phase);
          const sweepSpeed = busyRunning ? 420 : 170;
          const sweepWidth = busyRunning ? 70 : 110;
          const sweepAlpha = busyRunning ? 0.34 : 0.20;
          const sweep = Math.exp(-Math.pow(((x + y) - ((t * sweepSpeed) % (width + height + 240))) / sweepWidth, 2));
          const sweep2 = busyRunning
            ? Math.exp(-Math.pow(((x - y + width) - ((t * sweepSpeed * 0.7) % (width + height + 240))) / sweepWidth, 2))
            : 0;
          const pulse = busyRunning ? 0.78 + 0.22 * Math.sin(t * 3.4) : 1;
          let alpha = cell.alphaSeed * (0.30 + 0.70 * cloud) * breath * flowWave * (busyRunning ? 1.35 : 1)
            + (sweep + sweep2) * sweepAlpha * pulse;
          if (busyRunning) {
            const clearance = (width + height) * 0.42;
            const ringRadius = Math.sqrt((x - width / 2) * (x - width / 2) + (y - height / 2) * (y - height / 2));
            alpha += Math.exp(-Math.pow((ringRadius - ((t * 260) % clearance)) / 40, 2)) * 0.30 * pulse;
          }

          // the pointer pushes cells away from itself (a "parting" field)
          let offsetX = 0;
          let offsetY = 0;
          let glow = 0;
          let carve = 0;
          if (pointer.active) {
            const dx = x - pointer.x;
            const dy = y - pointer.y;
            const distance2 = dx * dx + dy * dy;
            if (distance2 < PUSH_RADIUS2) {
              const falloff = 1 - distance2 / PUSH_RADIUS2;
              const distance = Math.sqrt(distance2) || 1;
              const push = falloff * falloff * PUSH_MAX;
              offsetX += (dx / distance) * push;
              offsetY += (dy / distance) * push;
              carve = Math.max(carve, clamp((falloff - 0.3) / 0.7, 0, 1));
              glow += Math.exp(-Math.pow((falloff - 0.45) / 0.16, 2)) * 0.36;
            }
          }

          // the recent pointer path keeps the parting alive for a moment
          for (let index2 = 0; index2 < trail.length; index2 += 1) {
            const point = trail[index2];
            const age = (now - point.t) / 1000;
            if (age > 0.6) continue;
            const dx = x - point.x;
            const dy = y - point.y;
            const distance2 = dx * dx + dy * dy;
            if (distance2 >= PUSH_RADIUS2) continue;
            const falloff = 1 - distance2 / PUSH_RADIUS2;
            const distance = Math.sqrt(distance2) || 1;
            const fade = Math.exp(-age * 3) * point.strength;
            const push = falloff * falloff * PUSH_MAX * fade;
            offsetX += (dx / distance) * push;
            offsetY += (dy / distance) * push;
            carve = Math.max(carve, clamp((falloff - 0.3) / 0.7, 0, 1) * fade);
            glow += Math.exp(-Math.pow((falloff - 0.45) / 0.16, 2)) * 0.32 * fade;
          }
          const drawX = x + Math.max(-PUSH_MAX - 4, Math.min(PUSH_MAX + 4, offsetX));
          // each column drifts downward at its own pace, like falling data rain
          const columnPhase = (cell.column * 0.6180339887) % 1;
          const span = this.rows * CELL;
          const fallSpeed = (38 + columnPhase * 52) * (busy.running ? 1.6 : 1);
          const fall = t * fallSpeed + columnPhase * span;
          let drawY = (y + fall) % span;
          drawY += Math.max(-PUSH_MAX - 4, Math.min(PUSH_MAX + 4, offsetY));
          alpha = alpha * (1 - carve * 0.62) + glow * (1 - carve * 0.55);

          if (alpha < 0.02) continue;
          context.globalAlpha = Math.min(0.85, alpha);

          if (cell.squareNoise < squareChance) {
            const size = cell.sizeSquare;
            if (cell.hollow) {
              context.strokeStyle = cell.hot ? SQ_HOT : SQ_INK;
              context.lineWidth = 1;
              context.strokeRect(drawX - size / 2, drawY - size / 2, size, size);
            } else {
              context.fillStyle = cell.hot ? SQ_HOT : SQ_INK;
              context.fillRect(drawX - size / 2, drawY - size / 2, size, size);
            }
          } else {
            const evolving = Math.floor(t * (busy.running ? 2.6 : 0.9) + cell.phase);
            const glyphIndex = (cell.glyph + evolving) % atlas.base.length;
            const glyphSize = cell.sizeGlyph;
            const sprite = cell.hot ? atlas.hot[glyphIndex] : atlas.base[glyphIndex];
            context.drawImage(sprite, drawX - glyphSize / 2, drawY - glyphSize / 2, glyphSize, glyphSize);
          }
        }
        context.globalAlpha = 1;

        /* soft glow that follows the cursor */
        if (pointer.active) {
          const glow = context.createRadialGradient(pointer.x, pointer.y, 0, pointer.x, pointer.y, 105);
          glow.addColorStop(0, 'rgba(150, 112, 232, 0.06)');
          glow.addColorStop(0.6, 'rgba(120, 82, 200, 0.025)');
          glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
          context.fillStyle = glow;
          context.fillRect(0, 0, width, height);
        }

        // drop trail points that have fully faded
        if (this.trail.length > 0) {
          this.trail = this.trail.filter((point) => (now - point.t) / 1000 < 0.6);
        }
      }

      dispose() {
        this.stop();
        window.removeEventListener('pointermove', this.onPointerMove);
        document.removeEventListener('pointerleave', this.onPointerLeave);
        document.removeEventListener('visibilitychange', this.onVisibility);
      }
    }

    /* ------------------------------------------------------------------ */
    /* backdrop host                                                       */
    /* ------------------------------------------------------------------ */

    class Backdrop {
      constructor() {
        this.root = document.createElement('div');
        this.root.className = 'vg-backdrop';
        this.root.dataset.plugin = PACKAGE_ID;
        this.root.setAttribute('aria-hidden', 'true');
        this.canvas = document.createElement('canvas');
        this.canvas.className = 'vg-backdrop__canvas';
        this.root.appendChild(this.canvas);

        this.renderer = new Renderer(this.canvas);
        this.mounted = false;

        this.unsubscribe = subscribe(() => {
          this.renderer.ratio = state.ratio;
        });
        this.onResize = () => {
          this.renderer.resize();
          if (this.renderer.reduced) this.renderer.draw(performance.now());
        };

        this.placed = new MutationObserver(() => this.mount());
        this.placed.observe(document.body, { childList: true, subtree: true });

        this.resizeObserver = typeof ResizeObserver === 'function'
          ? new ResizeObserver(() => this.onResize())
          : null;

        this.mount();
      }

      mount() {
        const column = findColumn();
        if (column === null) return;
        if (this.root.parentElement !== column) column.insertBefore(this.root, column.firstChild);
        this.adoptDarkScheme();
        if (this.resizeObserver !== null) this.resizeObserver.observe(this.root);
        window.addEventListener('resize', this.onResize);
        document.body.dataset.violetGrid = 'on';
        if (!this.mounted) {
          this.mounted = true;
          this.renderer.start();
        }
      }

      adoptDarkScheme() {
        if (this.schemeCaptured) return;
        this.schemeCaptured = true;
        this.savedDark = document.body.hasAttribute('data-ds-dark-theme');
        this.savedColorScheme = document.documentElement.style.colorScheme;
        document.body.setAttribute('data-ds-dark-theme', '');
        document.documentElement.style.colorScheme = 'dark';
      }

      restoreDarkScheme() {
        if (!this.schemeCaptured) return;
        this.schemeCaptured = false;
        document.body.toggleAttribute('data-ds-dark-theme', this.savedDark);
        if (this.savedColorScheme === '') document.documentElement.style.removeProperty('color-scheme');
        else document.documentElement.style.colorScheme = this.savedColorScheme;
      }

      dispose() {
        this.unsubscribe();
        this.placed.disconnect();
        window.removeEventListener('resize', this.onResize);
        if (this.resizeObserver !== null) this.resizeObserver.disconnect();
        this.renderer.dispose();
        this.root.remove();
        delete document.body.dataset.violetGrid;
        this.restoreDarkScheme();
      }
    }

    // Invisible slot occupant that republishes the session's running state.
    function BusyBridge(props) {
      const running = props.useSessionStatus((snapshot) => {
        const status = snapshot.get(props.sessionId);
        return status !== undefined && status.running === true;
      });
      React.useEffect(() => {
        setBusy(running);
        return () => setBusy(false);
      }, [running]);
      return null;
    }

    function SettingsPanel(props) {
      const translate = (key) => {
        if (typeof props.t === 'function') {
          const value = props.t(key);
          if (typeof value === 'string' && value.length > 0 && value !== key) return value;
        }
        return LOCALE.zh[key] || key;
      };
      const [ratio, setLocalRatio] = React.useState(state.ratio);
      React.useEffect(() => subscribe((next) => setLocalRatio(next)), []);
      const squares = ratio;
      const glyphs = 100 - ratio;
      return h('section', { className: 'vg-panel' }, [
        h('header', { className: 'vg-panel__head', key: 'head' }, [
          h('div', { className: 'vg-panel__glyph', key: 'glyph', 'aria-hidden': true }, [
            h('span', { key: 'a' }), h('span', { key: 'b' }), h('span', { key: 'c' }), h('span', { key: 'd' }),
          ]),
          h('div', { key: 'copy' }, [
            h('h3', { className: 'vg-panel__title', key: 'title' }, translate('panel.title')),
            h('p', { className: 'vg-panel__desc', key: 'desc' }, translate('panel.desc')),
          ]),
        ]),
        h('div', { className: 'vg-panel__row', key: 'row' }, [
          h('span', { className: 'vg-panel__tag', key: 'left' }, translate('panel.squares') + ' ' + squares + '%'),
          h('input', {
            key: 'range',
            className: 'vg-panel__range',
            type: 'range',
            min: 0,
            max: 100,
            step: 1,
            value: ratio,
            'aria-label': translate('panel.ratioAria'),
            onChange: (event) => setRatio(event.target.value),
          }),
          h('span', { className: 'vg-panel__tag', key: 'right' }, translate('panel.chars') + ' ' + glyphs + '%'),
        ]),
        h('div', { className: 'vg-panel__meta', key: 'meta' }, [
          h('span', { className: 'vg-panel__hint', key: 'hint' }, translate('panel.hint')),
          h('button', {
            key: 'reset',
            type: 'button',
            className: 'vg-panel__reset',
            onClick: () => setRatio(DEFAULT_RATIO),
          }, translate('panel.reset')),
        ]),
      ]);
    }

    function apply(ctx) {
      const style = document.createElement('style');
      style.dataset.plugin = PACKAGE_ID;
      style.textContent = CSS;
      document.head.appendChild(style);
      if (typeof ctx.effect === 'function') {
        ctx.effect(() => () => style.remove(), 'violet-grid: theme styles');
      } else if (typeof ctx.on === 'function') {
        ctx.on('dispose', () => style.remove());
      }

      if (ctx.locale && typeof ctx.locale.register === 'function') {
        ctx.effect(() => ctx.locale.register(PACKAGE_ID, LOCALE), 'violet-grid: locale');
      }

      const backdrop = new Backdrop();
      if (typeof ctx.effect === 'function') {
        ctx.effect(() => () => backdrop.dispose(), 'violet-grid: backdrop');
      }

      const translate = ctx.locale && typeof ctx.locale.bind === 'function'
        ? ctx.locale.bind(PACKAGE_ID)
        : undefined;

      ctx.slots.inject('plugins.bundle.config', () => ctx.slots.register({
        name: 'plugins.bundle.config',
        key: PACKAGE_ID,
        locale: PACKAGE_ID,
        inject: () => ({ t: translate }),
      }, SettingsPanel));

      ctx.slots.inject('conversation.composer.dock', () => ctx.slots.register({
        name: 'conversation.composer.dock',
        id: 'violet-grid-busy-bridge',
        order: 20,
      }, BusyBridge));
    }

    return {
      inject: ['slots', 'locale'],
      apply,
    };
  },
});
