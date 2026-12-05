// The live island on the page: one black shape that morphs between the app's states (motomotos 1.1.5 mockup).
// new Island(host, { lang, catBase, state }) — call .go(state); .hover(on) for the pointer glow; .setMusic({...}).
// Motion follows the app (Sources/Motion.swift): open / close on Curve.island (0.22, 1, 0.36, 1), content on
// Curve.out (0.23, 1, 0.32, 1), no spring, no overshoot; closing is quicker than opening.

import { vizHTML, setVizPlaying, coverHTML, SONG, LINE_MS, TINT, swapText, relight } from './music.js?v=202612042200';

const ISL = 'cubic-bezier(.22,1,.36,1)';
const OUT = 'cubic-bezier(.23,1,.32,1)';
const OPEN = 620, CLOSE = 440;

const POSE = { idle: 'fishing', band: 'fishing', expanded: 'busy', working: 'working', split: 'music', waiting: 'waiting', done: 'happy', music: 'music', error: 'error', focus: 'focusing' };
const POSES = ['fishing', 'working', 'busy', 'happy', 'waiting', 'error', 'music', 'focusing'];
const COLLAPSED = ['idle', 'working', 'split', 'music'];

const TXT = {
  zh: {
    idle: '摸鱼中', agent: 'Claude Code', running: '2 个在跑', waitingN: '1 个等你批准',
    doneT: 'Claude Code 做完了', doneS: 'my-app · 用时 4 分 12 秒', view: '查看',
    errT: 'Codex 出错了', errS: 'npm test · 3 个用例没通过', back: '跳回终端',
    focusT: '番茄钟', focusS: '专注完成，休息一下',
    waitT: 'Codex 想运行一条命令', waitS: 'website · 完全访问会话', waitTag: '等你批准',
    code: ['$ npm run build', '$ rsync -av dist/ server:/var/www/site', '# 会覆盖线上 3 个文件'],
    deny: '拒绝', ok: '批准', jump: '跳回终端 →',
    left: '剩余 64%', quotaName: 'Codex 5 小时', reset: '今天 15:18 重置',
    clock: '18:42', date: '周一, 10/26', wx: '晴 18°', focus: '专注中',
    sessions: '会话', tokens: 'Token · 24 小时', quotaT: 'AI 剩余额度', q5: '5 小时', qw: '每周', q5v: '剩余 97%', qwv: '剩余 24%',
    weekday: '星期一', mdate: '10月26日',
    rows: [['C', 'my-app', '跑测试 · 12 / 40', 'run', '4:12'], ['X', 'website', 'npm run build && rsync dist/', 'wait', '0:38'], ['G', 'notes', '写好交接记录', 'done', '刚刚'], ['D', 'api-server', '读代码 · 6 个文件', 'run', '1:05']],
    state: { run: '运行中', wait: '等你批准', done: '完成' },
  },
  en: {
    idle: 'Slacking', agent: 'Claude Code', running: '2 running', waitingN: '1 needs you',
    doneT: 'Claude Code is done', doneS: 'my-app · took 4 min 12 s', view: 'View',
    errT: 'Codex hit an error', errS: 'npm test · 3 tests failed', back: 'Back to terminal',
    focusT: 'Pomodoro', focusS: 'Focus done — take a break',
    waitT: 'Codex wants to run a command', waitS: 'website · full-access session', waitTag: 'Needs you',
    code: ['$ npm run build', '$ rsync -av dist/ server:/var/www/site', '# overwrites 3 live files'],
    deny: 'Deny', ok: 'Approve', jump: 'Back to terminal →',
    left: '64% left', quotaName: 'Codex 5-hour', reset: 'resets today 15:18',
    clock: '18:42', date: 'Mon, Oct 26', wx: 'Sunny 18°', focus: 'Focusing',
    sessions: 'Sessions', tokens: 'Tokens · 24 h', quotaT: 'AI quota left', q5: '5-hour', qw: 'Weekly', q5v: '97% left', qwv: '24% left',
    weekday: 'MONDAY', mdate: 'Oct 26',
    rows: [['C', 'my-app', 'Running tests · 12 / 40', 'run', '4:12'], ['X', 'website', 'npm run build && rsync dist/', 'wait', '0:38'], ['G', 'notes', 'Wrote the handoff', 'done', 'now'], ['D', 'api-server', 'Reading code · 6 files', 'run', '1:05']],
    state: { run: 'Running', wait: 'Needs you', done: 'Done' },
  },
};

