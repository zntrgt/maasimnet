// Koyu tema üretici. Mevcut CSS'teki her renk bildiriminin koyu karşılığını
// derleme sırasında üretir; seçiciler `[data-theme=dark]` ile öneklenir.
// Kaskad sırası korunur: koyu kural, açık kuralın hemen ardından aynı katman ve
// medya sorgusu içinde, eşit özgüllük artışıyla (+0,1,0) yazılır. Böylece açık
// temada kazanan bildirim koyu temada da kazanır; yalnızca rengi değişir.

export const DARK_ATTR = '[data-theme=dark]';

// ---------- renk dönüşümleri ----------
const clamp = (v, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));
const toLin = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const fromLin = (c) => (c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055);

function rgbToOklch([r, g, b]) {
  const [lr, lg, lb] = [r, g, b].map((v) => toLin(v / 255));
  const l = Math.cbrt(0.4122214708 * lr + 0.5363325363 * lg + 0.0514459929 * lb);
  const m = Math.cbrt(0.2119034982 * lr + 0.6806995451 * lg + 0.1073969566 * lb);
  const s = Math.cbrt(0.0883024619 * lr + 0.2817188376 * lg + 0.6299787005 * lb);
  const L = 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s;
  const A = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s;
  const B = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
  return [L, Math.hypot(A, B), Math.atan2(B, A)];
}

function oklchToLinear([L, C, H]) {
  const A = C * Math.cos(H);
  const B = C * Math.sin(H);
  const l = (L + 0.3963377774 * A + 0.2158037573 * B) ** 3;
  const m = (L - 0.1055613458 * A - 0.0638541728 * B) ** 3;
  const s = (L - 0.0894841775 * A - 1.291485548 * B) ** 3;
  return [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s
  ];
}

function oklchToRgb([L, C, H]) {
  // Gamut dışında kalırsa kromayı azalt.
  let c = C;
  for (let i = 0; i < 24; i += 1) {
    const lin = oklchToLinear([L, c, H]);
    if (lin.every((v) => v >= -0.0005 && v <= 1.0005)) break;
    c *= 0.85;
  }
  return oklchToLinear([L, c, H]).map((v) => Math.round(clamp(fromLin(clamp(v))) * 255));
}

export function luminance([r, g, b]) {
  const [lr, lg, lb] = [r, g, b].map((v) => toLin(v / 255));
  return 0.2126 * lr + 0.7152 * lg + 0.0722 * lb;
}

export function contrast(a, b) {
  const [x, y] = [luminance(a), luminance(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
}

const NAMED = { white: [255, 255, 255], black: [0, 0, 0] };

function parseNumber(token, scale) {
  const t = token.trim();
  if (t === 'none') return 0;
  if (t.endsWith('%')) return (parseFloat(t) / 100) * scale;
  return parseFloat(t);
}

// "#fff", "rgb(1 2 3 / .5)", "oklch(97% 0.01 180)" → {rgb:[r,g,b], a}
export function parseColor(text) {
  const t = text.trim().toLowerCase();
  if (NAMED[t]) return { rgb: NAMED[t], a: 1 };
  if (t.startsWith('#')) {
    let h = t.slice(1);
    if (h.length === 3 || h.length === 4) h = [...h].map((c) => c + c).join('');
    if (h.length !== 6 && h.length !== 8) return null;
    const n = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16));
    const a = h.length === 8 ? parseInt(h.slice(6, 8), 16) / 255 : 1;
    return n.some(Number.isNaN) ? null : { rgb: n, a };
  }
  const fn = t.match(/^(rgba?|hsla?|oklch)\((.*)\)$/s);
  if (!fn) return null;
  const [main, alphaPart] = fn[2].split('/');
  const parts = main.includes(',') ? main.split(',') : main.trim().split(/\s+/);
  let alpha = alphaPart !== undefined ? parseNumber(alphaPart, 1) : 1;
  if (parts.length === 4) alpha = parseNumber(parts.pop(), 1);
  if (parts.length !== 3 || parts.some((p) => p.includes('var('))) return null;
  if (fn[1].startsWith('rgb')) {
    return { rgb: parts.map((p) => Math.round(clamp(parseNumber(p, 255), 0, 255))), a: alpha };
  }
  if (fn[1] === 'oklch') {
    const L = parseNumber(parts[0], 1);
    const C = parseNumber(parts[1], 0.4);
    const H = (parseFloat(parts[2]) * Math.PI) / 180;
    return { rgb: oklchToRgb([L, C, H]), a: alpha };
  }
  // hsl
  const h = parseFloat(parts[0]) / 360;
  const s = parseNumber(parts[1], 1);
  const l = parseNumber(parts[2], 1);
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
  const p = 2 * l - q;
  const hue = (x) => {
    const tt = (x + 1) % 1;
    if (tt < 1 / 6) return p + (q - p) * 6 * tt;
    if (tt < 1 / 2) return q;
    if (tt < 2 / 3) return p + (q - p) * (2 / 3 - tt) * 6;
    return p;
  };
  return { rgb: [hue(h + 1 / 3), hue(h), hue(h - 1 / 3)].map((v) => Math.round(v * 255)), a: alpha };
}

