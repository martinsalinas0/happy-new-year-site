(() => {
  'use strict';

  const root = document.documentElement;
  const canvas = document.getElementById('sky');
  const ctx = canvas.getContext('2d');
  const greeting = document.getElementById('greeting');
  const year = document.getElementById('year');
  const names = document.getElementById('names');
  const hint = document.getElementById('hint');
  const motion = root.classList.contains('motion');

  const TAU = Math.PI * 2;
  const GOLDS = ['#ffc93c', '#ffe28a', '#ffb020'];
  const BRIGHTS = ['#ffffff', '#ff4d6d', '#3ec6ff', '#5de08a', '#b57bff'];
  const CONFETTI_COLORS = [...GOLDS, ...GOLDS, ...BRIGHTS];

  const rand = (min, max) => min + Math.random() * (max - min);
  const pick = (list) => list[Math.floor(Math.random() * list.length)];

  let width = 0;
  let height = 0;
  let maxParticles = 0;
  let time = 0; // seconds of visible playback; stands still while the tab is hidden

  // ---- Stars (positions are fractions, so they survive a resize) ----

  const stars = Array.from({ length: 80 }, () => ({
    x: Math.random(),
    y: Math.random(),
    size: rand(0.5, 1.4),
    alpha: rand(0.15, 0.5),
    speed: rand(0.4, 1.1),
    phase: rand(0, TAU),
  }));

  function drawStars() {
    const fadeIn = motion ? Math.min(time / 1.2, 1) : 1;
    ctx.fillStyle = '#fff';
    for (const s of stars) {
      ctx.globalAlpha = s.alpha * fadeIn * (0.6 + 0.4 * Math.sin(time * s.speed + s.phase));
      ctx.beginPath();
      ctx.arc(s.x * width, s.y * height, s.size, 0, TAU);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function resize() {
    // Above 2x the extra pixels cost a lot and are not visible.
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    maxParticles = Math.min(width, height) < 600 ? 350 : 700;
    drawStars();
  }

  window.addEventListener('resize', resize);
  resize();

  // A changed motion setting means a different page; start over with it.
  matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change', () => location.reload());

  if (!motion) return;

  // ---- Particles ----

  let particles = []; // confetti and sparks, oldest first
  let rockets = [];

  function add(particle) {
    particles.push(particle);
  }

  // Over the cap, the oldest go first so a new burst is always complete.
  function enforceCap() {
    if (particles.length > maxParticles) {
      particles.splice(0, particles.length - maxParticles);
    }
  }

  function addConfetti(x, y, vx, vy, gravity, life) {
    add({
      confetti: true,
      x, y, vx, vy, gravity, life,
      drag: 2.5,
      age: 0,
      color: pick(CONFETTI_COLORS),
      w: rand(5, 9),
      h: rand(8, 14),
      angle: rand(0, TAU),
      spin: rand(-4, 4),
      flip: rand(0, TAU),
      flipSpeed: rand(5, 11),
      sway: rand(10, 35),
    });
  }

  // With drag k a particle travels about v / k, so speeds are set from the
  // distance to cover and the burst fills any screen shape.
  function sideBurst() {
    const perSide = Math.round(maxParticles * 0.2);
    for (const side of [-1, 1]) {
      const x = side < 0 ? -10 : width + 10;
      for (let i = 0; i < perSide; i++) {
        addConfetti(
          x,
          height * rand(0.6, 0.75),
          -side * width * rand(0.08, 0.65) * 2.5,
          -height * rand(0.2, 0.8) * 2.5,
          rand(350, 550),
          rand(3.5, 5.5)
        );
      }
    }
    enforceCap();
  }

  function explode(x, y) {
    const radius = Math.max(110, Math.min(width, height) * 0.3);
    const main = pick([...GOLDS, ...BRIGHTS]);
    const accent = pick(GOLDS);
    const count = maxParticles > 400 ? 80 : 55;
    for (let i = 0; i < count; i++) {
      const angle = (i / count) * TAU + rand(-0.05, 0.05);
      const speed = radius * 2.2 * (i % 3 ? rand(0.8, 1) : rand(0.3, 0.65));
      add({
        confetti: false,
        x, y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        gravity: 70,
        drag: 2.2,
        age: 0,
        life: rand(1, 1.7),
        color: i % 3 ? main : accent,
        w: rand(1.5, 2.6),
      });
    }
    enforceCap();
  }

  function launchRocket() {
    const x = width * rand(0.1, 0.9);
    rockets.push({
      x,
      fromX: x + rand(-40, 40),
      y: height * rand(0.1, 0.55),
      age: 0,
      life: rand(0.6, 0.85),
    });
  }

  function tapBurst(x, y) {
    explode(x, y);
    for (let i = 0; i < 28; i++) {
      const angle = rand(0, TAU);
      const speed = rand(100, 480);
      addConfetti(x, y, Math.cos(angle) * speed, Math.sin(angle) * speed - 200, rand(300, 480), rand(2, 3.5));
    }
    enforceCap();
  }

  // ---- Update and draw ----

  function stepRockets(dt) {
    ctx.strokeStyle = '#ffe28a';
    ctx.lineWidth = 2;
    rockets = rockets.filter((r) => {
      r.age += dt;
      if (r.age >= r.life) {
        explode(r.x, r.y);
        return false;
      }
      const at = (t) => {
        const eased = 1 - (1 - t) ** 2;
        return [r.fromX + (r.x - r.fromX) * eased, height + (r.y - height) * eased];
      };
      const t = r.age / r.life;
      ctx.globalAlpha = 0.8 * (1 - t * 0.6);
      ctx.beginPath();
      ctx.moveTo(...at(Math.max(0, t - 0.08)));
      ctx.lineTo(...at(t));
      ctx.stroke();
      return true;
    });
  }

  function drawConfetti(p) {
    ctx.globalAlpha = Math.min(1, (p.life - p.age) / 0.8);
    ctx.fillStyle = p.color;
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(p.angle);
    ctx.scale(1, Math.cos(p.flip)); // tumbling
    ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
    ctx.restore();
  }

  function drawSpark(p) {
    ctx.globalAlpha = 1 - (p.age / p.life) ** 2;
    ctx.strokeStyle = p.color;
    ctx.lineWidth = p.w;
    ctx.beginPath();
    ctx.moveTo(p.x - p.vx * 0.06, p.y - p.vy * 0.06);
    ctx.lineTo(p.x, p.y);
    ctx.stroke();
  }

  function stepParticles(dt) {
    particles = particles.filter((p) => {
      p.age += dt;
      const slow = Math.exp(-p.drag * dt);
      p.vx *= slow;
      p.vy = p.vy * slow + p.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.age >= p.life || p.y > height + 20) return false;

      if (p.confetti) {
        p.angle += p.spin * dt;
        p.flip += p.flipSpeed * dt;
        p.x += Math.sin(p.flip * 0.4) * p.sway * dt;
        drawConfetti(p);
      } else {
        drawSpark(p);
      }
      return true;
    });
  }

  // ---- Sequence ----

  const letters = [...greeting.textContent];
  greeting.textContent = '';
  let index = 0;
  for (const letter of letters) {
    if (letter === ' ') {
      greeting.append(' ');
      continue;
    }
    const span = document.createElement('span');
    span.textContent = letter;
    span.style.setProperty('--i', index++);
    greeting.append(span);
  }

  let tapped = false;
  const beats = [
    [0.5, () => greeting.classList.add('on')],
    [1.5, () => year.classList.add('on')],
    [2.0, () => year.classList.add('roll')], // takes 0.5s, landing at 2.5
    [2.5, () => { year.classList.add('land'); sideBurst(); }],
    [3.0, () => names.classList.add('on')],
    [3.5, () => { if (!tapped) hint.classList.add('on'); }],
  ];
  let nextRocket = 3.5;
  let nextFlake = 3.5;

  function runSequence() {
    while (beats.length && time >= beats[0][0]) beats.shift()[1]();
    if (time >= nextRocket) {
      launchRocket();
      nextRocket = time + rand(1, 2);
    }
    if (time >= nextFlake) {
      addConfetti(rand(0, width), -15, 0, 60, rand(170, 280), 30);
      enforceCap();
      nextFlake = time + rand(0.12, 0.3);
    }
  }

  // ---- Loop ----

  let frameId = 0;
  let last = 0;

  function frame(now) {
    const dt = last ? Math.min((now - last) / 1000, 0.05) : 0;
    last = now;
    time += dt;
    runSequence();
    ctx.clearRect(0, 0, width, height);
    drawStars();
    stepRockets(dt);
    stepParticles(dt);
    ctx.globalAlpha = 1;
    frameId = requestAnimationFrame(frame);
  }

  function syncVisibility() {
    cancelAnimationFrame(frameId);
    root.classList.toggle('paused', document.hidden);
    if (!document.hidden) {
      last = 0;
      frameId = requestAnimationFrame(frame);
    }
  }

  document.addEventListener('visibilitychange', syncVisibility);
  syncVisibility();

  window.addEventListener('pointerdown', (event) => {
    if (event.button !== 0) return;
    tapBurst(event.clientX, event.clientY);
    if (!tapped) {
      tapped = true;
      if (hint.classList.contains('on')) hint.classList.add('off');
    }
  });
})();
