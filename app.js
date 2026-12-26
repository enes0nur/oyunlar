'use strict';

// Arama ve filtreler bu kadar oyundan sonra kendiliğinden görünür.
const FILTERS_FROM = 6;
const RECENT_KEY = 'oyunlar-son-oynananlar';

const $ = (id) => document.getElementById(id);
const onPhone = matchMedia('(hover: none) and (pointer: coarse)').matches;

function el(tag, props = {}, ...children) {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children);
  return node;
}

async function loadGames() {
  const res = await fetch('games.json');
  if (!res.ok) throw new Error('games.json: ' + res.status);
  return res.json();
}

function readRecent() {
  try {
    const list = JSON.parse(localStorage.getItem(RECENT_KEY));
    return Array.isArray(list) ? list : [];
  } catch { return []; }
}

function rememberGame(id) {
  try {
    localStorage.setItem(RECENT_KEY, JSON.stringify([id, ...readRecent().filter((x) => x !== id)].slice(0, 4)));
  } catch { /* kayıt kapalıysa liste boş kalır */ }
}

const worksOnPhone = (game) => game.devices.includes('telefon');
const playersText = (game) => game.players.join('-') + ' kişilik';
const deviceText = (game) => !worksOnPhone(game) ? 'Yalnızca bilgisayar'
  : game.devices.includes('bilgisayar') ? 'Bilgisayar ve telefon' : 'Yalnızca telefon';

// Tanıtım sayfası olan oyun orada, olmayan ortak oynatıcıda açılır. #oyna oyunu hemen başlatır.
const playPage = (game) => game.page ? game.page + '#oyna' : 'oyna.html?id=' + encodeURIComponent(game.id);

// Telefonda ekran küçük: oyun çerçevesiz, doğrudan açılır.
function playLink(game, props) {
  const direct = onPhone && worksOnPhone(game);
  const link = el('a', { href: direct ? game.url : playPage(game), ...props });
  if (direct) link.addEventListener('click', () => rememberGame(game.id));
  return link;
}

function smallLink(game) {
  const link = playLink(game, { className: 'mini' });
  link.append(el('img', { src: game.cover, alt: '', width: 96, height: 54 }), el('span', { textContent: game.title }));
  return link;
}

function card(game) {
  const link = playLink(game, { className: 'card' });
  link.append(
    el('img', { src: game.cover, alt: game.title + ' oyunundan bir sahne', width: 1280, height: 720 }),
    el('div', { className: 'card-body' },
      el('h2', { textContent: game.title }),
      el('p', { textContent: game.description }),
      el('ul', { className: 'tags' },
        ...[game.category, playersText(game), deviceText(game)].map((t) => el('li', { textContent: t }))),
      el('span', { className: 'btn', textContent: 'Oyna' })));
  return el('li', {}, link);
}

/* ---------- Ana sayfa ---------- */
function showHome(games) {
  const played = readRecent().map((id) => games.find((g) => g.id === id)).filter(Boolean);
  $('recent').hidden = !played.length;
  $('recent-list').replaceChildren(...played.map(smallLink));

  const filters = [
    ['Tümü', () => true],
    ...[...new Set(games.map((g) => g.category))].map((c) => [c, (g) => g.category === c]),
    ['2 kişilik', (g) => g.players.includes(2)],
    ['Telefonda oynanan', worksOnPhone],
  ];
  let active = filters[0];

  function draw() {
    const q = $('search').value.trim().toLocaleLowerCase('tr');
    const found = games.filter((g) => active[1](g) && (g.title + ' ' + g.description).toLocaleLowerCase('tr').includes(q));
    $('games').replaceChildren(...found.map(card));
    $('message').hidden = found.length > 0;
    $('message').textContent = 'Bu aramaya uyan oyun yok. Başka bir kelime dene ya da "Tümü" seçeneğine dön.';
  }

  $('filters').hidden = games.length < FILTERS_FROM;
  $('search').addEventListener('input', draw);
  $('chips').replaceChildren(...filters.map((f) => {
    const chip = el('button', { type: 'button', className: 'chip', textContent: f[0] });
    chip.setAttribute('aria-pressed', f === active);
    chip.addEventListener('click', () => {
      active = f;
      for (const c of $('chips').children) c.setAttribute('aria-pressed', c === chip);
      draw();
    });
    return chip;
  }));
  draw();
}