/** Island size per state (w, h, bottom radius, x offset of the centre) and the cat (x, y, height). 1 unit = 0.5 pt. */
function geometry(lang, placement) {
  // Music on the closed island grows each side of the notch on its own, so the shape sits off-centre (IslandMusic.swift).
  const notch = 280, pad = 24;
  const titleW = lang === 'zh' ? 92 : 172;
  const right = 16 + 230 + 14 + 35 + pad;                       // lyric slot + audio picture
  const sides = { left: pad + 36 + 12 + titleW + 16, right };   // cover + song name | lyric + picture
  const only = { left: 112, right: right + 36 + 14 };           // cat | cover + lyric + picture
  const m = placement === 'right' ? only : sides;
  return {
    idle:     { w: 420,  h: 64,  r: 26, cat: [18, 9, 46] },
    working:  { w: 540,  h: 64,  r: 26, cat: [18, 9, 46] },
    split:    { w: 480,  h: 64,  r: 26, cat: [18, 9, 46] },
    music:    { w: m.left + notch + m.right, h: 64, r: 26, dx: (m.right - m.left) / 2, cat: [18, 9, 46] },
    done:     { w: 660,  h: 124, r: 46, cat: [26, 30, 64] },
    error:    { w: 640,  h: 124, r: 46, cat: [26, 30, 64] },
    focus:    { w: 640,  h: 124, r: 46, cat: [26, 30, 64] },
    waiting:  { w: 760,  h: 318, r: 50, cat: [26, 24, 60] },
    band:     { w: 1000, h: 148, r: 54, cat: [24, 38, 72] },
    expanded: { w: 1120, h: 598, r: 60, cat: [84, 38, 72] },
  };
}
export const GEO = geometry('en', 'sides');

const SPARKS = (() => {
  const out = [];
  const colors = ['#5BE584', '#FFFFFF', '#FFD60A', '#B7F5C8'];
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2 + (i % 3) * 0.17;
    const d = 46 + ((i * 37) % 60);
    out.push([Math.round(Math.cos(a) * d * 1.3), Math.round(Math.sin(a) * d * 0.9), 3 + (i % 3), colors[i % 4], 0.7 + (i % 5) * 0.08, (i % 4) * 0.025]);
  }
  return out;
})();
const HIST = [8, 12, 6, 20, 34, 18, 10, 4, 6, 26, 40, 30, 22, 12, 36, 52, 28, 44];

const fade = (on, delay) => on
  ? `opacity:1;filter:blur(0);transform:translateY(0);transition:opacity .3s ${OUT} ${delay}ms,filter .3s ${OUT} ${delay}ms,transform .5s ${OUT} ${delay}ms`
  : 'opacity:0;filter:blur(6px);transform:translateY(-6px);transition:opacity .14s ease,filter .14s ease,transform .14s ease;pointer-events:none';
const rise = (on, delay) => on ? `transform:translateY(0%);transition:transform .5s ${OUT} ${delay}ms` : 'transform:translateY(115%);transition:transform .14s ease';
const ring = (frac, circ, on, delay) => `stroke-dashoffset:${(on ? circ * (1 - frac) : circ).toFixed(1)};transition:stroke-dashoffset ${on ? `1s ${OUT} ${delay}ms` : '.1s'}`;
const esc = (s) => String(s).replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
const fmt = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

export class Island {
  constructor(host, { lang = 'zh', catBase = '/assets/v2/cat/', state = 'idle' } = {}) {
    this.host = host;
    this.lang = lang;
    this.catBase = catBase;
    this.s = state;
    this.prev = state;
    this.hovering = false;
    this.music = { playing: true, viz: 'bars', placement: 'sides' };
    this.line = 0;
    this.pos = 72;
    this.build();
    this.render();
  }

  setLang(lang) { this.lang = lang; this.build(); this.render(); }

  go(state) {
    if (!this.geo[state] || state === this.s) return;
    this.prev = this.s;
    this.s = state;
    this.render();
  }

