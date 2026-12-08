import { createRoom, HOTSPOTS } from './room-scene.js';
import { CONTENT, PERIOD_LABEL } from './room-content.js';
import { RENDERERS } from './room-render.js';

const stage = document.querySelector('#stage');
const canvas = document.querySelector('#room');
const message = document.querySelector('#message');
const heroNav = document.querySelector('#hero-nav');
const heroCard = document.querySelector('#hero-card');
const cardKicker = document.querySelector('#card-kicker');
const cardTitle = document.querySelector('#card-title');
const cardSummary = document.querySelector('#card-summary');
const navList = document.querySelector('#hotspot-nav');
const periodName = document.querySelector('#period-name');
const periodHint = document.querySelector('#period-hint');
const hoverTip = document.querySelector('#hover-tip');
const doc = document.querySelector('#doc');
const toRoom = document.querySelector('#to-room');
const topbar = document.querySelector('.topbar');

const CHAPTERS = [
  { id: 'intro', title: '序章', note: '先认识一下这个人。', ids: ['about'] },
  { id: 'day', title: '第一章 · 白天 · 职业的我', note: '对应房间的白天模式：书桌、书架、奖杯架、简历。', ids: ['projects', 'stack', 'awards', 'resume'] },
  { id: 'night', title: '第二章 · 夜晚 · 生活的我', note: '对应房间的夜晚模式：床、阳台、狗、墙上的画像。', ids: ['now', 'dog', 'photos'] }
];

let room = null;
let currentId = null;

function sectionHTML(id) {
  const spot = HOTSPOTS.find((item) => item.id === id);
  return `
    <article class="section" id="${id}">
      <div class="section-head">
        <div>
          <div class="kicker">${CONTENT[id].kicker}</div>
          <h3>${CONTENT[id].title}<span class="badge ${spot.period}">${spot.period === 'day' ? '白天' : '夜晚'}</span></h3>
        </div>
        <button type="button" class="btn" data-room="${id}">在房间里看 ↑</button>
      </div>
      <div class="section-body">${RENDERERS[id]()}</div>
    </article>`;
}

function buildDoc() {
  doc.innerHTML = CHAPTERS.map((chapter) => `
    <section class="chapter">
      <div class="chapter-head"><h2>${chapter.title}</h2><span>${chapter.note}</span></div>
      ${chapter.ids.map(sectionHTML).join('')}
    </section>`).join('');
  doc.querySelectorAll('[data-room]').forEach((button) => {
    button.addEventListener('click', () => showInRoom(button.dataset.room));
  });
}

function buildNav() {
  navList.innerHTML = HOTSPOTS.map((spot) => `
    <button type="button" class="btn" data-id="${spot.id}" aria-pressed="false">${spot.label}</button>
  `).join('');
  navList.querySelectorAll('button').forEach((button) => {
    button.addEventListener('click', () => {
      const id = button.dataset.id;
      if (currentId === id || !room) {
        jumpToSection(id);
        return;
      }
      room.focusHotspot(id);
      setCurrent(id);
    });
  });
}

function syncInsets() {
  if (room) room.setInsets({ bottom: heroNav.offsetHeight });
}

function setCurrent(id) {
  currentId = id;
  const spot = id ? HOTSPOTS.find((item) => item.id === id) : null;
  if (spot) {
    cardKicker.textContent = CONTENT[id].kicker;
    cardTitle.textContent = CONTENT[id].title;
    cardSummary.textContent = CONTENT[id].summary;
  }
  heroCard.hidden = !spot;
  navList.querySelectorAll('button').forEach((button) => {
    button.setAttribute('aria-pressed', String(button.dataset.id === id));
  });
  syncInsets();
}

function clearCurrent() {
  if (room) room.focusHotspot(null);
  setCurrent(null);
}

