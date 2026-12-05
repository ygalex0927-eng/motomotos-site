// Music on the page, after the app's 1.1.3+ music page (Sources/IslandVisualizer.swift, IslandMusic.swift,
// LyricOverlay.swift, MusicWidget.swift). Everything is HTML / SVG / CSS animation: crisp, no video, no audio.
//  • vizHTML(style, playing)  — the 10 audio pictures right of the notch (22 × 20 pt box), paused = persimmon still.
//  • coverHTML(cls)           — the demo song's sleeve (persimmon, a note), like MusicCenter.demoKey in the app.
//  • lyricOverlayHTML(style, line, lang) — the desktop lyric window: capsule / note / poem.
//  • skinCardHTML(skin, t)    — the open island's music card in its four skins: classic / vinyl / lyric / aurora.

export const VIZ = ['blocks', 'bars', 'fine', 'dots', 'scatter', 'wave', 'pulse', 'meter', 'rings', 'pills'];
export const SKINS = ['classic', 'vinyl', 'lyric', 'aurora'];
export const OVERLAYS = ['capsule', 'note', 'poem'];

// Demo song (made up; no real lyrics are used anywhere).
export const SONG = {
  zh: {
    title: '海边的午后', artist: 'Lo-fi Studio', dur: 214,
    lines: ['海风把午后吹得很慢', '浪花一遍遍改写沙滩', '我把耳机音量调小一点', '让你的名字留在旋律里', '日落之前先不回家'],
  },
  en: {
    title: 'Afternoon by the Sea', artist: 'Lo-fi Studio', dur: 214,
    lines: ['The sea wind slows the afternoon', 'Waves keep rewriting the sand', 'I turn the music down a little', 'and keep your name inside the tune', 'Not going home before the sunset'],
  },
};
export const LINE_MS = 2600;
/** Cover colour, "lifted" so it reads on black (MusicTint.lift of the persimmon sleeve). */
export const TINT = '#F0956A';
export const ORANGE = '#D9623A';

const OUT = 'cubic-bezier(.23,1,.32,1)';
const W = 22, H = 20;
const r1 = (n) => Math.round(n * 100) / 100;
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// ---------------------------------------------------------------- audio pictures

const LOWS = [0.3, 0.45, 0.22, 0.4, 0.35, 0.5, 0.28];
const POSES = [0.45, 0.8, 0.35, 1, 0.6, 0.75, 0.4];

function bars(n, x0, step, w, h) {
  let out = '';
  for (let i = 0; i < n; i++) {
    const lo = LOWS[i % 7], lo2 = LOWS[(i + 2) % 7] + 0.15;
    const dur = 0.7 + (i % 4) * 0.11 + (n > 5 ? 0.05 * (i % 3) : 0);
    const x = x0 + i * step - w / 2;
    out += `<i class="mv-b${i === n - 1 ? ' last' : ''}" style="left:${r1(x)}px;top:${r1((H - h) / 2)}px;width:${w}px;height:${h}px;border-radius:${w / 2}px;--a:${lo};--b:${r1(lo2)};--s:${r1(POSES[i % 7] * 0.6)};animation-duration:${r1(dur)}s;animation-delay:-${r1(i * 0.17)}s"></i>`;
  }
  return out;
}

function dot(x, y, r, cls, style) {
  return `<i class="${cls}" style="left:${r1(x - r)}px;top:${r1(y - r)}px;width:${r1(r * 2)}px;height:${r1(r * 2)}px;${style}"></i>`;
}

function wavePath(periods) {
  // One period per (W − 2) px, centred, amplitude 0.3 H — same sine as MusicVisualizerLayer.wave.
  const span = (W - 2) * periods, steps = 28 * periods;
  let d = '';
  for (let i = 0; i <= steps; i++) {
    const x = 1 + span * (i / steps);
    const y = H / 2 - Math.sin((i / 28) * 2 * Math.PI) * H * 0.3;
    d += `${i ? 'L' : 'M'}${r1(x)} ${r1(y)}`;
  }
  return d;
}

