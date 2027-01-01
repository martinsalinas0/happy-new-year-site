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
  const GOLD = '#ffbf1f';
  const WHITE = '#ffffff';
  const CONFETTI_COLORS = [GOLD, GOLD, GOLD, WHITE, WHITE, '#ff4a1c', '#2f6bff', '#ff8fc7'];
  const FIREWORK_COLORS = [GOLD, GOLD, WHITE, '#ff4a1c', '#2f6bff', '#ff8fc7'];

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

  // ---- The year, as a dot matrix ----

  const COLS = 15; // dots per digit
  const ROWS = 24;
  const GAP = 2; // empty columns between digits
  const TAPE = ROWS + 3; // distance the last digit scrolls from 6 to 7

  // Digits are drawn as thick strokes in a 100 x 160 box, so they look the
  // same on every device whatever fonts it has.
  const GLYPHS = {
    0: (c) => {
      c.moveTo(15, 50);
      c.arc(50, 50, 35, Math.PI, 0);
      c.arc(50, 110, 35, 0, Math.PI);
      c.closePath();
    },
    2: (c) => {
      c.moveTo(15, 56);
      c.arc(50, 50, 35, Math.PI, TAU * 0.11);
      c.lineTo(22, 145);
      c.lineTo(100, 145);
    },
    6: (c) => {
      c.arc(50, 110, 35, 0, TAU);
      c.moveTo(19.7, 92.5);
      c.lineTo(78.9, -10);
    },
    7: (c) => {
      c.moveTo(0, 15);
      c.lineTo(79, 15);
      c.lineTo(27, 170);
    },
  };

  // How much of each grid cell the digit covers, 0 to 1.
  function rasterize(digit) {
    const cell = 10;
    const off = document.createElement('canvas');
    off.width = COLS * cell;
    off.height = ROWS * cell;
    const c = off.getContext('2d', { willReadFrequently: true });
    c.scale(off.width / 100, off.height / 160);
    c.lineWidth = 30;
    c.beginPath();
    GLYPHS[digit](c);
    c.stroke();
    const { data } = c.getImageData(0, 0, off.width, off.height);
    const cover = new Float32Array(COLS * ROWS);
    for (let y = 0; y < off.height; y++) {
      for (let x = 0; x < off.width; x++) {
        const at = Math.floor(y / cell) * COLS + Math.floor(x / cell);
        cover[at] += data[(y * off.width + x) * 4 + 3] / 255 / (cell * cell);
      }
    }
    return cover;
  }

  const [zero, two, six, seven] = [0, 2, 6, 7].map(rasterize);
  let dots = [];
  let pitch = 0;
  let textBox = { left: 0, top: 0, right: 0, bottom: 0 };

  function layoutYear() {
    const box = year.getBoundingClientRect();
    pitch = box.width / (COLS * 4 + GAP * 3);
    dots = [];
    [two, zero, two, null].forEach((cover, place) => {
      for (let row = 0; row < ROWS; row++) {
        for (let col = 0; col < COLS; col++) {
          const fill = cover ? cover[row * COLS + col] : 0;
          if (cover && fill < 0.12) continue;
          const gridX = place * (COLS + GAP) + col;
          dots.push({
            homeX: box.left + (gridX + 0.5) * pitch,
            homeY: box.top + (row + 0.5) * pitch,
            dx: 0, dy: 0, vx: 0, vy: 0,
            row, col, fill,
            rolls: !cover,
            delay: gridX * 0.004 + Math.random() * 0.06,
          });
        }
      }
    });
    textBox = {
      left: box.left,
      right: box.right,
      top: greeting.getBoundingClientRect().top,
      bottom: names.getBoundingClientRect().bottom,
    };
  }

  // The last digit's grid stays put while the 6 and then the 7 scroll up through it.
  function rollingFill(dot, scroll) {
    const sample = (row) => {
      if (row < ROWS) return six[row * COLS + dot.col];
      return row >= TAPE ? seven[(row - TAPE) * COLS + dot.col] || 0 : 0;
    };
    const at = dot.row + scroll;
    const whole = Math.floor(at);
    return sample(whole) * (1 - at + whole) + sample(whole + 1) * (at - whole);
  }

  function drawYear() {
    const t = Math.min(Math.max((time - 2) / 0.5, 0), 1);
    const eased = t < 0.5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2;
    const scroll = motion ? eased * TAPE : TAPE;
    const calm = [];
    const struck = [];
    for (const d of dots) {
      const fill = d.rolls ? rollingFill(d, scroll) : d.fill;
      const shown = motion ? Math.min(Math.max((time - 1.5 - d.delay) / 0.14, 0), 1) : 1;
      if (fill < 0.12 || !shown) continue;
      const push = Math.hypot(d.dx, d.dy) / pitch;
      const r = pitch * 0.45 * Math.sqrt(fill) * shown * (1 + Math.min(push * 0.12, 0.35));
      (push > 0.9 ? struck : calm).push([d.homeX + d.dx, d.homeY + d.dy, r]);
    }
    ctx.globalAlpha = 1;
    for (const [color, group] of [[GOLD, calm], [WHITE, struck]]) {
      ctx.fillStyle = color;
      ctx.beginPath();
      for (const [x, y, r] of group) {
        ctx.moveTo(x + r, y);
        ctx.arc(x, y, r, 0, TAU);
      }
      ctx.fill();
    }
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
    layoutYear();
    drawStars();
    drawYear();
  }

  root.classList.add('dots'); // the canvas takes over from the plain text year
  window.addEventListener('resize', resize);
  resize();

  // A changed motion setting means a different page; start over with it.
  matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change', () => location.reload());

  if (!motion) return;

  // ---- Shockwaves through the year ----

  const WAVE_SPEED = 1100;
  let waves = [];
  let pointer = null;

  function shock(x, y, power) {
    waves.push({ x, y, power, front: 0 });
  }

  function stepYear(dt) {
    const reach = pitch * 7;
    const stiffness = 130;
    const damping = Math.exp(-7 * dt);
    for (const w of waves) {
      w.from = w.front;
      w.front += WAVE_SPEED * dt;
    }
    for (const d of dots) {
      const x = d.homeX + d.dx;
      const y = d.homeY + d.dy;
      for (const w of waves) {
        const dist = Math.hypot(d.homeX - w.x, d.homeY - w.y) || 1;
        if (dist < w.from || dist >= w.front) continue;
        const kick = (w.power * pitch) / (1 + dist / (pitch * 22));
        d.vx += ((d.homeX - w.x) / dist) * kick;
        d.vy += ((d.homeY - w.y) / dist) * kick;
      }
      if (pointer) {
        const dist = Math.hypot(x - pointer.x, y - pointer.y) || 1;
        if (dist < reach) {
          const force = (1 - dist / reach) * pitch * 900 * dt;
          d.vx += ((x - pointer.x) / dist) * force;
          d.vy += ((y - pointer.y) / dist) * force;
        }
      }
      d.vx = (d.vx - d.dx * stiffness * dt) * damping;
      d.vy = (d.vy - d.dy * stiffness * dt) * damping;
      d.dx += d.vx * dt;
      d.dy += d.vy * dt;
    }
    waves = waves.filter((w) => w.front < width + height);
  }

  // Particles shrink as they pass the text, which keeps it readable
  // without a shadow or a dark panel behind it.
  function sizeNearText(x, y) {
    const outside = Math.max(textBox.left - x, x - textBox.right, textBox.top - y, y - textBox.bottom, 0);
    const full = maxParticles > 400 ? 1.6 : 1; // bigger pieces on bigger screens
    return full * (0.5 + 0.5 * Math.min(outside / 60, 1));
  }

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
      disc: Math.random() < 0.6,
      w: rand(3, 4.5),
      h: rand(10, 16),
      r: rand(3, 5.5),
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

  function explode(x, y, power = 14) {
    const radius = Math.max(120, Math.min(width, height) * 0.32);
    const color = pick(FIREWORK_COLORS);
    const core = color === WHITE ? GOLD : WHITE;
    const turn = rand(0, TAU);
    const rings = maxParticles > 400 ? [[1, 32], [0.68, 24], [0.36, 14]] : [[1, 26], [0.66, 18], [0.34, 10]];
    rings.forEach(([scale, count], ring) => {
      for (let i = 0; i < count; i++) {
        const angle = turn + ((i + ring / 2) / count) * TAU;
        const speed = radius * 2.8 * scale;
        add({
          confetti: false,
          x, y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          gravity: 50,
          drag: 2.8,
          age: 0,
          life: 1.1 + scale * 0.35 + rand(0, 0.15),
          color: ring === 2 ? core : color,
          r: 2.2 + scale * 2,
        });
      }
    });
    shock(x, y, power);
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
    explode(x, y, 48);
    for (let i = 0; i < 28; i++) {
      const angle = rand(0, TAU);
      const speed = rand(100, 480);
      addConfetti(x, y, Math.cos(angle) * speed, Math.sin(angle) * speed - 200, rand(300, 480), rand(2, 3.5));
    }
    enforceCap();
  }

  // ---- Update and draw ----

  function stepRockets(dt) {
    ctx.strokeStyle = WHITE;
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
    const size = sizeNearText(p.x, p.y) * Math.min(1, (p.life - p.age) / 0.6);
    const tumble = Math.max(Math.abs(Math.cos(p.flip)), 0.08);
    ctx.fillStyle = p.color;
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(p.angle);
    ctx.scale(size, size * tumble);
    if (p.disc) {
      ctx.beginPath();
      ctx.arc(0, 0, p.r, 0, TAU);
      ctx.fill();
    } else {
      ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
    }
    ctx.restore();
  }

  function drawSpark(p) {
    const size = p.r * (1 - (p.age / p.life) ** 3) * sizeNearText(p.x, p.y);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, size, 0, TAU);
    ctx.fill();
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

  function splitLetters(element) {
    const letters = [...element.textContent];
    element.textContent = '';
    letters.forEach((letter, i) => {
      if (letter === ' ') {
        element.append(' ');
        return;
      }
      const span = document.createElement('span');
      span.textContent = letter;
      span.style.setProperty('--i', i);
      element.append(span);
    });
  }

  splitLetters(greeting);
  splitLetters(names);
  layoutYear();

  let tapped = false;
  const beats = [
    [0.5, () => greeting.classList.add('on')],
    // drawYear runs 2026 in at 1.5 and rolls it over from 2.0 to 2.5.
    [2.5, () => {
      const last = year.getBoundingClientRect();
      shock(last.right - pitch * COLS / 2, last.top + last.height / 2, 40);
      sideBurst();
    }],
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
    ctx.globalAlpha = 1;
    stepParticles(dt);
    stepYear(dt);
    drawYear();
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

  const track = (event) => { pointer = { x: event.clientX, y: event.clientY }; };
  const release = () => { pointer = null; };
  window.addEventListener('pointermove', track);
  window.addEventListener('pointerup', (event) => { if (event.pointerType !== 'mouse') release(); });
  window.addEventListener('pointercancel', release);
  root.addEventListener('pointerleave', release);

  window.addEventListener('pointerdown', (event) => {
    if (event.button !== 0) return;
    tapBurst(event.clientX, event.clientY);
    if (!tapped) {
      tapped = true;
      if (hint.classList.contains('on')) hint.classList.add('off');
    }
  });
})();
