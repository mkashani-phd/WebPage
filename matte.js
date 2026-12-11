/* =============================================
   MATTE BACKGROUND
   One grainy gradient behind the whole page. Large soft colour fields drift
   slowly, and their colours change as you scroll:
     top        deep teal into black
     the road   indigo and plum
     content    blue / teal / purple with a yellow-green corner
     the end    a dark sunset (rose, coral, amber)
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

  // Each scene: five colour fields {x, y (0..1 of viewport), r (of the larger side), c, a}.
  // Iridescent hues: purple, magenta, coral, amber, cyan, with dark pockets left for text.
  const P = {
    purple: [112, 48, 214], violet: [70, 40, 150], magenta: [214, 58, 200], coral: [240, 100, 74],
    amber: [242, 193, 78], cyan: [60, 199, 214], blue: [52, 110, 216], teal: [24, 140, 150],
  };
  const SCENES = {
    // dark behind the name (top-left); colour flows in from the bottom and the right
    hero: [
      { x: 0.30, y: 1.15, r: 0.60, c: P.purple, a: 0.70 },
      { x: 0.62, y: 0.95, r: 0.48, c: P.magenta, a: 0.55 },
      { x: 0.88, y: 0.70, r: 0.45, c: P.coral, a: 0.50 },
      { x: 1.05, y: 1.05, r: 0.40, c: P.amber, a: 0.50 },
      { x: 1.05, y: 0.05, r: 0.50, c: P.cyan, a: 0.45 },
    ],
    road: [
      { x: 0.10, y: 0.95, r: 0.60, c: P.cyan, a: 0.35 },
      { x: 0.50, y: 0.05, r: 0.70, c: P.purple, a: 0.55 },
      { x: 0.90, y: 0.20, r: 0.55, c: P.magenta, a: 0.38 },
      { x: 0.85, y: 1.00, r: 0.45, c: P.coral, a: 0.30 },
      { x: 0.05, y: 0.10, r: 0.45, c: P.violet, a: 0.45 },
    ],
    // the content column stays darker: colour lives at the edges
    content: [
      { x: -0.05, y: 0.15, r: 0.55, c: P.blue, a: 0.45 },
      { x: 1.05, y: 0.10, r: 0.55, c: P.purple, a: 0.50 },
      { x: 1.05, y: 0.85, r: 0.45, c: P.cyan, a: 0.38 },
      { x: -0.05, y: 1.05, r: 0.45, c: P.amber, a: 0.38 },
      { x: 0.50, y: 1.15, r: 0.45, c: P.magenta, a: 0.30 },
    ],
    // a dusky sunset to close
    end: [
      { x: 0.05, y: 0.10, r: 0.55, c: P.violet, a: 0.55 },
      { x: 0.40, y: 1.10, r: 0.55, c: P.magenta, a: 0.50 },
      { x: 0.75, y: 0.95, r: 0.50, c: P.coral, a: 0.50 },
      { x: 1.05, y: 0.55, r: 0.45, c: P.amber, a: 0.48 },
      { x: 1.05, y: 0.00, r: 0.40, c: P.cyan, a: 0.40 },
    ],
  };

  const lerp = (a, b, t) => a + (b - a) * t;
  const smooth = t => t * t * (3 - 2 * t);
  const mix = (A, B, t) => A.map((a, i) => {
    const b = B[i];
    return {
      x: lerp(a.x, b.x, t), y: lerp(a.y, b.y, t), r: lerp(a.r, b.r, t), a: lerp(a.a, b.a, t),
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
      const g = ctx.createRadialGradient(x, y, 0, x, y, r);
      const c = f.c.map(Math.round).join(',');
      g.addColorStop(0, `rgba(${c},${f.a})`);
      g.addColorStop(0.5, `rgba(${c},${f.a * 0.45})`);
      g.addColorStop(1, `rgba(${c},0)`);
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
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
