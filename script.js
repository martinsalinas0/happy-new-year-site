(() => {
  'use strict';

  // The whole page is drawn on a small canvas, about 125 to 250 pixels wide,
  // and scaled up like an early 1980s arcade screen. All positions below are
  // in those big "game pixels".

  const root = document.documentElement;
  const canvas = document.getElementById('sky');
  const ctx = canvas.getContext('2d');
  const motion = root.classList.contains('motion');
  const TEXT = {
    greeting: document.getElementById('greeting').textContent,
    names: document.getElementById('names').textContent,
    hint: document.getElementById('hint').textContent,
  };

  const rand = (min, max) => min + Math.random() * (max - min);
  const pick = (list) => list[Math.floor(Math.random() * list.length)];
  const clamp01 = (n) => Math.min(Math.max(n, 0), 1);

  // ---- Palette: each color fades in hard steps, as the old hardware did ----

  const GOLD = ['#ffc400', '#b36b00', '#5c3000'];
  const WHITE = ['#ffffff', '#9a9a9a', '#444444'];
  const RED = ['#ff2a2a', '#a80000', '#500000'];
  const CYAN = ['#00e5ff', '#0080a8', '#003850'];
  const PINK = ['#ff4fd8', '#a01c88', '#4c0840'];
  const GREEN = ['#2bff4f', '#00a020', '#004c10'];
  const FIREWORKS = [GOLD, GOLD, RED, CYAN, PINK, GREEN];
  const CONFETTI = [GOLD, GOLD, GOLD, WHITE, RED, CYAN, PINK, GREEN];
  const YEAR_BANDS = ['#ffffff', '#fff08a', '#ffe03a', '#ffc400', '#ffc400', '#ffa800', '#ff8800', '#ff6a00'];
  const GROUND = '#1414a8';
  const BUILDING = '#0c0c6e';
  const HINT = ['#8c8cff', '#5050d8', '#2c2cb8'];

  const shade = (ramp, t) => ramp[Math.min(Math.floor(clamp01(t) * 3), 2)];

  // ---- Font: capitals are 7 rows tall, descenders hang 2 rows below ----

  const LOW = ['', ''];
  const FONT = {
    H: ['##...##', '##...##', '##...##', '#######', '##...##', '##...##', '##...##'],
    N: ['##...##', '###..##', '####.##', '#######', '##.####', '##..###', '##...##'],
    Y: ['##..##', '##..##', '##..##', '.####.', '..##..', '..##..', '..##..'],
    M: ['##...##', '###.###', '#######', '#######', '##.#.##', '##...##', '##...##'],
    S: ['.#####.', '##...##', '##.....', '.#####.', '.....##', '##...##', '.#####.'],
    '&': ['..###..', '.##.##.', '..###..', '.###.##', '##.###.', '##..##.', '.###.##'],
    a: [...LOW, '.####.', '....##', '.#####', '##..##', '.#####'],
    c: [...LOW, '.####.', '##..##', '##....', '##..##', '.####.'],
    e: [...LOW, '.####.', '##..##', '######', '##....', '.####.'],
    h: ['##....', '##....', '#####.', '##..##', '##..##', '##..##', '##..##'],
    i: ['##', '..', '##', '##', '##', '##', '##'],
    n: [...LOW, '#####.', '##..##', '##..##', '##..##', '##..##'],
    o: [...LOW, '.####.', '##..##', '##..##', '##..##', '.####.'],
    p: [...LOW, '#####.', '##..##', '##..##', '##..##', '#####.', '##....', '##....'],
    r: [...LOW, '##.##', '###.#', '##...', '##...', '##...'],
    t: ['.##..', '.##..', '#####', '.##..', '.##..', '.##..', '..###'],
    u: [...LOW, '##..##', '##..##', '##..##', '##..##', '.#####'],
    w: [...LOW, '##...##', '##.#.##', '#######', '#######', '.##.##.'],
    y: [...LOW, '##..##', '##..##', '##..##', '##..##', '.#####', '....##', '.####.'],
  };

  const DIGITS = {
    2: ['.####.', '##..##', '....##', '...##.', '..##..', '.##...', '##....', '######'],
    0: ['.####.', '##..##', '##..##', '##..##', '##..##', '##..##', '##..##', '.####.'],
    6: ['.####.', '##..##', '##....', '#####.', '##..##', '##..##', '##..##', '.####.'],
    7: ['######', '##..##', '....##', '...##.', '..##..', '..##..', '..##..', '..##..'],
  };

  // Text as a list of lit pixels, centered on the screen.
  function setText(text, top) {
    const pixels = [];
    let x = 0;
    [...text].forEach((letter, index) => {
      if (letter === ' ') {
        x += 4;
        return;
      }
      const glyph = FONT[letter];
      glyph.forEach((line, row) => {
        [...line].forEach((dot, col) => {
          if (dot === '#') pixels.push({ x: x + col, y: top + row, index });
        });
      });
      x += Math.max(...glyph.map((line) => line.length)) + 1;
    });
    const left = Math.round((width - x + 1) / 2);
    for (const p of pixels) p.x += left;
    return pixels;
  }

  // ---- Layout ----

  let scale = 1; // device pixels per game pixel
  let dpr = 1;
  let width = 0;
  let height = 0;
  let groundY = 0;
  let maxParticles = 0;
  let time = motion ? 0 : 60; // seconds of visible playback; stops while the tab is hidden
  let greeting, names, hint, year, silos, buildings, stars, solid;
  let confetti = [];
  let sparks = [];
  let missiles = [];
  let blasts = [];

  function layout() {
    dpr = window.devicePixelRatio || 1;
    const fullWidth = window.innerWidth * dpr;
    const fullHeight = window.innerHeight * dpr;
    scale = Math.max(1, Math.floor(Math.min(fullWidth / 124, fullHeight / 140)));
    width = Math.ceil(fullWidth / scale);
    height = Math.ceil(fullHeight / scale);
    canvas.width = width;
    canvas.height = height;
    canvas.style.width = `${(width * scale) / dpr}px`;
    canvas.style.height = `${(height * scale) / dpr}px`;
    root.style.setProperty('--px', `${scale / dpr}px`);
    maxParticles = width < 180 ? 320 : 480;

    const safe = parseFloat(getComputedStyle(document.body).paddingBottom) || 0;
    groundY = height - 13 - Math.ceil((safe * dpr) / scale);

    // Block sizes for the year: taller digits when there is height to fill.
    const blockW = Math.min(Math.floor((width - 10) / 27), 6);
    const blockH = height > width * 1.3 ? 6 : 5;
    const gap = 8;
    const total = 9 + gap + blockH * 8 + gap + 7;
    const top = Math.round((groundY - 14 - total) / 2);
    year = {
      blockW,
      blockH,
      height: blockH * 8,
      left: Math.round((width - blockW * 27) / 2),
      top: top + 9 + gap,
    };
    greeting = setText(TEXT.greeting, top);
    names = setText(TEXT.names, year.top + year.height + gap);
    hint = setText(TEXT.hint, groundY + 2);

    silos = [0.1, 0.5, 0.9].map((at) => Math.round(width * at));
    buildings = [];
    const tallest = Math.min(24, groundY - (year.top + year.height + gap + 7) - 6);
    for (let x = -3; x < width;) {
      const w = Math.round(rand(7, 14));
      if (!silos.some((s) => x < s + 6 && x + w > s - 6)) {
        const h = Math.round(rand(0.3, 1) * tallest);
        const windows = [];
        for (let wy = groundY - h + 2; wy < groundY - 1; wy += 3) {
          for (let wx = x + 2; wx < x + w - 1; wx += 2) {
            if (Math.random() < 0.35) windows.push([wx, wy]);
          }
        }
        buildings.push({ x, y: groundY - h, w, h, windows });
      }
      x += w + (Math.random() < 0.3 ? 2 : 0);
    }

    stars = Array.from({ length: Math.round((width * height) / 420) }, () => ({
      x: Math.floor(Math.random() * width),
      y: Math.floor(Math.random() * groundY),
      speed: rand(0.3, 0.9),
      phase: rand(0, 6.28),
    }));

    // Where confetti can land: on the year, the rooftops and the ground.
    solid = new Uint8Array(width * height);
    const fill = (x, y, w, h) => {
      for (let py = Math.max(y, 0); py < Math.min(y + h, height); py++) {
        for (let px = Math.max(x, 0); px < Math.min(x + w, width); px++) solid[py * width + px] = 1;
      }
    };
    for (const b of buildings) fill(b.x, b.y, b.w, b.h);
    eachBlock((x, y) => fill(x, y, blockW, blockH));
    fill(0, groundY, width, height - groundY);

    confetti = [];
    sparks = [];
    missiles = [];
    blasts = [];
  }

  function eachBlock(visit, last = 7, shift = 0, place = null) {
    [2, 0, 2, last].forEach((digit, i) => {
      if (place !== null && i !== place) return;
      DIGITS[digit].forEach((line, row) => {
        [...line].forEach((dot, col) => {
          if (dot === '#') {
            visit(year.left + (i * 7 + col) * year.blockW, year.top + row * year.blockH + shift, row, i * 7 + col);
          }
        });
      });
    });
  }

  // ---- Scenery and text ----

  const dot = (x, y, color, w = 1, h = 1) => {
    ctx.fillStyle = color;
    ctx.fillRect(Math.round(x), Math.round(y), w, h);
  };

  function drawStars() {
    const fadeIn = clamp01(time / 1.2);
    for (const s of stars) {
      const glow = fadeIn * (0.5 + 0.5 * Math.sin(time * s.speed + s.phase));
      if (glow > 0.15) dot(s.x, s.y, glow > 0.75 ? '#8a8a8a' : glow > 0.45 ? '#5a5a5a' : '#333333');
    }
  }

  function drawCity() {
    // Rises into place with the stars.
    const sink = Math.round((1 - clamp01(time / 0.8)) * 40);
    for (const b of buildings) {
      dot(b.x, b.y + sink, BUILDING, b.w, b.h);
      for (const [x, y] of b.windows) dot(x, y + sink, GOLD[1]);
    }
    for (const x of silos) {
      dot(x - 1, groundY - 4 + sink, GOLD[0], 2, 2);
      dot(x - 3, groundY - 2 + sink, GOLD[0], 6, 2);
    }
    dot(0, groundY + sink, GROUND, width, height - groundY);
  }

  function drawGreeting() {
    for (const p of greeting) {
      const t = (time - 0.5 - p.index * 0.045) / 0.35;
      if (t < 0) continue;
      const rise = Math.round((1 - clamp01(t)) ** 2 * 7);
      dot(p.x, p.y + rise, shade(WHITE, 1 - t));
    }
  }

  function yearColor(row) {
    // The color bands roll through the digits: twice on landing, then now and then.
    let steps = 0;
    if (motion && time >= 2.5) {
      const since = time - 2.5;
      const sweep = since % 6;
      if (since < 1.2) steps = Math.floor((since / 1.2) * 16);
      else if (since > 6 && sweep < 0.8) steps = Math.floor(sweep * 10);
    }
    return YEAR_BANDS[(((row - steps) % 8) + 8) % 8];
  }

  function drawYear() {
    const wipe = ((time - 1.5) / 0.25) * 27;
    if (wipe < 0) return;
    const { blockW, blockH, top, height: tall } = year;
    const block = (x, y, row, col) => {
      if (col > wipe) return;
      const from = Math.max(y, top);
      const to = Math.min(y + blockH, top + tall);
      if (to > from) dot(x, from, yearColor(row), blockW, to - from);
    };
    for (const place of [0, 1, 2]) eachBlock(block, 7, 0, place);

    // The last digit rolls like a mechanical score counter.
    const t = clamp01((time - 2) / 0.5);
    const eased = t < 0.5 ? 2 * t * t : 1 - (2 - 2 * t) ** 2 / 2;
    const travel = tall + blockH;
    const shift = Math.round(eased * travel);
    if (t < 1) eachBlock(block, 6, -shift, 3);
    if (t > 0) eachBlock(block, 7, travel - shift, 3);
  }

  function drawNames() {
    const t = (time - 3) / 0.5;
    if (t < 0) return;
    const glint = motion ? ((time - 3.3) % 4) * 90 : -99;
    const left = names[0].x;
    for (const p of names) {
      const lit = Math.abs(p.x - left + (p.y - names[0].y) - glint) < 4;
      dot(p.x, p.y, lit ? '#ffffff' : shade(GOLD, 1 - t));
    }
  }

  let tappedAt = null;

  function drawHint() {
    if (!motion || time < 3.5) return;
    const gone = tappedAt === null ? 0 : (time - Math.max(tappedAt, 3.5)) / 0.6;
    if (gone >= 1 || (tappedAt !== null && tappedAt < 3.5)) return;
    const color = tappedAt === null ? shade(HINT, 1 - (time - 3.5) / 0.6) : shade(HINT, gone);
    for (const p of hint) dot(p.x, p.y, color);
  }

  // ---- Effects ----

  // With drag k a particle travels about v / k, so speeds are set from the
  // distance to cover and the burst fills any screen shape.
  const DRAG = 2.5;

  function addConfetti(x, y, vx, vy, gravity) {
    confetti.push({ x, y, vx, vy, gravity, ramp: pick(CONFETTI), tumble: rand(0, 4), spin: rand(4, 9), rest: null });
    if (confetti.length > maxParticles / 2) confetti.shift();
  }

  function sideBurst() {
    const perSide = Math.floor(maxParticles / 4);
    for (const side of [-1, 1]) {
      for (let i = 0; i < perSide; i++) {
        addConfetti(
          side < 0 ? -2 : width + 2,
          height * rand(0.55, 0.75),
          -side * width * rand(0.05, 0.65) * DRAG,
          -height * rand(0.25, 0.8) * DRAG,
          rand(60, 110)
        );
      }
    }
  }

  function explode({ x1: x, y1: y, tap, ramp }) {
    blasts.push({ x, y, age: 0, size: tap ? 9 : 7, ramp });
    const reach = Math.max(34, Math.min(width, height) * 0.28);
    for (const [ring, count] of [[1, 24], [0.65, 16], [0.32, 8]]) {
      for (let i = 0; i < count; i++) {
        const angle = ((i + ring) / count) * Math.PI * 2;
        const speed = reach * ring * DRAG;
        sparks.push({
          x, y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          age: 0,
          life: rand(0.9, 1.4),
          ramp: ring < 0.5 ? WHITE : ramp,
          size: ring === 1 && width > 180 ? 2 : 1,
        });
      }
    }
    if (sparks.length > maxParticles / 2) sparks.splice(0, sparks.length - maxParticles / 2);

    // Knock loose any confetti that had settled nearby.
    for (const c of confetti) {
      const dx = c.x - x;
      const dy = c.y - y;
      const dist = Math.hypot(dx, dy) || 1;
      if (c.rest !== null && dist < reach) {
        c.rest = null;
        c.vx = (dx / dist) * 60;
        c.vy = -rand(50, 110);
      }
    }
    if (tap) {
      for (let i = 0; i < 24; i++) {
        const angle = rand(0, Math.PI * 2);
        const speed = rand(20, 110);
        addConfetti(x, y, Math.cos(angle) * speed, Math.sin(angle) * speed - 45, rand(60, 100));
      }
    }
  }

  function launch(x, y, tap) {
    const from = silos.reduce((a, b) => (Math.abs(b - x) < Math.abs(a - x) ? b : a));
    missiles.push({
      x0: tap ? from : pick(silos), y0: groundY - 5,
      x1: x, y1: y,
      age: 0,
      life: tap ? 0.16 : 0.8,
      tap,
      ramp: pick(FIREWORKS),
    });
  }

  function stepMissiles(dt) {
    const landed = [];
    missiles = missiles.filter((m) => {
      m.age += dt;
      if (m.age >= m.life) {
        landed.push(m);
        return false;
      }
      const t = m.age / m.life;
      const dx = (m.x1 - m.x0) * t;
      const dy = (m.y1 - m.y0) * t;
      const steps = Math.max(1, Math.ceil(Math.max(Math.abs(dx), Math.abs(dy))));
      for (let i = 0; i < steps; i++) dot(m.x0 + (dx * i) / steps, m.y0 + (dy * i) / steps, m.ramp[1]);
      dot(m.x0 + dx, m.y0 + dy, '#ffffff', 2, 2);
      for (const d of [-2, -1, 1, 2]) { // target marker
        dot(m.x1 + d, m.y1 + d, m.ramp[0]);
        dot(m.x1 + d, m.y1 - d, m.ramp[0]);
      }
      return true;
    });
    landed.forEach(explode);
  }

  function stepBlasts(dt) {
    blasts = blasts.filter((b) => {
      b.age += dt;
      const t = b.age / 0.5;
      if (t >= 1) return false;
      const r = Math.round(b.size * Math.sin(Math.PI * Math.sqrt(t)));
      const color = t < 0.25 ? '#ffffff' : b.ramp[t < 0.7 ? 0 : 1];
      for (let dy = -r; dy <= r; dy++) {
        const half = Math.min(r, Math.floor(r * 1.4) - Math.abs(dy)); // octagon
        dot(b.x - half, b.y + dy, color, half * 2 + 1);
      }
      return true;
    });
  }

  function stepSparks(dt) {
    const slow = Math.exp(-DRAG * dt);
    sparks = sparks.filter((s) => {
      s.age += dt;
      if (s.age >= s.life) return false;
      s.vx *= slow;
      s.vy = s.vy * slow + 18 * dt;
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      dot(s.x, s.y, shade(s.ramp, (s.age / s.life) * 1.5 - 0.5), s.size, s.size);
      return true;
    });
  }

  const isSolid = (x, y) => x >= 0 && x < width && y >= 0 && y < height && solid[y * width + x] === 1;

  function stepConfetti(dt) {
    const slow = Math.exp(-DRAG * dt);
    confetti = confetti.filter((c) => {
      if (c.rest !== null) {
        c.rest -= dt;
        dot(c.x, c.y, shade(c.ramp, 1 - c.rest));
        return c.rest > 0;
      }
      c.vx *= slow;
      c.vy = c.vy * slow + c.gravity * dt;
      c.tumble += c.spin * dt;
      c.x += (c.vx + Math.sin(c.tumble * 0.5) * 5) * dt;
      const before = Math.floor(c.y);
      c.y += c.vy * dt;
      const column = Math.floor(c.x);
      for (let row = before + 1; row <= Math.floor(c.y); row++) {
        if (isSolid(column, row) && !isSolid(column, row - 1)) {
          c.x = column;
          c.y = row - 1;
          c.vx = c.vy = 0;
          c.rest = rand(4, 10);
          break;
        }
      }
      const face = Math.floor(c.tumble) % 4; // flat, edge-on, upright, edge-on
      dot(c.x, c.y, c.ramp[face % 2], face === 0 ? 2 : 1, face === 2 ? 2 : 1);
      return c.y < height;
    });
  }

  // ---- Sequence and loop ----

  let burstDone = false;
  let nextRocket = 3.5;
  let nextFlake = 3.5;

  function runSequence() {
    if (!burstDone && time >= 2.5) {
      burstDone = true;
      sideBurst();
    }
    if (time >= nextRocket) {
      launch(width * rand(0.1, 0.9), height * rand(0.08, 0.5), false);
      nextRocket = time + rand(1, 2);
    }
    if (time >= nextFlake) {
      addConfetti(rand(0, width), -2, 0, 20, rand(40, 65));
      nextFlake = time + rand(0.12, 0.3);
    }
  }

  function draw(dt) {
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, width, height);
    drawStars();
    drawCity();
    stepMissiles(dt);
    stepBlasts(dt);
    stepSparks(dt);
    stepConfetti(dt);
    drawGreeting(); // text last, so the effects always pass behind it
    drawYear();
    drawNames();
    drawHint();
  }

  root.classList.add('arcade');
  layout();
  draw(0);
  window.addEventListener('resize', () => {
    layout();
    draw(0);
  });

  // A changed motion setting means a different page; start over with it.
  matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change', () => location.reload());

  if (!motion) return;

  let frameId = 0;
  let last = 0;

  function frame(now) {
    const dt = last ? Math.min((now - last) / 1000, 0.05) : 0;
    last = now;
    time += dt;
    runSequence();
    draw(dt);
    frameId = requestAnimationFrame(frame);
  }

  function syncVisibility() {
    cancelAnimationFrame(frameId);
    if (document.hidden) return;
    last = 0;
    frameId = requestAnimationFrame(frame);
  }

  document.addEventListener('visibilitychange', syncVisibility);
  syncVisibility();

  window.addEventListener('pointerdown', (event) => {
    if (event.button !== 0) return;
    launch((event.clientX * dpr) / scale, (event.clientY * dpr) / scale, true);
    if (tappedAt === null) tappedAt = time;
  });
})();
