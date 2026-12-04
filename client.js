/**
 * Violet Grid — a digital "small squares + hex glyphs" theme for DSH.
 *
 * The theme owns two things:
 *   1. an overlay canvas painted inside the conversation column;
 *   2. the DSH colour tokens, remapped to a deep violet palette.
 *
 * The square/glyph mix is a single setting (0 = all glyphs, 100 = all
 * squares) persisted in localStorage and editable from the bundle page
 * (`plugins.bundle.config`, keyed by the package name).
 */
window.__ModuleLoader__.load({
  id: '@local/dsh-client-violet-grid',
  factory(require) {
    const React = require('react');
    const h = React.createElement;

    const PACKAGE_ID = '@local/dsh-client-violet-grid';
    const STORAGE_KEY = 'dsh.violet-grid.v1';
    const DEFAULT_RATIO = 50;

    const LOCALE = {
      zh: {
        'panel.title': '暗紫数码方格',
        'panel.desc': '背景由小方格与十六进制字符拼成，拖动滑杆调整两者的比例。',
        'panel.squares': '方格',
        'panel.chars': '字符',
        'panel.ratioAria': '方格与字符的比例',
        'panel.hint': '改动即时生效，并保存在本机浏览器里。',
        'panel.reset': '恢复五五开',
      },
      en: {
        'panel.title': 'Violet Grid',
        'panel.desc': 'The backdrop mixes small squares with hex glyphs; drag the slider to set the mix.',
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
      '    radial-gradient(1100px 720px at 78% 58%, rgba(96, 58, 176, 0.30), transparent 68%),',
      '    radial-gradient(900px 600px at 18% 12%, rgba(62, 36, 122, 0.20), transparent 70%),',
      '    linear-gradient(135deg, #09050f 0%, #120a20 55%, #170d28 100%) !important;',
      '  --dsw-alias-bg-base: transparent !important;',
      '  --dsw-alias-bg-layer-1: rgba(26, 16, 43, 0.72) !important;',
      '  --dsw-alias-bg-layer-2: rgba(37, 24, 60, 0.78) !important;',
      '  --dsw-alias-bg-layer-3: rgba(49, 33, 78, 0.82) !important;',
      '  --dsw-alias-bg-overlay: rgba(15, 9, 26, 0.96) !important;',
      '  --dsw-specific-sidebar-fill: rgba(15, 9, 26, 0.88) !important;',
      '  --dsw-alias-label-primary: #f0e9ff !important;',
      '  --dsw-alias-label-primary-dimmed: #e3d8ff !important;',
      '  --dsw-alias-label-secondary: #b8a6dd !important;',
      '  --dsw-alias-label-tertiary: #8b78b4 !important;',
      '  --dsw-alias-label-caption: #8b78b4 !important;',
      '  --dsw-alias-label-primary-inverted: #14101f !important;',
      '  --dsw-alias-border-l1: rgba(164, 134, 230, 0.22) !important;',
      '  --dsw-alias-border-l2-darkmode-thin: rgba(164, 134, 230, 0.30) !important;',
      '  --dsw-alias-border-l2: rgba(164, 134, 230, 0.36) !important;',
      '  --dsw-alias-border-l3: rgba(164, 134, 230, 0.46) !important;',
      '  --dsw-alias-brand-primary: #8a5cf6 !important;',
      '  --dsw-alias-brand-text: #f0e9ff !important;',
      '  --dsw-alias-brand-primary-new-colorprimary-new-color: #8a5cf6 !important;',
      '  --dsw-alias-button-primary-fill: #7548e8 !important;',
      '  --dsw-alias-button-primary-hover: #8f68ff !important;',
      '  --dsw-alias-button-info-fill: #8a5cf6 !important;',
      '  --dsw-alias-button-info-hover: #a37dff !important;',
      '  --dsw-alias-state-business-primary: #a37dff !important;',
      '  --dsw-alias-state-error-primary: #ff6e9c !important;',
      '  --dsw-alias-state-success-primary: #5fe0c0 !important;',
      '  --dsw-alias-state-warn-primary: #ffc46b !important;',
      '  --dsw-alias-state-idle-primary: #7c6aa6 !important;',
      '  --dsw-alias-interactive-bg-hover: rgba(138, 92, 246, 0.16) !important;',
      '  --dsw-alias-interactive-bg-active: rgba(138, 92, 246, 0.24) !important;',
      '  --dsw-alias-interactive-bg-hover-solid: rgba(49, 33, 78, 0.92) !important;',
      '  --dsw-alias-button-elevated-fill: rgba(37, 24, 60, 0.95) !important;',
      '  --dsw-alias-button-floating-fill: rgba(49, 33, 78, 0.95) !important;',
      '  --dsw-alias-button-floating-hover: rgba(66, 46, 102, 0.98) !important;',
      '  --dsw-alias-bg-module-platform: rgba(37, 24, 60, 0.90) !important;',
      '  --dsw-alias-bg-multi-select: rgba(49, 33, 78, 0.90) !important;',
      '  --dsw-alias-bg-document-preview: rgba(26, 16, 43, 0.90) !important;',
      '  --dsw-specific-bubble: rgba(52, 34, 88, 0.82) !important;',
      '  --dsw-specific-input-major: rgba(20, 12, 34, 0.84) !important;',
      '  --dsw-specific-menu: rgba(32, 21, 52, 0.97) !important;',
      '  --dsw-specific-selector: rgba(37, 24, 60, 0.94) !important;',
      '  --dsw-menu-surface-fill: rgba(32, 21, 52, 0.97) !important;',
      '  --dsw-alias-menu-icon: #b8a6dd !important;',
      '  --dsw-alias-menu-group-header-fill: rgba(49, 33, 78, 0.80) !important;',
      '  --dsw-alias-markdown-citation: rgba(37, 24, 60, 0.88) !important;',
      '  --dsw-alias-markdown-code-block-banner: rgba(26, 16, 43, 0.92) !important;',
      '  --dsw-alias-markdown-code-block: rgba(20, 12, 34, 0.92) !important;',
      '  --dsw-alias-markdown-code-segment-selected: rgba(49, 33, 78, 0.95) !important;',
      '  --dsw-alias-markdown-code-segment-unselected: rgba(26, 16, 43, 0.92) !important;',
      '  --dsw-alias-markdown-inline-code: rgba(49, 33, 78, 0.95) !important;',
      '  --dsw-alias-markdown-placeholder: rgba(26, 16, 43, 0.92) !important;',
      '  --dsw-alias-markdown-tag: rgba(49, 33, 78, 0.95) !important;',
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
      '  background: #0b0614 !important;',
      '}',
      '.vg-backdrop {',
      '  position: absolute;',
      '  z-index: 0;',
      '  inset: 0;',
      '  overflow: hidden;',
      '  pointer-events: none;',
      '  background: #0b0614;',
      '}',
      '.vg-backdrop__canvas {',
      '  position: absolute;',
      '  inset: 0;',
      '  display: block;',
      '  width: 100%;',
      '  height: 100%;',
      '}',
      '.vg-backdrop__scan {',
      '  position: absolute;',
      '  left: 0;',
      '  right: 0;',
      '  top: -34%;',
      '  height: 34%;',
      '  background: linear-gradient(180deg, transparent, rgba(170, 120, 255, 0.05) 38%, rgba(196, 158, 255, 0.10) 50%, rgba(170, 120, 255, 0.05) 62%, transparent);',
      '  animation: vg-scan 12s linear infinite;',
      '}',
      '@keyframes vg-scan {',
      '  0% { transform: translateY(0); }',
      '  100% { transform: translateY(400%); }',
      '}',
      '@media (prefers-reduced-motion: reduce) {',
      '  .vg-backdrop__scan { display: none; animation: none; }',
      '}',
      '.vg-panel {',
      '  margin: 14px 0 6px;',
      '  padding: 18px 20px 16px;',
      '  border: 1px solid rgba(164, 134, 230, 0.24);',
      '  border-radius: 14px;',
      '  background: linear-gradient(150deg, rgba(39, 25, 64, 0.82), rgba(18, 11, 31, 0.88));',
      '  color: var(--dsw-alias-label-primary, #f0e9ff);',
      '  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.04);',
      '}',
      '.vg-panel__head { display: flex; gap: 14px; align-items: flex-start; }',
      '.vg-panel__glyph { display: grid; grid-template-columns: repeat(2, 9px); gap: 4px; padding-top: 4px; }',
      '.vg-panel__glyph span { display: block; width: 9px; height: 9px; background: #8a5cf6; box-shadow: 0 0 9px rgba(138, 92, 246, 0.65); }',
      '.vg-panel__glyph span:nth-child(2) { background: transparent; border: 1px solid #8a5cf6; box-shadow: none; }',
      '.vg-panel__glyph span:nth-child(3) { background: transparent; border: 1px solid rgba(138, 92, 246, 0.55); box-shadow: none; }',
      '.vg-panel__title { margin: 0; font-size: 14px; line-height: 20px; letter-spacing: 0.02em; }',
      '.vg-panel__desc { margin: 4px 0 0; font-size: 12px; line-height: 18px; color: var(--dsw-alias-label-secondary, #b8a6dd); }',
      '.vg-panel__row { display: flex; align-items: center; gap: 12px; margin-top: 16px; }',
      '.vg-panel__tag { flex: none; min-width: 66px; font-family: "Cascadia Code", "Consolas", monospace; font-size: 12px; color: var(--dsw-alias-label-secondary, #b8a6dd); }',
      '.vg-panel__tag + .vg-panel__tag { text-align: right; }',
      '.vg-panel__range { flex: 1 1 auto; accent-color: #8a5cf6; height: 4px; cursor: pointer; }',
      '.vg-panel__range::-webkit-slider-runnable-track { height: 4px; border-radius: 2px; background: linear-gradient(90deg, #8a5cf6, #c4a4ff); }',
      '.vg-panel__range::-webkit-slider-thumb { -webkit-appearance: none; appearance: none; width: 16px; height: 16px; margin-top: -6px; border: 2px solid #c4a4ff; border-radius: 50%; background: #1b102c; box-shadow: 0 0 10px rgba(138, 92, 246, 0.8); }',
      '.vg-panel__range::-moz-range-track { height: 4px; border-radius: 2px; background: linear-gradient(90deg, #8a5cf6, #c4a4ff); }',
      '.vg-panel__range::-moz-range-thumb { width: 14px; height: 14px; border: 2px solid #c4a4ff; border-radius: 50%; background: #1b102c; box-shadow: 0 0 10px rgba(138, 92, 246, 0.8); }',
      '.vg-panel__meta { display: flex; align-items: center; justify-content: space-between; gap: 12px; margin-top: 12px; }',
      '.vg-panel__hint { font-size: 11px; line-height: 16px; color: var(--dsw-alias-label-tertiary, #8b78b4); }',
      '.vg-panel__reset { flex: none; padding: 0; border: 0; background: none; font-size: 12px; line-height: 18px; color: var(--dsw-alias-brand-primary, #8a5cf6); cursor: pointer; }',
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

    const GLYPHS = '0123456789ABCDEFHJKLMNPRSTUVWXYZ<>/\\|+=*#';
    const CELL = 24;

    function hash2(x, y, seed) {
      let n = Math.imul(x + 1, 0x27d4eb2d) ^ Math.imul(y + 1, 0x165667b1) ^ Math.imul(seed + 1, 0x9e3779b1);
      n = Math.imul(n ^ (n >>> 15), 0x85ebca6b);
      n = Math.imul(n ^ (n >>> 13), 0xc2b2ae35);
      n ^= n >>> 16;
      return (n >>> 0) / 4294967296;
    }

    function paint(canvas, ratio) {
      const width = canvas.clientWidth;
      const height = canvas.clientHeight;
      if (width < 2 || height < 2) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(1, Math.round(width * dpr));
      canvas.height = Math.max(1, Math.round(height * dpr));
      const context = canvas.getContext('2d');
      if (context === null) return;
      context.setTransform(dpr, 0, 0, dpr, 0, 0);

      const base = context.createLinearGradient(0, 0, width, height);
      base.addColorStop(0, '#0a0512');
      base.addColorStop(0.55, '#140b24');
      base.addColorStop(1, '#1b0f2e');
      context.fillStyle = base;
      context.fillRect(0, 0, width, height);

      const haze = context.createRadialGradient(
        width * 0.72, height * 0.62, 0,
        width * 0.72, height * 0.62, Math.max(width, height) * 0.72,
      );
      haze.addColorStop(0, 'rgba(124, 74, 214, 0.22)');
      haze.addColorStop(0.55, 'rgba(73, 38, 130, 0.10)');
      haze.addColorStop(1, 'rgba(0, 0, 0, 0)');
      context.fillStyle = haze;
      context.fillRect(0, 0, width, height);

      const shade = context.createLinearGradient(0, 0, 0, height);
      shade.addColorStop(0, 'rgba(5, 2, 10, 0.46)');
      shade.addColorStop(0.5, 'rgba(5, 2, 10, 0.12)');
      shade.addColorStop(1, 'rgba(5, 2, 10, 0.40)');
      context.fillStyle = shade;
      context.fillRect(0, 0, width, height);

      const columns = Math.ceil(width / CELL) + 1;
      const rows = Math.ceil(height / CELL) + 1;
      const squareChance = ratio / 100;
      context.textAlign = 'center';
      context.textBaseline = 'middle';

      for (let row = 0; row < rows; row += 1) {
        for (let column = 0; column < columns; column += 1) {
          const x = column * CELL + CELL / 2;
          const y = row * CELL + CELL / 2;
          if (hash2(column, row, 11) < squareChance) {
            const hollow = hash2(column, row, 83) < 0.30;
            const size = 3 + hash2(column, row, 23) * 4.6;
            const alpha = 0.16 + hash2(column, row, 31) * 0.48;
            const hot = hash2(column, row, 43) > 0.92;
            const ink = hot ? 'rgba(222, 196, 255, ' : 'rgba(146, 102, 226, ';
            context.fillStyle = ink + alpha.toFixed(3) + ')';
            context.strokeStyle = ink + alpha.toFixed(3) + ')';
            if (hot) {
              context.shadowColor = 'rgba(168, 118, 255, 0.85)';
              context.shadowBlur = 6;
            }
            if (hollow) {
              context.lineWidth = 1;
              context.strokeRect(x - size / 2, y - size / 2, size, size);
            } else {
              context.fillRect(x - size / 2, y - size / 2, size, size);
            }
            context.shadowBlur = 0;
          } else {
            const glyph = GLYPHS.charAt(Math.floor(hash2(column, row, 57) * GLYPHS.length));
            const size = 9 + hash2(column, row, 61) * 3.4;
            const alpha = 0.07 + hash2(column, row, 67) * 0.22;
            const hot = hash2(column, row, 71) > 0.94;
            context.font = '600 ' + size.toFixed(1) + 'px "Cascadia Code", "Consolas", "SFMono-Regular", monospace';
            context.fillStyle = hot ? 'rgba(212, 182, 255, ' + (alpha + 0.12).toFixed(3) + ')' : 'rgba(150, 122, 196, ' + alpha.toFixed(3) + ')';
            if (hot) {
              context.shadowColor = 'rgba(176, 128, 255, 0.8)';
              context.shadowBlur = 4;
            }
            context.fillText(glyph, x, y);
            context.shadowBlur = 0;
          }
        }
      }
    }

    const COLUMN_SELECTORS = ['[data-pane="conversation"]', '[class*="centerCol"]'];

    function findColumn() {
      for (const selector of COLUMN_SELECTORS) {
        const column = document.querySelector(selector);
        if (column !== null) return column;
      }
      return null;
    }

    class Backdrop {
      constructor() {
        this.root = document.createElement('div');
        this.root.className = 'vg-backdrop';
        this.root.dataset.plugin = PACKAGE_ID;
        this.root.setAttribute('aria-hidden', 'true');
        this.canvas = document.createElement('canvas');
        this.canvas.className = 'vg-backdrop__canvas';
        this.root.appendChild(this.canvas);
        const scan = document.createElement('div');
        scan.className = 'vg-backdrop__scan';
        this.root.appendChild(scan);

        this.mounted = false;
        this.unsubscribe = subscribe(() => this.repaint());
        this.onResize = () => this.repaint();

        this.placed = new MutationObserver(() => this.mount());
        this.placed.observe(document.body, { childList: true, subtree: true });

        this.resizeObserver = typeof ResizeObserver === 'function'
          ? new ResizeObserver(() => this.repaint())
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
          this.repaint();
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

      repaint() {
        if (!this.mounted || !this.root.isConnected) return;
        paint(this.canvas, state.ratio);
      }

      dispose() {
        this.unsubscribe();
        this.placed.disconnect();
        window.removeEventListener('resize', this.onResize);
        if (this.resizeObserver !== null) this.resizeObserver.disconnect();
        this.root.remove();
        delete document.body.dataset.violetGrid;
        this.restoreDarkScheme();
      }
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
    }

    return {
      inject: ['slots', 'locale'],
      apply,
    };
  },
});
