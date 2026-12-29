const poems = [
  [
    { text: "я правда очень сильно тебя люблю", warm: true },
    { text: "так что даже когда ты молчишь мне хватает" },
    { text: "я запоминаю каждый твой взгляд" },
    { text: "и каждый раз проигрываю заново" }
  ],
  [
    { text: "мне бы хотелось сказать что всё просто" },
    { text: "что я умею держать дистанцию ровно" },
    { text: "но стоит тебе мелькнуть в ленте" },
    { text: "и внутри всё срывается в ноль", warm: true }
  ],
  [
    { text: "я бы отдал всё за один нормальный вечер" },
    { text: "без догадок без этих глупых пауз" },
    { text: "я тянусь к тебе как к свету в темноте" },
    { text: "хотя сам знаю чем кончится сразу" }
  ],
  [
    { text: "ты красивая до боли в висках", warm: true },
    { text: "и слишком живая чтобы застрять в моём прошлом" },
    { text: "я смотрю на нас со стороны" },
    { text: "и вижу что мы из разных историй", cold: true }
  ],
  [
    { text: "я люблю тебя до самого дна", warm: true },
    { text: "но уже не обманываю себя" },
    { text: "у нас ничего не выйдет", cold: true },
    { text: "и это не ты виновата а так бывает" }
  ],
  [
    { text: "пусть у тебя всё сложится легко", cold: true },
    { text: "а я закрою вкладку и выдохну" },
    { text: "очень сильно любил тебя", warm: true },
    { text: "но отпускать всё равно придётся" }
  ]
];

const intro = document.getElementById('intro');
const chapters = document.getElementById('chapters');
const ending = document.getElementById('ending');
const openBtn = document.getElementById('openBtn');
const againBtn = document.getElementById('againBtn');
const poemBox = document.getElementById('poemBox');
const stepLabel = document.getElementById('stepLabel');
const bar = document.getElementById('bar');
const hint = document.getElementById('hint');
const audioBtn = document.getElementById('audioBtn');
const audioLabel = document.getElementById('audioLabel');

let idx = 0;
let busy = false;
let timers = [];
let mode = 'constellation'; // 'constellation' | 'fading'
let swipeX = 0, swipeY = 0, swiped = false;

// Мягкий синтезатор без внешних файлов
let ctxAudio = null, gainNode = null, muted = false;

function startAudio() {
  if (ctxAudio) return;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ctxAudio = new AC();
  gainNode = ctxAudio.createGain();
  gainNode.gain.value = 0.001;
  gainNode.connect(ctxAudio.destination);

  const lp = ctxAudio.createBiquadFilter();
  lp.type = 'lowpass';
  lp.frequency.value = 520;
  lp.connect(gainNode);

  [146.83, 220, 261.63, 329.63, 392].forEach((f, i) => {
    const osc = ctxAudio.createOscillator();
    const g = ctxAudio.createGain();
    osc.type = i % 2 ? 'sine' : 'triangle';
    osc.frequency.value = f;
    g.gain.value = 0.035 / (i * 0.45 + 1);
    osc.connect(g);
    g.connect(lp);
    osc.start();
  });

  gainNode.gain.exponentialRampToValueAtTime(0.35, ctxAudio.currentTime + 2.4);
}

audioBtn.addEventListener('click', (e) => {
  e.stopPropagation();
  if (!ctxAudio) return;
  muted = !muted;
  audioBtn.classList.toggle('off', muted);
  audioLabel.textContent = muted ? 'тихо' : 'звук';
  gainNode.gain.linearRampToValueAtTime(muted ? 0.0001 : 0.35, ctxAudio.currentTime + 0.4);
});

function clearTimers() {
  timers.forEach(clearTimeout);
  timers = [];
}

function setScreen(target) {
  [intro, chapters, ending].forEach(s => s.classList.remove('active'));
  target.classList.add('active');
}

function renderPoem(i) {
  clearTimers();
  busy = true;
  poemBox.innerHTML = '';

  stepLabel.textContent = `${String(i + 1).padStart(2, '0')} / ${String(poems.length).padStart(2, '0')}`;
  bar.style.width = `${((i + 1) / poems.length) * 100}%`;
  hint.style.opacity = '0';

  const lines = poems[i];
  lines.forEach((item, k) => {
    const p = document.createElement('p');
    p.className = 'verse' + (item.warm ? ' warm' : '') + (item.cold ? ' cold' : '');
    p.textContent = item.text;
    poemBox.appendChild(p);

    const t = setTimeout(() => {
      p.classList.add('in');
      if (k === lines.length - 1) {
        busy = false;
        hint.textContent = i === poems.length - 1 ? 'тапни чтобы закрыть' : 'тапни или свайпни';
        hint.style.opacity = '0.75';
      }
    }, 260 + k * 760);
    timers.push(t);
  });
}

function nextPoem() {
  if (busy) {
    clearTimers();
    document.querySelectorAll('.verse').forEach(el => el.classList.add('in'));
    busy = false;
    hint.textContent = idx === poems.length - 1 ? 'тапни чтобы закрыть' : 'тапни или свайпни';
    hint.style.opacity = '0.75';
    return;
  }

  if (idx < poems.length - 1) {
    idx++;
    renderPoem(idx);
  } else {
    mode = 'fading';
    setScreen(ending);
  }
}

