import { wireBuy } from './buy.js?v=202612042200';
import { copyFor, currentRegion, saveRegion, refineRegion, CREEM_BUY, INSTALL_CMD } from './i18n.js?v=202612042200';
import { copy2For } from './copy2.js?v=202612042200';
import { Island, autoplay, ISLAND_DEFS } from './island.js?v=202612042200';
import { VIZ, SKINS, OVERLAYS, SONG, LINE_MS, vizHTML, coverHTML, lyricOverlayHTML, skinCardHTML, relight } from './music.js?v=202612042200';
import { buildWidgets, quotaCard } from './widgets.js?v=202612042200';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const MOODS = ['working', 'busy', 'waiting', 'fishing', 'music', 'sleeping', 'happy', 'error', 'eating', 'message', 'focusing'];
const V2 = (p) => `/assets/v2/${p}`;

let region = currentRegion();
let T = {};
const lang = () => (region === 'cn' ? 'zh' : 'en');

$('#defs').innerHTML = ISLAND_DEFS;

// ---------------- copy ----------------
function applyCopy() {
  T = { ...copyFor(region), ...copy2For(region) };
  document.documentElement.lang = region === 'cn' ? 'zh-CN' : 'en';
  document.title = T.title;
  $('meta[name="description"]').setAttribute('content', T.desc);
  $$('[data-t]').forEach((el) => { const v = T[el.dataset.t]; if (typeof v === 'string') el.textContent = v; });
  $$('[data-th]').forEach((el) => { const v = T[el.dataset.th]; if (typeof v === 'string') el.innerHTML = v; });
  $$('#lang [data-l]').forEach((s) => s.classList.toggle('on', s.dataset.l === region));
  $$('img[data-v2]').forEach((img) => { img.src = V2(img.dataset.v2); });
  $('#priceNum').textContent = T['price.amount'];
  $('#buyPill').textContent = T['nav.buy'];
  $('#heroBuy').textContent = T['hero.cta2'];
  const buy = $('#buyBtn');
  buy.textContent = T['price.cta'];
  if (region === 'cn') { buy.href = '#'; buy.removeAttribute('target'); buy.removeAttribute('rel'); }
  else { buy.href = CREEM_BUY; buy.target = '_blank'; buy.rel = 'noopener'; }
  $('#cmd').textContent = '~ % ' + INSTALL_CMD;
  buildChips(); buildMoments(); buildMusic(); buildPanel(); buildMoods(); buildFaq();
  hero.setLang(lang());
  wireHero();
}

// ---------------- buy: in the app first (pays → this Mac unlocks), web checkout as fallback ----------------
wireBuy({ region: () => region, creemUrl: CREEM_BUY });

$('#lang').addEventListener('click', () => {
  region = region === 'cn' ? 'overseas' : 'cn';
  saveRegion(region);
  applyCopy();
});

// ---------------- hero: the live island ----------------
const SEQ = [['idle', 1700], ['working', 2600], ['band', 2700], ['expanded', 4200], ['idle', 1200], ['music', 5400], ['split', 3000], ['waiting', 3400], ['done', 3000], ['error', 2600], ['focus', 2800]];
const CHIPS = ['working', 'band', 'expanded', 'music', 'split', 'waiting', 'done', 'error', 'focus'];
const hero = new Island($('#heroStage'), { lang: lang(), catBase: V2('cat/') });
let stopAuto = null, resumeTimer = null;
const markChip = (s) => $$('#chips .chip').forEach((c) => c.classList.toggle('on', c.dataset.s === s));
function startAuto() { if (reduced) { hero.go('expanded'); markChip('expanded'); return; } stopAuto = autoplay(hero, SEQ, markChip); }
function buildChips() {
  $('#chips').innerHTML = CHIPS.map((s) => `<button class="chip" type="button" data-s="${s}">${T['chip.' + s]}</button>`).join('');
  $$('#chips .chip').forEach((c) => c.addEventListener('click', () => {
    if (stopAuto) { stopAuto(); stopAuto = null; }
    clearTimeout(resumeTimer);
    hero.go('idle');
    setTimeout(() => { hero.go(c.dataset.s); markChip(c.dataset.s); }, 260);
    resumeTimer = setTimeout(startAuto, 9000);
  }));
  markChip(hero.s);
}
function fitStage() {
  const box = $('#heroBox');
  const k = Math.min(1, box.clientWidth / 1240);
  box.style.setProperty('--k', k.toFixed(3));
  // The open card is the tallest state; the box only needs that much.
  box.style.height = `${Math.round(620 * k)}px`;
}
addEventListener('resize', fitStage);

