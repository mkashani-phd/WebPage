/* =============================================
   MATTE BACKGROUND
   One grainy gradient behind the whole page: graphite smoke. Soft gray and
   white light drifts over near-black, and where it sits changes as you scroll:
     top        light curling in from the right, dark behind the name
     the road   a soft glow on the horizon
     content    smoke at the edges, the reading column dark
     the end    brighter smoke behind the contact section
   Drawn on a tiny canvas (the fields are blurry anyway) and scaled up; a
   film-grain layer on top gives the matte finish.
   ============================================= */

(function matteBackground() {
  const canvas = document.getElementById('matte-bg');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const SCALE = 0.16;
  const BASE = [8, 8, 10];

  // Each scene: five light fields {x, y (0..1 of viewport), r (of the larger side),
  // c colour, a strength, sx stretch, rot tilt}. Graphite smoke: grays and soft white
  // on near-black; stretched, tilted fields read as drifting smoke.
  const P = { white: [236, 236, 240], silver: [190, 190, 198], gray: [130, 130, 138], ash: [90, 90, 96] };
  const SCENES = {
    // dark behind the name (top-left); light curls in from the right and below
    hero: [
      { x: 0.95, y: 0.30, r: 0.45, c: P.silver, a: 0.26, sx: 0.55, rot: -0.6 },
      { x: 0.72, y: 0.95, r: 0.50, c: P.gray, a: 0.30, sx: 1.9, rot: 0.35 },
      { x: 0.62, y: 1.08, r: 0.30, c: P.white, a: 0.30, sx: 2.6, rot: -0.25 },
      { x: 0.05, y: 1.05, r: 0.50, c: P.ash, a: 0.28, sx: 1.4, rot: 0.2 },
      { x: 1.05, y: -0.05, r: 0.40, c: P.gray, a: 0.20, sx: 1.2, rot: 0.8 },
    ],
    // a soft glow on the horizon above the road
    road: [
      { x: 0.50, y: 0.20, r: 0.55, c: P.silver, a: 0.18, sx: 2.2, rot: 0 },
      { x: 0.08, y: 0.90, r: 0.45, c: P.ash, a: 0.25, sx: 1.5, rot: -0.4 },
      { x: 0.92, y: 0.85, r: 0.45, c: P.ash, a: 0.25, sx: 1.5, rot: 0.4 },
      { x: 0.30, y: -0.05, r: 0.40, c: P.gray, a: 0.16, sx: 1.8, rot: 0.3 },
      { x: 0.75, y: -0.05, r: 0.40, c: P.gray, a: 0.16, sx: 1.8, rot: -0.3 },
    ],
    // the reading column stays dark: smoke lives at the edges
    content: [
      { x: -0.02, y: 0.25, r: 0.45, c: P.gray, a: 0.26, sx: 0.6, rot: 0.3 },
      { x: 1.02, y: 0.20, r: 0.45, c: P.silver, a: 0.20, sx: 0.6, rot: -0.4 },
      { x: 1.00, y: 0.90, r: 0.40, c: P.gray, a: 0.24, sx: 1.6, rot: 0.5 },
      { x: 0.00, y: 1.02, r: 0.40, c: P.ash, a: 0.28, sx: 1.6, rot: -0.4 },
      { x: 0.50, y: 1.12, r: 0.40, c: P.ash, a: 0.20, sx: 2.4, rot: 0 },
    ],
    // brighter smoke curling up behind the contact section
    end: [
      { x: 0.80, y: 0.15, r: 0.45, c: P.white, a: 0.24, sx: 0.6, rot: -0.7 },
      { x: 0.65, y: 0.85, r: 0.40, c: P.white, a: 0.30, sx: 2.4, rot: -0.35 },
      { x: 0.25, y: 1.05, r: 0.50, c: P.silver, a: 0.26, sx: 1.8, rot: 0.3 },
      { x: 0.02, y: 0.30, r: 0.40, c: P.gray, a: 0.22, sx: 0.7, rot: 0.4 },
      { x: 1.05, y: 0.60, r: 0.40, c: P.gray, a: 0.22, sx: 1.2, rot: 0.9 },
    ],
  };

  const lerp = (a, b, t) => a + (b - a) * t;
  const smooth = t => t * t * (3 - 2 * t);
  const mix = (A, B, t) => A.map((a, i) => {
    const b = B[i];
    return {
      x: lerp(a.x, b.x, t), y: lerp(a.y, b.y, t), r: lerp(a.r, b.r, t), a: lerp(a.a, b.a, t),
      sx: lerp(a.sx, b.sx, t), rot: lerp(a.rot, b.rot, t),
      c: a.c.map((v, k) => lerp(v, b.c[k], t)),
    };
  });

  // Scroll positions where each scene is fully showing
  const top = id => {
    const el = document.getElementById(id);
    return el ? el.getBoundingClientRect().top + scrollY : 0;
  };
  function keyframes() {
    const content = document.getElementById('content');
    const cTop = top('content');
    const cEnd = cTop + (content ? content.offsetHeight : 0);
    return [
      [0, SCENES.hero],
      [top('fork') + innerHeight * 0.5, SCENES.road],
      [cTop + innerHeight * 0.5, SCENES.content],
      [Math.max(cTop + innerHeight, cEnd - innerHeight * 0.5), SCENES.end],
    ];
  }

  // ?matte=hero|road|content|end pins one scene (for checking how each looks)
  const pinned = SCENES[new URLSearchParams(location.search).get('matte')];

  function sceneAt(y) {
    if (pinned) return pinned;
    const k = keyframes();
    if (y <= k[0][0]) return k[0][1];
    for (let i = 1; i < k.length; i++) {
      if (y <= k[i][0]) return mix(k[i - 1][1], k[i][1], smooth((y - k[i - 1][0]) / (k[i][0] - k[i - 1][0] || 1)));
    }
    return k[k.length - 1][1];
  }

  let w = 0, h = 0;
  function resize() {
    w = Math.max(1, Math.round(innerWidth * SCALE));
    h = Math.max(1, Math.round(innerHeight * SCALE));
    canvas.width = w;
    canvas.height = h;
  }

  function draw(t) {
    const fields = sceneAt(scrollY);
    const big = Math.max(w, h);
    ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = `rgb(${BASE})`;
    ctx.fillRect(0, 0, w, h);
    ctx.globalCompositeOperation = 'screen';
    fields.forEach((f, i) => {
      // slow drift, like smoke
      const dx = Math.sin(t * 0.00005 * (i + 1) + i * 1.7) * 0.07;
      const dy = Math.cos(t * 0.00004 * (i + 2) + i) * 0.06;
      const x = (f.x + dx) * w, y = (f.y + dy) * h;
      const r = f.r * big * (1 + 0.08 * Math.sin(t * 0.00006 + i));
      const c = f.c.map(Math.round).join(',');
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(f.rot + Math.sin(t * 0.00003 + i) * 0.15); // smoke slowly turns
      ctx.scale(f.sx, 1);
      const g = ctx.createRadialGradient(0, 0, 0, 0, 0, r);
      g.addColorStop(0, `rgba(${c},${f.a})`);
      g.addColorStop(0.5, `rgba(${c},${f.a * 0.4})`);
      g.addColorStop(1, `rgba(${c},0)`);
      ctx.fillStyle = g;
      ctx.fillRect(-r, -r, r * 2, r * 2);
      ctx.restore();
    });
  }

  // Film grain, generated once and tiled across the page
  (function grain() {
    const el = document.getElementById('matte-grain');
    if (!el) return;
    const g = document.createElement('canvas');
    g.width = g.height = 180;
    const gx = g.getContext('2d');
    const img = gx.createImageData(180, 180);
    for (let i = 0; i < img.data.length; i += 4) {
      const v = 128 + (Math.random() - 0.5) * 255;
      img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
      img.data[i + 3] = 255;
    }
    gx.putImageData(img, 0, 0);
    el.style.backgroundImage = `url(${g.toDataURL()})`;
  })();

  // ~24 fps is plenty for slow drift
  let running = false, last = 0;
  function loop(t) {
    if (!running) return;
    if (t - last > 40) { last = t; draw(t); }
    requestAnimationFrame(loop);
  }
  function update() {
    const run = !document.hidden && !reduce;
    if (run && !running) { running = true; requestAnimationFrame(loop); }
    if (!run) running = false;
  }

  resize();
  draw(0);
  window.addEventListener('resize', () => { resize(); draw(performance.now()); });
  if (reduce) window.addEventListener('scroll', () => requestAnimationFrame(() => draw(0)), { passive: true });
  document.addEventListener('visibilitychange', update);
  update();
})();
