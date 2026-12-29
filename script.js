const stanzas = [
  [
    { text: "я долго молчал не потому что забыл" },
    { text: "просто понял что лишний в твоём списке дел" },
    { text: "и знаешь я бы всё отдал чтобы быть" },
    { text: "хоть кем-то кому ты напишешь сама" }
  ],
  [
    { text: "у нас с тобой разный вес у слов" },
    { text: "я строю смысл там где ты ставишь точку" },
    { text: "я люблю тебя тихо без громких шагов" },
    { text: "как любят в пустую закрытую ночь", italic: true }
  ],
  [
    { text: "мне не нужно чтобы ты обещала" },
    { text: "и не нужно жалеть что не вышло вдвоём" },
    { text: "ты просто живёшь а я где-то сначала" },
    { text: "опять догораю в своём" }
  ],
  [
    { text: "я вижу как быстро ты идёшь дальше" },
    { text: "без оглядки на то что осталось за дверью" },
    { text: "и в этом наверное даже нет фальши" },
    { text: "просто я до сих пор в это верю", italic: true }
  ],
  [
    { text: "если спросят что было скажу ничего" },
    { text: "только пара неровных строк в темноте" },
    { text: "я люблю тебя даже зная что это" },
    { text: "всё равно останется только во мне", italic: true }
  ]
];

const intro = document.getElementById('intro');
const reader = document.getElementById('reader');
const outro = document.getElementById('outro');
const startBtn = document.getElementById('startBtn');
const replayBtn = document.getElementById('replayBtn');
const stanzaBox = document.getElementById('stanzaBox');
const counter = document.getElementById('counter');
const lineFill = document.getElementById('lineFill');
const tapHint = document.getElementById('tapHint');

let currentIndex = 0;
let isAnimating = false;
let lineTimers = [];
let touchStartX = 0;
let touchStartY = 0;
let didSwipe = false;

function clearTimers() {
  lineTimers.forEach(t => clearTimeout(t));
  lineTimers = [];
}

function showScreen(target) {
  [intro, reader, outro].forEach(s => s.classList.remove('active'));
  target.classList.add('active');
}

function updateHint() {
  tapHint.textContent = currentIndex === stanzas.length - 1
    ? 'тапни чтобы закрыть'
    : 'тапни или свайпни';
  tapHint.style.opacity = '';
}

function renderStanza(index) {
  clearTimers();
  isAnimating = true;
  stanzaBox.innerHTML = '';
  stanzaBox.scrollTop = 0;

  const num = String(index + 1).padStart(2, '0');
  const total = String(stanzas.length).padStart(2, '0');
  counter.textContent = `${num} / ${total}`;
  lineFill.style.width = `${((index + 1) / stanzas.length) * 100}%`;
  tapHint.style.opacity = '0';

  const lines = stanzas[index];
  lines.forEach((item, i) => {
    const p = document.createElement('p');
    p.className = 'stanza-line' + (item.italic ? ' italic' : '');
    p.textContent = item.text;
    stanzaBox.appendChild(p);

    const timer = setTimeout(() => {
      p.classList.add('visible');
      if (i === lines.length - 1) {
        isAnimating = false;
        updateHint();
      }
    }, 280 + i * 720);

    lineTimers.push(timer);
  });
}

function nextStep() {
  if (isAnimating) {
    clearTimers();
    document.querySelectorAll('.stanza-line').forEach(el => el.classList.add('visible'));
    isAnimating = false;
    updateHint();
    return;
  }

  if (currentIndex < stanzas.length - 1) {
    currentIndex++;
    renderStanza(currentIndex);
  } else {
    showScreen(outro);
  }
}

function prevStep() {
  if (currentIndex > 0) {
    currentIndex--;
    renderStanza(currentIndex);
  }
}

startBtn.addEventListener('click', () => {
  currentIndex = 0;
  showScreen(reader);
  setTimeout(() => renderStanza(0), 320);
});

reader.addEventListener('touchstart', (e) => {
  const t = e.changedTouches[0];
  touchStartX = t.clientX;
  touchStartY = t.clientY;
  didSwipe = false;
}, { passive: true });

reader.addEventListener('touchend', (e) => {
  const t = e.changedTouches[0];
  const dx = t.clientX - touchStartX;
  const dy = t.clientY - touchStartY;

  if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.35) {
    didSwipe = true;
    if (dx < 0) nextStep();
    else prevStep();
  }
}, { passive: true });

reader.addEventListener('click', () => {
  if (didSwipe) {
    didSwipe = false;
    return;
  }
  nextStep();
});

replayBtn.addEventListener('click', () => {
  currentIndex = 0;
  showScreen(intro);
});

// Canvas с учётом DPR и гироскопа на мобилках
const canvas = document.getElementById('bg');
const ctx = canvas.getContext('2d');
let viewW = window.innerWidth;
let viewH = window.innerHeight;
let dpr = Math.min(window.devicePixelRatio || 1, 2);
let particles = [];
let offsetX = 0, offsetY = 0;
let targetX = 0, targetY = 0;

function resize() {
  viewW = window.innerWidth;
  viewH = window.innerHeight;
  dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.floor(viewW * dpr);
  canvas.height = Math.floor(viewH * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

function initParticles() {
  particles = [];
  const count = Math.min(64, Math.max(28, Math.floor((viewW * viewH) / 11000)));
  for (let i = 0; i < count; i++) {
    particles.push({
      x: Math.random() * viewW,
      y: Math.random() * viewH,
      r: Math.random() * 1.3 + 0.35,
      speedY: Math.random() * 0.22 + 0.07,
      speedX: (Math.random() - 0.5) * 0.1,
      alpha: Math.random() * 0.42 + 0.1,
      depth: Math.random() * 0.8 + 0.2
    });
  }
}

window.addEventListener('resize', () => {
  resize();
  initParticles();
}, { passive: true });

window.addEventListener('deviceorientation', (e) => {
  if (e.gamma !== null && e.beta !== null) {
    targetX = Math.max(-18, Math.min(18, (e.gamma / 30) * 16));
    targetY = Math.max(-18, Math.min(18, ((e.beta - 45) / 30) * 16));
  }
}, { passive: true });

window.addEventListener('pointermove', (e) => {
  if (e.pointerType === 'mouse') {
    targetX = ((e.clientX / viewW) - 0.5) * 18;
    targetY = ((e.clientY / viewH) - 0.5) * 18;
  }
}, { passive: true });

function animate() {
  ctx.clearRect(0, 0, viewW, viewH);

  offsetX += (targetX - offsetX) * 0.04;
  offsetY += (targetY - offsetY) * 0.04;

  for (const p of particles) {
    p.y -= p.speedY;
    p.x += p.speedX;

    if (p.y < -10) p.y = viewH + 10;
    if (p.x < -10) p.x = viewW + 10;
    if (p.x > viewW + 10) p.x = -10;

    const px = p.x + offsetX * p.depth;
    const py = p.y + offsetY * p.depth;

    ctx.beginPath();
    ctx.arc(px, py, p.r, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(232, 228, 220, ${p.alpha})`;
    ctx.fill();
  }

  requestAnimationFrame(animate);
}

resize();
initParticles();
animate();