function formatColor(rgb, a) {
  if (a >= 0.999) return `#${rgb.map((v) => v.toString(16).padStart(2, '0')).join('')}`;
  return `rgba(${rgb.join(',')},${Math.round(a * 1000) / 1000})`;
}

// Rol bazlı ton eşlemesi (OKLCH açıklığı üzerinden).
//  bg:     açık zeminler koyulaşır, koyu zeminler (vurgu butonu, koyu kutular) korunur.
//  text:   koyu yazılar açılır, açık yazılar (koyu zemin üstü beyaz) korunur.
//  border: açık çizgiler koyu griye iner.
export function mapColor(rgb, role) {
  const [L, C, H] = rgbToOklch(rgb);
  if (role === 'bg') {
    if (L <= 0.62) return rgb;
    return oklchToRgb([0.2 + (1 - L) * 0.85, C * 0.6, H]);
  }
  if (role === 'text') {
    if (L >= 0.62) return rgb;
    return oklchToRgb([Math.min(0.95, 1.02 - L * 0.55), C, H]);
  }
  // border / shadow
  if (L <= 0.62) return rgb;
  return oklchToRgb([0.3 + (1 - L) * 0.7, C * 0.55, H]);
}

const COLOR_TOKEN = /#[0-9a-fA-F]{3,8}\b|\b(?:rgba?|hsla?|oklch)\([^()]*\)|\b(?:white|black)\b/gi;

export function mapValue(value, role) {
  return value.replace(COLOR_TOKEN, (token) => {
    const parsed = parseColor(token);
    if (!parsed) return token;
    return formatColor(mapColor(parsed.rgb, role), parsed.a);
  });
}

// ---------- CSS ayrıştırıcı (iç içe kural destekli) ----------
function skipString(css, i) {
  const q = css[i];
  let j = i + 1;
  while (j < css.length && css[j] !== q) j += css[j] === '\\' ? 2 : 1;
  return j + 1;
}

export function parseCss(css, start = 0) {
  const items = [];
  let i = start;
  let buf = '';
  let depth = 0; // parantez
  while (i < css.length) {
    const ch = css[i];
    if (ch === '/' && css[i + 1] === '*') {
      const end = css.indexOf('*/', i + 2);
      i = end < 0 ? css.length : end + 2;
      continue;
    }
    if (ch === '"' || ch === "'") {
      const j = skipString(css, i);
      buf += css.slice(i, j);
      i = j;
      continue;
    }
    if (ch === '(') depth += 1;
    if (ch === ')') depth -= 1;
    if (depth === 0 && ch === '{') {
      const inner = parseCss(css, i + 1);
      items.push({ type: 'rule', prelude: buf.trim(), children: inner.items });
      buf = '';
      i = inner.end + 1;
      continue;
    }
    if (depth === 0 && (ch === ';' || ch === '}')) {
      if (buf.trim()) items.push(declOrStatement(buf));
      buf = '';
      if (ch === '}') return { items, end: i };
      i += 1;
      continue;
    }
    buf += ch;
    i += 1;
  }
  if (buf.trim()) items.push(declOrStatement(buf));
  return { items, end: i };
}

function declOrStatement(text) {
  const t = text.trim();
  if (t.startsWith('@')) return { type: 'statement', text: t };
  const idx = t.indexOf(':');
  if (idx < 0) return { type: 'statement', text: t };
  let value = t.slice(idx + 1).trim();
  const important = /!\s*important\s*$/i.test(value);
  if (important) value = value.replace(/!\s*important\s*$/i, '').trim();
  return { type: 'decl', prop: t.slice(0, idx).trim().toLowerCase(), value, important };
}

function splitTopLevel(text, sep = ',') {
  const out = [];
  let depth = 0;
  let cur = '';
  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i];
    if (ch === '(' || ch === '[') depth += 1;
    if (ch === ')' || ch === ']') depth -= 1;
    if (ch === sep && depth === 0) {
      out.push(cur);
      cur = '';
    } else cur += ch;
  }
  out.push(cur);
  return out.map((s) => s.trim()).filter(Boolean);
}

