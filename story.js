/* =============================================
   SCROLL STORY BACKGROUND
   As you scroll through the content, the background tells one story:
     1. Three fields light up: quantum, wireless, embedded.
     2. Each one is attacked, then secured on its own.
     3. Each one depends on the others: they link up.
     4. Security needs all three: the links meet in a lock.
   Two stacked canvases: a low-resolution one for the soft light (cheap to
   fill, blurry by design) and a sharp one for the line work.
   ============================================= */

const Story = (() => {
  const COL = {
    q: [250, 115, 218],   // quantum   (pink)
    r: [45, 172, 249],    // wireless  (blue)
    e: [124, 233, 90],    // embedded  (green)
    s: [255, 75, 62],     // security  (coral)
  };
  const rgba = (c, a) => `rgba(${c[0]},${c[1]},${c[2]},${Math.max(0, Math.min(1, a))})`;
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const seg = (p, a, b) => clamp((p - a) / (b - a));
  const ease = t => t * t * (3 - 2 * t);
  const lerp = (a, b, t) => a + (b - a) * t;
  const TAU = Math.PI * 2;

  const STAGES = [
    { at: 0.00, n: '01', text: 'Three fields: quantum · wireless · embedded' },
    { at: 0.22, n: '02', text: 'Each one has to be secured on its own' },
    { at: 0.48, n: '03', text: 'Each one depends on the others' },
    { at: 0.74, n: '04', text: 'Security needs all three' },
  ];

  // Stage weights for a scroll progress p in [0, 1]
  function phases(p) {
    return {
      appear: [ease(seg(p, 0.00, 0.08)), ease(seg(p, 0.04, 0.12)), ease(seg(p, 0.08, 0.16))],
      threat: ease(seg(p, 0.20, 0.30)) * (1 - ease(seg(p, 0.36, 0.44))),
      shield: ease(seg(p, 0.30, 0.42)),
      link:   ease(seg(p, 0.48, 0.64)),
      core:   ease(seg(p, 0.74, 0.90)),
    };
  }

  // Positions of the three fields and the security core, in CSS pixels
  function layout(w, h, ph) {
    const narrow = w < 760;
    const pull = 0.16 * ph.core; // the fields draw in toward the core at the end
    const core = { x: w * 0.5, y: h * (narrow ? 0.48 : 0.5) };
    const base = narrow
      ? { q: [0.2, 0.24], r: [0.8, 0.24], e: [0.5, 0.8] }
      : { q: [0.17, 0.28], r: [0.83, 0.28], e: [0.5, 0.84] };
    const pos = {};
    for (const k in base) {
      const x = base[k][0] * w, y = base[k][1] * h;
      pos[k] = { x: lerp(x, core.x, pull), y: lerp(y, core.y, pull) };
    }
    const R = clamp(Math.min(w, h) * 0.09, 34, 78);
    return { ...pos, core, R };
  }

  /* ---------- Soft light (low-res canvas, additive) ---------- */
  function drawLight(ctx, w, h, ph, L, t, focus) {
    ctx.globalCompositeOperation = 'source-over';
    ctx.clearRect(0, 0, w, h);
    ctx.globalCompositeOperation = 'lighter';

    const glow = (x, y, r, c, a) => {
      const g = ctx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, rgba(c, a));
      g.addColorStop(0.45, rgba(c, a * 0.35));
      g.addColorStop(1, rgba(c, 0));
      ctx.fillStyle = g;
      ctx.fillRect(x - r, y - r, r * 2, r * 2);
    };

    // A faint shaft of light from above, like stage lighting
    const sway = Math.sin(t * 0.00015) * w * 0.04;
    const shaft = ctx.createLinearGradient(0, 0, 0, h);
    shaft.addColorStop(0, 'rgba(70,120,170,0.10)');
    shaft.addColorStop(1, 'rgba(70,120,170,0)');
    ctx.fillStyle = shaft;
    ctx.beginPath();
    ctx.moveTo(w * 0.42 + sway, 0); ctx.lineTo(w * 0.58 + sway, 0);
    ctx.lineTo(w * 0.78 + sway, h); ctx.lineTo(w * 0.22 + sway, h);
    ctx.fill();

    const big = Math.max(w, h);
    const breathe = k => 1 + 0.06 * Math.sin(t * 0.0006 + k);
    [['q', 0], ['r', 1], ['e', 2]].forEach(([k, i]) => {
      const f = focus && focus !== k ? 0.45 : 1;
      glow(L[k].x, L[k].y, big * 0.42 * breathe(i), COL[k], 0.20 * ph.appear[i] * f);
      // red flare while under attack
      glow(L[k].x, L[k].y, big * 0.18, COL.s, 0.10 * ph.threat);
    });
    glow(L.core.x, L.core.y, big * 0.5 * breathe(3), COL.s, 0.20 * ph.core);
  }

  /* ---------- Line work (sharp canvas) ---------- */
  function quantum(ctx, x, y, R, a, threat, t) {
    ctx.lineWidth = 1;
    for (let i = 0; i < 3; i++) {
      const rot = i * Math.PI / 3 + t * 0.00008;
      ctx.save();
      ctx.translate(x, y); ctx.rotate(rot);
      ctx.strokeStyle = rgba(COL.q, 0.35 * a);
      ctx.beginPath(); ctx.ellipse(0, 0, R, R * 0.36, 0, 0, TAU); ctx.stroke();
      for (let j = 0; j < 4; j++) {
        const th = t * 0.0012 * (1 + i * 0.3) + j * TAU / 4;
        const jitter = threat * 6;
        const px = Math.cos(th) * R + (Math.random() - 0.5) * jitter;
        const py = Math.sin(th) * R * 0.36 + (Math.random() - 0.5) * jitter;
        ctx.fillStyle = rgba(j % 2 && threat > 0.3 ? COL.s : COL.q, 0.9 * a);
        ctx.beginPath(); ctx.arc(px, py, 2.2, 0, TAU); ctx.fill();
      }
      ctx.restore();
    }
    ctx.fillStyle = rgba(COL.q, a);
    ctx.beginPath(); ctx.arc(x, y, 3.5, 0, TAU); ctx.fill();
  }

  function wireless(ctx, x, y, R, a, threat, shield, t) {
    const reach = lerp(R * 2.4, R * 1.15, shield); // a shield keeps the signal close
    for (let k = 0; k < 4; k++) {
      const r = ((t * 0.035 + k * reach / 4) % reach);
      ctx.strokeStyle = rgba(COL.r, 0.55 * a * (1 - r / reach));
      ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.stroke();
    }
    // antenna
    ctx.strokeStyle = rgba(COL.r, a);
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(x, y); ctx.lineTo(x, y + 16); ctx.moveTo(x - 6, y + 16); ctx.lineTo(x + 6, y + 16);
    ctx.moveTo(x - 5, y + 10); ctx.lineTo(x, y); ctx.lineTo(x + 5, y + 10);
    ctx.stroke();
    // eavesdropper listening in from outside
    if (threat > 0.01) {
      const ex = x + R * 1.7, ey = y + R * 1.2;
      ctx.setLineDash([4, 5]);
      ctx.strokeStyle = rgba(COL.s, 0.7 * threat);
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(ex, ey); ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = rgba(COL.s, threat);
      ctx.beginPath(); ctx.arc(ex, ey, 4.5, 0, TAU); ctx.fill();
      ctx.strokeStyle = rgba(COL.s, 0.5 * threat);
      ctx.beginPath(); ctx.arc(ex, ey, 9 + 3 * Math.sin(t * 0.008), 0, TAU); ctx.stroke();
    }
  }

  function embedded(ctx, x, y, R, a, threat, t) {
    const s = 11;
    ctx.lineWidth = 1.2;
    ctx.strokeStyle = rgba(COL.e, 0.45 * a);
    // circuit traces with pulses running out to the pins
    const traces = [[-1, -1, 1], [1, -1, 1], [-1, 1, -1], [1, 1, -1], [0, -1, 0], [0, 1, 0]];
    traces.forEach(([dx, dy, turn], i) => {
      const x0 = x + dx * s, y0 = y + dy * s;
      const x1 = x0 + dx * R * 0.35, y1 = y0 + dy * R * 0.5;
      const x2 = x1 + (dx || turn || 1) * R * 0.5, y2 = y1;
      ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
      const f = ((t * 0.0006 + i / traces.length) % 1);
      const half = 0.5;
      const px = f < half ? lerp(x0, x1, f / half) : lerp(x1, x2, (f - half) / half);
      const py = f < half ? lerp(y0, y1, f / half) : y1;
      ctx.fillStyle = rgba(COL.e, 0.9 * a);
      ctx.beginPath(); ctx.arc(px, py, 1.8, 0, TAU); ctx.fill();
    });
    ctx.strokeStyle = rgba(COL.e, a);
    ctx.lineWidth = 1.6;
    ctx.strokeRect(x - s, y - s, s * 2, s * 2);
    ctx.fillStyle = rgba(COL.e, 0.8 * a);
    ctx.fillRect(x - 4, y - 4, 8, 8);
    // side-channel probe: a jagged leak from the chip
    if (threat > 0.01) {
      const px = x - R * 1.6, py = y + R * 0.4;
      ctx.strokeStyle = rgba(COL.s, 0.8 * threat);
      ctx.lineWidth = 1.3;
      ctx.beginPath(); ctx.moveTo(x - s, y);
      const n = 10;
      for (let i = 1; i <= n; i++) {
        const fx = lerp(x - s, px, i / n), fy = lerp(y, py, i / n);
        ctx.lineTo(fx, fy + (i % 2 ? -1 : 1) * 5 * Math.sin(t * 0.01 + i));
      }
      ctx.stroke();
      ctx.fillStyle = rgba(COL.s, threat);
      ctx.beginPath(); ctx.arc(px, py, 4.5, 0, TAU); ctx.fill();
    }
  }

  // A hexagonal shield that draws itself closed around a field
  function shield(ctx, x, y, R, c, s, t) {
    if (s <= 0.01) return;
    const r = R * 1.22;
    const pts = Array.from({ length: 7 }, (_, i) => {
      const th = -Math.PI / 2 + i * TAU / 6;
      return [x + Math.cos(th) * r, y + Math.sin(th) * r];
    });
    const total = 6 * s;
    ctx.strokeStyle = rgba(c, 0.75);
    ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i <= Math.ceil(total); i++) {
      const f = Math.min(1, total - (i - 1));
      ctx.lineTo(lerp(pts[i - 1][0], pts[i][0], f), lerp(pts[i - 1][1], pts[i][1], f));
    }
    ctx.stroke();
    // a slow glint running around the finished shield
    if (s > 0.99) {
      const g = (t * 0.00025) % 1 * 6, i = Math.floor(g), f = g - i;
      ctx.fillStyle = rgba([255, 255, 255], 0.8);
      ctx.beginPath();
      ctx.arc(lerp(pts[i][0], pts[i + 1][0], f), lerp(pts[i][1], pts[i + 1][1], f), 1.8, 0, TAU);
      ctx.fill();
    }
  }

  // A beam between two points with particles flowing along it
  function beam(ctx, A, B, ca, cb, amt, t, label, offset = 0) {
    if (amt <= 0.01) return;
    const mx = lerp(A.x, B.x, 0.5), my = lerp(A.y, B.y, 0.5);
    // grow from both ends toward the middle
    const ax = lerp(A.x, mx, amt), ay = lerp(A.y, my, amt);
    const bx = lerp(B.x, mx, amt), by = lerp(B.y, my, amt);
    const g = ctx.createLinearGradient(A.x, A.y, B.x, B.y);
    g.addColorStop(0, rgba(ca, 0.6)); g.addColorStop(1, rgba(cb, 0.6));
    ctx.strokeStyle = g;
    ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(A.x, A.y); ctx.lineTo(ax, ay); ctx.moveTo(B.x, B.y); ctx.lineTo(bx, by); ctx.stroke();
    if (amt > 0.98) {
      for (let i = 0; i < 4; i++) {
        const f = (t * 0.00018 + i / 4 + offset) % 1;
        const c = f < 0.5 ? ca : cb;
        ctx.fillStyle = rgba(c, 0.9);
        ctx.beginPath(); ctx.arc(lerp(A.x, B.x, f), lerp(A.y, B.y, f), 2, 0, TAU); ctx.fill();
        const f2 = 1 - f; // and back the other way
        ctx.fillStyle = rgba(f2 < 0.5 ? ca : cb, 0.6);
        ctx.beginPath(); ctx.arc(lerp(A.x, B.x, f2), lerp(A.y, B.y, f2), 1.5, 0, TAU); ctx.fill();
      }
      if (label) {
        ctx.font = '500 11px "JetBrains Mono", ui-monospace, monospace';
        ctx.textAlign = 'center';
        ctx.fillStyle = 'rgba(236,238,240,0.55)';
        const nx = -(B.y - A.y), ny = B.x - A.x, nl = Math.hypot(nx, ny) || 1;
        ctx.fillText(label.toUpperCase(), mx + nx / nl * 16, my + ny / nl * 16);
      }
    }
  }

  function lock(ctx, x, y, a, t) {
    if (a <= 0.01) return;
    const s = 1 + 0.04 * Math.sin(t * 0.002);
    ctx.save();
    ctx.translate(x, y); ctx.scale(s, s);
    // rotating dashed ring
    ctx.rotate(t * 0.0002);
    ctx.setLineDash([3, 7]);
    ctx.strokeStyle = rgba(COL.s, 0.7 * a);
    ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.arc(0, 0, 44, 0, TAU); ctx.stroke();
    ctx.setLineDash([]);
    ctx.rotate(-t * 0.0002);
    ctx.strokeStyle = rgba(COL.s, a);
    ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.arc(0, -6, 10, Math.PI, 0); ctx.lineTo(10, 2); ctx.moveTo(-10, 2); ctx.lineTo(-10, -6); ctx.stroke();
    ctx.fillStyle = rgba(COL.s, 0.25 * a);
    ctx.beginPath(); ctx.roundRect(-15, 2, 30, 22, 4); ctx.fill(); ctx.stroke();
    ctx.fillStyle = rgba(COL.s, a);
    ctx.beginPath(); ctx.arc(0, 11, 3, 0, TAU); ctx.fill();
    ctx.fillRect(-1.2, 12, 2.4, 6);
    ctx.restore();
  }

  function drawLines(ctx, w, h, ph, L, t, focus, clear) {
    ctx.globalCompositeOperation = 'source-over';
    ctx.clearRect(0, 0, w, h);
    const dim = k => (focus && focus !== k ? 0.45 : 1);

    // 3: links between the fields
    beam(ctx, L.q, L.r, COL.q, COL.r, ph.link, t, 'quantum-safe links', 0);
    beam(ctx, L.r, L.e, COL.r, COL.e, ph.link, t, 'secure radios', 0.33);
    beam(ctx, L.e, L.q, COL.e, COL.q, ph.link, t, 'trusted control hardware', 0.66);

    // 4: everything flows into the security core
    beam(ctx, L.q, L.core, COL.q, COL.s, ph.core, t, null, 0.1);
    beam(ctx, L.r, L.core, COL.r, COL.s, ph.core, t, null, 0.4);
    beam(ctx, L.e, L.core, COL.e, COL.s, ph.core, t, null, 0.7);
    lock(ctx, L.core.x, L.core.y, ph.core, t);

    // 1 + 2: the fields, their attackers, and their shields
    quantum(ctx, L.q.x, L.q.y, L.R, ph.appear[0] * dim('q'), ph.threat, t);
    wireless(ctx, L.r.x, L.r.y, L.R, ph.appear[1] * dim('r'), ph.threat, ph.shield, t);
    embedded(ctx, L.e.x, L.e.y, L.R, ph.appear[2] * dim('e'), ph.threat, t);
    shield(ctx, L.q.x, L.q.y, L.R, COL.q, ph.shield, t);
    shield(ctx, L.r.x, L.r.y, L.R, COL.r, ph.shield, t);
    shield(ctx, L.e.x, L.e.y, L.R, COL.e, ph.shield, t);

    // Keep the reading column calm: fade the line work behind the text,
    // except during a pause, when there is no text and the drawing shows in full
    const fade = 0.5 * (1 - clear);
    if (fade <= 0.01) return;
    const col = Math.min(w, 1000);
    const g = ctx.createLinearGradient((w - col) / 2, 0, (w + col) / 2, 0);
    g.addColorStop(0, 'rgba(0,0,0,0)');
    g.addColorStop(0.2, `rgba(0,0,0,${fade})`);
    g.addColorStop(0.8, `rgba(0,0,0,${fade})`);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.globalCompositeOperation = 'destination-out';
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    ctx.globalCompositeOperation = 'source-over';
  }

  function stageFor(p) {
    let s = STAGES[0];
    for (const st of STAGES) if (p >= st.at) s = st;
    return s;
  }

  // Draw one frame: light canvas, line canvas, progress p, time t (ms),
  // clear = 0..1, how far a pause (no text on screen) is in view
  function render(light, lines, w, h, p, t, focus, clear = 0) {
    const ph = phases(p);
    const L = layout(w, h, ph);
    drawLight(light.ctx, w, h, ph, L, t, focus);
    drawLines(lines.ctx, w, h, ph, L, t, focus, clear);
  }

  // Progress at which each stage is fully drawn: a pause scrolled to the
  // middle of the screen shows its stage complete
  const STAGE_DONE = [0.16, 0.42, 0.66, 0.92];

  return { render, stageFor, STAGES, STAGE_DONE };
})();

