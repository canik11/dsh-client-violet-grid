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
        'panel.nav': '暗紫数码方格',
        'panel.whale': '显示鲸鱼桌宠',
        'panel.whaleAria': '在输入框上方显示鲸鱼桌宠',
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
        'panel.nav': 'Violet Grid',
        'panel.whale': 'Show whale desk pet',
        'panel.whaleAria': 'Show the whale above the composer',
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
      '.vg-whale { display: flex; justify-content: flex-end; align-items: flex-end; height: 56px; padding-right: 34px; pointer-events: none; }',
      '.vg-whale__bob { position: relative; animation: vg-whale-bob 2.8s ease-in-out infinite; will-change: transform; }',
      '.vg-whale__motion { display: inline-block; transform-origin: 50% 100%; transition: transform 0.3s cubic-bezier(0.22, 0.9, 0.32, 1.35); }',
      '.vg-whale__jump { display: inline-block; transform-origin: 50% 88%; }',
      '.vg-whale__jump.is-jumping { animation: vg-whale-jump 0.96s cubic-bezier(0.3, 0.7, 0.4, 1); }',
      '@keyframes vg-whale-jump { 0% { transform: translateY(0) rotate(0deg) scale(1); } 32% { transform: translateY(-54px) rotate(-10deg) scale(1.04); } 58% { transform: translateY(-58px) rotate(8deg); } 100% { transform: translateY(0) rotate(0deg); } }',
      '.vg-whale__splash { position: absolute; left: 50%; bottom: 4px; width: 3px; height: 3px; background: #7aa4ff; opacity: 0; pointer-events: none; }',
      '.vg-whale__splash.is-jumping { animation: vg-whale-splash 0.7s ease-out forwards; }',
      '@keyframes vg-whale-splash { 0% { opacity: 0; transform: translate(0, 0); } 20% { opacity: 1; } 100% { opacity: 0; transform: translate(var(--dx, 0px), -16px); } }',
      '.vg-whale__canvas { width: 96px; height: auto; image-rendering: pixelated; pointer-events: auto; cursor: grab; filter: drop-shadow(0 0 8px rgba(77, 125, 255, 0.35)); }',
      '.vg-whale__canvas.is-dragging { position: fixed; z-index: 60; margin: 0; transition: none; transform: none !important; }',
      '.vg-whale__canvas:active { cursor: grabbing; }',
      '.vg-page { display: flex; justify-content: center; height: 100%; padding: 48px 24px 72px; overflow-y: auto; }',
      '.vg-page__inner { width: min(760px, 100%); }',
      '.vg-panel__row--toggle { gap: 10px; }',
      '.vg-panel__toggle { width: 16px; height: 16px; accent-color: #7f55e8; cursor: pointer; }',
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
        const whale = parsed === null || parsed.whale !== false;
        return {
          ratio: Number.isFinite(ratio) ? clamp(Math.round(ratio), 0, 100) : DEFAULT_RATIO,
          speed: Number.isFinite(speed) ? clamp(Math.round(speed), MIN_SPEED, MAX_SPEED) : DEFAULT_SPEED,
          color: /^#[0-9a-fA-F]{6}$/.test(color) ? color.toLowerCase() : (color === 'transparent' ? 'transparent' : DEFAULT_COLOR),
          whale,
        };
      } catch (error) {
        return { ratio: DEFAULT_RATIO, speed: DEFAULT_SPEED, color: DEFAULT_COLOR, whale: true };
      }
    }

    const initial = readSettings();
    const state = { ratio: initial.ratio, speed: initial.speed, color: initial.color, whale: initial.whale };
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
          whale: state.whale,
        }));
      } catch (error) {
        /* localStorage can be unavailable in hardened webviews; state still applies. */
      }
    }

    function emit() {
      for (const listener of listeners) {
        try {
          listener(state.ratio, state.speed, state.color, state.whale);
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

    function setWhaleVisible(next) {
      const whale = next === true;
      if (whale === state.whale) return;
      state.whale = whale;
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
      const bobRef = React.useRef(null);
      const [hidden, setHidden] = React.useState(!state.whale);
      const [jumping, setJumping] = React.useState(false);

      React.useEffect(() => subscribe((nextRatio, nextSpeed, nextColor, showWhale) => {
        setHidden(!showWhale);
      }), []);

      // The orca leap every four seconds, unless the pet is hidden or being dragged.
      React.useEffect(() => {
        let stopped = false;
        let timer = 0;
        const tick = () => {
          if (stopped) return;
          if (!hidden && dragRef.current === null) {
            setJumping(true);
            window.setTimeout(() => { if (!stopped) setJumping(false); }, 960);
          }
          timer = window.setTimeout(tick, 4000);
        };
        timer = window.setTimeout(tick, 2400 + Math.random() * 900);
        return () => {
          stopped = true;
          window.clearTimeout(timer);
        };
      }, [hidden]);

      React.useEffect(() => {
        const floating = floatRef.current;
        if (floating === null) return;
        if (hidden) {
          floating.style.display = 'none';
          return;
        }
        floating.style.display = '';
        floating.classList.remove('is-dragging');
        floating.style.left = '';
        floating.style.top = '';
        if (bobRef.current !== null && floating.parentNode !== null) {
          bobRef.current.appendChild(floating);
        }
        floatRef.current = null;
      }, [hidden]);

      React.useEffect(() => () => {
        const floating = floatRef.current;
        if (floating !== null && floating.parentNode !== null) {
          floating.parentNode.removeChild(floating);
        }
        floatRef.current = null;
      }, []);

      // Native pointerdown on the canvas: React's synthetic pointer events stop
      // reaching it once the first drag moves the node out of the React root.
      React.useEffect(() => {
        const canvas = canvasRef.current;
        if (canvas === null) return undefined;
        const down = (event) => {
          if (event.button !== 0) return;
          const rect = canvas.getBoundingClientRect();
          dragRef.current = {
            id: event.pointerId,
            canvas,
            offsetX: event.clientX - rect.left,
            offsetY: event.clientY - rect.top,
            startX: event.clientX,
            startY: event.clientY,
            started: false,
          };
          if (typeof event.preventDefault === 'function') event.preventDefault();
        };
        canvas.addEventListener('pointerdown', down);
        return () => canvas.removeEventListener('pointerdown', down);
      }, []);

      // React's synthetic events stop reaching the canvas once it is moved out of
      // the plugin's React root, so the drag runs on native window listeners.
      React.useEffect(() => {
        const move = (event) => {
          const drag = dragRef.current;
          if (drag === null || drag.id !== event.pointerId) return;
          const canvas = drag.canvas;
          if (!drag.started) {
            if (Math.abs(event.clientX - drag.startX) < 3 && Math.abs(event.clientY - drag.startY) < 3) return;
            drag.started = true;
            canvas.classList.add('is-dragging');
            document.body.appendChild(canvas);
            floatRef.current = canvas;
          }
          const width = 96;
          const height = 78;
          const left = Math.max(WINDOW_MARGIN, Math.min(window.innerWidth - width - WINDOW_MARGIN, event.clientX - drag.offsetX));
          const top = Math.max(WINDOW_MARGIN, Math.min(window.innerHeight - height - WINDOW_MARGIN, event.clientY - drag.offsetY));
          canvas.style.left = left + 'px';
          canvas.style.top = top + 'px';
        };
        const up = () => {
          if (dragRef.current === null) return;
          dragRef.current = null;
        };
        window.addEventListener('pointermove', move);
        window.addEventListener('pointerup', up);
        window.addEventListener('pointercancel', up);
        return () => {
          window.removeEventListener('pointermove', move);
          window.removeEventListener('pointerup', up);
          window.removeEventListener('pointercancel', up);
        };
      }, []);

      const splashes = [-22, -13, -5, 4, 12, 21].map((dx, index) => h('span', {
        key: 'splash-' + index,
        className: 'vg-whale__splash' + (jumping ? ' is-jumping' : ''),
        style: { '--dx': dx + 'px', animationDelay: (index % 3) * 60 + 'ms' },
      }));

      return h('div', { className: 'vg-whale', 'aria-hidden': true, style: hidden ? { display: 'none' } : undefined },
        h('div', { className: 'vg-whale__bob', ref: bobRef },
          h('span', {
            className: 'vg-whale__motion',
            style: {
              transform: 'translate(' + motion.x + 'px,' + motion.y + 'px) scaleX(' + (motion.flip ? -1 : 1) + ')',
            },
          }, h('span', {
            className: 'vg-whale__jump' + (jumping ? ' is-jumping' : ''),
          }, h('canvas', {
            ref: canvasRef,
            className: 'vg-whale__canvas',
          }))),
          ...splashes,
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
      const [whale, setLocalWhale] = React.useState(state.whale);
      React.useEffect(() => subscribe((nextRatio, nextSpeed, nextColor, showWhale) => {
        setLocalRatio(nextRatio);
        setLocalSpeed(nextSpeed);
        setLocalColor(nextColor);
        setLocalWhale(showWhale);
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
        h('div', { className: 'vg-panel__row vg-panel__row--toggle', key: 'whale-row' }, [
          h('input', {
            key: 'whale-toggle',
            className: 'vg-panel__toggle',
            type: 'checkbox',
            checked: whale,
            'aria-label': translate('panel.whaleAria'),
            onChange: (event) => setWhaleVisible(event.target.checked),
          }),
          h('span', { className: 'vg-panel__tag', key: 'whale-label' }, translate('panel.whale')),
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

    function VioletPanelIcon(props) {
      const size = Number(props.size) > 0 ? Number(props.size) : 18;
      return h('svg', {
        width: size,
        height: size,
        viewBox: '0 0 16 16',
        'shape-rendering': 'crispEdges',
        'aria-hidden': true,
        focusable: 'false',
      }, [
        h('g', { key: 'g', fill: 'currentColor' }, [
          h('rect', { key: 'spout1', x: 6, y: 1, width: 1, height: 3 }),
          h('rect', { key: 'spout2', x: 9, y: 1, width: 1, height: 3 }),
          h('rect', { key: 'spout3', x: 7, y: 2, width: 2, height: 2 }),
          h('rect', { key: 'body', x: 3, y: 5, width: 10, height: 7 }),
          h('rect', { key: 'tail', x: 1, y: 8, width: 2, height: 3 }),
          h('rect', { key: 'tail2', x: 12, y: 7, width: 2, height: 3 }),
          h('rect', { key: 'eye', x: 9, y: 6, width: 1, height: 1, fill: 'var(--dsw-alias-bg-base, #0b0614)' }),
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

      // Sidebar entry + its own main panel, so the theme has a home next to the
      // Plugins and Market entries instead of living only in the bundle page.
      const VioletPage = () => h('div', { className: 'vg-page' },
        h('div', { className: 'vg-page__inner' }, h(SettingsPanel, { t: translate })),
      );

      ctx.slots.inject('sidebar.panellist', () => ctx.slots.register({
        name: 'sidebar.panellist',
        id: 'violet-grid',
        order: 4,
        label: translate === undefined ? 'Violet Grid' : translate('panel.nav'),
      }, VioletPanelIcon));

      ctx.slots.inject('main', () => ctx.slots.register({
        name: 'main',
        key: 'violet-grid',
      }, VioletPage));
    }

    return {
      inject: ['slots', 'locale'],
      apply,
    };
  },
});
