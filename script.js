const gate = document.getElementById('gate');
const canvasView = document.getElementById('canvasView');
const enterBtn = document.getElementById('enterBtn');
const resetBtn = document.getElementById('resetBtn');

const canvas = document.getElementById('galaxy');
const ctx = canvas.getContext('2d');

let w = window.innerWidth;
let h = window.innerHeight;
let dpr = Math.min(window.devicePixelRatio || 1, 2);
let opened = false;
let t = 0;

const phrases = [];
const COUNT = 72;

function resize() {
  w = window.innerWidth;
  h = window.innerHeight;
  dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.floor(w * dpr);
  canvas.height = Math.floor(h * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

function initGalaxy() {
  phrases.length = 0;
  for (let i = 0; i < COUNT; i++) {
    const angle = (i / COUNT) * Math.PI * 2;
    const radius = Math.pow(Math.random(), 0.55) * Math.min(w, h) * 0.42;
    phrases.push({
      angle,
      radius,
      speed: (0.0012 + Math.random() * 0.0018) * (i % 2 ? 1 : -1),
      size: Math.random() * 6 + 9,
      alpha: Math.random() * 0.55 + 0.25,
      rose: i % 3 !== 0,
      drift: (Math.random() - 0.5) * 0.25
    });
  }
}

let dragX = 0;
let dragY = 0;
let lastX = null;
let lastY = null;

window.addEventListener('pointerdown', (e) => {
  lastX = e.clientX;
  lastY = e.clientY;
}, { passive: true });

window.addEventListener('pointermove', (e) => {
  if (lastX === null) return;
  dragX += (e.clientX - lastX) * 0.004;
  dragY += (e.clientY - lastY) * 0.35;
  lastX = e.clientX;
  lastY = e.clientY;
}, { passive: true });

window.addEventListener('pointerup', () => {
  lastX = null;
  lastY = null;
}, { passive: true });

enterBtn.addEventListener('click', () => {
  opened = true;
  gate.classList.remove('active');
  canvasView.classList.add('active');
});

resetBtn.addEventListener('click', () => {
  opened = false;
  canvasView.classList.remove('active');
  gate.classList.add('active');
});

window.addEventListener('resize', () => {
  resize();
  initGalaxy();
}, { passive: true });

function render() {
  t += 0.016;
  ctx.clearRect(0, 0, w, h);

  const cx = w * 0.5;
  const cy = h * 0.44 + Math.max(-40, Math.min(40, dragY));
  const pulse = opened ? 1 + Math.sin(t * 2.1) * 0.06 : 0.72;

  // Мягкое ядро галактики
  const grad = ctx.createRadialGradient(cx, cy, 4, cx, cy, Math.min(w, h) * 0.44);
  grad.addColorStop(0, opened ? 'rgba(224, 154, 168, 0.22)' : 'rgba(224, 154, 168, 0.08)');
  grad.addColorStop(0.55, 'rgba(235, 208, 163, 0.05)');
  grad.addColorStop(1, 'rgba(7, 6, 10, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  for (const p of phrases) {
    p.angle += p.speed + dragX * 0.012;
    const r = p.radius * pulse;
    const x = cx + Math.cos(p.angle) * r;
    const y = cy + Math.sin(p.angle) * r * 0.68;

    ctx.font = `italic ${p.size}px "Cormorant Garamond", Georgia, serif`;
    ctx.fillStyle = p.rose
      ? `rgba(224, 154, 168, ${opened ? p.alpha : p.alpha * 0.35})`
      : `rgba(235, 208, 163, ${opened ? p.alpha * 0.85 : p.alpha * 0.3})`;
    ctx.fillText('я люблю тебя', x, y);
  }

  dragX *= 0.94;
  requestAnimationFrame(render);
}

resize();
initGalaxy();
render();