const PULSE = [[0, 0.5], [0.28, 0.5], [0.36, 0.68], [0.45, 0.06], [0.54, 0.96], [0.62, 0.4], [0.7, 0.5], [1, 0.5]]
  .map(([x, y], i) => `${i ? 'L' : 'M'}${r1(1 + (W - 2) * x)} ${r1(H * (1 - y))}`).join('');

/** The audio picture. `playing` false = the still pose in persimmon orange. */
export function vizHTML(style, playing = true) {
  let inner = '';
  switch (style) {
    case 'blocks': inner = bars(4, 3.75, 5.5, 3.5, 15); break;
    case 'bars': inner = bars(4, 3.5, 5, 2.5, 14); break;
    case 'fine': inner = bars(7, 2.4, 3, 1.4, 15); break;
    case 'pills': inner = bars(3, 5.5, 7, 5, 15); break;
    case 'dots':
      for (let c = 0; c < 5; c++) {
        for (let r = 0; r < 4; r++) {
          const peak = 1 - r * 0.2;
          const still = r === 0 ? 1 : (r === 1 && c % 2 === 1 ? 0.8 : 0.3);
          inner += dot(3 + c * 4, H - (3.5 + r * 4.3), 1.45, 'mv-d', `--p:${r1(peak)};--q:${r1(peak * 0.8)};--s:${still};animation-duration:${r1(0.8 + (c % 3) * 0.13)}s;animation-delay:-${r1(c * 0.21 + r * 0.05)}s`);
        }
      }
      break;
    case 'scatter':
      [[0.12, 0.62, 1.3], [0.3, 0.28, 1.7], [0.44, 0.72, 1.1], [0.58, 0.42, 1.9], [0.74, 0.68, 1.3], [0.88, 0.3, 1.5], [0.36, 0.9, 1]].forEach(([x, y, r], i, a) => {
        const d = r1(1.1 + (i % 4) * 0.23);
        inner += dot(W * x, H * (1 - y), r, `mv-s${i === a.length - 1 ? ' last' : ''}`, `animation-duration:${d}s,${d}s;animation-delay:-${r1(i * 0.31)}s,-${r1(i * 0.31)}s`);
      });
      break;
    case 'wave':
      inner = `<svg class="mv-svg mv-wave" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}"><g class="mv-wg"><path d="${wavePath(2)}"/></g></svg>`;
      break;
    case 'pulse':
      inner = `<svg class="mv-svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}"><path class="mv-pulse" pathLength="1" d="${PULSE}"/></svg>`;
      break;
    case 'meter': {
      const cx = W / 2, cy = H - 3.5, r = 9;
      const a0 = -Math.PI * 0.15, a1 = -Math.PI * 0.85;
      const p0 = [cx + r * Math.cos(a0), cy + r * Math.sin(a0)], p1 = [cx + r * Math.cos(a1), cy + r * Math.sin(a1)];
      inner = `<svg class="mv-svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}"><path class="mv-track" d="M${r1(p0[0])} ${r1(p0[1])}A${r} ${r} 0 0 0 ${r1(p1[0])} ${r1(p1[1])}"/></svg>`
        + `<i class="mv-needle" style="left:${r1(cx - 0.9)}px;top:${r1(cy - (r - 1))}px;height:${r - 1}px"></i>`
        + dot(cx, cy, 1.8, 'mv-hub', '');
      break;
    }
    case 'rings':
      inner = [0.3, 0.62, 0.95].map((s, i) => `<i class="mv-r" style="--s:${s};animation-delay:-${r1(i * 0.6)}s,-${r1(i * 0.6)}s"></i>`).join('');
      break;
    default: return vizHTML('bars', playing);
  }
  return `<span class="mviz mv-${style}${playing ? ' play' : ''}" data-viz="${style}">${inner}</span>`;
}

/** Turns an existing picture to playing / paused without rebuilding it. */
export function setVizPlaying(el, on) { if (el) el.classList.toggle('play', !!on); }

// ---------------------------------------------------------------- cover