// Try it: rest the pointer on the island → it swells and a light runs round its edge, then the band; click → open;
// leave → it tucks itself away.
let leaveTimer = null, bandTimer = null;
const heroBody = () => $('#heroStage .isl-body');
function wireHero() {
  const body = heroBody();
  if (!body || body.dataset.wired) return;
  body.dataset.wired = '1';
  body.addEventListener('mouseenter', () => {
    clearTimeout(leaveTimer); clearTimeout(bandTimer);
    if (!['idle', 'working', 'music', 'split'].includes(hero.s)) return;
    if (stopAuto) { stopAuto(); stopAuto = null; }
    clearTimeout(resumeTimer);
    hero.hover(true);
    bandTimer = setTimeout(() => { hero.hover(false); takeHero('band'); }, 650);
  });
  body.addEventListener('mouseleave', () => {
    clearTimeout(leaveTimer); clearTimeout(bandTimer);
    hero.hover(false);
    if (hero.s === 'band' || hero.s === 'expanded') leaveTimer = setTimeout(() => takeHero(musicOn ? 'music' : 'idle', 0), hero.s === 'expanded' ? 700 : 250);
    resumeTimer = setTimeout(startAuto, 8000);
  });
  body.addEventListener('click', () => {
    clearTimeout(leaveTimer); clearTimeout(bandTimer);
    hero.hover(false);
    takeHero(hero.s === 'expanded' ? 'band' : 'expanded');
  });
}

// ---------------- moments: one state per small stage ----------------
const MOMENTS = ['music', 'split', 'done', 'waiting', 'error', 'focus'];
let momentIslands = [];
function buildMoments() {
  const grid = $('#momentsGrid');
  grid.innerHTML = MOMENTS.map((m) => `<article class="moment reveal in" data-m="${m}"><button class="replay" type="button">↻ ${T['mo.replay']}</button><div class="mstage"><div class="stage"></div></div><div class="mtext"><h3>${T[`mo.${m}.h`]}</h3><p>${T[`mo.${m}.p`]}</p></div></article>`).join('');
  momentIslands = $$('.moment', grid).map((el) => {
    const st = $('.stage', el);
    const isl = new Island(st, { lang: lang(), catBase: V2('cat/'), state: 'idle' });
    const m = el.dataset.m;
    const play = () => { isl.go('idle'); setTimeout(() => isl.go(m === 'split' ? 'working' : m), 350); if (m === 'split') setTimeout(() => isl.go('split'), 1500); };
    $('.replay', el).addEventListener('click', play);
    new IntersectionObserver(([e], o) => { if (e.isIntersecting) { o.disconnect(); setTimeout(play, 200); } }, { threshold: 0.5 }).observe(el);
    return isl;
  });
  fitMoments();
}
function fitMoments() {
  $$('.moment .mstage').forEach((ms) => {
    const st = $('.stage', ms);
    const m = ms.closest('.moment').dataset.m;
    // Scale each state to fill its card: the widest shape of that moment fits the card with a margin.
    const w = { music: 900, split: 600, done: 700, waiting: 800, error: 680, focus: 680 }[m] || 700;
    const h = { waiting: 330 }[m] || 150;
    const k = Math.min(0.75, (ms.clientWidth - 24) / w);
    st.style.setProperty('--k', k.toFixed(3));
    ms.style.height = `${Math.round(h * k + 34)}px`;
  });
}
addEventListener('resize', fitMoments);