export function prefixSelector(selector) {
  return splitTopLevel(selector)
    .filter((s) => !s.startsWith(':host'))
    .map((s) => {
      const html = s.match(/^html(?![\w-])/i);
      if (html) return `html${DARK_ATTR}${s.slice(4)}`;
      if (s.startsWith(':root')) return `:root${DARK_ATTR}${s.slice(5)}`;
      return `${DARK_ATTR} ${s}`;
    })
    .join(',');
}

// ---------- rol tespiti ----------
const TEXT_PROPS = new Set([
  'color', 'fill', 'caret-color', 'accent-color', 'text-decoration', 'text-decoration-color',
  '-webkit-text-fill-color', '-webkit-text-stroke-color', 'text-emphasis-color'
]);
const SHADOW_PROPS = new Set(['box-shadow', 'text-shadow']);

export function roleFor(prop) {
  if (prop.startsWith('--')) {
    const name = prop.toLowerCase();
    if (/^--tw-/.test(name)) return null;
    if (/(^|-)(bg|background|surface|canvas|paper|card|panel|fill|soft|tint|wash)(-|$)/.test(name)) return 'bg';
    if (/(^|-)(border|line|rule|divider|stroke|outline|ring|shadow)(-|$)/.test(name)) return 'border';
    if (/(^|-)(text|ink|fg|foreground|muted|heading|label|link|title|body)(-|$)/.test(name)) return 'text';
    return null;
  }
  if (prop.startsWith('background')) return 'bg';
  if (TEXT_PROPS.has(prop)) return 'text';
  if (SHADOW_PROPS.has(prop)) return 'border';
  if (prop === 'stroke') return 'text';
  if (/^(border|outline|column-rule)/.test(prop)) {
    if (/(width|style|radius|collapse|spacing|image|offset)$/.test(prop)) return null;
    return 'border';
  }
  return null;
}

// Kök düzeyindeki özel değişkenleri toplar (var() çözümü için).
export function collectVars(items, vars = new Map(), inRule = false) {
  for (const item of items) {
    if (item.type !== 'rule') continue;
    if (item.prelude.startsWith('@')) {
      if (/^@(media|supports|layer)/i.test(item.prelude)) collectVars(item.children, vars, inRule);
      continue;
    }
    const isRoot = !inRule && splitTopLevel(item.prelude).some((s) => /^(:root|html)(?![\w-])/i.test(s));
    if (isRoot) {
      for (const d of item.children) if (d.type === 'decl' && d.prop.startsWith('--')) vars.set(d.prop, d.value);
    }
  }
  return vars;
}

export function resolveVars(value, vars, depth = 0) {
  if (depth > 6 || !value.includes('var(')) return value;
  let out = '';
  let i = 0;
  while (i < value.length) {
    const at = value.indexOf('var(', i);
    if (at < 0) { out += value.slice(i); break; }
    out += value.slice(i, at);
    let j = at + 4;
    let d = 1;
    while (j < value.length && d > 0) {
      if (value[j] === '(') d += 1;
      if (value[j] === ')') d -= 1;
      j += 1;
    }
    const inner = value.slice(at + 4, j - 1);
    const [name, ...rest] = splitTopLevel(inner);
    const fallback = rest.join(',');
    if (vars.has(name.trim())) out += resolveVars(vars.get(name.trim()), vars, depth + 1);
    else if (fallback) out += `var(${name.trim()},${resolveVars(fallback, vars, depth + 1)})`;
    else out += value.slice(at, j);
    i = j;
  }
  return out;
}

const SKIP_AT = /^@(font-face|keyframes|-webkit-keyframes|property|page|counter-style|import|charset|namespace)/i;

function darkItems(items, vars, inRule) {
  let out = '';
  for (const item of items) {
    if (item.type === 'decl') {
      if (!inRule) continue;
      const role = roleFor(item.prop);
      if (!role) continue;
      const resolved = item.prop.startsWith('--') ? item.value : resolveVars(item.value, vars);
      out += `${item.prop}:${mapValue(resolved, role)}${item.important ? '!important' : ''};`;
    } else if (item.type === 'rule') {
      if (item.prelude.startsWith('@')) {
        if (SKIP_AT.test(item.prelude)) continue;
        const body = darkItems(item.children, vars, inRule);
        if (body) out += `${item.prelude}{${body}}`;
        continue;
      }
      const body = darkItems(item.children, vars, true);
      if (!body) continue;
      const prelude = inRule ? item.prelude : prefixSelector(item.prelude);
      if (prelude) out += `${prelude}{${body}}`;
    }
  }
  return out;
}

export function darkCss(css, vars) {
  const { items } = parseCss(css);
  return darkItems(items, vars ?? collectVars(items), false);
}