  /** Pointer over the closed island: it swells a little and a light runs round its edge (Motion.swell*, hover glow). */
  hover(on) {
    if (on === this.hovering) return;
    this.hovering = on;
    this.render();
  }

  /** playing / viz (one of VIZ) / placement ('sides' | 'right'). */
  setMusic(next) {
    const before = this.music;
    this.music = { ...before, ...next };
    if (next.placement && next.placement !== before.placement) { this.build(); this.render(); return; }
    if (next.viz && next.viz !== before.viz) this.els.viz.innerHTML = vizHTML(this.music.viz, this.music.playing);
    setVizPlaying(this.els.viz.firstElementChild, this.music.playing);
    this.root.classList.toggle('paused', !this.music.playing);
    this.tick();
  }

  // ---- DOM ---------------------------------------------------------------
  build() {
    const t = TXT[this.lang] || TXT.zh;
    const song = SONG[this.lang] || SONG.zh;
    this.geo = geometry(this.lang, this.music.placement);
    const tone = { run: '#4DA3FF', wait: '#FFB020', done: '#34C759' };
    const sides = this.music.placement !== 'right';
    clearInterval(this.timer);
    this.timer = null;
    this.host.innerHTML = `
<div class="isl${this.music.playing ? '' : ' paused'}" data-s="idle" style="--tint:${TINT}">
  <div class="isl-glow" data-k="glow"></div>
  <div class="isl-bglow" data-k="bubbleGlow"></div>
  <div class="isl-goo" style="filter:url(#isl-goo)">
    <div class="isl-shape" data-k="shape"></div>
    <div class="isl-bshape" data-k="bubbleShape"></div>
  </div>
  <div class="isl-bubble" data-k="bubble">
    <svg width="64" height="64" viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="27" fill="none" stroke="rgba(255,255,255,.16)" stroke-width="3"/><circle cx="32" cy="32" r="27" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-dasharray="169.6" stroke-dashoffset="112" transform="rotate(-90 32 32)" data-k="dropRing"/></svg>
    ${coverHTML('c-drop')}
  </div>
  <div class="isl-sparks" data-k="sparks">${SPARKS.map((p) => `<span style="width:${p[2]}px;height:${p[2]}px;margin:${-p[2] / 2}px 0 0 ${-p[2] / 2}px;background:${p[3]};box-shadow:0 0 ${p[2] * 2}px ${p[3]};--dx:${p[0]}px;--dy:${p[1]}px;--dur:${p[4].toFixed(2)}s;--del:${(0.62 + p[5]).toFixed(3)}s"></span>`).join('')}<b data-k="shock"></b></div>
  <div class="isl-halo" data-k="halo"><i></i></div>
  <div class="isl-ripple" data-k="ripple"></div>
  <div class="isl-body" data-k="island">
    <div class="isl-sweep" data-k="sweep"></div>
    <div class="isl-cat" data-k="cat">${POSES.map((p) => `<img src="${this.catBase}${p}.webp" alt="" data-pose="${p}">`).join('')}</div>
    <div class="ear" data-k="idleEar"><span class="dim">${esc(t.idle)}</span></div>
    <div class="ear" data-k="workEar"><svg class="spin" width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="6.5" fill="none" stroke="rgba(255,255,255,.18)" stroke-width="2"/><path d="M8 1.5 A6.5 6.5 0 0 1 14.5 8" fill="none" stroke="#7DB8FF" stroke-width="2" stroke-linecap="round"/></svg><span class="mid">${esc(t.agent)}</span><span class="mono strong" data-k="elapsed">2:41</span></div>
    <div class="ear lear" data-k="musicL">${sides ? `${coverHTML('c-ear')}<span class="mtitle" style="max-width:${this.lang === 'zh' ? 92 : 172}px">${esc(song.title)}</span>` : ''}</div>
    <div class="ear mear" data-k="musicR">${sides ? '' : coverHTML('c-ear')}<span class="mlyric" data-k="lyric">${esc(song.lines[this.line])}</span><span class="vizbox" data-k="viz">${vizHTML(this.music.viz, this.music.playing)}</span></div>
    <div class="fill" data-k="done">
      <svg class="mark ok" width="44" height="44" viewBox="0 0 44 44" aria-hidden="true"><circle cx="22" cy="22" r="20" fill="none" stroke="#34C759" stroke-width="2.5" data-k="doneRing"/><path d="M13.5 22.5 l6 6 l11 -12.5" fill="none" stroke="#34C759" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" data-k="doneTick"/></svg>
      <div class="ln l1"><div data-k="rise1">${esc(t.doneT)}</div></div><div class="ln l2"><div data-k="rise2">${esc(t.doneS)}</div></div>
      <div class="pill" data-k="pillDone">${esc(t.view)}</div>
    </div>
    <div class="fill" data-k="focusN">
      <svg class="mark ok" width="44" height="44" viewBox="0 0 44 44" aria-hidden="true"><circle cx="22" cy="22" r="20" fill="none" stroke="#FF6A55" stroke-width="2.5"/><path d="M22 12v10l6 4" fill="none" stroke="#FF6A55" stroke-width="3" stroke-linecap="round"/></svg>
      <div class="ln l1"><div data-k="rise1f">${esc(t.focusT)}</div></div><div class="ln l2"><div data-k="rise2f">${esc(t.focusS)}</div></div>
    </div>
    <div class="fill" data-k="error">
      <svg class="mark bad" width="44" height="44" viewBox="0 0 44 44" aria-hidden="true"><circle cx="22" cy="22" r="20" fill="none" stroke="#FF453A" stroke-width="2.5"/><path d="M15.5 15.5 l13 13 M28.5 15.5 l-13 13" fill="none" stroke="#FF453A" stroke-width="3" stroke-linecap="round"/></svg>
      <div class="ln l1"><div data-k="rise1e">${esc(t.errT)}</div></div><div class="ln l2"><div data-k="rise2e">${esc(t.errS)}</div></div>
      <div class="pill" data-k="pillError">${esc(t.back)}</div>
    </div>
    <div class="fill" data-k="waiting">
      <div class="ln w1"><div data-k="rise1w">${esc(t.waitT)}</div></div><div class="ln w2"><div data-k="rise2w">${esc(t.waitS)}</div></div>
      <div class="wtag"><i></i><span>${esc(t.waitTag)}</span></div>
      <div class="code mono" data-k="code"><div>${esc(t.code[0])}</div><div class="c2">${esc(t.code[1])}</div><div class="c3">${esc(t.code[2])}</div></div>
      <div class="acts" data-k="actions"><span class="dim">${esc(t.jump)}</span><div><span class="b">${esc(t.deny)}</span><span class="b ok">${esc(t.ok)}</span></div></div>
    </div>
    <div class="band" data-k="band">
      <div class="m m1" data-k="m1"><div class="t1">${esc(t.running)}</div><div class="t2 amber">${esc(t.waitingN)}</div><div class="coins"><span>C</span><span>X</span><span>D</span></div></div>
      <div class="sep" style="left:250px"></div>
      <div class="m m2 row" data-k="m2"><svg width="58" height="58" viewBox="0 0 58 58" aria-hidden="true"><circle cx="29" cy="29" r="24" fill="none" stroke="rgba(255,255,255,.14)" stroke-width="6"/><circle cx="29" cy="29" r="24" fill="none" stroke="url(#isl-q)" stroke-width="6" stroke-linecap="round" stroke-dasharray="150.8" transform="rotate(-90 29 29)" data-k="ringQ"/></svg><div><div class="big">${esc(t.left)}</div><div class="t3">${esc(t.quotaName)}</div><div class="t4">${esc(t.reset)}</div></div></div>
      <div class="sep" style="left:448px"></div>
      <div class="m m3 row" data-k="m3">${coverHTML('c-band')}<div class="bm"><div class="song">${esc(song.title)}</div><div class="t3">${esc(song.artist)}</div><div class="bprog"><span class="mono" data-k="bpos">${fmt(this.pos)}</span><i><b data-k="bbar"></b></i><span class="mono">${fmt(song.dur)}</span></div></div></div>
      <div class="sep" style="left:712px"></div>
      <div class="m m4" data-k="m4"><div class="t3">${esc(t.date)}</div><div class="clock">${esc(t.clock)}</div><div class="t3">${esc(t.wx)}</div></div>
      <div class="sep" style="left:858px"></div>
      <div class="m m5" data-k="m5"><svg width="58" height="58" viewBox="0 0 58 58" aria-hidden="true"><circle cx="29" cy="29" r="24" fill="none" stroke="rgba(255,255,255,.14)" stroke-width="6"/><circle cx="29" cy="29" r="24" fill="none" stroke="#FF6A55" stroke-width="6" stroke-linecap="round" stroke-dasharray="150.8" transform="rotate(-90 29 29)" data-k="ringP"/><text x="29" y="34" text-anchor="middle" font-size="14" font-weight="600" fill="#fff">24'</text></svg><div class="t3">${esc(t.focus)}</div></div>
    </div>
    <div class="lower" data-k="lower">
      <div class="hair"></div>
      <div class="cap">${esc(t.sessions)}</div>
      ${t.rows.map((r, i) => `<div class="srow" data-k="row${i}"><span class="mark">${r[0]}</span><div class="sx"><div class="p">${esc(r[1])}</div><div class="st">${esc(r[2])}</div></div><span class="state" style="color:${tone[r[3]]};background:${tone[r[3]]}22">${esc(t.state[r[3]])}</span><span class="tm mono">${esc(r[4])}</span></div>`).join('')}
      <div class="tile tq" style="left:620px;top:22px" data-k="t1"><div class="th"><i></i>${esc(t.quotaT)}</div><div class="qn">Claude</div>
        <div class="qr"><span>${esc(t.q5)}</span><b>${esc(t.q5v)}</b></div><div class="qb"><i data-k="qb1"></i></div>
        <div class="qr"><span>${esc(t.qw)}</span><b class="warm">${esc(t.qwv)}</b></div><div class="qb"><i data-k="qb2"></i></div></div>
      <div class="tile" style="left:840px;top:22px" data-k="t2"><div class="t3">${esc(t.tokens)}</div><div class="tbig">279M</div><div class="hist">${HIST.map((h, i) => `<i style="height:${h}px;transition-delay:${420 + i * 25}ms"${i === HIST.length - 1 ? ' class="hot"' : ''}></i>`).join('')}</div></div>
      <div class="tile tm2" style="left:620px;top:222px" data-k="t3"><div class="mrow">${coverHTML('c-card')}<div class="mtx"><div class="song">${esc(song.title)}</div><div class="t3">${esc(song.artist)}</div></div></div>
        <div class="msk-ly"><span class="dim" data-k="cardLine">${esc(song.lines[this.line])}</span><span class="lit" data-k="cardLit">${esc(song.lines[this.line])}</span></div>
        <div class="mctl"><span>⏮</span><span class="p" data-k="cardPlay">${this.music.playing ? '❚❚' : '▶'}</span><span>⏭</span></div></div>
      <div class="tile tclk" style="left:840px;top:222px" data-k="t4"><div class="red">${esc(t.weekday)}</div><div class="day">${esc(t.clock)}</div><div class="t3">${esc(t.mdate)}</div>
        <svg class="face" width="64" height="64" viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="30" fill="#0E0E10" stroke="rgba(255,255,255,.1)"/>${[...Array(12)].map((_, i) => `<line x1="32" y1="5" x2="32" y2="${i % 3 ? 8 : 10}" stroke="rgba(255,255,255,${i % 3 ? '.35' : '.8'})" stroke-width="${i % 3 ? 1 : 2}" transform="rotate(${i * 30} 32 32)"/>`).join('')}<line x1="32" y1="32" x2="32" y2="15" stroke="#fff" stroke-width="2.5" stroke-linecap="round" transform="rotate(201 32 32)"/><line x1="32" y1="32" x2="32" y2="9" stroke="#fff" stroke-width="1.6" stroke-linecap="round" transform="rotate(252 32 32)"/><circle cx="32" cy="32" r="2.4" fill="#FF6A55"/></svg></div>
    </div>
  </div>
</div>`;
    this.els = {};
    this.host.querySelectorAll('[data-k]').forEach((el) => { this.els[el.dataset.k] = el; el.dataset.base = el.getAttribute('style') || ''; });
    this.root = this.host.firstElementChild;
    this.cats = [...this.host.querySelectorAll('.isl-cat img')];
    this.hist = [...this.host.querySelectorAll('.hist i')];
  }

