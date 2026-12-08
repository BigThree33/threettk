import { createRoom } from './room-scene.js';
import { CONTENT, PERIOD_LABEL } from './room-content.js';
import { RENDERERS } from './room-render.js';

const stage = document.querySelector('#stage');
const canvas = document.querySelector('#room');
const message = document.querySelector('#message');
const panel = document.querySelector('#panel');
const panelBody = document.querySelector('#panel-body');
const panelKicker = document.querySelector('#panel-kicker');
const panelTitle = document.querySelector('#panel-title');
const navList = document.querySelector('#hotspot-nav');
const caption = document.querySelector('#caption');
const periodName = document.querySelector('#period-name');
const periodHint = document.querySelector('#period-hint');
const hoverTip = document.querySelector('#hover-tip');

let room = null;
let currentId = null;

function syncInsets() {
  if (!currentId || panel.hidden) {
    room.setInsets({ right: 0, bottom: 0 });
    return;
  }
  const bottomSheet = panel.offsetWidth >= stage.clientWidth - 2;
  room.setInsets(bottomSheet ? { bottom: panel.offsetHeight } : { right: panel.offsetWidth });
}

function openPanel(id) {
  const spot = room.hotspots.find((item) => item.id === id);
  if (!spot) return;
  currentId = id;
  clearTimeout(closePanel.timer);
  panelKicker.textContent = CONTENT[id].kicker;
  panelTitle.textContent = CONTENT[id].title;
  panelBody.innerHTML = RENDERERS[id]();
  panel.hidden = false;
  requestAnimationFrame(() => panel.classList.add('open'));
  syncInsets();
  document.querySelectorAll('#hotspot-nav button').forEach((button) => {
    button.setAttribute('aria-pressed', String(button.dataset.id === id));
  });
}

function closePanel() {
  currentId = null;
  panel.classList.remove('open');
  clearTimeout(closePanel.timer);
  closePanel.timer = setTimeout(() => { panel.hidden = true; }, 220);
  document.querySelectorAll('#hotspot-nav button').forEach((button) => button.setAttribute('aria-pressed', 'false'));
  room.focusHotspot(null);
  syncInsets();
}

function buildNav() {
  navList.innerHTML = room.hotspots.map((spot) => `
    <button type="button" class="btn" data-id="${spot.id}" aria-pressed="false">${spot.label}</button>
  `).join('');
  navList.querySelectorAll('button').forEach((button) => {
    button.addEventListener('click', () => {
      const id = button.dataset.id;
      if (currentId === id) {
        closePanel();
        return;
      }
      room.focusHotspot(id);
      openPanel(id);
    });
  });
}

function applyPeriod(next) {
  periodName.textContent = PERIOD_LABEL[next].name;
  periodHint.textContent = PERIOD_LABEL[next].hint;
  document.querySelectorAll('[data-period]').forEach((button) => {
    button.setAttribute('aria-pressed', String(button.dataset.period === next));
  });
  navList.querySelectorAll('button').forEach((button) => {
    const spot = room.hotspots.find((item) => item.id === button.dataset.id);
    button.classList.toggle('recommended', spot.period === next);
  });
}

try {
  room = createRoom({
    canvas,
    stage,
    message,
    onSelect(id) {
      if (id) openPanel(id);
      else closePanel();
    },
    onHover(id) {
      const spot = room.hotspots.find((item) => item.id === id);
      hoverTip.textContent = spot ? `点击查看：${spot.label}` : '';
      hoverTip.hidden = !spot;
    },
    onAction(name, text) {
      caption.textContent = text;
      document.querySelectorAll('[data-action]').forEach((button) => {
        button.setAttribute('aria-pressed', String(button.dataset.action === name));
      });
    },
    onPeriod: applyPeriod
  });

  buildNav();
  applyPeriod('night');

  document.querySelectorAll('[data-period]').forEach((button) => {
    button.addEventListener('click', () => room.setPeriod(button.dataset.period));
  });
  document.querySelectorAll('[data-action]').forEach((button) => {
    button.addEventListener('click', () => room.setAction(button.dataset.action));
  });
  document.querySelector('#panel-close').addEventListener('click', closePanel);

  const pixelToggle = document.querySelector('#pixel-toggle');
  pixelToggle.addEventListener('click', () => {
    const next = pixelToggle.getAttribute('aria-pressed') !== 'true';
    pixelToggle.setAttribute('aria-pressed', String(next));
    pixelToggle.textContent = next ? '像素颗粒：开' : '像素颗粒：关';
    room.setPixelated(next);
  });

  const motionToggle = document.querySelector('#motion-toggle');
  function syncMotion() {
    const reduced = room.isReducedMotion();
    motionToggle.disabled = reduced;
    motionToggle.textContent = reduced ? '已跟随系统静止' : motionToggle.getAttribute('aria-pressed') === 'true' ? '播放动态' : '暂停动态';
  }
  motionToggle.addEventListener('click', () => {
    const next = motionToggle.getAttribute('aria-pressed') !== 'true';
    motionToggle.setAttribute('aria-pressed', String(next));
    room.setPaused(next);
    syncMotion();
  });
  syncMotion();

  addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && currentId) closePanel();
  });
} catch (error) {
  console.error('Room demo could not start:', error);
  message.textContent = '房间暂时无法载入，请确认用本地 HTTP 服务打开，并使用支持 WebGL 的浏览器。';
  message.hidden = false;
}