/* ---------- Wire it to the page ---------- */
(function storyBackground() {
  const host = document.getElementById('story-bg');
  if (!host) return;
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const content = document.getElementById('content');
  const caption = document.getElementById('story-caption');
  const LIGHT_SCALE = 0.35; // the light is blurry anyway: render it small and let CSS scale it up

  const make = cls => {
    const c = document.createElement('canvas');
    c.className = cls;
    host.appendChild(c);
    return { el: c, ctx: c.getContext('2d') };
  };
  const light = make('story-light');
  const lines = make('story-lines');

  let w = 0, h = 0;
  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    w = host.clientWidth; h = host.clientHeight;
    light.el.width = Math.max(1, Math.round(w * LIGHT_SCALE));
    light.el.height = Math.max(1, Math.round(h * LIGHT_SCALE));
    light.ctx.setTransform(LIGHT_SCALE, 0, 0, LIGHT_SCALE, 0, 0);
    lines.el.width = Math.round(w * dpr);
    lines.el.height = Math.round(h * dpr);
    lines.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  /* Pauses: near-empty stretches between sections where the story shows.
     One before the first section, two through the middle, one at the end.
     Sections are reordered when a path is chosen, so they are re-placed then. */
  const main = document.getElementById('main');
  const pauses = Story.STAGES.map(st => {
    const el = document.createElement('div');
    el.className = 'story-pause';
    el.setAttribute('aria-hidden', 'true');
    el.innerHTML = `<p><span>${st.n} / 0${Story.STAGES.length}</span>${st.text}</p>`;
    return el;
  });

  function placePauses() {
    const secs = [...main.querySelectorAll(':scope > section:not(.track-hidden)')];
    const n = secs.length;
    if (!n) return;
    main.insertBefore(pauses[0], secs[0]);
    secs[Math.max(0, Math.round(n / 3) - 1)].after(pauses[1]);
    secs[Math.max(0, Math.round((2 * n) / 3) - 1)].after(pauses[2]);
    secs[n - 1].after(pauses[3]);
  }

  // Scroll position at which an element's middle sits in the middle of the screen
  const centerAt = el => {
    const r = el.getBoundingClientRect();
    return r.top + scrollY + r.height / 2 - innerHeight / 2;
  };

  // Piecewise progress: start of content -> each pause -> end of content
  function progress() {
    const r = content.getBoundingClientRect();
    const start = r.top + scrollY;
    const end = start + r.height - innerHeight;
    const keys = [[start, 0]];
    pauses.forEach((el, i) => {
      if (el.isConnected) keys.push([Math.max(centerAt(el), keys[keys.length - 1][0] + 1), Story.STAGE_DONE[i]]);
    });
    keys.push([Math.max(end, keys[keys.length - 1][0] + innerHeight * 0.3), 1]);
    const y = scrollY;
    if (y <= keys[0][0]) return 0;
    for (let i = 1; i < keys.length; i++) {
      const [y1, p1] = keys[i], [y0, p0] = keys[i - 1];
      if (y <= y1) return p0 + (p1 - p0) * ((y - y0) / (y1 - y0));
    }
    return 1;
  }

  // 1 while a pause fills the middle of the screen, fading to 0 as it leaves
  function clearness() {
    let c = 0;
    pauses.forEach(el => {
      if (!el.isConnected) return;
      const d = Math.abs(centerAt(el) - scrollY) / (innerHeight * 0.45);
      c = Math.max(c, 1 - d);
    });
    return Math.min(1, Math.max(0, c));
  }

  let lastStage = null;
  function frame(t) {
    const p = progress();
    const clear = clearness();
    Story.render(light, lines, w, h, p, reduce ? 0 : t, document.documentElement.dataset.track || null, clear);
    const st = Story.stageFor(p);
    if (caption) {
      if (st !== lastStage) {
        lastStage = st;
        caption.innerHTML = `<span>${st.n}</span>${st.text}`;
      }
      caption.classList.toggle('dim', clear > 0.35); // the pause shows its own label
    }
  }

  placePauses();
  document.addEventListener('trackchange', () => { placePauses(); frame(performance.now()); });

  let visible = false, running = false;
  function loop(t) {
    if (!running) return;
    frame(t);
    requestAnimationFrame(loop);
  }
  function update() {
    const run = visible && !document.hidden && !reduce;
    if (run && !running) { running = true; requestAnimationFrame(loop); }
    if (!run) running = false;
  }

  resize();
  frame(0);
  window.addEventListener('resize', () => { resize(); frame(performance.now()); });
  if (reduce) window.addEventListener('scroll', () => requestAnimationFrame(frame), { passive: true });
  document.addEventListener('visibilitychange', update);
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; update(); }).observe(content);
})();