  // ---- the song moves on while it is on screen -----------------------------
  tick() {
    const live = ['music', 'split', 'band', 'expanded'].includes(this.s) && this.music.playing;
    if (live && !this.timer) {
      let ms = 0;
      this.timer = setInterval(() => {
        const song = SONG[this.lang] || SONG.zh;
        this.pos = (this.pos + 0.5) % song.dur;
        ms += 500;
        if (ms >= LINE_MS) { ms = 0; this.nextLine(); }
        this.paintProgress();
      }, 500);
    } else if (!live && this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
    if (this.els.cardPlay) this.els.cardPlay.textContent = this.music.playing ? '❚❚' : '▶';
  }

  nextLine() {
    const song = SONG[this.lang] || SONG.zh;
    this.line = (this.line + 1) % song.lines.length;
    const text = song.lines[this.line];
    swapText(this.els.lyric, text);
    if (this.els.cardLine) { this.els.cardLine.textContent = text; this.els.cardLit.textContent = text; relight(this.els.t3); }
  }

  paintProgress() {
    const song = SONG[this.lang] || SONG.zh;
    if (this.els.bpos) this.els.bpos.textContent = fmt(this.pos);
    if (this.els.bbar) this.els.bbar.style.width = `${((this.pos / song.dur) * 100).toFixed(1)}%`;
    if (this.els.dropRing) this.els.dropRing.style.strokeDashoffset = (169.6 * (1 - this.pos / song.dur)).toFixed(1);
  }

  // ---- styles per state ---------------------------------------------------
  render() {
    const s = this.s;
    const G = this.geo[s];
    const on = (k) => (Array.isArray(k) ? k.includes(s) : s === k);
    const e = this.els;
    const set = (k, css) => { if (e[k]) e[k].style.cssText = css; };
    this.root.dataset.s = s;

    // Grow on Curve.island; shrink on the same curve, quicker. The pointer swell is a short ease-out.
    const P = this.geo[this.prev] || G;
    const growing = G.w * G.h >= P.w * P.h;
    const swell = this.hovering && COLLAPSED.includes(s);
    const w = swell ? G.w + Math.min(28, G.w * 0.05) : G.w;
    const h = swell ? G.h + 12 : G.h;
    const D = swell || this.swelled ? '220ms' : `${growing ? OPEN : CLOSE}ms`;
    this.swelled = swell;
    const x = -w / 2 + (G.dx || 0);
    const geo = `width ${D} ${ISL},height ${D} ${ISL},border-radius ${D} ${ISL},margin-left ${D} ${ISL},box-shadow .4s ${OUT}`;
    const shake = s === 'error' ? 'animation:isl-shake .52s ease-out .45s 1;' : '';
    set('shape', `width:${w}px;height:${h + 40}px;margin-left:${x}px;border-radius:0 0 ${G.r}px ${G.r}px;transition:${geo};${shake}`);
    const split = s === 'split';
    const bl = split ? G.w / 2 + 14 : G.w / 2 - 70;
    set('bubbleShape', `margin-left:${bl}px;transition:margin-left .8s ${ISL} ${split ? 240 : 0}ms`);
    const shadow = `inset 0 -1px 0 rgba(255,255,255,${G.h > 100 ? '.09' : '.06'})`;
    set('island', `width:${w}px;height:${h}px;margin-left:${x}px;border-radius:0 0 ${G.r}px ${G.r}px;transition:${geo};box-shadow:${shadow};${shake}`);

    // Hover glow: a light running round the outline plus a faint ripple, only on the closed island.
    const halo = `width:${w + 4}px;height:${h + 2}px;margin-left:${x - 2}px;border-radius:0 0 ${G.r + 2}px ${G.r + 2}px;transition:opacity ${swell ? '.18s' : '.16s'} ${OUT},width ${D} ${ISL},height ${D} ${ISL},margin-left ${D} ${ISL};opacity:${swell ? 1 : 0}`;
    set('halo', halo);
    set('ripple', `width:${w}px;height:${h}px;margin-left:${x}px;border-radius:0 0 ${G.r}px ${G.r}px;--rx:${((w + 14) / w).toFixed(3)};--ry:${((h + 7) / h).toFixed(3)};${swell ? '' : 'animation:none;opacity:0'}`);

    const glows = {
      working: ['linear-gradient(90deg,#4DA3FF,#8B5CFF,#FF6AD5,#4DA3FF,#8B5CFF)', 'isl-flow 5s linear infinite', 0.85],
      split: ['linear-gradient(90deg,#4DA3FF,#8B5CFF,#FF6AD5,#4DA3FF,#8B5CFF)', 'isl-flow 5s linear infinite', 0.7],
      waiting: ['linear-gradient(90deg,#FFB020,#FFD66B,#FF7A2F,#FFB020,#FFD66B)', 'isl-flow 4.5s linear infinite', 0.82],
      done: ['linear-gradient(90deg,#34C759,#5BE5B0,#A8F5C8,#34C759,#5BE5B0)', 'isl-flow 5s linear infinite', 0.78],
      focus: ['linear-gradient(90deg,#FF6A55,#FF9E6B,#FFB88C,#FF6A55,#FF9E6B)', 'isl-flow 5s linear infinite', 0.76],
      error: ['linear-gradient(90deg,#FF453A,#FF6E8A,#FF8552,#FF453A,#FF6E8A)', 'isl-flow 4.5s linear infinite', 0.8],
      music: [`linear-gradient(90deg,${TINT},#FFB997,#D9623A,${TINT},#FFB997)`, 'isl-flow 7s linear infinite', this.music.playing ? 0.55 : 0.24],
    };
    const g = glows[s];
    const big = G.h > 100;
    const gw = G.w + (big ? 28 : 20), gh = G.h + (big ? 26 : 26);
    set('glow', `width:${gw}px;height:${gh}px;margin-left:${-gw / 2 + (G.dx || 0)}px;border-radius:0 0 ${G.r + 16}px ${G.r + 16}px;filter:blur(${big ? 26 : 18}px);background:${g ? g[0] : 'transparent'};background-size:300% 100%;opacity:${g ? g[2] : 0};animation:${g ? g[1] : 'none'};transition:width ${D} ${ISL},height ${D} ${ISL},margin-left ${D} ${ISL},opacity .5s ease`);
    set('bubbleGlow', `margin-left:${bl - 8}px;opacity:${split ? 0.55 : 0};transition:opacity .5s ease ${split ? 560 : 0}ms,margin-left .8s ${ISL} ${split ? 240 : 0}ms`);
    set('bubble', `margin-left:${bl}px;opacity:${split ? 1 : 0};filter:blur(${split ? 0 : 6}px);transition:margin-left .8s ${ISL} ${split ? 240 : 0}ms,opacity .3s ${OUT} ${split ? 640 : 0}ms,filter .3s ${OUT} ${split ? 640 : 0}ms`);

    // Sparks + shock ring replay on every visit to 「做完了」 / 「番茄钟」.
    const sparkOn = s === 'done' || s === 'focus';
    set('sparks', `margin-left:${-G.w / 2 + 150}px;transition:margin-left ${D} ${ISL}`);
    e.sparks.classList.remove('go'); void e.sparks.offsetWidth; if (sparkOn) e.sparks.classList.add('go');
    const sweepOn = on(['done', 'waiting', 'error', 'band', 'focus']);
    e.sweep.classList.remove('go'); void e.sweep.offsetWidth; if (sweepOn) e.sweep.classList.add('go');

    // The cat steps aside while the song name sits left of the notch.
    const C = G.cat;
    const catAway = s === 'music' && this.music.placement !== 'right';
    set('cat', `left:${C[0]}px;top:${C[1]}px;height:${C[2]}px;width:${Math.round(C[2] * 1.4)}px;opacity:${catAway ? 0 : 1};transform:scale(${catAway ? 0.7 : 1});transition:left ${D} ${ISL},top ${D} ${ISL},height ${D} ${ISL},width ${D} ${ISL},opacity .2s ${OUT},transform .3s ${OUT}`);
    const pose = POSE[s];
    this.cats.forEach((img) => { const v = img.dataset.pose === pose; img.style.opacity = v ? 1 : 0; img.style.filter = `blur(${v ? 0 : 6}px)`; });

    set('idleEar', fade(s === 'idle', 140));
    set('workEar', fade(on(['working', 'split']), 200));
    set('musicL', `left:24px;right:auto;${fade(s === 'music' && this.music.placement !== 'right', 200)}`);
    set('musicR', fade(s === 'music', 240));
    set('done', fade(s === 'done', 120));
    set('doneRing', `stroke-dasharray:126;stroke-dashoffset:${s === 'done' ? 0 : 126};transition:stroke-dashoffset ${s === 'done' ? `.5s ${OUT} .2s` : '.1s'}`);
    set('doneTick', `stroke-dasharray:32;stroke-dashoffset:${s === 'done' ? 0 : 32};transition:stroke-dashoffset ${s === 'done' ? `.3s ${OUT} .55s` : '.1s'}`);
    set('rise1', rise(s === 'done', 240)); set('rise2', rise(s === 'done', 300));
    set('pillDone', fade(s === 'done', 380));
    set('focusN', fade(s === 'focus', 120));
    set('rise1f', rise(s === 'focus', 240)); set('rise2f', rise(s === 'focus', 300));
    set('error', fade(s === 'error', 120));
    set('rise1e', rise(s === 'error', 240)); set('rise2e', rise(s === 'error', 300));
    set('pillError', fade(s === 'error', 380));
    set('waiting', fade(s === 'waiting', 140));
    set('rise1w', rise(s === 'waiting', 240)); set('rise2w', rise(s === 'waiting', 300));
    set('code', fade(s === 'waiting', 340));
    set('actions', fade(s === 'waiting', 420));
    set('band', fade(on(['band', 'expanded']), 60));
    [[112, 36, 130], [270, 44, 170], [468, 40, 236], [732, 34, 120], [878, 30, 90]].forEach((m, i) => {
      set(`m${i + 1}`, `left:${m[0]}px;top:${m[1]}px;width:${m[2]}px;${fade(on(['band', 'expanded']), 160 + i * 50)}`);
    });
    set('ringQ', ring(0.64, 150.8, on(['band', 'expanded']), 300));
    set('ringP', ring(0.58, 150.8, on(['band', 'expanded']), 480));
    set('lower', fade(s === 'expanded', 180));
    for (let i = 0; i < 4; i++) set(`row${i}`, `top:${52 + i * 70}px;${fade(s === 'expanded', 260 + i * 55)}`);
    ['t1', 't2', 't3', 't4'].forEach((k, i) => { e[k].style.cssText = e[k].dataset.base + ';' + fade(s === 'expanded', 340 + i * 55); });
    set('qb1', `width:${s === 'expanded' ? 97 : 0}%;transition:width 1s ${OUT} 480ms`);
    set('qb2', `width:${s === 'expanded' ? 24 : 0}%;transition:width 1s ${OUT} 540ms`);
    this.hist.forEach((hh) => { hh.style.transform = `scaleY(${s === 'expanded' ? 1 : 0})`; });
    if (s === 'expanded') relight(e.t3);
    this.paintProgress();
    this.tick();
  }
}

/** Plays the states in order, holding each for its time (ms). Returns a stop function. */
export function autoplay(island, seq, onStep) {
  let i = 0, timer = null, stopped = false;
  const step = () => {
    if (stopped) return;
    const [s, ms] = seq[i % seq.length];
    island.go(s);
    if (onStep) onStep(s, i % seq.length);
    i++;
    timer = setTimeout(step, ms);
  };
  step();
  return () => { stopped = true; clearTimeout(timer); };
}

/** The SVG filter + gradient the island uses; add once per page. */
export const ISLAND_DEFS = `<svg width="0" height="0" aria-hidden="true" style="position:absolute"><defs>
<filter id="isl-goo" x="-20%" y="-20%" width="140%" height="160%"><feGaussianBlur in="SourceGraphic" stdDeviation="8"/><feColorMatrix mode="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 26 -11"/></filter>
<linearGradient id="isl-q" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FFD08A"/><stop offset="1" stop-color="#FF8A3D"/></linearGradient>
</defs></svg>`;
