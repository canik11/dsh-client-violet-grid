// 只读自检：复刻 client.js 里 leapTintOf() 的算法，打印每个预设背景色
// 对应的虎鲸颜色，确认它跟着背景色变、而不是固定在紫色。
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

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

function rgbOfHsl(hue, saturation, lightness) {
  const h = (((hue % 360) + 360) % 360) / 360;
  const s = clamp(saturation, 0, 100) / 100;
  const l = clamp(lightness, 0, 100) / 100;
  if (s === 0) {
    const gray = Math.round(l * 255);
    return { r: gray, g: gray, b: gray };
  }
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
  const p = 2 * l - q;
  const channel = (t) => {
    let value = t;
    if (value < 0) value += 1;
    if (value > 1) value -= 1;
    if (value < 1 / 6) return p + (q - p) * 6 * value;
    if (value < 1 / 2) return q;
    if (value < 2 / 3) return p + (q - p) * (2 / 3 - value) * 6;
    return p;
  };
  return {
    r: Math.round(channel(h + 1 / 3) * 255),
    g: Math.round(channel(h) * 255),
    b: Math.round(channel(h - 1 / 3) * 255),
  };
}

function leapTintOf(color) {
  const { h, s } = hslOf(color);
  const saturation = s < 8 ? 0 : Math.max(46, Math.min(88, s * 1.1));
  return rgbOfHsl(h + 8, saturation, 58);
}

const PRESETS = [
  ['#0b0614', '紫罗兰'],
  ['#071426', '深蓝'],
  ['#160a18', '暗粉'],
  ['#06140e', '墨绿'],
  ['#170d07', '暖棕'],
  ['#333333', '中性灰'],
];

for (const [color, label] of PRESETS) {
  const tint = leapTintOf(color);
  const hex = '#' + [tint.r, tint.g, tint.b].map((v) => v.toString(16).padStart(2, '0')).join('');
  console.log(label, color, '->', hex);
}

const distinct = new Set(PRESETS.map(([color]) => {
  const tint = leapTintOf(color);
  return tint.r + ',' + tint.g + ',' + tint.b;
}));
const ok = distinct.size === PRESETS.length;
console.log(ok ? 'tint: ok (每条预设色都得到不同虎鲸色)' : 'tint: FAILED (有预设色得到相同虎鲸色)');
process.exit(ok ? 0 : 1);
