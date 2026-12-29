const chapters = [
  [
    { text: "я долго молчал не потому что забыл" },
    { text: "просто понял что лишний в твоём списке дел" },
    { text: "но если бы можно было вернуть хоть один вечер" },
    { text: "я бы снова на тебя просто смотрел", accent: true }
  ],
  [
    { text: "у нас с тобой разный вес у слов" },
    { text: "я строю смысл там где ты ставишь точку" },
    { text: "и в каждом городе среди сотен шагов" },
    { text: "я всё равно ищу твой почерк", accent: true }
  ],
  [
    { text: "мне не нужно чтобы ты обещала" },
    { text: "и не нужно жалеть что не вышло вдвоём" },
    { text: "ты просто живёшь а я где-то сначала" },
    { text: "опять догораю в своём", accent: true }
  ],
  [
    { text: "я вижу как быстро ты идёшь дальше" },
    { text: "без оглядки на то что осталось за дверью" },
    { text: "и в этом наверное даже нет фальши" },
    { text: "просто я до сих пор в это верю", accent: true }
  ],
  [
    { text: "знаешь я никогда не умел красиво" },
    { text: "держать за руку когда внутри шторм" },
    { text: "но рядом с тобой даже быть уязвимым" },
    { text: "казалось самым правильным выбором", accent: true }
  ],
  [
    { text: "если спросят что было скажу ничего" },
    { text: "только пара неровных строк в темноте" },
    { text: "я люблю тебя даже зная что это" },
    { text: "всё равно останется только во мне", accent: true }
  ]
];

const intro = document.getElementById('intro');
const story = document.getElementById('story');
const finale = document.getElementById('finale');
const startBtn = document.getElementById('startBtn');
const restartBtn = document.getElementById('restartBtn');
const stanzaWrap = document.getElementById('stanzaWrap');
const chapterNum = document.getElementById('chapterNum');
const progressFill = document.getElementById('progressFill');
const hintText = document.getElementById('hintText');
const soundToggle = document.getElementById('soundToggle');
const soundLabel = document.getElementById('soundLabel');

let index = 0;
let animating = false;
let timers = [];
let mode = 'drift'; // 'drift' | 'heart'

// ——— Нежный встроенный эмбиент через Web Audio API ———
let audioCtx = null;
let masterGain = null;
let isMuted = false;

function initAudio() {
  if (audioCtx) return;
  const AudioContext = window.AudioContext || window.webkitAudioContext;
  if (!AudioContext) return;

  audioCtx = new AudioContext();
  masterGain = audioCtx.createGain();
  masterGain.gain.value = 0.0;
  masterGain.connect(audioCtx.destination);

  const filter = audioCtx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 420;
  filter.connect(masterGain);

  // Тёплый аккорд (Am7 / Fmaj7 настроение)
  const freqs = [110, 164.81, 220, 261.63, 329.63];
  freqs.forEach((f, i) => {
    const osc = audioCtx.createOscillator();
    const g = audioCtx.createGain();
    osc.type = i % 2 === 0 ? 'sine' : 'triangle';
    osc.frequency.value = f;
    g.gain.value = 0.032 / (i * 0.4 + 1);
    osc.connect(g);
    g.connect(filter);
    osc.start();
  });

  masterGain.gain.linearRampToValueAtTime(0.42, audioCtx.currentTime + 2.8);
}

soundToggle.addEventListener('click', (e) => {
  e.stopPropagation();
  if (!audioCtx) return;
  isMuted = !isMuted;
  soundToggle.classList.toggle('muted', isMuted);
  soundLabel.textContent = isMuted ? 'звук выкл' : 'звук вкл';
  masterGain.gain.linearRampToValueAtTime(isMuted ? 0 : 0.42, audioCtx.currentTime + 0.5);
});

// ——— Навигация по экранам ———
function clearTimers() {
  timers.forEach(clearTimeout);
  timers = [];
}

function showScreen(target) {
  [intro, story, finale].forEach(s => s.classList.remove('active'));
  target.classList.add('active');
}

