/**
 * Violet Grid — a living digital-grid theme for DSH.
 *
 * The theme owns three things:
 *   1. an animated canvas backdrop inside the conversation column, painted
 *      from a drifting noise field: small squares and hex glyphs whose
 *      brightness breathes and parts around the pointer;
 *   2. the DSH colour tokens, remapped to a deep, muted violet palette;
 *   3. a ratio slider (0 = all glyphs, 100 = all squares) on the bundle page;
 *   4. a speed slider for the default flow rate;
 *   5. a busier variant of the field while any session is running, accelerated
 *      by the session's reasoning effort (off×2, low×3, high×4, max×5).
 */
window.__ModuleLoader__.load({
  id: '@local/dsh-client-violet-grid',
  factory(require) {
    const React = require('react');
    const h = React.createElement;

    const PACKAGE_ID = '@local/dsh-client-violet-grid';
    const STORAGE_KEY = 'dsh.violet-grid.v1';
    const DEFAULT_RATIO = 50;
    const DEFAULT_SPEED = 100;
    const MIN_SPEED = 25;
    const MAX_SPEED = 200;
    const MOTION_QUERY = '(prefers-reduced-motion: reduce)';
    // How much the field speeds up while the agent is thinking, per effort level.
    const EFFORT_FACTOR = { off: 2, low: 3, medium: 3.5, high: 4, max: 5 };

    // Live "the agent is running" signal. BusyBridge publishes it from the
    // session status hook; every backdrop renderer consumes it each frame.
    const busy = { running: false };
    const busyListeners = new Set();
    const setBusy = (running) => {
      if (busy.running === running) return;
      busy.running = running;
      for (const listener of busyListeners) listener(running);
    };
    // Reasoning effort of the session that belongs to the attached conversation.
    const reasoning = { effort: 'default' };
    let modelDirectories = null;

    function readReasoningEffort(sessionId) {
      if (modelDirectories === null || typeof modelDirectories.directoryFor !== 'function') return 'default';
      try {
        const directory = modelDirectories.directoryFor(sessionId);
        const current = directory.store.getSnapshot().current;
        return current !== null && current !== undefined && typeof current.reasoningEffort === 'string'
          ? current.reasoningEffort
          : 'default';
      } catch (error) {
        return 'default';
      }
    }

    function watchReasoningEffort(sessionId, onChange) {
      if (modelDirectories === null || typeof modelDirectories.directoryFor !== 'function') return () => {};
      try {
        const directory = modelDirectories.directoryFor(sessionId);
        const unsubscribe = directory.store.subscribe(() => onChange(readReasoningEffort(sessionId)));
        return typeof unsubscribe === 'function' ? unsubscribe : () => {};
      } catch (error) {
        return () => {};
      }
    }

    const LOCALE = {
      zh: {
        'panel.title': '暗紫数码方格',
        'panel.desc': '背景由小方格与十六进制字符拼成，会持续向下流动；鼠标移动会把附近的方格和字符向两边挤开。有任务运行时背景会变亮，并按思考强度加速。拖动滑杆调整比例与流动速度。',
        'panel.squares': '方格',
        'panel.chars': '字符',
        'panel.ratioAria': '方格与字符的比例',
        'panel.speed': '速度',
        'panel.speedAria': '默认流动速度',
        'panel.color': '背景色',
        'panel.colorAria': '选择背景颜色',
        'panel.transparent': '透明',
        'panel.hint': '改动即时生效，并保存在本机浏览器里。忙碌时按思考强度再加速（off×2、low×3、high×4、max×5）。',
        'panel.reset': '恢复五五开',
      },
      en: {
        'panel.title': 'Violet Grid',
        'panel.desc': 'The backdrop mixes small squares with hex glyphs that stream downward and parts around the pointer. While a task is running it brightens and speeds up with the reasoning effort. Drag the sliders to set the mix and the flow rate.',
        'panel.squares': 'Squares',
        'panel.chars': 'Glyphs',
        'panel.ratioAria': 'Squares to glyphs ratio',
        'panel.speed': 'Speed',
        'panel.speedAria': 'Default flow speed',
        'panel.color': 'Backdrop',
        'panel.colorAria': 'Pick the background color',
        'panel.transparent': 'Transparent',
        'panel.hint': 'Changes apply immediately and are saved in this browser. Busy sessions accelerate by reasoning effort (off×2, low×3, high×4, max×5).',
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
      '  background: transparent;',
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
      '.vg-panel__color { flex: 0 0 118px; height: 24px; padding: 0; border: 1px solid var(--dsw-alias-border-l2, rgba(150, 124, 214, 0.32)); border-radius: 8px; background: transparent; cursor: pointer; }',
      '.vg-panel__color::-webkit-color-swatch-wrapper { padding: 3px; }',
      '.vg-panel__color::-webkit-color-swatch { border: 0; border-radius: 5px; }',
      '.vg-panel__color::-moz-color-swatch { border: 0; border-radius: 5px; }',
      '.vg-panel__swatches { display: inline-flex; flex: 1 1 auto; gap: 5px; justify-content: flex-end; }',
      '.vg-panel__swatch { width: 20px; height: 20px; padding: 0; border: 1px solid var(--dsw-alias-border-l2, rgba(150, 124, 214, 0.32)); border-radius: 6px; cursor: pointer; }',
      '.vg-panel__swatch.is-active { outline: 2px solid rgba(167, 139, 250, 0.85); outline-offset: 1px; }',
      '.vg-panel__swatch[data-transparent="true"] { background: repeating-conic-gradient(#2c2540 0% 25%, #171320 0% 50%) 0 0 / 9px 9px; }',
      '.vg-whale { display: flex; justify-content: center; align-items: flex-end; height: 56px; pointer-events: none; }',
      '.vg-whale__bob { animation: vg-whale-bob 2.8s ease-in-out infinite; will-change: transform; }',
      '.vg-whale__canvas { width: 96px; height: auto; image-rendering: pixelated; pointer-events: auto; cursor: grab; transform-origin: 50% 100%; transition: transform 0.3s cubic-bezier(0.22, 0.9, 0.32, 1.35); filter: drop-shadow(0 0 8px rgba(77, 125, 255, 0.35)); }',
      '.vg-whale__canvas:active { cursor: grabbing; }',
      '@keyframes vg-whale-bob { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(-3px); } }',
    ].join('\n');

    const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

    /* ------------------------------------------------------------------ */
    /* palette: every colour below is derived from one background colour  */
    /* ------------------------------------------------------------------ */

    const DEFAULT_COLOR = '#0b0614';
    const PRESET_COLORS = [
      { value: DEFAULT_COLOR, label: '紫罗兰' },
      { value: '#071426', label: '深蓝' },
      { value: '#160a18', label: '暗粉' },
      { value: '#06140e', label: '墨绿' },
      { value: '#170d07', label: '暖棕' },
      { value: 'transparent', label: '透明' },
    ];

    function rgbOf(color) {
      const hex = color.slice(1);
      return [parseInt(hex.slice(0, 2), 16), parseInt(hex.slice(2, 4), 16), parseInt(hex.slice(4, 6), 16)];
    }

    function hslOf(color) {
      const [r, g, b] = rgbOf(color).map((value) => value / 255);
      const max = Math.max(r, g, b);
      const min = Math.min(r, g, b);
      const lightness = (max + min) / 2;
      if (max === min) return { h: 0, s: 0, l: lightness * 100 };
      const delta = max - min;
      const saturation = lightness > 0.5 ? delta / (2 - max - min) : delta / (max + min);
      let hue;
      if (max === r) hue = (g - b) / delta + (g < b ? 6 : 0);
      else if (max === g) hue = (b - r) / delta + 2;
      else hue = (r - g) / delta + 4;
      return { h: hue * 60, s: saturation * 100, l: lightness * 100 };
    }

    function hslCss(hue, saturation, lightness, alpha) {
      const h = (((hue % 360) + 360) % 360).toFixed(1);
      const s = clamp(saturation, 0, 100).toFixed(1);
      const l = clamp(lightness, 0, 100).toFixed(1);
      return alpha === undefined ? 'hsl(' + h + ' ' + s + '% ' + l + '%)' : 'hsl(' + h + ' ' + s + '% ' + l + '% / ' + alpha + ')';
    }

    function makePalette(color) {
      const transparent = color === 'transparent';
      const { h, s, l } = transparent ? { h: 268, s: 42, l: 12 } : hslOf(color);
      const sat = Math.max(20, s);
      const lum = Math.max(4, l);
      const inkSat = Math.max(34, sat * 0.86);
      return {
        transparent,
        ink: hslCss(h + 8, inkSat * 0.78, Math.min(66, lum + 36)),
        hot: hslCss(h + 12, inkSat, Math.min(82, lum + 52)),
        sqInk: hslCss(h + 6, inkSat * 0.88, Math.min(64, lum + 34)),
        sqHot: hslCss(h + 10, inkSat, Math.min(80, lum + 48)),
        bg1: transparent ? 'rgba(0, 0, 0, 0)' : hslCss(h, sat, Math.max(3, lum - 4)),
        bg2: transparent ? 'rgba(0, 0, 0, 0)' : hslCss(h, sat, lum),
        bg3: transparent ? 'rgba(0, 0, 0, 0)' : hslCss(h, sat, Math.min(26, lum + 5)),
        haze: (alpha, light) => hslCss(h + 8, Math.max(36, sat), light, alpha),
      };
    }

    function themeCss(color) {
      const { h, s, l } = hslOf(color);
      const sat = Math.max(18, s);
      const lum = Math.max(4, l);
      const palette = makePalette(color);
      const brand = hslCss(h + 8, 68, 62);
      const labelPrimary = hslCss(h + 10, 22, 93);
      const labelSecondary = hslCss(h + 10, 20, 73);
      const labelTertiary = hslCss(h + 10, 18, 56);
      const lines = [
        'body[data-violet-grid="on"] {',
        '  color-scheme: dark;',
        '  background:',
        '    radial-gradient(1100px 720px at 78% 58%, ' + palette.haze(0.18, Math.min(60, lum + 34)) + ', transparent 68%),',
        '    radial-gradient(900px 600px at 18% 12%, ' + palette.haze(0.12, Math.min(50, lum + 26)) + ', transparent 70%),',
        '    linear-gradient(135deg, ' + palette.bg1 + ' 0%, ' + palette.bg2 + ' 55%, ' + palette.bg3 + ' 100%) !important;',
        '  --dsw-alias-bg-base: transparent !important;',
        '  --dsw-alias-bg-layer-1: ' + hslCss(h, sat * 0.9, lum + 11, 0.74) + ' !important;',
        '  --dsw-alias-bg-layer-2: ' + hslCss(h, sat * 0.9, lum + 16, 0.80) + ' !important;',
        '  --dsw-alias-bg-layer-3: ' + hslCss(h, sat * 0.9, lum + 21, 0.84) + ' !important;',
        '  --dsw-alias-bg-overlay: ' + hslCss(h, sat, Math.max(3, lum + 1), 0.96) + ' !important;',
        '  --dsw-specific-sidebar-fill: ' + hslCss(h, sat, Math.max(3, lum + 1), 0.90) + ' !important;',
        '  --dsw-alias-label-primary: ' + labelPrimary + ' !important;',
        '  --dsw-alias-label-primary-dimmed: ' + hslCss(h + 10, 22, 88) + ' !important;',
        '  --dsw-alias-label-secondary: ' + labelSecondary + ' !important;',
        '  --dsw-alias-label-tertiary: ' + labelTertiary + ' !important;',
        '  --dsw-alias-label-caption: ' + labelTertiary + ' !important;',
        '  --dsw-alias-label-primary-inverted: ' + hslCss(h, 30, 8) + ' !important;',
        '  --dsw-alias-border-l1: ' + hslCss(h + 8, sat * 0.8, 66, 0.20) + ' !important;',
        '  --dsw-alias-border-l2-darkmode-thin: ' + hslCss(h + 8, sat * 0.8, 66, 0.26) + ' !important;',
        '  --dsw-alias-border-l2: ' + hslCss(h + 8, sat * 0.8, 66, 0.32) + ' !important;',
        '  --dsw-alias-border-l3: ' + hslCss(h + 8, sat * 0.8, 66, 0.42) + ' !important;',
        '  --dsw-alias-brand-primary: ' + brand + ' !important;',
        '  --dsw-alias-brand-text: ' + labelPrimary + ' !important;',
        '  --dsw-alias-brand-primary-new-colorprimary-new-color: ' + brand + ' !important;',
        '  --dsw-alias-button-primary-fill: ' + hslCss(h + 8, 62, 54) + ' !important;',
        '  --dsw-alias-button-primary-hover: ' + hslCss(h + 8, 66, 62) + ' !important;',
        '  --dsw-alias-button-info-fill: ' + brand + ' !important;',
        '  --dsw-alias-button-info-hover: ' + hslCss(h + 8, 72, 68) + ' !important;',
        '  --dsw-alias-state-business-primary: ' + hslCss(h + 8, 72, 68) + ' !important;',
        '  --dsw-alias-state-error-primary: #ff6e9c !important;',
        '  --dsw-alias-state-success-primary: #5fe0c0 !important;',
        '  --dsw-alias-state-warn-primary: #ffc46b !important;',
        '  --dsw-alias-state-idle-primary: ' + hslCss(h, 26, 56) + ' !important;',
        '  --dsw-alias-interactive-bg-hover: ' + hslCss(h + 8, 70, 62, 0.14) + ' !important;',
        '  --dsw-alias-interactive-bg-active: ' + hslCss(h + 8, 70, 62, 0.22) + ' !important;',
        '  --dsw-alias-interactive-bg-hover-solid: ' + hslCss(h, sat, lum + 21, 0.92) + ' !important;',
        '  --dsw-alias-button-elevated-fill: ' + hslCss(h, sat, lum + 16, 0.95) + ' !important;',
        '  --dsw-alias-button-floating-fill: ' + hslCss(h, sat, lum + 21, 0.95) + ' !important;',
        '  --dsw-alias-button-floating-hover: ' + hslCss(h, sat, lum + 25, 0.98) + ' !important;',
        '  --dsw-alias-bg-module-platform: ' + hslCss(h, sat * 0.9, lum + 16, 0.90) + ' !important;',
        '  --dsw-alias-bg-multi-select: ' + hslCss(h, sat * 0.9, lum + 21, 0.90) + ' !important;',
        '  --dsw-alias-bg-document-preview: ' + hslCss(h, sat * 0.9, lum + 11, 0.90) + ' !important;',
        '  --dsw-specific-bubble: ' + hslCss(h, sat * 0.95, lum + 18, 0.80) + ' !important;',
        '  --dsw-specific-input-major: ' + hslCss(h, sat, lum + 6, 0.84) + ' !important;',
        '  --dsw-specific-menu: ' + hslCss(h, sat, lum + 14, 0.97) + ' !important;',
        '  --dsw-specific-selector: ' + hslCss(h, sat, lum + 16, 0.94) + ' !important;',
        '  --dsw-menu-surface-fill: ' + hslCss(h, sat, lum + 14, 0.97) + ' !important;',
        '  --dsw-alias-menu-icon: ' + labelSecondary + ' !important;',
        '  --dsw-alias-menu-group-header-fill: ' + hslCss(h, sat, lum + 21, 0.80) + ' !important;',
        '  --dsw-alias-markdown-citation: ' + hslCss(h, sat, lum + 16, 0.88) + ' !important;',
        '  --dsw-alias-markdown-code-block-banner: ' + hslCss(h, sat, lum + 11, 0.92) + ' !important;',
        '  --dsw-alias-markdown-code-block: ' + hslCss(h, sat, lum + 6, 0.92) + ' !important;',
        '  --dsw-alias-markdown-code-segment-selected: ' + hslCss(h, sat, lum + 21, 0.95) + ' !important;',
        '  --dsw-alias-markdown-code-segment-unselected: ' + hslCss(h, sat, lum + 11, 0.92) + ' !important;',
        '  --dsw-alias-markdown-inline-code: ' + hslCss(h, sat, lum + 21, 0.95) + ' !important;',
        '  --dsw-alias-markdown-placeholder: ' + hslCss(h, sat, lum + 11, 0.92) + ' !important;',
        '  --dsw-alias-markdown-tag: ' + hslCss(h, sat, lum + 21, 0.95) + ' !important;',
        '}',
        'body[data-violet-grid="on"] > [role="dialog"][aria-modal="true"][class*="_overlay"] {',
        '  background: ' + hslCss(h, sat, Math.max(3, lum + 1)) + ' !important;',
        '}',
      ];
      return lines.join('\n');
    }

    function readSettings() {
      try {
        const raw = window.localStorage.getItem(STORAGE_KEY);
        const parsed = raw === null ? null : JSON.parse(raw);
        const ratio = parsed === null ? NaN : Number(parsed.ratio);
        const speed = parsed === null ? NaN : Number(parsed.speed);
        const color = parsed === null ? '' : String(parsed.color || '');
        return {
          ratio: Number.isFinite(ratio) ? clamp(Math.round(ratio), 0, 100) : DEFAULT_RATIO,
          speed: Number.isFinite(speed) ? clamp(Math.round(speed), MIN_SPEED, MAX_SPEED) : DEFAULT_SPEED,
          color: /^#[0-9a-fA-F]{6}$/.test(color) ? color.toLowerCase() : (color === 'transparent' ? 'transparent' : DEFAULT_COLOR),
        };
      } catch (error) {
        return { ratio: DEFAULT_RATIO, speed: DEFAULT_SPEED, color: DEFAULT_COLOR };
      }
    }

    const initial = readSettings();
    const state = { ratio: initial.ratio, speed: initial.speed, color: initial.color };
    const listeners = new Set();

    function subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    }

    function persist() {
      try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify({
          ratio: state.ratio,
          speed: state.speed,
          color: state.color,
        }));
      } catch (error) {
        /* localStorage can be unavailable in hardened webviews; state still applies. */
      }
    }

    function emit() {
      for (const listener of listeners) {
        try {
          listener(state.ratio, state.speed, state.color);
        } catch (error) {
          console.error('[violet-grid] listener failed', error);
        }
      }
    }

    function setRatio(next) {
      const ratio = clamp(Math.round(Number(next)), 0, 100);
      if (!Number.isFinite(ratio) || ratio === state.ratio) return;
      state.ratio = ratio;
      persist();
      emit();
    }

    function setSpeed(next) {
      const speed = clamp(Math.round(Number(next)), MIN_SPEED, MAX_SPEED);
      if (!Number.isFinite(speed) || speed === state.speed) return;
      state.speed = speed;
      persist();
      emit();
    }

    function setColor(next) {
      const color = String(next || '').toLowerCase();
      if (!/^#[0-9a-fA-F]{6}$/.test(color) || color === state.color) return;
      state.color = color;
      persist();
      emit();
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

    function buildGlyphAtlas(palette) {
      const atlas = { base: [], hot: [] };
      for (let index = 0; index < GLYPHS.length; index += 1) {
        const glyph = GLYPHS.charAt(index);
        atlas.base.push(makeGlyphSprite(glyph, palette.ink));
        atlas.hot.push(makeGlyphSprite(glyph, palette.hot));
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
        this.palette = makePalette(state.color);
        this.atlas = buildGlyphAtlas(this.palette);
        this.ratio = state.ratio;
        this.pointer = { x: -9999, y: -9999, active: false };
        this.trail = [];
        this.particles = [];
        for (let index = 0; index < 44; index += 1) {
          this.particles.push({
            x: hash2(index, 3, 71),
            y: hash2(index, 9, 13),
            drift: (hash2(index, 11, 29) - 0.5) * 0.08,
            speed: 0.5 + hash2(index, 13, 31) * 0.9,
            size: 0.7 + hash2(index, 17, 37) * 1.8,
            phase: hash2(index, 19, 41) * Math.PI * 2,
            shoot: hash2(index, 23, 43) > 0.74,
          });
        }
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
          if (now - this.lastTrail > 30) {
            this.lastTrail = now;
            this.trail.push({ x, y, t: now, strength: 1 });
            if (this.trail.length > 8) this.trail.shift();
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

      setColor(color) {
        this.palette = makePalette(color);
        this.atlas = buildGlyphAtlas(this.palette);
        if (this.reduced) this.draw(performance.now());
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
              evolved: -1,
              flash: 0,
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
        const busyRunning = busy.running;
        const effortFactor = busyRunning ? (EFFORT_FACTOR[reasoning.effort] ?? 3) : 1;
        const st = t * (state.speed / 100);
        const squareChance = this.ratio / 100;
        const palette = this.palette;

        /* ground */
        const base = context.createLinearGradient(0, 0, width, height);
        base.addColorStop(0, palette.bg1);
        base.addColorStop(0.55, palette.bg2);
        base.addColorStop(1, palette.bg3);
        context.fillStyle = base;
        context.fillRect(0, 0, width, height);

        /* two drifting violet hazes */
        const hx1 = width * (0.68 + 0.06 * Math.sin(st * 0.11));
        const hy1 = height * (0.58 + 0.08 * Math.cos(st * 0.09));
        const haze1 = context.createRadialGradient(hx1, hy1, 0, hx1, hy1, Math.max(width, height) * 0.70);
        haze1.addColorStop(0, palette.haze(busy.running ? 0.15 : 0.10, busy.running ? 52 : 44));
        haze1.addColorStop(0.55, palette.haze(0.04, busy.running ? 38 : 32));
        haze1.addColorStop(1, 'rgba(0, 0, 0, 0)');
        context.fillStyle = haze1;
        context.fillRect(0, 0, width, height);

        const hx2 = width * (0.20 + 0.05 * Math.cos(st * 0.13 + 2.0));
        const hy2 = height * (0.30 + 0.06 * Math.sin(st * 0.10 + 1.2));
        const haze2 = context.createRadialGradient(hx2, hy2, 0, hx2, hy2, Math.max(width, height) * 0.55);
        haze2.addColorStop(0, busy.running ? palette.haze(0.10, 46) : palette.haze(0.06, 40));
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

        // drifting motes, and sparks that streak across while a session runs
        const motes = this.particles;
        for (let index = 0; index < motes.length; index += 1) {
          const mote = motes[index];
          const px = ((mote.x + st * mote.drift * 0.10) % 1 + 1) % 1;
          const py = ((mote.y + st * mote.speed * 0.06) % 1 + 1) % 1;
          const x = px * width;
          const y = py * height;
          const twinkle = 0.5 + 0.5 * Math.sin(st * (busyRunning ? 3.6 : 1.8) + mote.phase);
          if (mote.shoot && busyRunning) {
            const angle = st * 0.05 + mote.phase;
            const dx = Math.cos(angle) * 46;
            const dy = Math.sin(angle) * 22;
            const spark = context.createLinearGradient(x, y, x - dx, y - dy);
            spark.addColorStop(0, palette.hot);
            spark.addColorStop(1, 'rgba(0, 0, 0, 0)');
            context.strokeStyle = spark;
            context.lineWidth = mote.size;
            context.globalAlpha = 0.20 + twinkle * 0.30;
            context.beginPath();
            context.moveTo(x, y);
            context.lineTo(x - dx, y - dy);
            context.stroke();
          } else {
            context.fillStyle = palette.hot;
            context.globalAlpha = 0.10 + twinkle * 0.30;
            context.beginPath();
            context.arc(x, y, mote.size, 0, Math.PI * 2);
            context.fill();
          }
        }
        context.globalAlpha = 1;

        /* glyph cells */
        const cells = this.cells;
        const pointer = this.pointer;
        const trail = this.trail;
        const atlas = this.atlas;
        const span = this.rows * CELL;
        for (let index = 0; index < cells.length; index += 1) {
          const cell = cells[index];
          const baseX = cell.x;
          const columnPhase = (cell.column * 0.6180339887) % 1;
          const fall = st * (80 + columnPhase * 110) * effortFactor + columnPhase * span;
          const baseY = (cell.y + fall) % span;

          // slow breathing field: a drifting cloud modulates every cell
          const cloud = fbm2(
            cell.x * 0.0042 + st * (busyRunning ? 0.24 : 0.14),
            cell.y * 0.0045 - st * (busyRunning ? 0.18 : 0.10),
          );
          const flowWave = 0.85 + 0.15 * Math.sin(cell.x * 0.015 + cell.y * 0.008 - st * (busyRunning ? 4.6 : 2.6) + cell.phase * 0.5);
          const breath = 0.85 + 0.15 * Math.sin(st * (busyRunning ? 1.6 : 1.1) + cell.phase);
          const sweepSpeed = busyRunning ? 620 : 320;
          const sweepWidth = busyRunning ? 64 : 92;
          const sweepAlpha = busyRunning ? 0.38 : 0.26;
          const sweep = Math.exp(-Math.pow(((cell.x + cell.y) - ((st * sweepSpeed) % (width + height + 240))) / sweepWidth, 2));
          const sweep2 = busyRunning
            ? Math.exp(-Math.pow(((cell.x - cell.y + width) - ((st * sweepSpeed * 0.7) % (width + height + 240))) / sweepWidth, 2))
            : 0;
          const pulse = busyRunning ? 0.78 + 0.22 * Math.sin(st * 3.4) : 1;
          const band = Math.min(1, sweep + sweep2);
          // glyphs flash brighter for a moment whenever their character changes
          const evolving = Math.floor(st * (busyRunning ? 2.6 : 0.9) + cell.phase);
          if (cell.evolved === -1) {
            cell.evolved = evolving;
          } else if (cell.evolved !== evolving) {
            cell.evolved = evolving;
            cell.flash = 1;
          }
          cell.flash = Math.max(0, cell.flash * 0.90 - 0.008);
          // the sweep band lifts every cell it passes over
          let alpha = cell.alphaSeed * (0.30 + 0.70 * cloud) * breath * flowWave * (busyRunning ? 1.35 : 1)
            + band * sweepAlpha * pulse
            + band * 0.14
            + cell.flash * 0.22;
          if (busyRunning) {
            const clearance = (width + height) * 0.42;
            const ringRadius = Math.sqrt((cell.x - width / 2) * (cell.x - width / 2) + (cell.y - height / 2) * (cell.y - height / 2));
            alpha += Math.exp(-Math.pow((ringRadius - ((st * 260) % clearance)) / 40, 2)) * 0.30 * pulse;
          }

          // the pointer pushes cells away from itself along the drawn layout,
          // which keeps the parting an actual circle even while columns fall
          let offsetX = 0;
          let offsetY = 0;
          let glow = 0;
          let carve = 0;
          if (pointer.active) {
            const dx = baseX - pointer.x;
            const dy = baseY - pointer.y;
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
            const dx = baseX - point.x;
            const dy = baseY - point.y;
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
          const drawX = baseX + Math.max(-PUSH_MAX - 4, Math.min(PUSH_MAX + 4, offsetX));
          const drawY = baseY + Math.max(-PUSH_MAX - 4, Math.min(PUSH_MAX + 4, offsetY));
          alpha = alpha * (1 - carve * 0.62) + glow * (1 - carve * 0.55);

          if (alpha < 0.02) continue;
          context.globalAlpha = Math.min(0.85, alpha);

          if (cell.squareNoise < squareChance) {
            const size = cell.sizeSquare;
            const lit = cell.hot || band > 0.5 || cell.flash > 0.25;
            if (cell.hollow) {
              context.strokeStyle = lit ? palette.sqHot : palette.sqInk;
              context.lineWidth = 1;
              context.strokeRect(drawX - size / 2, drawY - size / 2, size, size);
            } else {
              context.fillStyle = lit ? palette.sqHot : palette.sqInk;
              context.fillRect(drawX - size / 2, drawY - size / 2, size, size);
            }
          } else {
            const glyphIndex = (cell.glyph + evolving) % atlas.base.length;
            const glyphSize = cell.sizeGlyph;
            const lit = cell.hot || cell.flash > 0.2 || band > 0.45;
            const sprite = lit ? atlas.hot[glyphIndex] : atlas.base[glyphIndex];
            context.drawImage(sprite, drawX - glyphSize / 2, drawY - glyphSize / 2, glyphSize, glyphSize);
          }
        }
        context.globalAlpha = 1;

        /* soft glow that follows the cursor */
        if (pointer.active) {
          const glow = context.createRadialGradient(pointer.x, pointer.y, 0, pointer.x, pointer.y, 105);
          glow.addColorStop(0, palette.haze(0.06, 62));
          glow.addColorStop(0.6, palette.haze(0.025, 52));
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
          this.renderer.setColor(state.color);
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
        reasoning.effort = readReasoningEffort(props.sessionId);
        const stop = watchReasoningEffort(props.sessionId, (effort) => {
          reasoning.effort = effort;
        });
        setBusy(running);
        return () => {
          stop();
          setBusy(false);
        };
      }, [running, props.sessionId]);
      return null;
    }

    // User-supplied pixel whale. Two frames: working at a laptop, or napping.
    const WINDOW_MARGIN = 8;
    const WHALE_DATA = {
      work: 'data:image/png;base64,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',
      sleep: 'data:image/png;base64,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',
    };
    const whaleImages = new Map();
    const whaleWaiters = new Map();

    function loadWhaleImage(mode) {
      if (whaleImages.has(mode)) return Promise.resolve(whaleImages.get(mode));
      if (whaleWaiters.has(mode)) return whaleWaiters.get(mode);
      const image = new Image();
      image.decoding = 'async';
      const pending = new Promise((resolve) => {
        image.onload = () => {
          whaleImages.set(mode, image);
          whaleWaiters.delete(mode);
          resolve(image);
        };
        image.onerror = () => {
          whaleWaiters.delete(mode);
          resolve(null);
        };
      });
      whaleWaiters.set(mode, pending);
      image.src = WHALE_DATA[mode];
      return pending;
    }

    function drawWhaleImage(canvas, mode) {
      if (canvas === null) return;
      loadWhaleImage(mode).then((image) => {
        if (image === null || canvas === null) return;
        if (canvas.width !== image.naturalWidth) canvas.width = image.naturalWidth;
        if (canvas.height !== image.naturalHeight) canvas.height = image.naturalHeight;
        const context = canvas.getContext('2d');
        if (context === null) return;
        context.clearRect(0, 0, canvas.width, canvas.height);
        context.drawImage(image, 0, 0);
      });
    }

    function WhalePet() {
      const canvasRef = React.useRef(null);
      const dragRef = React.useRef(null);
      const [motion, setMotion] = React.useState({ x: 0, y: 0, flip: false });
      const [working, setWorking] = React.useState(busy.running);

      React.useEffect(() => {
        const listener = (next) => setWorking(next);
        busyListeners.add(listener);
        setWorking(busy.running);
        return () => {
          busyListeners.delete(listener);
        };
      }, []);

      React.useEffect(() => {
        drawWhaleImage(canvasRef.current, working ? 'work' : 'sleep');
      }, [working]);

      React.useEffect(() => {
        let alive = true;
        let timer = 0;
        const schedule = (delay) => {
          timer = window.setTimeout(() => {
            if (!alive) return;
            const roll = Math.random();
            if (roll < 0.34) {
              setMotion({ x: 0, y: -15, flip: false });
              window.setTimeout(() => { if (alive) setMotion({ x: 0, y: 0, flip: false }); }, 320);
            } else if (roll < 0.7) {
              const dir = Math.random() < 0.5 ? -1 : 1;
              setMotion({ x: dir * 40, y: 0, flip: dir < 0 });
              window.setTimeout(() => { if (alive) setMotion({ x: dir * 16, y: 0, flip: dir < 0 }); }, 720);
              window.setTimeout(() => { if (alive) setMotion({ x: 0, y: 0, flip: false }); }, 1400);
            }
            schedule(2600 + Math.random() * 3400);
          }, delay);
        };
        schedule(1400 + Math.random() * 1400);
        return () => {
          alive = false;
          window.clearTimeout(timer);
        };
      }, []);

      const floatRef = React.useRef(null);

      React.useEffect(() => () => {
        const floating = floatRef.current;
        if (floating !== null && floating.parentNode !== null) {
          floating.parentNode.removeChild(floating);
        }
        floatRef.current = null;
      }, []);

      const onPointerDown = React.useCallback((event) => {
        if (event.button !== 0) return;
        const rect = event.currentTarget.getBoundingClientRect();
        dragRef.current = {
          id: event.pointerId,
          offsetX: event.clientX - rect.left,
          offsetY: event.clientY - rect.top,
          startX: event.clientX,
          startY: event.clientY,
          started: false,
        };
        if (typeof event.currentTarget.setPointerCapture === 'function') {
          event.currentTarget.setPointerCapture(event.pointerId);
        }
      }, []);

      const onPointerMove = React.useCallback((event) => {
        const drag = dragRef.current;
        if (drag === null || drag.id !== event.pointerId) return;
        const canvas = event.currentTarget;
        if (!drag.started) {
          if (Math.abs(event.clientX - drag.startX) < 3 && Math.abs(event.clientY - drag.startY) < 3) return;
          drag.started = true;
          document.body.appendChild(canvas);
          canvas.style.position = 'fixed';
          canvas.style.margin = '0';
          canvas.style.zIndex = '60';
          floatRef.current = canvas;
        }
        const width = 96;
        const height = 72;
        const left = Math.max(WINDOW_MARGIN, Math.min(window.innerWidth - width - WINDOW_MARGIN, event.clientX - drag.offsetX));
        const top = Math.max(WINDOW_MARGIN, Math.min(window.innerHeight - height - WINDOW_MARGIN, event.clientY - drag.offsetY));
        canvas.style.left = left + 'px';
        canvas.style.top = top + 'px';
      }, []);

      const onPointerUp = React.useCallback((event) => {
        const drag = dragRef.current;
        if (drag === null) return;
        dragRef.current = null;
        if (typeof event.currentTarget.releasePointerCapture === 'function') {
          try {
            event.currentTarget.releasePointerCapture(drag.id);
          } catch (error) {
            /* release is best effort */
          }
        }
      }, []);

      return h('div', { className: 'vg-whale', 'aria-hidden': true },
        h('div', { className: 'vg-whale__bob' },
          h('canvas', {
            ref: canvasRef,
            className: 'vg-whale__canvas',
            onPointerDown,
            onPointerMove,
            onPointerUp,
            onPointerCancel: onPointerUp,
            style: {
              transform: 'translate(' + motion.x + 'px,' + motion.y + 'px) scaleX(' + (motion.flip ? -1 : 1) + ')',
            },
          }),
        ),
      );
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
      const [speed, setLocalSpeed] = React.useState(state.speed);
      const [color, setLocalColor] = React.useState(state.color);
      React.useEffect(() => subscribe((nextRatio, nextSpeed, nextColor) => {
        setLocalRatio(nextRatio);
        setLocalSpeed(nextSpeed);
        setLocalColor(nextColor);
      }), []);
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
        h('div', { className: 'vg-panel__row vg-panel__row--speed', key: 'speed-row' }, [
          h('span', { className: 'vg-panel__tag', key: 'speed-left' }, translate('panel.speed') + ' ' + speed + '%'),
          h('input', {
            key: 'speed-range',
            className: 'vg-panel__range',
            type: 'range',
            min: MIN_SPEED,
            max: MAX_SPEED,
            step: 5,
            value: speed,
            'aria-label': translate('panel.speedAria'),
            onChange: (event) => setSpeed(event.target.value),
          }),
        ]),
        h('div', { className: 'vg-panel__row vg-panel__row--color', key: 'color-row' }, [
          h('span', { className: 'vg-panel__tag', key: 'color-left' }, translate('panel.color')),
          h('input', {
            key: 'color-input',
            className: 'vg-panel__color',
            type: 'color',
            value: color === 'transparent' ? DEFAULT_COLOR : color,
            'aria-label': translate('panel.colorAria'),
            onChange: (event) => setColor(event.target.value),
          }),
          h('span', { className: 'vg-panel__swatches', key: 'swatches' },
            PRESET_COLORS.map((preset) => h('button', {
              key: preset.value,
              type: 'button',
              className: 'vg-panel__swatch' + (color === preset.value ? ' is-active' : ''),
              title: preset.label,
              'aria-label': preset.label,
              'data-transparent': preset.value === 'transparent' ? 'true' : undefined,
              style: preset.value === 'transparent' ? undefined : { background: preset.value },
              onClick: () => setColor(preset.value),
            })),
          ),
          h('span', { className: 'vg-panel__tag', key: 'color-right' }, color === 'transparent' ? translate('panel.transparent') : color.toUpperCase()),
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

      // the colour block is regenerated whenever the background colour changes
      const themeStyle = document.createElement('style');
      themeStyle.dataset.plugin = PACKAGE_ID + ':theme';
      themeStyle.textContent = themeCss(state.color === 'transparent' ? DEFAULT_COLOR : state.color);
      document.head.appendChild(themeStyle);
      const unsubscribeTheme = subscribe(() => {
        themeStyle.textContent = themeCss(state.color === 'transparent' ? DEFAULT_COLOR : state.color);
      });

      if (typeof ctx.effect === 'function') {
        ctx.effect(() => () => {
          unsubscribeTheme();
          themeStyle.remove();
          style.remove();
        }, 'violet-grid: theme styles');
      } else if (typeof ctx.on === 'function') {
        ctx.on('dispose', () => {
          unsubscribeTheme();
          themeStyle.remove();
          style.remove();
        });
      }

      if (ctx.locale && typeof ctx.locale.register === 'function') {
        ctx.effect(() => ctx.locale.register(PACKAGE_ID, LOCALE), 'violet-grid: locale');
      }

      const backdrop = new Backdrop();
      if (typeof ctx.effect === 'function') {
        ctx.effect(() => () => backdrop.dispose(), 'violet-grid: backdrop');
      }

      if (typeof ctx.get === 'function') {
        try {
          const directories = ctx.get('modelDirectories');
          modelDirectories = directories === undefined ? null : directories;
        } catch (error) {
          modelDirectories = null;
        }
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

      ctx.slots.inject('conversation.input.dock', () => ctx.slots.register({
        name: 'conversation.input.dock',
        id: 'violet-grid-whale',
        order: 30,
      }, WhalePet));
    }

    return {
      inject: ['slots', 'locale'],
      apply,
    };
  },
});