const NOTE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 18V6.2l10-2.2v11.6" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/><circle cx="6.6" cy="18" r="2.6" fill="#fff"/><circle cx="16.6" cy="15.6" r="2.6" fill="#fff"/></svg>';
export function coverHTML(cls = '') { return `<span class="mcover ${cls}">${NOTE}</span>`; }

// ---------------------------------------------------------------- desktop lyric window

const isCJK = (s) => /[\u3400-\u9fff]/.test(s);
function columns(line, rows) {
  const chars = [...line.replace(/\s+/g, '')];
  const out = [];
  for (let i = 0; i < chars.length; i += rows) out.push(chars.slice(i, i + rows));
  return out;
}

export function lyricOverlayHTML(style, line) {
  if (style === 'note') return `<div class="lo lo-note"><i class="tape"></i><p>${esc(line)}</p></div>`;
  if (style === 'poem') {
    const body = isCJK(line)
      ? columns(line, 10).reverse().map((c) => `<span class="col">${c.map((ch) => `<b>${esc(ch)}</b>`).join('')}</span>`).join('')
      : `<span class="words">${line.split(' ').slice(0, 14).map((w) => `<b>${esc(w)}</b>`).join('')}</span>`;
    return `<div class="lo lo-poem">${body}<i class="seal"></i></div>`;
  }
  return `<div class="lo lo-capsule"><span class="notes">♪ ♪ ♪</span><p>${esc(line)}</p></div>`;
}

// ---------------------------------------------------------------- open-island music card, four skins

const fmt = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const CTRL = '<div class="msk-ctl"><span class="c">⏮</span><span class="c p">❚❚</span><span class="c">⏭</span></div>';
const EQ = '<span class="msk-eq"><i></i><i></i><i></i></span>';

/** One music card. `t` = SONG[lang]; `pos` seconds into the song; the lyric line glows left to right. */
export function skinCardHTML(skin, t, { pos = 72, line = 0 } = {}) {
  const lyric = `<div class="msk-ly"><span class="dim">${esc(t.lines[line])}</span><span class="lit">${esc(t.lines[line])}</span></div>`;
  const prog = `<div class="msk-prog"><div class="bar"><i style="width:${r1((pos / t.dur) * 100)}%"></i></div><div class="tm"><span>${fmt(pos)}</span><span>-${fmt(t.dur - pos)}</span></div></div>`;
  switch (skin) {
    case 'vinyl':
      return `<div class="msk msk-vinyl"><div class="disc"><i class="groove"></i>${coverHTML('c-label')}<i class="hole"></i></div>
        <div class="msk-tx"><div class="msk-t">${esc(t.title)}</div>${lyric}</div>${prog}${CTRL}</div>`;
    case 'lyric':
      return `<div class="msk msk-lyric"><div class="msk-mini">${esc(t.title)} · ${esc(t.artist)}</div>
        <div class="msk-big">${lyric}</div>${CTRL}</div>`;
    case 'aurora':
      return `<div class="msk msk-aurora"><i class="wash"></i>${coverHTML('c-round')}
        <div class="msk-tx"><div class="msk-t">${esc(t.title)}</div>${lyric}</div>${prog}${CTRL}</div>`;
    default:
      return `<div class="msk msk-classic">${coverHTML('c-sq')}
        <div class="msk-tx"><div class="msk-t">${esc(t.title)}${EQ}</div>${lyric}</div>${prog}${CTRL}</div>`;
  }
}

/** Restarts the left-to-right glow of every lyric line inside `root` (call when the line changes). */
export function relight(root, ms = LINE_MS) {
  root.querySelectorAll('.msk-ly .lit').forEach((el) => {
    el.style.animation = 'none';
    void el.offsetWidth;
    el.style.animation = `msk-lit ${ms}ms linear forwards`;
  });
}

/** Swaps the line text with the app's 180 ms ease-out cross-fade. */
export function swapText(el, text) {
  if (!el || el.textContent === text) return;
  el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 90, easing: 'ease-in' }).onfinish = () => {
    el.textContent = text;
    el.animate([{ opacity: 0, transform: 'translateY(3px)' }, { opacity: 1, transform: 'none' }], { duration: 180, easing: OUT });
  };
}