// ---------------- music: the island as a player, ten audio pictures, desktop lyrics, four card skins ----------------
const MC = {
  zh: {
    eyebrow: '♪ — 音乐', h: '放歌的时候，<br><em>刘海就是播放器。</em>',
    p: '收起时，左边是封面和歌名，右边是正在唱的那句歌词和跳动的音频条，岛透出封面的颜色。暂停的歌在岛上留一会儿，音频条变成柿子橙。认得 Apple Music、Spotify、网易云音乐和 YouTube Music，每个都能单独开关。',
    pause: '❚❚ 暂停', play: '▶ 播放', sides: '主岛两侧', right: '只在右侧',
    vizL: '右侧音频样式', vizH: '10 种，点一下就换；暂停时变橙。只是跟着播放状态动，不录音，也不用麦克风。',
    viz: { blocks: '粗竖条', bars: '高低竖条', fine: '细密竖条', dots: '点阵', scatter: '散点', wave: '波浪线', pulse: '心电图', meter: '仪表指针', rings: '同心圆', pills: '胶囊' },
    lyrH: '歌词弹幕', lyrP: '桌面上浮一行歌词：经典胶囊、便签贴纸、竖排诗笺，靠左或靠右。不抢键盘，鼠标点得穿，每个桌面都在，暂停就收起。',
    ov: { capsule: '经典胶囊', note: '便签贴纸', poem: '竖排诗笺' }, left: '左侧', rightS: '右侧',
    skinsH: '展开后的音乐卡片', skinsP: '四种皮肤，歌词跟着播放进度从左往右点亮。',
    skin: { classic: '经典', vinyl: '黑胶', lyric: '大歌词', aurora: '极光' },
  },
  en: {
    eyebrow: '♪ — Music', h: 'When a song plays,<br><em>the notch is the player.</em>',
    p: 'Closed, the cover and song name sit left of the notch; on the right, the line being sung and a moving audio picture, with the island glowing in the cover’s colour. A paused song stays a while, its bars turned persimmon. Works with Apple Music, Spotify, NetEase Cloud Music and YouTube Music — each with its own switch.',
    pause: '❚❚ Pause', play: '▶ Play', sides: 'Both sides', right: 'Right only',
    vizL: 'Audio picture', vizH: 'Ten looks — tap one to switch; orange when paused. It follows the play state only: nothing is recorded, no microphone.',
    viz: { blocks: 'Blocks', bars: 'Bars', fine: 'Fine', dots: 'Dots', scatter: 'Scatter', wave: 'Wave', pulse: 'Pulse', meter: 'Meter', rings: 'Rings', pills: 'Pills' },
    lyrH: 'Desktop lyrics', lyrP: 'One line of lyrics floats on your desktop — a capsule, a sticky note or a vertical poem card, left or right. Never takes the keyboard, clicks pass through, on every desktop, gone when you pause.',
    ov: { capsule: 'Capsule', note: 'Sticky note', poem: 'Poem card' }, left: 'Left', rightS: 'Right',
    skinsH: 'The music card, open', skinsP: 'Four skins; the lyric line lights up left to right with the song.',
    skin: { classic: 'Classic', vinyl: 'Vinyl', lyric: 'Big lyric', aurora: 'Aurora' },
  },
};
const mstate = { playing: true, viz: 'bars', placement: 'sides', overlay: 'capsule', side: 'right', line: 0, pos: 72 };
let musIsland = null, musTimer = null;
function buildMusic() {
  const c = MC[lang()];
  const song = SONG[lang()];
  let sec = $('#music');
  if (!sec) { sec = document.createElement('section'); sec.id = 'music'; $('#moments').after(sec); }
  sec.innerHTML = `
    <div class="head"><p class="eyebrow">${c.eyebrow}</p><h2 class="h2">${c.h}</h2><p class="sub">${c.p}</p></div>
    <div class="wrap mus">
      <article class="mus-card">
        <div class="mus-stage"><div class="stage" id="musStage"></div></div>
        <div class="mus-ctl">
          <button class="btn btn-ghost" type="button" id="musPlay"></button>
          <div class="seg" id="musPlace"><button type="button" data-p="sides">${c.sides}</button><button type="button" data-p="right">${c.right}</button></div>
        </div>
        <div class="mus-lab"><b>${c.vizL}</b>${c.vizH}</div>
        <div class="viz-grid" id="vizGrid">${VIZ.map((v) => `<button class="vz" type="button" data-v="${v}"><span class="vz-pic">${vizHTML(v, true)}</span><span class="vz-n">${c.viz[v]}</span></button>`).join('')}</div>
      </article>
      <article class="mus-card">
        <div class="desk"><div class="dmenu"></div><div class="dnotch">${coverHTML()}<span id="deskViz"></span></div><div class="lo-host" id="loHost"></div></div>
        <div class="mus-ctl">
          <div class="seg" id="loStyle">${OVERLAYS.map((o) => `<button type="button" data-o="${o}">${c.ov[o]}</button>`).join('')}</div>
          <div class="seg" id="loSide"><button type="button" data-s="left">${c.left}</button><button type="button" data-s="right">${c.rightS}</button></div>
        </div>
        <div class="txt"><h3>${c.lyrH}</h3><p>${c.lyrP}</p></div>
      </article>
    </div>
    <div class="wrap"><div class="head" style="margin:72px 0 0"><h3 class="h3s" style="margin:0;font-size:22px;letter-spacing:-.01em">${c.skinsH}</h3><p class="sub" style="margin-top:8px;font-size:15px">${c.skinsP}</p></div>
      <div class="skins" id="skins">${SKINS.map((s) => `<article class="skin"><div class="sbox">${skinCardHTML(s, song, mstate)}</div><h3>${c.skin[s]}</h3></article>`).join('')}</div></div>`;

  musIsland = new Island($('#musStage'), { lang: lang(), catBase: V2('cat/'), state: 'idle' });
  musIsland.setMusic({ playing: mstate.playing, viz: mstate.viz, placement: mstate.placement });
  setTimeout(() => musIsland && musIsland.go('music'), 120);
  fitMusic();

  const paint = () => {
    $('#musPlay').textContent = mstate.playing ? c.pause : c.play;
    $$('#musPlace button').forEach((b) => b.classList.toggle('on', b.dataset.p === mstate.placement));
    $$('#vizGrid .vz').forEach((b) => b.classList.toggle('on', b.dataset.v === mstate.viz));
    $$('#loStyle button').forEach((b) => b.classList.toggle('on', b.dataset.o === mstate.overlay));
    $$('#loSide button').forEach((b) => b.classList.toggle('on', b.dataset.s === mstate.side));
    $('#deskViz').innerHTML = vizHTML(mstate.viz, mstate.playing);
    $('#skins').classList.toggle('msk-paused', !mstate.playing);
    $$('#skins .msk-ctl .p').forEach((p) => { p.textContent = mstate.playing ? '❚❚' : '▶'; });
    paintOverlay();
  };
  const paintOverlay = () => {
    const host = $('#loHost');
    host.className = `lo-host ${mstate.side}${mstate.overlay === 'poem' ? ' poem' : ''}`;
    host.innerHTML = mstate.playing ? lyricOverlayHTML(mstate.overlay, song.lines[mstate.line]) : '';
  };
  $('#musPlay').onclick = () => { mstate.playing = !mstate.playing; musIsland.setMusic({ playing: mstate.playing }); paint(); };
  $$('#musPlace button').forEach((b) => { b.onclick = () => { mstate.placement = b.dataset.p; musIsland.setMusic({ placement: mstate.placement }); hero.setMusic({ placement: mstate.placement }); wireHero(); musIsland.go('music'); fitMusic(); paint(); }; });
  $$('#vizGrid .vz').forEach((b) => { b.onclick = () => { mstate.viz = b.dataset.v; musIsland.setMusic({ viz: mstate.viz }); hero.setMusic({ viz: mstate.viz }); paint(); }; });
  $$('#loStyle button').forEach((b) => { b.onclick = () => { mstate.overlay = b.dataset.o; paint(); }; });
  $$('#loSide button').forEach((b) => { b.onclick = () => { mstate.side = b.dataset.s; paint(); }; });
  paint();
  relight($('#skins'), LINE_MS);

  // The desktop lyric and the skins follow the same song as the islands.
  clearInterval(musTimer);
  let ms = 0;
  musTimer = setInterval(() => {
    if (!mstate.playing) return;
    mstate.pos = (mstate.pos + 0.5) % song.dur;
    $$('#skins .msk-prog .bar i').forEach((i) => { i.style.width = `${((mstate.pos / song.dur) * 100).toFixed(1)}%`; });
    $$('#skins .msk-prog .tm span:first-child').forEach((t) => { t.textContent = `${Math.floor(mstate.pos / 60)}:${String(Math.floor(mstate.pos % 60)).padStart(2, '0')}`; });
    ms += 500;
    if (ms < LINE_MS) return;
    ms = 0;
    mstate.line = (mstate.line + 1) % song.lines.length;
    $$('#skins .msk-ly').forEach((ly) => { ly.querySelectorAll('span').forEach((s) => { s.textContent = song.lines[mstate.line]; }); });
    relight($('#skins'), LINE_MS);
    paintOverlay();
  }, 500);
}
function fitMusic() {
  const ms = $('.mus-stage');
  if (!ms) return;
  const st = $('.stage', ms);
  const w = musIsland && musIsland.geo ? musIsland.geo.music.w + Math.abs(musIsland.geo.music.dx || 0) * 2 + 60 : 980;
  const k = Math.min(0.8, (ms.clientWidth - 16) / w);
  st.style.setProperty('--k', k.toFixed(3));
  ms.style.height = `${Math.round(64 * k + 80)}px`;
}
addEventListener('resize', fitMusic);

