// Tanıtım sayfalarının oynatıcısı. Ana sayfanın kodu index.html içindedir.
'use strict';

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

const worksOnPhone = (game) => game.devices.includes('telefon');
// Tanıtım sayfası olan oyun orada, olmayan ortak oynatıcıda açılır. #oyna oyunu hemen başlatır.
const playPage = (game) => game.page ? game.page + '#oyna' : 'oyna.html?id=' + encodeURIComponent(game.id);

// Telefonda ekran küçük: oyun çerçevesiz, doğrudan açılır.
function playLink(game, props) {
  const direct = onPhone && worksOnPhone(game);
  return el('a', { href: direct ? game.url : playPage(game), ...props });
}

function smallLink(game) {
  const link = playLink(game, { className: 'mini' });
  link.append(el('img', { src: `img/kart/${game.id}.webp`, alt: '', width: 800, height: 450, loading: 'lazy' }), el('span', { textContent: game.title }));
  return link;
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
        if (onPhone) return;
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

loadGames().then(showPlayer).catch((err) => {
  console.error(err);
  $('message').hidden = false;
  $('message').textContent = location.protocol === 'file:'
    ? 'Oyun listesi, dosyaya çift tıklayınca açılmaz. Siteyi internet adresinden aç.'
    : 'Oyun listesi yüklenemedi. Sayfayı yenile ya da biraz sonra tekrar dene.';
});