function renderChapter(i) {
  clearTimers();
  animating = true;
  stanzaWrap.innerHTML = '';

  chapterNum.textContent = `${String(i + 1).padStart(2, '0')} / ${String(chapters.length).padStart(2, '0')}`;
  progressFill.style.width = `${((i + 1) / chapters.length) * 100}%`;
  hintText.style.opacity = '0';

  const lines = chapters[i];
  lines.forEach((item, idx) => {
    const p = document.createElement('p');
    p.className = 'line' + (item.accent ? ' accent' : '');
    p.textContent = item.text;
    stanzaWrap.appendChild(p);

    const t = setTimeout(() => {
      p.classList.add('show');
      if (idx === lines.length - 1) {
        animating = false;
        hintText.textContent = i === chapters.length - 1 ? 'тапни чтобы увидеть финал' : 'тапни чтобы дальше';
        hintText.style.opacity = '';
      }
    }, 300 + idx * 800);

    timers.push(t);
  });
}

function advance() {
  if (animating) {
    clearTimers();
    document.querySelectorAll('.line').forEach(el => el.classList.add('show'));
    animating = false;
    hintText.textContent = index === chapters.length - 1 ? 'тапни чтобы увидеть финал' : 'тапни чтобы дальше';
    hintText.style.opacity = '';
    return;
  }

  if (index < chapters.length - 1) {
    index++;
    renderChapter(index);
  } else {
    mode = 'heart';
    assignHeartTargets();
    spawnPulse(width / 2, height * 0.42);
    showScreen(finale);
  }
}

startBtn.addEventListener('click', () => {
  initAudio();
  if (audioCtx && audioCtx.state === 'suspended') audioCtx.resume();
  soundToggle.classList.add('visible');

  spawnPulse(width / 2, height / 2);
  mode = 'drift';
  index = 0;
  showScreen(story);
  setTimeout(() => renderChapter(0), 420);
});

story.addEventListener('click', (e) => {
  spawnPulse(e.clientX, e.clientY);
  advance();
});

restartBtn.addEventListener('click', () => {
  mode = 'drift';
  index = 0;
  showScreen(intro);
});

// ——— Интерактивный Canvas: звёзды, волны света и сборка сердца ———
const canvas = document.getElementById('scene');
const ctx = canvas.getContext('2d');
let width = window.innerWidth;
let height = window.innerHeight;
let dpr = Math.min(window.devicePixelRatio || 1, 2);

const PARTICLE_COUNT = 260;
const particles = [];
const trails = [];
const ripples = [];
let tiltX = 0, tiltY = 0;
let time = 0;

function resize() {
  width = window.innerWidth;
  height = window.innerHeight;
  dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.floor(width * dpr);
  canvas.height = Math.floor(height * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  if (mode === 'heart') assignHeartTargets();
}

function initParticles() {
  particles.length = 0;
  for (let i = 0; i < PARTICLE_COUNT; i++) {
    const isWarm = i % 3 !== 0;
    particles.push({
      x: Math.random() * width,
      y: Math.random() * height,
      vx: (Math.random() - 0.5) * 0.28,
      vy: -Math.random() * 0.25 - 0.05,
      r: Math.random() * 1.8 + 0.5,
      alpha: Math.random() * 0.65 + 0.18,
      color: isWarm ? [230, 207, 163] : [217, 167, 160],
      tx: width / 2,
      ty: height / 2,
      depth: Math.random() * 0.9 + 0.2
    });
  }
}

function assignHeartTargets() {
  const scale = Math.min(width, height) * 0.022;
  const cx = width / 2;
  const cy = height * 0.36;

  particles.forEach((p, i) => {
    const t = (i / PARTICLE_COUNT) * Math.PI * 2;
    const fill = Math.pow(Math.random(), 0.35);
    const hx = 16 * Math.pow(Math.sin(t), 3);
    const hy = -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t));
    p.tx = cx + hx * scale * fill;
    p.ty = cy + hy * scale * fill;
  });
}