// ---------------- toolbox: HTML widgets that work; the hero island answers them ----------------
let musicOn = false;
function takeHero(state, ms) {
  if (stopAuto) { stopAuto(); stopAuto = null; }
  clearTimeout(resumeTimer);
  hero.go(state); markChip(state);
  if (ms) resumeTimer = setTimeout(() => { hero.go(musicOn ? 'music' : 'idle'); resumeTimer = setTimeout(startAuto, 6000); }, ms);
}
function buildPanel() {
  buildWidgets($('#panel'), T, lang(), {
    onFocusDone: () => takeHero('focus', 4500),
    onMusic: (on) => { musicOn = on; takeHero(on ? 'music' : 'idle', on ? 0 : 1200); if (on) resumeTimer = setTimeout(startAuto, 12000); },
  });
  $('#quotaDemo').innerHTML = quotaCard(T);
}

// ---------------- cat ----------------
function buildMoods() {
  $('#moods').innerHTML = MOODS.map((m, i) => `<li data-m="${m}"><span class="n">${String(i + 1).padStart(2, '0')}</span><span>${T['mn.' + m]}</span></li>`).join('');
  $$('#moods li').forEach((li) => {
    li.addEventListener('mouseenter', () => showCat(li.dataset.m));
    li.addEventListener('click', () => showCat(li.dataset.m));
  });
  showCat('working');
}
function showCat(m) {
  $$('#moods li').forEach((li) => li.classList.toggle('on', li.dataset.m === m));
  const img = $('#catBig');
  img.src = V2(`cat/${m}.webp`);
  img.alt = T['mn.' + m];
  $('#catCaption').textContent = `${T['mn.' + m]} — ${T['m.' + m]}`;
}

// ---------------- faq / copy ----------------
function buildFaq() {
  $('#qa').innerHTML = T.faq.map(([q, a], i) => `<details${i === 0 ? ' open' : ''}><summary>${q}</summary><p>${a}</p></details>`).join('');
}
$('#copyBtn').addEventListener('click', async () => {
  const b = $('#copyBtn');
  try { await navigator.clipboard.writeText(INSTALL_CMD); b.textContent = T['in.copied']; }
  catch { b.textContent = T['install.failed'] || 'Select and copy'; }
  setTimeout(() => { b.textContent = T['in.copy']; }, 1600);
});

// ---------------- reveal ----------------
const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { threshold: 0.15 });
$$('.reveal').forEach((el) => io.observe(el));

// ---------------- start ----------------
applyCopy();
fitStage();
startAuto();
refineRegion().then((r) => { if (r !== region) { region = r; applyCopy(); } });
