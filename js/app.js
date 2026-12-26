/* ============================================
   GAME STATION — App Shell
   ============================================ */

/**
 * games: array of game objects to register.
 * Shape: { id, title, genre, color, path, playtime }
 *
 * Add entries here when you drop in a new game, and put its
 * cover art (16:9) at games/<id>/cover.jpg.
 * The home page will populate itself automatically.
 */
const games = [
  {
    id: "bull-run",
    title: "牛市牌局 Bull Run",
    genre: "Roguelike",
    color: "#F3EFE6",
    path: "games/bull-run/index.html",
    playtime: "30–45 min",
    icon: "📈"
  },
  {
    id: "neon-dragon",
    title: "Neon Dragon",
    genre: "Arcade",
    color: "#050505",
    path: "games/neon-dragon/index.html",
    playtime: "5–15 min",
    icon: "🐉"
  },
  {
    id: "elemental-evolution",
    title: "元素进化大乱斗",
    genre: "Simulation",
    color: "#1a3a1a",
    path: "games/elemental-evolution/index.html",
    playtime: "∞",
    icon: "⚡"
  },
  {
    id: "emojimon",
    title: "EmojiMon Adventure",
    genre: "RPG",
    color: "#0f380f",
    path: "games/emojimon/index.html",
    playtime: "10–30 min",
    icon: "⚔️"
  },
  {
    id: "zippo-lighter",
    title: "IGNIS 打火机 Lighter",
    genre: "Toy",
    color: "#1a1200",
    path: "games/zippo-lighter/index.html",
    playtime: "∞",
    icon: "🔥"
  },
  {
    id: "wooden-fish",
    title: "木鱼 Wooden Fish",
    genre: "Toy",
    color: "#123431",
    path: "games/wooden-fish/index.html",
    playtime: "∞",
    icon: "🐟"
  },
  {
    id: "turntable",
    title: "黑胶唱片机 Turntable",
    genre: "Toy",
    color: "#c98b4b",
    path: "games/turntable/index.html",
    playtime: "∞",
    icon: "🎶"
  },
  {
    id: "keyboard",
    title: "机械键盘 Keyboard",
    genre: "Toy",
    color: "#d9dde6",
    path: "games/keyboard/index.html",
    playtime: "∞",
    icon: "⌨️"
  },
  {
    id: "safe-cracker",
    title: "保险箱 Safe Cracker",
    genre: "Toy",
    color: "#33544a",
    path: "games/safe-cracker/index.html",
    playtime: "∞",
    icon: "🔐"
  },
  {
    id: "blackjack",
    title: "Royal Blackjack",
    genre: "Card Game",
    color: "#052e16",
    path: "games/blackjack/index.html",
    playtime: "5–20 min",
    icon: "♠️"
  },
  {
    id: "monopoly-malaysia",
    title: "大富翁：议会之路",
    genre: "Strategy",
    color: "#1e3a5f",
    path: "games/monopoly-malaysia/index.html",
    playtime: "30–60 min",
    icon: "🏛️"
  },
  {
    id: "polimonopoly",
    title: "大马政坛大富翁",
    genre: "Strategy",
    color: "#14213d",
    path: "games/polimonopoly/index.html",
    playtime: "45–90 min",
    icon: "🗳️"
  },
  {
    id: "bomberman",
    title: "炸弹人",
    genre: "Arcade",
    color: "#1a1a1a",
    path: "games/bomberman/index.html",
    playtime: "5–15 min",
    icon: "💣"
  },
  {
    id: "soccer-showdown",
    title: "Soccer Showdown",
    genre: "Sports",
    color: "#1a2f1a",
    path: "games/soccer-showdown/index.html",
    playtime: "2 min",
    icon: "⚽"
  },
  {
    id: "ninja-fortune-slots",
    title: "Ninja Fortune Slots",
    genre: "Casino",
    color: "#0b0e17",
    path: "games/ninja-fortune-slots/index.html",
    playtime: "∞",
    icon: "🥷"
  },
  {
    id: "snack-dash",
    title: "Snack Dash!",
    genre: "Runner",
    color: "#ffe9f3",
    path: "games/snack-dash/index.html",
    playtime: "5–10 min",
    icon: "🐰"
  }
];

/* ---- DOM references ---- */
const gameGrid   = document.getElementById('game-grid');
const gameCount  = document.getElementById('game-count');
const featCard   = document.getElementById('featured-card');

/* ---- Bootstrap ---- */
function init() {
  updateCount();

  if (games.length > 0) {
    // "Recent" shows the game you opened last; first-time visitors get the first one
    const last = games.find(g => g.id === lastPlayed());
    if (last) document.querySelector('#recent .section-label').textContent = 'Recent';
    renderFeatured(last || games[0]);
    renderGrid();
  }

  // Smooth active nav on scroll
  initScrollSpy();
}