function spawnPulse(x, y) {
  ripples.push({ x, y, r: 8, alpha: 0.45 });
  for (let i = 0; i < 14; i++) {
    const a = Math.random() * Math.PI * 2;
    const sp = Math.random() * 2.2 + 0.8;
    trails.push({
      x, y,
      vx: Math.cos(a) * sp,
      vy: Math.sin(a) * sp,
      life: 1,
      r: Math.random() * 1.8 + 0.6
    });
  }
}

window.addEventListener('resize', resize, { passive: true });

window.addEventListener('pointermove', (e) => {
  trails.push({
    x: e.clientX,
    y: e.clientY,
    vx: (Math.random() - 0.5) * 0.6,
    vy: (Math.random() - 0.5) * 0.6 - 0.3,
    life: 0.85,
    r: Math.random() * 1.6 + 0.4
  });
}, { passive: true });

window.addEventListener('pointerdown', (e) => {
  if (mode === 'heart') spawnPulse(e.clientX, e.clientY);
}, { passive: true });

window.addEventListener('deviceorientation', (e) => {
  if (e.gamma !== null && e.beta !== null) {
    tiltX = Math.max(-22, Math.min(22, (e.gamma / 30) * 18));
    tiltY = Math.max(-22, Math.min(22, ((e.beta - 45) / 30) * 18));
  }
}, { passive: true });

function render() {
  time += 0.016;
  ctx.clearRect(0, 0, width, height);

  // Мягкое дыхание сердца в финале
  const beat = 1 + Math.sin(time * 2.6) * 0.045;
  const cx = width / 2;
  const cy = height * 0.36;

  if (mode === 'heart') {
    const glow = ctx.createRadialGradient(cx, cy, 10, cx, cy, Math.min(width, height) * 0.36);
    glow.addColorStop(0, `rgba(217, 167, 160, ${0.14 + Math.sin(time * 2.6) * 0.04})`);
    glow.addColorStop(1, 'rgba(5, 5, 7, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, width, height);
  }

  for (const p of particles) {
    if (mode === 'heart') {
      const targetX = cx + (p.tx - cx) * beat;
      const targetY = cy + (p.ty - cy) * beat;
      p.x += (targetX - p.x) * 0.045;
      p.y += (targetY - p.y) * 0.045;
    } else {
      p.x += p.vx;
      p.y += p.vy;
      if (p.y < -12) { p.y = height + 12; p.x = Math.random() * width; }
      if (p.x < -12) p.x = width + 12;
      if (p.x > width + 12) p.x = -12;
    }

    const px = p.x + tiltX * p.depth * (mode === 'heart' ? 0.35 : 1);
    const py = p.y + tiltY * p.depth * (mode === 'heart' ? 0.35 : 1);

    ctx.beginPath();
    ctx.arc(px, py, p.r, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(${p.color[0]}, ${p.color[1]}, ${p.color[2]}, ${p.alpha})`;
    ctx.fill();
  }

  // Волны от касаний
  for (let i = ripples.length - 1; i >= 0; i--) {
    const r = ripples[i];
    r.r += 4.2;
    r.alpha -= 0.012;
    if (r.alpha <= 0) {
      ripples.splice(i, 1);
      continue;
    }
    ctx.beginPath();
    ctx.arc(r.x, r.y, r.r, 0, Math.PI * 2);
    ctx.strokeStyle = `rgba(230, 207, 163, ${r.alpha})`;
    ctx.lineWidth = 1;
    ctx.stroke();
  }

  // Искры за пальцем
  for (let i = trails.length - 1; i >= 0; i--) {
    const t = trails[i];
    t.x += t.vx;
    t.y += t.vy;
    t.life -= 0.028;
    if (t.life <= 0) {
      trails.splice(i, 1);
      continue;
    }
    ctx.beginPath();
    ctx.arc(t.x, t.y, t.r * t.life, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(230, 207, 163, ${t.life * 0.65})`;
    ctx.fill();
  }

  requestAnimationFrame(render);
}

resize();
initParticles();
render();
