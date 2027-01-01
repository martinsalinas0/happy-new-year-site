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
  const HINT = ['#ffe03a', '#b39a50', '#5c5480'];

  const shade = (ramp, t) => ramp[Math.min(Math.floor(clamp01(t) * 3), 2)];

  // ---- Font: capitals are 7 rows tall, descenders hang 2 rows below ----

  const LOW = ['', ''];
  const FONT = {
    H: ['##...##', '##...##', '##...##', '#######', '##...##', '##...##', '##...##'],
    N: ['##...##', '###..##', '####.##', '#######', '##.####', '##..###', '##...##'],
    Y: ['##..##', '##..##', '##..##', '.####.', '..##..', '..##..', '..##..'],
    M: ['##...##', '###.###', '#######', '#######', '##.#.##', '##...##', '##...##'],
    S: ['.#####.', '##...##', '##.....', '.#####.', '.....##', '##...##', '.#####.'],
    '!': ['##', '##', '##', '##', '##', '..', '##'],
    a: [...LOW, '.####.', '....##', '.#####', '##..##', '.#####'],
    c: [...LOW, '.####.', '##..##', '##....', '##..##', '.####.'],
    d: ['....##', '....##', '.#####', '##..##', '##..##', '##..##', '.#####'],
    e: [...LOW, '.####.', '##..##', '######', '##....', '.####.'],
    f: ['..###', '.##..', '#####', '.##..', '.##..', '.##..', '.##..'],
    h: ['##....', '##....', '#####.', '##..##', '##..##', '##..##', '##..##'],
    i: ['##', '..', '##', '##', '##', '##', '##'],
    m: [...LOW, '######.', '##.#.##', '##.#.##', '##.#.##', '##.#.##'],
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

  // ---- Scout, sitting: 20 x 23, drawn from her photo ----

  const SCOUT = [
    '......OOOOOOOO......',
    '....OOBBBBBBBBOO....',
    'OOOOBBBBBBBBBBBBOOOO',
    'OBBBBBTTBBBBTTBBBBBO',
    'OTBBBBTTBBBBTTBBBBTO',
    '.OTOBBWKBBBBWKBBOTO.',
    '..OOBBWKBBBBWKBBOO..',
    '...OBTBMMMMMMBTBO...',
    '...OTTBMKKKKMBTTO...',
    '...OTTBMMKKMMBTTO...',
    '....OTBGGMMGGBTO....',
    '.....OBGGGGGGBO.....',
    '.....OBBBBBBBBO.....',
    '....OBBBBBBBBBBO....',
    '....OBTTBBBBTTBO....',
    '...OBBTTTBBTTTBBO...',
    '...OBBBTTBBTTBBBO...',
    '..OBBBBBBBBBBBBBBO..',
    '..OTTBBTTBBTTBBTTO..',
    '..OTTTBTTBBTTBTTTO..',
    '..TTTTBTTBBTTBTTTT..',
    '.TTTT.TTT..TTT.TTTT.',
    '.TDTD.TDT..TDT.DTDT.',
  ];
  const SCOUT_COLORS = {
    O: '#7d78a0', // outline, so black fur shows against a black sky
    B: '#2f2b3d',
    M: '#5d5870',
    G: '#bdb8c4',
    T: '#e8a850',
    D: '#9a5f24',
    W: '#ffffff',
    K: '#000000',
  };
  const TAIL = [[[18, 19], [19, 18], [20, 17], [20, 16]], [[18, 19], [19, 19], [20, 18], [21, 18]]];

  // ---- Martin, standing: 22 x 29, drawn from his photo ----

  const MARTIN = [
    '......CCCCCCCCCC......',
    '.....CCCCCCCCCCCC.....',
    '....cCCCCCPPCCCCCm....',
    '....cCCCCPPPPCCCCm....',
    '....cCCCPPPPPPCCCm....',
    '....cCCCCCCCCCCCCm....',
    '...bbbbbbbbbbbbbbbb...',
    '...bBBBBBBBBBBBBBBb...',
    '....HSSSSSSSSSSSSH....',
    '...SSSSWKSSSSWKSSSS...',
    '...SsSSKKSssSKKSSsS...',
    '...SSSSSSSssSSSSSSS...',
    '....HSsSSSSSSSSsSH....',
    '....HSSrWWWWWWrSSH....',
    '...hHHSSrWWWWrSSHHh...',
    '...HhHSSSSrrSSSSHhH...',
    '...hH..SSSSSSSS..Hh...',
    '....h...sSSSSs...h....',
    '......GTTSSSSTTG......',
    '....GGGTxSSSSxTGGG....',
    '...GGGGGExSSxEGGGGG...',
    '...GGgGGGEEEEGGGgGG...',
    '...GGgGGGGEEGGGGgGG...',
    '...GGgGGGGoGGgggGgG...',
    '...GGgGGGGoGGGGGgGG...',
    '...SSgGGGGGGGGGGgSS...',
    '...SS.jjjjjjjjjj.SS...',
    '......jjjj..jjjj......',
    '.....uuuuu..uuuuu.....',
  ];
  const MARTIN_COLORS = {
    C: '#3b3b47', // cap
    c: '#70707f',
    P: '#f0f0f0', // cap badge
    m: '#585866',
    b: '#5a5a69',
    B: '#24242c',
    H: '#3a2e36',
    S: '#dfa06c',
    W: '#ffffff',
    K: '#1a0f0c',
    s: '#bd7c4e',
    r: '#a04a40',
    h: '#86707f', // lighter curls, for the same reason as Scout's outline
    G: '#5f6b42', // flannel
    T: '#b9814c', // collar lining
    x: '#e4e8f0', // chain
    E: '#747b8c', // t-shirt
    g: '#434c2f',
    o: '#d6d0b0',
    j: '#7ea2d0',
    u: '#8a5630',
  };

  const PARTY_WAIT = 3; // seconds from the first tap to the music and Martin and Scout's entrance

  const glyphWidth = (letter) => (letter === ' ' ? 4 : Math.max(...FONT[letter].map((line) => line.length)) + 1);
  const textWidth = (text) => [...text].reduce((sum, letter) => sum + glyphWidth(letter), -1);

  // Text as a list of lit pixels, centered on the screen.
  function setText(text, top) {
    const pixels = [];
    let x = 0;
    [...text].forEach((letter, index) => {
      (FONT[letter] || []).forEach((line, row) => {
        [...line].forEach((dot, col) => {
          if (dot === '#') pixels.push({ x: x + col, y: top + row, index });
        });
      });
      x += glyphWidth(letter);
    });
    const left = Math.round((width - textWidth(text)) / 2);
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
  let greeting, names, hint, year, scout, martin, lift, silos, buildings, stars, solid;
  let tappedAt = null; // time of the first tap
  let musicStart = null; // on the audio clock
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
    // On narrow screens the first word of the sign-off gets its own line.
    const lineHeight = 11;
    const space = TEXT.names.indexOf(' ');
    const signOff = textWidth(TEXT.names) <= width - 8
      ? [TEXT.names]
      : [TEXT.names.slice(0, space), TEXT.names.slice(space + 1)];
    const signOffHeight = 7 + (signOff.length - 1) * lineHeight;
    const total = 9 + gap + blockH * 8 + gap + signOffHeight;
    const top = Math.round((groundY - 14 - total) / 2);
    year = {
      blockW,
      blockH,
      height: blockH * 8,
      left: Math.round((width - blockW * 27) / 2),
      top: top + 9 + gap,
    };
    greeting = setText(TEXT.greeting, top);
    names = signOff.flatMap((line, i) => setText(line, year.top + year.height + gap + i * lineHeight));
    hint = setText(TEXT.hint, groundY + 2);

    // Martin stands on the first 2 and Scout sits on the 7. If the greeting is
    // in their way it moves up.
    martin = { x: year.left + 3 * blockW - 11, y: year.top - MARTIN.length, width: 22 };
    scout = { x: year.left + 24 * blockW - 10, y: year.top - SCOUT.length, width: 22 };
    const columns = greeting.map((p) => p.x);
    const crowded = Math.min(...columns) <= martin.x + martin.width || Math.max(...columns) >= scout.x - 2;
    lift = crowded ? MARTIN.length + 3 - gap : 0;

    silos = [0.1, 0.5, 0.9].map((at) => Math.round(width * at));
    buildings = [];
    const tallest = Math.min(24, groundY - (year.top + year.height + gap + signOffHeight) - 6);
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

  // Seconds since Martin and Scout's entrance began; negative until then.
  const friendsAge = () => {
    if (!motion) return 60;
    return tappedAt === null ? -1 : time - tappedAt - PARTY_WAIT;
  };

  // Springs up from behind the digit, overshoots, and lands on top of it.
  function drawFriend(sprite, colors, spot, { eyeRows, eyelid, blinkEvery, extras = [] }) {
    const age = friendsAge();
    if (age < 0) return;
    const t = clamp01(age / 0.6);
    const tall = sprite.length;
    const drop = t < 0.6
      ? tall - (tall + 6) * Math.sin((t / 0.6) * (Math.PI / 2))
      : -6 * (1 - ((t - 0.6) / 0.4) ** 2);
    const top = spot.y + Math.round(drop) - danceStep();
    const put = (col, row, color) => {
      if (top + row < year.top) dot(spot.x + col, top + row, color);
    };
    for (const [col, row, color] of extras) put(col, row, color);
    const blinking = motion && age > 1 && age % blinkEvery < 0.14;
    sprite.forEach((line, row) => {
      [...line].forEach((key, col) => {
        if (key === '.') return;
        const eye = eyeRows.includes(row) && (key === 'W' || key === 'K');
        put(col, row, colors[blinking && eye ? eyelid : key]);
      });
    });
  }

  function drawFriends() {
    const age = friendsAge();
    const wagging = motion && (age % 5 < 2.5 || musicStart !== null);
    const tail = TAIL[wagging ? Math.floor(Math.max(age, 0) * 8) % 2 : 0];
    drawFriend(MARTIN, MARTIN_COLORS, martin, { eyeRows: [9, 10], eyelid: 's', blinkEvery: 4.1 });
    drawFriend(SCOUT, SCOUT_COLORS, scout, {
      eyeRows: [5, 6],
      eyelid: 'B',
      blinkEvery: 3.4,
      extras: tail.map(([col, row]) => [col, row, SCOUT_COLORS.O]),
    });
  }

  function drawGreeting() {
    const raised = Math.round(lift * clamp01((friendsAge() + 0.4) / 0.4));
    for (const p of greeting) {
      const t = (time - 0.5 - p.index * 0.045) / 0.35;
      if (t < 0) continue;
      const rise = Math.round((1 - clamp01(t)) ** 2 * 7);
      dot(p.x, p.y + rise - raised, shade(WHITE, 1 - t));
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
    const left = Math.min(...names.map((p) => p.x));
    for (const p of names) {
      const lit = Math.abs(p.x - left + (p.y - names[0].y) - glint) < 4;
      dot(p.x, p.y, lit ? '#ffffff' : shade(GOLD, 1 - t));
    }
  }

  function drawHint() {
    if (!motion || time < 3.5) return;
    const gone = tappedAt === null ? 0 : (time - Math.max(tappedAt, 3.5)) / 0.6;
    if (gone >= 1 || (tappedAt !== null && tappedAt < 3.5)) return;
    // Blinks once a second, like INSERT COIN, until the first tap.
    if (tappedAt === null && (time - 3.5) % 1 > 0.6) return;
    const color = shade(HINT, gone);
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
    boom(tap ? 0.6 : 0.45, tap ? 0.5 : 0.14);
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
    beep(tap ? 1400 : 300, tap ? 250 : 900, tap ? 0.16 : 0.7, tap ? 0.12 : 0.025);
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

  // ---- Sound: square waves and noise, made on the fly ----

  // Browsers keep audio off until the visitor taps or clicks, unless they
  // trust the site already. Until then every sound below is skipped.
  let audio = null;
  let speaker = null;
  let noiseBuffer = null;
  let fanfarePlayed = false;

  function setUpAudio() {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return;
    audio = new AudioContext();
    speaker = audio.createGain();
    speaker.gain.value = 0.5;
    const limiter = audio.createDynamicsCompressor();
    speaker.connect(limiter);
    limiter.connect(audio.destination);

    // Each random value is held for a few samples, which gives the crunchy
    // noise of an old sound chip.
    noiseBuffer = audio.createBuffer(1, audio.sampleRate, audio.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = i % 8 ? data[i - 1] : Math.random() * 2 - 1;
  }

  const audible = () => audio !== null && audio.state === 'running' && !document.hidden;

  function envelope(at, length, volume) {
    const gain = audio.createGain();
    gain.gain.setValueAtTime(volume, at);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + length);
    gain.connect(speaker);
    return gain;
  }

  function beep(from, to, length, volume, delay = 0) {
    if (!audible()) return;
    const at = audio.currentTime + delay;
    const wave = audio.createOscillator();
    wave.type = 'square';
    wave.frequency.setValueAtTime(from, at);
    wave.frequency.exponentialRampToValueAtTime(to, at + length);
    wave.connect(envelope(at, length, volume));
    wave.start(at);
    wave.stop(at + length);
  }

  function noise(length, volume, type, from, to, delay = 0) {
    if (!audible()) return;
    const at = audio.currentTime + delay;
    const source = audio.createBufferSource();
    source.buffer = noiseBuffer;
    source.loop = true;
    const filter = audio.createBiquadFilter();
    filter.type = type;
    filter.frequency.setValueAtTime(from, at);
    filter.frequency.exponentialRampToValueAtTime(to, at + length);
    source.connect(filter);
    filter.connect(envelope(at, length, volume));
    source.start(at, Math.random() * 0.5);
    source.stop(at + length);
  }

  const boom = (length, volume) => noise(length, volume, 'lowpass', 3200, 120);

  function fanfare() {
    if (!audible()) return;
    fanfarePlayed = true;
    // C E G C, G, then a held C major chord
    [[523, 0], [659, 0.1], [784, 0.2], [1047, 0.3], [784, 0.45]].forEach(([note, delay]) => {
      beep(note, note, 0.14, 0.16, delay);
    });
    for (const note of [523, 659, 784, 1047]) beep(note, note, 0.9, 0.08, 0.6);
  }

  function bark(delay) {
    beep(420, 760, 0.05, 0.2, delay);
    beep(760, 210, 0.11, 0.22, delay + 0.05);
  }

  // ---- Music: an original disco tune, 8 bars played four times ----

  const STEP = 60 / 118 / 4; // a sixteenth note at 118 beats per minute
  const BAR = STEP * 16;
  const SONG_BARS = 32;
  const pitchOf = (midi) => 440 * 2 ** ((midi - 69) / 12);

  // Notes are MIDI numbers; 0 is a rest.
  const SONG = [
    { bass: 41, chord: [65, 69, 72], tune: [69, 0, 72, 0, 0, 69, 0, 72, 74, 0, 72, 0, 69, 0, 0, 0] },
    { bass: 43, chord: [67, 71, 74], tune: [71, 0, 74, 0, 0, 71, 0, 74, 76, 0, 74, 0, 71, 0, 0, 0] },
    { bass: 40, chord: [64, 67, 71], tune: [67, 0, 71, 0, 74, 0, 71, 0, 67, 0, 0, 76, 0, 74, 0, 0] },
    { bass: 45, chord: [64, 69, 72], tune: [72, 0, 0, 71, 0, 0, 69, 0, 0, 0, 0, 0, 76, 0, 76, 0] },
    { bass: 41, chord: [65, 69, 72], tune: [77, 0, 76, 0, 72, 0, 0, 69, 0, 0, 72, 0, 74, 0, 0, 0] },
    { bass: 43, chord: [67, 71, 74], tune: [74, 0, 76, 0, 79, 0, 0, 76, 0, 0, 74, 0, 71, 0, 0, 0] },
    { bass: 36, chord: [64, 67, 72], tune: [72, 0, 76, 0, 79, 0, 76, 0, 72, 0, 0, 0, 79, 0, 0, 0] },
    { bass: 36, chord: [64, 67, 72], tune: [76, 0, 0, 72, 0, 0, 67, 0, 72, 0, 0, 0, 0, 0, 0, 0] },
  ];
  let barsQueued = 0;

  function queueBar(index, delay) {
    const { bass, chord, tune } = SONG[index % SONG.length];
    for (let step = 0; step < 16; step++) {
      const at = delay + step * STEP;
      if (step % 4 === 0) beep(150, 45, 0.12, 0.2, at); // kick
      if (step % 8 === 4) noise(0.12, 0.14, 'bandpass', 1800, 1200, at); // snare
      if (step % 4 === 2) noise(0.05, 0.07, 'highpass', 6000, 7000, at); // hi-hat
      if (step % 2 === 0) { // bass bouncing between octaves
        const note = pitchOf(step % 4 === 0 ? bass : bass + 12);
        beep(note, note, 0.14, 0.11, at);
      }
      if (step % 8 === 2 || step % 8 === 5) {
        for (const midi of chord) beep(pitchOf(midi), pitchOf(midi), 0.09, 0.025, at);
      }
      if (tune[step]) beep(pitchOf(tune[step]), pitchOf(tune[step]), 0.2, 0.075, at);
    }
  }

  // Queues each bar shortly before it is due, on the audio clock, so the beat
  // stays steady even if the picture stutters.
  function stepMusic() {
    if (tappedAt === null || time < tappedAt + PARTY_WAIT || !audible()) return;
    if (musicStart === null) musicStart = audio.currentTime + 0.1;
    if (barsQueued < SONG_BARS) {
      const due = musicStart + barsQueued * BAR - audio.currentTime;
      if (due < 0.3) queueBar(barsQueued++, Math.max(due, 0));
    }
  }

  // Martin and Scout bob on the beat while the music plays.
  function danceStep() {
    if (musicStart === null) return 0;
    const beats = (audio.currentTime - musicStart) / (STEP * 4);
    return beats >= 0 && beats < SONG_BARS * 4 && beats % 1 < 0.4 ? 1 : 0;
  }

  const cues = [
    ...[...TEXT.greeting].flatMap((letter, i) => (
      letter === ' ' ? [] : [[0.5 + i * 0.045, () => beep(330 + i * 40, 330 + i * 40, 0.05, 0.1)]]
    )),
    [1.5, () => { beep(988, 988, 0.08, 0.14); beep(1319, 1319, 0.3, 0.14, 0.08); }], // coin
    ...Array.from({ length: 8 }, (_, i) => [2 + i * 0.06, () => beep(180 + i * 30, 120, 0.04, 0.16)]),
    [2.5, () => { boom(0.9, 0.5); fanfare(); }],
  ];

  function wakeAudio() {
    if (!audio || audio.state === 'running') return;
    audio.resume().then(() => {
      // Sound was blocked during the intro, so the first tap gets the fanfare.
      if (time > 2.5 && !fanfarePlayed) fanfare();
    }).catch(() => {});
  }

  // ---- Sequence and loop ----

  let burstDone = false;
  let friendsArrived = false;
  let nextRocket = 3.5;
  let nextFlake = 3.5;

  function runSequence() {
    while (cues.length && time >= cues[0][0]) cues.shift()[1]();
    if (!burstDone && time >= 2.5) {
      burstDone = true;
      sideBurst();
    }
    if (!friendsArrived && friendsAge() >= 0) {
      friendsArrived = true;
      beep(200, 900, 0.3, 0.12); // boing
      bark(0.65);
      bark(0.95);
      for (const c of confetti) { // sweep the confetti off their spots
        const inTheWay = [martin, scout].some((spot) => c.x >= spot.x - 2 && c.x < spot.x + spot.width + 2);
        if (c.rest !== null && inTheWay && c.y < year.top) {
          c.rest = null;
          c.vx = rand(-60, 60);
          c.vy = -rand(50, 100);
        }
      }
    }
    stepMusic();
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
    drawFriends();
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
    if (document.hidden) {
      if (audio) audio.suspend();
      return;
    }
    wakeAudio();
    last = 0;
    frameId = requestAnimationFrame(frame);
  }

  setUpAudio();
  // On touch screens only the end of a tap counts as permission to play.
  for (const type of ['pointerdown', 'pointerup', 'click', 'keydown']) {
    window.addEventListener(type, wakeAudio);
  }

  document.addEventListener('visibilitychange', syncVisibility);
  syncVisibility();

  window.addEventListener('pointerdown', (event) => {
    if (event.button !== 0) return;
    launch((event.clientX * dpr) / scale, (event.clientY * dpr) / scale, true);
    if (tappedAt === null) tappedAt = time;
  });
})();