/* ---------- Oynatıcı ---------- */
// Oyunda tekerlek çevrilince arkadaki sayfa kaymasın; oyunun kendi listeleri kaymaya devam etsin.
function keepWheelInside(frame) {
  try {
    const win = frame.contentWindow;
    win.addEventListener('wheel', (e) => {
      for (let n = e.target; n && n.nodeType === 1; n = n.parentElement) {
        const scrolls = /auto|scroll/.test(win.getComputedStyle(n).overflowY);
        const room = e.deltaY < 0 ? n.scrollTop > 0 : n.scrollTop + n.clientHeight < n.scrollHeight - 1;
        if (scrolls && room) return;
      }
      e.preventDefault();
    }, { passive: false });
  } catch { /* başka sitedeki oyuna erişilemez */ }
}

function showPlayer(games) {
  const own = document.body.dataset.game;
  const game = games.find((g) => g.id === (own || new URLSearchParams(location.search).get('id')));
  if (!own && game?.page) return location.replace(playPage(game));
  if (!game) {
    $('message').hidden = false;
    $('message').textContent = 'Bu oyun bulunamadı. Aşağıdan başka bir oyun seçebilirsin.';
  } else {
    if (!own) document.title = game.title + ' oyna';
    $('title').textContent = game.title;
    $('player').hidden = false;
    $('open').href = game.url;
    $('controls').replaceChildren(...game.controls.map(([key, what]) =>
      el('div', {}, el('dt', { textContent: key }), el('dd', { textContent: what }))));

    const stage = $('stage');
    const start = () => {
      const frame = el('iframe', { title: game.title, allow: 'autoplay; fullscreen; gamepad' });
      frame.addEventListener('load', () => { keepWheelInside(frame); frame.focus(); });
      frame.src = game.url;
      stage.replaceChildren(frame);
      rememberGame(game.id);
      // iPhone tam ekranı desteklemez; orada "Ayrı sayfada aç" kalır.
      $('full').hidden = !document.fullscreenEnabled;
    };

    if (onPhone && !worksOnPhone(game)) {
      const anyway = el('button', { type: 'button', className: 'btn', textContent: 'Yine de aç' });
      anyway.addEventListener('click', start);
      stage.append(el('div', { className: 'notice' },
        el('p', { textContent: 'Bu oyun fare ve klavye ister. Telefonda açılır ama oynanamaz.' }), anyway));
    } else if (own && location.hash !== '#oyna') {
      // Telefonda bağlantı oyunu doğrudan açar.
      $('start').addEventListener('click', (e) => {
        if (onPhone) return rememberGame(game.id);
        e.preventDefault();
        start();
      });
    } else start();

    if (document.fullscreenEnabled) {
      $('full').addEventListener('click', async () => {
        try {
          await stage.requestFullscreen();
          $('message').hidden = true;
        } catch {
          $('message').hidden = false;
          $('message').textContent = 'Tarayıcı tam ekrana izin vermedi. F11 tuşunu ya da "Ayrı sayfada aç" düğmesini dene.';
        }
        stage.querySelector('iframe')?.focus();
      });
    }
  }

  const others = games.filter((g) => g !== game);
  $('others').hidden = !others.length;
  $('others-list').replaceChildren(...others.map(smallLink));
}

// Geri tuşuyla dönünce "Son oynadıkların" güncel görünsün.
addEventListener('pageshow', (e) => { if (e.persisted && !$('stage')) location.reload(); });

loadGames().then($('stage') ? showPlayer : showHome).catch((err) => {
  console.error(err);
  $('message').hidden = false;
  $('message').textContent = location.protocol === 'file:'
    ? 'Oyun listesi, dosyaya çift tıklayınca açılmaz. Siteyi internet adresinden aç.'
    : 'Oyun listesi yüklenemedi. Sayfayı yenile ya da biraz sonra tekrar dene.';
});