function prevPoem() {
  if (idx > 0) {
    idx--;
    renderPoem(idx);
  }
}

openBtn.addEventListener('click', () => {
  startAudio();
  if (ctxAudio && ctxAudio.state === 'suspended') ctxAudio.resume();
  audioBtn.classList.add('show');
  mode = 'constellation';
  idx = 0;
  setScreen(chapters);
  setTimeout(() => renderPoem(0), 380);
});

chapters.addEventListener('touchstart', (e) => {
  const t = e.changedTouches[0];
  swipeX = t.clientX;
  swipeY = t.clientY;
  swiped = false;
}, { passive: true });

chapters.addEventListener('touchend', (e) => {
  const t = e.changedTouches[0];
  const dx = t.clientX - swipeX;
  const dy = t.clientY - swipeY;
  if (Math.abs(dx) > 46 && Math.abs(dx) > Math.abs(dy) * 1.3) {
    swiped = true;
    burst(t.clientX, t.clientY);
    if (dx < 0) nextPoem();
    else prevPoem();
  }
}, { passive: true });

chapters.addEventListener('click', (e) => {
  if (swiped) { swiped = false; return; }
  burst(e.clientX, e.clientY);
  nextPoem();
});

againBtn.addEventListener('click', () => {
  mode = 'constellation';
  idx = 0;
  setScreen(intro);
});

// Созвездия и тонкие нити между искрами
const canvas = document.getElementById('canvas');
const ctx = canvas.getContext('2d');
let w = window.innerWidth, h = window.innerHeight;
let dpr = Math.min(window.devicePixelRatio || 1, 2);
const nodes = [];
const sparks = [];
let pointer = { x: w * 0.5, y: h * 0.45, active: false };

function resizeCanvas() {
  w = window.innerWidth;
  h = window.innerHeight;
  dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.floor(w * dpr);
  canvas.height = Math.floor(h * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

function initNodes() {
  nodes.length = 0;
  const count = Math.min(68, Math.max(36, Math.floor((w * h) / 11000)));
  for (let i = 0; i < count; i++) {
    nodes.push({
      x: Math.random() * w,
      y: Math.random() * h,
      vx: (Math.random() - 0.5) * 0.42,
      vy: (Math.random() - 0.5) * 0.42,
      r: Math.random() * 1.8 + 0.6,
      rose: i % 2 === 0
    });
  }
}

function burst(x, y) {
  for (let i = 0; i < 18; i++) {
    const a = (Math.PI * 2 * i) / 18 + Math.random() * 0.2;
    const sp = Math.random() * 2.6 + 0.8;
    sparks.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 1 });
  }
}

window.addEventListener('resize', () => { resizeCanvas(); initNodes(); }, { passive: true });
window.addEventListener('pointermove', (e) => {
  pointer.x = e.clientX;
  pointer.y = e.clientY;
  pointer.active = true;
  if (Math.random() < 0.45) {
    sparks.push({
      x: e.clientX,
      y: e.clientY,
      vx: (Math.random() - 0.5) * 0.8,
      vy: (Math.random() - 0.5) * 0.8 - 0.4,
      life: 0.75
    });
  }
}, { passive: true });

function draw() {
  ctx.clearRect(0, 0, w, h);
  const linkDist = Math.min(135, Math.max(95, w * 0.28));

  for (let i = 0; i < nodes.length; i++) {
    const n = nodes[i];
    n.x += n.vx;
    n.y += n.vy;
    if (n.x < 0 || n.x > w) n.vx *= -1;
    if (n.y < 0 || n.y > h) n.vy *= -1;

    if (pointer.active && mode === 'constellation') {
      const dx = pointer.x - n.x;
      const dy = pointer.y - n.y;
      const d = Math.hypot(dx, dy);
      if (d < 150 && d > 1) {
        n.x += (dx / d) * 0.35;
        n.y += (dy / d) * 0.35;
      }
    }

    ctx.beginPath();
    ctx.arc(n.x, n.y, n.r, 0, Math.PI * 2);
    ctx.fillStyle = n.rose ? 'rgba(227, 154, 168, 0.7)' : 'rgba(240, 201, 155, 0.65)';
    ctx.fill();

    for (let j = i + 1; j < nodes.length; j++) {
      const m = nodes[j];
      const dist = Math.hypot(n.x - m.x, n.y - m.y);
      if (dist < linkDist) {
        const alpha = (1 - dist / linkDist) * (mode === 'fading' ? 0.08 : 0.22);
        ctx.beginPath();
        ctx.moveTo(n.x, n.y);
        ctx.lineTo(m.x, m.y);
        ctx.strokeStyle = `rgba(227, 154, 168, ${alpha})`;
        ctx.lineWidth = 0.7;
        ctx.stroke();
      }
    }
  }

  for (let i = sparks.length - 1; i >= 0; i--) {
    const s = sparks[i];
    s.x += s.vx;
    s.y += s.vy;
    s.life -= 0.025;
    if (s.life <= 0) { sparks.splice(i, 1); continue; }
    ctx.beginPath();
    ctx.arc(s.x, s.y, 1.8 * s.life, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(240, 201, 155, ${s.life * 0.85})`;
    ctx.fill();
  }

  requestAnimationFrame(draw);
}

resizeCanvas();
initNodes();
draw();