/* ---- Count ---- */
function updateCount() {
  const n = games.length;
  gameCount.textContent = n === 0 ? '0 games' : `${n} game${n !== 1 ? 's' : ''}`;
}

/* ---- Featured card ---- */
function renderFeatured(game) {
  featCard.innerHTML = `
    <div class="featured-card-art">
      <img class="card-cover" src="${escAttr(coverOf(game))}" alt="" width="800" height="450">
    </div>
    <div class="featured-card-info">
      <span class="card-genre-tag">${escHtml(game.genre)}</span>
      <h3 class="featured-title">${escHtml(game.title)}</h3>
      <div class="featured-meta">
        <span class="meta-item">
          <svg viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
            <circle cx="8" cy="8" r="6.5" stroke="currentColor" stroke-width="1.2"/>
            <path d="M8 5v3.5l2 2" stroke="currentColor" stroke-width="1.2" stroke-linecap="round"/>
          </svg>
          ${escHtml(game.playtime)}
        </span>
      </div>
      <a href="${escAttr(game.path)}" class="play-btn">
        <svg viewBox="0 0 20 20" fill="currentColor" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
          <path d="M7 4l9 6-9 6V4z"/>
        </svg>
        Play
      </a>
    </div>
  `;
  featCard.querySelector('.play-btn').addEventListener('click', () => rememberPlayed(game.id));
}

/* ---- Game grid ---- */
function renderGrid() {
  // Remove placeholder empty slots
  gameGrid.innerHTML = '';

  games.forEach(game => {
    const card = document.createElement('a');
    card.className = 'game-card game-card--active';
    card.href = game.path;
    card.setAttribute('aria-label', `Play ${game.title}`);

    card.innerHTML = `
      <div class="card-art">
        <img class="card-cover" src="${escAttr(coverOf(game))}" alt="" loading="lazy" width="800" height="450">
        <span class="card-art-icon" aria-hidden="true">${game.icon || '🎮'}</span>
      </div>
      <div class="card-body">
        <span class="card-title">${escHtml(game.title)}</span>
        <span class="card-genre">${escHtml(game.genre)}</span>
        <div class="card-footer">
          <span class="meta-item" style="font-size:0.75rem">
            <svg viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
              <circle cx="8" cy="8" r="6.5" stroke="currentColor" stroke-width="1.2"/>
              <path d="M8 5v3.5l2 2" stroke="currentColor" stroke-width="1.2" stroke-linecap="round"/>
            </svg>
            ${escHtml(game.playtime)}
          </span>
          <span class="card-play-icon" aria-hidden="true">
            <svg viewBox="0 0 20 20" fill="currentColor" xmlns="http://www.w3.org/2000/svg">
              <path d="M7 4l9 6-9 6V4z"/>
            </svg>
          </span>
        </div>
      </div>
    `;

    card.addEventListener('click', () => rememberPlayed(game.id));

    gameGrid.appendChild(card);
  });

  // Pad to at least 6 slots with empty cards
  const empties = Math.max(0, 6 - games.length);
  for (let i = 0; i < empties; i++) {
    const empty = document.createElement('div');
    empty.className = 'game-card game-card--empty';
    empty.setAttribute('aria-label', 'Empty slot');
    empty.innerHTML = `
      <div class="card-art placeholder-art">
        <div class="art-dot-grid" aria-hidden="true"></div>
      </div>
      <div class="card-body">
        <span class="card-empty-label">Open slot</span>
      </div>
    `;
    gameGrid.appendChild(empty);
  }
}

/* ---- Scroll spy ---- */
function initScrollSpy() {
  const links = document.querySelectorAll('.nav-link');
  const sections = [...links]
    .map(l => document.querySelector(l.getAttribute('href')))
    .filter(Boolean);

  if (!sections.length) return;

  const observer = new IntersectionObserver(
    entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          const id = entry.target.id;
          links.forEach(l => {
            l.classList.toggle('active', l.getAttribute('href') === `#${id}`);
          });
        }
      });
    },
    { threshold: 0.4, rootMargin: '-80px 0px -40% 0px' }
  );

  sections.forEach(s => observer.observe(s));
}

/* ---- Last played ---- */
const LAST_KEY = 'game-station-last';
function lastPlayed() {
  try { return localStorage.getItem(LAST_KEY); } catch (e) { return null; }
}
function rememberPlayed(id) {
  try { localStorage.setItem(LAST_KEY, id); } catch (e) { /* private mode */ }
}

/* ---- Helpers ---- */
// Every game keeps its cover next to its page: games/<id>/cover.jpg
function coverOf(game) {
  return game.path.replace(/[^/]*$/, 'cover.jpg');
}

function escHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function escAttr(str) {
  return String(str).replace(/"/g, '&quot;');
}

/* ---- Run ---- */
document.addEventListener('DOMContentLoaded', init);