function jumpToSection(id) {
  const target = document.getElementById(id);
  if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function scrollToRoom() {
  const top = stage.getBoundingClientRect().top + scrollY - topbar.offsetHeight - 12;
  scrollTo({ top: Math.max(0, top), behavior: 'smooth' });
}

function showInRoom(id) {
  const spot = HOTSPOTS.find((item) => item.id === id);
  if (!spot) return;
  if (room) {
    if (room.getPeriod() !== spot.period) room.setPeriod(spot.period);
    room.focusHotspot(id);
  }
  setCurrent(id);
  scrollToRoom();
}

function applyPeriod(next) {
  periodName.textContent = PERIOD_LABEL[next].name;
  periodHint.textContent = PERIOD_LABEL[next].hint;
  document.querySelectorAll('[data-period]').forEach((button) => {
    button.setAttribute('aria-pressed', String(button.dataset.period === next));
  });
  navList.querySelectorAll('button').forEach((button) => {
    const spot = HOTSPOTS.find((item) => item.id === button.dataset.id);
    button.classList.toggle('recommended', spot.period === next);
  });
}

buildDoc();
buildNav();
new ResizeObserver(() => {
  document.documentElement.style.setProperty('--topbar-h', `${topbar.offsetHeight}px`);
}).observe(topbar);

try {
  room = createRoom({
    canvas,
    stage,
    message,
    onSelect(id) {
      setCurrent(id);
    },
    onHover(id) {
      const spot = HOTSPOTS.find((item) => item.id === id);
      hoverTip.textContent = spot ? `点击查看：${spot.label}` : '';
      hoverTip.hidden = !spot;
    },
    onAction(name) {
      document.querySelectorAll('[data-action]').forEach((button) => {
        button.setAttribute('aria-pressed', String(button.dataset.action === name));
      });
    },
    onPeriod: applyPeriod
  });
  syncInsets();
  new ResizeObserver(syncInsets).observe(heroNav);
} catch (error) {
  console.error('Room demo could not start:', error);
  room = null;
  message.textContent = '这台设备暂时打不开 3D 房间，下面的内容照样可以读。';
  message.hidden = false;
  document.body.classList.add('no-room');
}

document.querySelectorAll('[data-period]').forEach((button) => {
  button.addEventListener('click', () => { if (room) room.setPeriod(button.dataset.period); });
});
document.querySelectorAll('[data-action]').forEach((button) => {
  button.addEventListener('click', () => { if (room) room.setAction(button.dataset.action); });
});
document.querySelector('#card-jump').addEventListener('click', () => { if (currentId) jumpToSection(currentId); });
document.querySelector('#card-clear').addEventListener('click', clearCurrent);

const pixelToggle = document.querySelector('#pixel-toggle');
pixelToggle.addEventListener('click', () => {
  const next = pixelToggle.getAttribute('aria-pressed') !== 'true';
  pixelToggle.setAttribute('aria-pressed', String(next));
  pixelToggle.textContent = next ? '像素颗粒：开' : '像素颗粒：关';
  if (room) room.setPixelated(next);
});

const motionToggle = document.querySelector('#motion-toggle');
function syncMotion() {
  const reduced = room ? room.isReducedMotion() : true;
  motionToggle.disabled = reduced;
  motionToggle.textContent = reduced ? '已跟随系统静止' : motionToggle.getAttribute('aria-pressed') === 'true' ? '播放动态' : '暂停动态';
}
motionToggle.addEventListener('click', () => {
  const next = motionToggle.getAttribute('aria-pressed') !== 'true';
  motionToggle.setAttribute('aria-pressed', String(next));
  if (room) room.setPaused(next);
  syncMotion();
});
syncMotion();

new IntersectionObserver((entries) => {
  toRoom.hidden = entries[0].isIntersecting;
}, { threshold: 0.05 }).observe(document.querySelector('.hero'));
toRoom.addEventListener('click', scrollToRoom);

addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && currentId) clearCurrent();
});
