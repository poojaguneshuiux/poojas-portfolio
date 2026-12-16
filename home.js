(() => {
  const root = document.documentElement;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const anim = !reduce;
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const smooth = (t) => t * t * (3 - 2 * t);
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];

  /* ---------- Small things ---------- */

  // Local time in Kerala
  const clock = $('[data-time]');
  if (clock) {
    const fmt = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Kolkata' });
    const tick = () => { clock.textContent = fmt.format(new Date()) + ' IST'; };
    tick(); setInterval(tick, 20000);
  }

  // Copy the email address
  const status = $('[data-copy-status]');
  $$('[data-copy]').forEach((btn) => {
    if (!navigator.clipboard) return;
    btn.hidden = false;
    btn.addEventListener('click', () => {
      navigator.clipboard.writeText(btn.dataset.copy).then(() => {
        btn.textContent = 'Copied';
        if (status) status.textContent = 'Email address copied.';
      }, () => { btn.textContent = 'Not copied'; });
      setTimeout(() => { btn.textContent = 'Copy'; if (status) status.textContent = ''; }, 2200);
    });
  });

  // The intro counter
  const introCount = $('[data-intro-count]');
  if (anim && introCount) {
    const t0 = performance.now();
    const run = (now) => {
      const p = clamp((now - t0) / 1250);
      introCount.textContent = String(Math.round((1 - Math.pow(1 - p, 3)) * 100)).padStart(3, '0');
      if (p < 1) requestAnimationFrame(run);
    };
    requestAnimationFrame(run);
  }

  /* ---------- Words that rise, words that light ---------- */

  if (anim) {
    $$('[data-split]').forEach((el) => {
      const words = el.textContent.trim().split(/\s+/);
      el.setAttribute('aria-label', el.textContent.trim());
      el.textContent = '';
      words.forEach((word, i) => {
        const outer = document.createElement('span');
        outer.className = 'wd';
        outer.setAttribute('aria-hidden', 'true');
        const inner = document.createElement('span');
        inner.textContent = word;
        inner.style.setProperty('--w', i);
        outer.appendChild(inner);
        el.appendChild(outer);
        if (i < words.length - 1) el.appendChild(document.createTextNode(' '));
      });
    });
  }
  const lead = $('[data-light]');
  let leadWords = [];
  if (anim && lead) {
    const words = lead.textContent.trim().split(/\s+/);
    lead.textContent = '';
    words.forEach((word, i) => {
      const w = document.createElement('span');
      w.className = 'lw';
      w.textContent = word;
      lead.appendChild(w);
      if (i < words.length - 1) lead.appendChild(document.createTextNode(' '));
    });
    leadWords = $$('.lw', lead);
  }

  // Arrivals
  if (anim && 'IntersectionObserver' in window) {
    const io = new IntersectionObserver((entries) => {
      entries.filter((e) => e.isIntersecting).forEach((e, i) => {
        e.target.style.setProperty('--i', i);
        e.target.classList.add('is-in');
        if (e.target.hasAttribute('data-card')) setTimeout(() => e.target.classList.add('is-set'), 1500 + i * 90);
        io.unobserve(e.target);
      });
    }, { rootMargin: '0px 0px -10% 0px' });
    $$('[data-rise], [data-card], [data-reveal-words]').forEach((el) => io.observe(el));
  }

  // The stat counts up when it arrives
  $$('[data-count-to]').forEach((el) => {
    if (!anim || !('IntersectionObserver' in window)) return;
    const to = parseInt(el.dataset.countTo, 10);
    el.textContent = '0';
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      io.disconnect();
      const t0 = performance.now();
      const run = (now) => {
        const p = clamp((now - t0) / 1500);
        el.textContent = String(Math.round((1 - Math.pow(1 - p, 4)) * to));
        if (p < 1) requestAnimationFrame(run);
      };
      requestAnimationFrame(run);
    }, { threshold: 0.6 });
    io.observe(el);
  });

  /* ---------- Smooth scrolling ---------- */

  const glide = { on: anim && fine, target: 0, cur: 0, raf: 0 };
  const limit = () => root.scrollHeight - innerHeight;
  const glideStep = () => {
    glide.cur += (glide.target - glide.cur) * 0.07;
    if (Math.abs(glide.target - glide.cur) < 0.4) { glide.cur = glide.target; glide.raf = 0; } else { glide.raf = requestAnimationFrame(glideStep); }
    scrollTo(0, glide.cur);
  };
  const go = (y) => {
    if (!glide.on) { scrollTo({ top: y, behavior: reduce ? 'auto' : 'smooth' }); return; }
    if (!glide.raf) glide.cur = scrollY;
    glide.target = clamp(y, 0, limit());
    if (!glide.raf) glide.raf = requestAnimationFrame(glideStep);
  };
  if (glide.on) {
    root.style.scrollBehavior = 'auto';
    const halt = () => { if (glide.raf) { cancelAnimationFrame(glide.raf); glide.raf = 0; } };
    addEventListener('wheel', (e) => {
      if (e.ctrlKey || e.metaKey) return;
      e.preventDefault();
      const d = e.deltaMode === 1 ? e.deltaY * 32 : e.deltaMode === 2 ? e.deltaY * innerHeight : e.deltaY;
      go((glide.raf ? glide.target : scrollY) + d);
    }, { passive: false });
    addEventListener('keydown', halt);
    addEventListener('pointerdown', halt);
  }
  $$('a[href^="#"]').forEach((a) => a.addEventListener('click', (e) => {
    const to = document.getElementById(a.getAttribute('href').slice(1));
    if (!to) return;
    e.preventDefault();
    go(to.getBoundingClientRect().top + scrollY);
    history.replaceState(null, '', a.getAttribute('href'));
  }));

  // Leaving for a case page: a veil rises first
  if (anim) {
    $$('a[href$=".html"]').forEach((a) => a.addEventListener('click', (e) => {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
      e.preventDefault();
      root.classList.add('is-leaving');
      setTimeout(() => { location.href = a.href; }, 620);
    }));
    addEventListener('pageshow', () => root.classList.remove('is-leaving'));
  }

  /* ---------- Story: the screen holds while the steps change ---------- */

  const story = $('[data-story]');
  const steps = story ? $$('[data-step]', story) : [];
  const stepCount = $('[data-step-count]');
  const stepBar = $('[data-step-bar]');
  const st = { top: 0, gap: 0, at: -1, end: 1e9 };
  const layoutStory = () => {
    if (!story) return;
    st.gap = innerHeight * 1.1;
    story.classList.add('is-live');
    story.style.height = (innerHeight + st.gap * (steps.length - 1) + innerHeight * 0.45) + 'px';
    st.top = story.getBoundingClientRect().top + scrollY;
    st.end = st.top + story.offsetHeight - innerHeight;
  };
  const moveStory = () => {
    if (!story) return;
    const raw = (scrollY - st.top + innerHeight * 0.5) / st.gap;
    const i = clamp(Math.floor(raw), 0, steps.length - 1);
    if (i !== st.at) {
      steps.forEach((el, k) => {
        if (el.classList.contains('is-on') && k !== i) el.classList.add('was-on');
        el.classList.toggle('is-on', k === i);
        if (k === i) el.classList.remove('was-on');
      });
      if (stepCount) stepCount.textContent = String(i + 1).padStart(2, '0');
      st.at = i;
    }
    if (stepBar) stepBar.style.transform = 'scaleX(' + clamp((scrollY - st.top) / (st.gap * (steps.length - 1))).toFixed(3) + ')';
  };

  /* ---------- Cards: light follows the pointer, the card leans ---------- */

  const cards = $$('[data-card]');
  const projCards = cards.filter((c) => c.classList.contains('card--proj'));
  if (fine) {
    cards.forEach((card) => {
      card.addEventListener('pointermove', (e) => {
        const r = card.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
        card.style.setProperty('--mx', (x * 100).toFixed(1) + '%');
        card.style.setProperty('--my', (y * 100).toFixed(1) + '%');
        if (anim && card.classList.contains('is-set')) card.style.transform = 'perspective(1100px) rotateX(' + ((0.5 - y) * 3.2).toFixed(2) + 'deg) rotateY(' + ((x - 0.5) * 3.2).toFixed(2) + 'deg)';
      });
      card.addEventListener('pointerleave', () => { card.style.transform = ''; });
    });
  }
  $$('[data-hover-video]').forEach((video) => {
    if (reduce) return;
    const card = video.closest('.card');
    const play = () => { video.play().then(() => video.classList.add('is-playing')).catch(() => {}); };
    const stop = () => { video.pause(); video.classList.remove('is-playing'); };
    card.addEventListener('pointerenter', play); card.addEventListener('pointerleave', stop);
    card.addEventListener('focusin', play); card.addEventListener('focusout', stop);
  });
  const moveCards = () => {
    if (!anim) return;
    const H = innerHeight;
    projCards.forEach((card) => {
      const r = card.getBoundingClientRect();
      if (r.bottom < -100 || r.top > H + 100) return;
      card.style.setProperty('--py', (clamp((r.top + r.height / 2 - H / 2) / H, -1, 1) * 16).toFixed(1) + 'px');
    });
  };

  // A ring follows the pointer and says "View" over a project
  if (anim && fine) {
    const cur = document.createElement('div');
    cur.className = 'cur';
    cur.setAttribute('aria-hidden', 'true');
    cur.innerHTML = '<i>View</i>';
    document.body.appendChild(cur);
    const c = { x: -100, y: -100, tx: -100, ty: -100, raf: 0 };
    const follow = () => {
      c.x += (c.tx - c.x) * 0.22; c.y += (c.ty - c.y) * 0.22;
      cur.style.transform = 'translate(' + c.x.toFixed(1) + 'px,' + c.y.toFixed(1) + 'px)';
      c.raf = Math.abs(c.tx - c.x) + Math.abs(c.ty - c.y) > 0.2 ? requestAnimationFrame(follow) : 0;
    };
    const read = () => {
      if (c.tx < 0) return;
      const t = document.elementFromPoint(c.tx, c.ty);
      cur.classList.toggle('is-view', !!(t && t.closest('.card--proj')));
      cur.classList.toggle('is-link', !!(t && !t.closest('.card--proj') && t.closest('a, button')));
    };
    addEventListener('pointermove', (e) => {
      if (c.x < -50) { c.x = e.clientX; c.y = e.clientY; }
      c.tx = e.clientX; c.ty = e.clientY;
      read();
      if (!c.raf) c.raf = requestAnimationFrame(follow);
    }, { passive: true });
    // The page moves under a still pointer too
    addEventListener('scroll', read, { passive: true });
    document.addEventListener('pointerleave', () => cur.classList.remove('is-view', 'is-link'));
  }

  /* ---------- The field: points drawn with WebGL ---------- */

  const canvas = $('#field');
  let gl = null;
  try { gl = canvas && canvas.getContext('webgl', { alpha: false, antialias: false, powerPreference: 'high-performance' }); } catch (err) { gl = null; }
  if (!gl) root.classList.add('no-gl');

  const VERT = `
    attribute vec3 aFrom; attribute vec3 aTo; attribute vec4 aRnd;
    uniform float uP, uT, uDpr, uDim, uSpin, uWob, uLiftA, uLiftB;
    uniform vec2 uRes, uMouse, uTilt; uniform vec3 uPivot;
    varying float vA; varying float vK;
    vec3 rotY(vec3 p, float a) { float c = cos(a), s = sin(a); return vec3(c * p.x + s * p.z, p.y, c * p.z - s * p.x); }
    vec3 rotX(vec3 p, float a) { float c = cos(a), s = sin(a); return vec3(p.x, c * p.y - s * p.z, s * p.y + c * p.z); }
    void main() {
      // Points set off in a wave across the screen, not all at random
      float wave = clamp(aFrom.x / uRes.x + 0.5, 0.0, 1.0);
      float delay = mix(aRnd.x, wave, 0.45);
      float e = clamp(uP * 1.6 - delay * 0.6, 0.0, 1.0);
      e = e * e * e * (e * (e * 6.0 - 15.0) + 10.0);
      vec3 p = mix(aFrom, aTo, e);
      p.y -= mix(uLiftA, uLiftB, e);
      // Each point travels on an arc, so the cloud streams round instead of bursting apart
      float sw = sin(3.14159 * e);
      vec2 go = aTo.xy - aFrom.xy; float len = length(go);
      vec2 side = vec2(-go.y, go.x) / max(len, 1.0);
      p.xy += side * min(len, uRes.y * 0.6) * 0.3 * (0.35 + aRnd.y * 0.65) * sw;
      p.z += (aRnd.x - 0.5) * 260.0 * sw;
      vec3 dir = vec3(sin(aRnd.y * 6.283), cos(aRnd.y * 4.1 + aRnd.x * 9.0), sin(aRnd.x * 12.9 + aRnd.y * 3.0));
      p += dir * sw * uRes.y * 0.02;
      p.xy += vec2(sin(uT * (0.5 + aRnd.z) + aRnd.y * 6.283), cos(uT * (0.45 + aRnd.z * 0.9) + aRnd.y * 6.283)) * uWob;
      p.xy += vec2(sin(p.y * 0.011 + uT * 0.55), cos(p.x * 0.009 + uT * 0.45)) * uWob * 2.2;
      p = rotY(p - uPivot, uSpin) + uPivot;
      p = rotX(rotY(p, uTilt.x), uTilt.y);
      float persp = 1100.0 / (1100.0 - p.z);
      vec2 s = p.xy * persp;
      vec2 d = s - uMouse; float dist = length(d);
      float f = max(0.0, 1.0 - dist / 140.0);
      s += (d / max(dist, 1.0)) * f * f * 48.0;
      gl_Position = vec4(s.x / (uRes.x * 0.5), -s.y / (uRes.y * 0.5), 0.0, 1.0);
      gl_PointSize = max(1.0, (1.0 + aRnd.z * 1.5) * persp * uDpr);
      vA = uDim * (0.3 + 0.7 * aRnd.z) * clamp(persp, 0.45, 1.6);
      vK = aRnd.w;
    }`;
  const FRAG = `
    precision mediump float;
    uniform vec3 uInk, uAcc; varying float vA; varying float vK;
    void main() {
      float d = length(gl_PointCoord - 0.5);
      float a = smoothstep(0.5, 0.12, d) * vA;
      gl_FragColor = vec4(mix(uInk, uAcc, step(0.965, vK)), a);
    }`;

  const F = { W: 0, H: 0, N: 0, dpr: 1, shapes: {}, keys: [], pair: null, born: 0, paper: [0, 0, 0] };
  const mouse = { x: 0, y: 0, tx: 0, ty: 0, px: -9999, py: -9999, tpx: -9999, tpy: -9999 };
  let prog = null, U = {}, bufA = null, bufB = null;

  const rnd = (a, b) => a + Math.random() * (b - a);
  const gauss = () => (Math.random() + Math.random() + Math.random() + Math.random() - 2) * 0.87;
  const cssColor = (name) => {
    const c = document.createElement('canvas'); c.width = c.height = 1;
    const g = c.getContext('2d', { willReadFrequently: true });
    g.fillStyle = getComputedStyle(root).getPropertyValue(name).trim() || '#fff';
    g.fillRect(0, 0, 1, 1);
    const d = g.getImageData(0, 0, 1, 1).data;
    return [d[0] / 255, d[1] / 255, d[2] / 255];
  };

  const put = {
    line(p, x1, y1, x2, y2, n, j = 0.6) { for (let i = 0; i < n; i++) { const t = Math.random(); p.push(x1 + (x2 - x1) * t + gauss() * j, y1 + (y2 - y1) * t + gauss() * j, gauss() * 3); } },
    rect(p, x, y, w, h, n, j = 0.6) {
      const per = 2 * (w + h);
      for (let i = 0; i < n; i++) {
        let d = Math.random() * per, px, py;
        if (d < w) { px = x + d; py = y; } else if ((d -= w) < h) { px = x + w; py = y + d; } else if ((d -= h) < w) { px = x + w - d; py = y + h; } else { px = x; py = y + h - (d - w); }
        p.push(px + gauss() * j, py + gauss() * j, gauss() * 3);
      }
    },
    fill(p, x, y, w, h, n) { for (let i = 0; i < n; i++) p.push(x + Math.random() * w, y + Math.random() * h, gauss() * 5); },
    cloud(p, cx, cy, s, n) { for (let i = 0; i < n; i++) p.push(cx + gauss() * s, cy + gauss() * s, gauss() * s); },
    ring(p, cx, cy, rx, ry, n, j = 2) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.2832; p.push(cx + Math.cos(a) * rx + gauss() * j, cy + Math.sin(a) * ry + gauss() * j, gauss() * 14); } },
    dust(p, n) { const { W, H } = F; for (let i = 0; i < n; i++) p.push(W / 2 + rnd(-0.75, 0.75) * W, H / 2 + rnd(-0.75, 0.75) * H, rnd(-520, 380)); },
    text(p, str, cx, cy, maxW, maxH, n) {
      const { W, H } = F;
      const c = document.createElement('canvas'); c.width = Math.ceil(W); c.height = Math.ceil(H);
      const g = c.getContext('2d', { willReadFrequently: true });
      let fs = maxH;
      g.font = '400 ' + fs + 'px "Hedvig Letters Serif", Georgia, serif';
      const w = g.measureText(str).width;
      if (w > maxW) fs *= maxW / w;
      g.font = '400 ' + fs + 'px "Hedvig Letters Serif", Georgia, serif';
      g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(str, cx, cy);
      const data = g.getImageData(0, 0, c.width, c.height).data, hits = [];
      for (let y = 0; y < c.height; y++) for (let x = 0; x < c.width; x++) if (data[(y * c.width + x) * 4 + 3] > 128) hits.push(x, y);
      const L = hits.length / 2;
      if (!L) return put.cloud(p, cx, cy, maxH / 4, n);
      for (let i = 0; i < n; i++) { const k = (Math.random() * L) | 0; p.push(hits[k * 2] + rnd(-0.6, 0.6), hits[k * 2 + 1] + rnd(-0.6, 0.6), gauss() * 5); }
    },
  };

  // Where shapes sit: beside the text on a wide screen, above it on a phone
  const region = (m) => {
    const { W, H } = F;
    if (!m) return { x: W * 0.53, y: H * 0.17, w: W * 0.39, h: H * 0.66 };
    // On a phone the shape gets the space between the top bar and the tallest step's text
    const y = 76, h = Math.max(110, (F.textTop || H * 0.53) - y - 28);
    return { x: W * 0.1, y, w: W * 0.8, h };
  };

  const build = {
    // The hero says the role; the name is already in the intro and the top bar
    name(p, m) {
      const { W, H, N } = F;
      if (m) {
        put.text(p, 'UI/UX', W / 2, H * 0.36, W * 0.62, H * 0.16, N * 0.42);
        put.text(p, 'Designer', W / 2, H * 0.5, W * 0.86, H * 0.16, N * 0.58);
      } else put.text(p, 'UI/UX Designer', W / 2, H * 0.48, W * 0.86, H * 0.4, N);
    },
    // The second word the hero settles into, in the same place as the first
    name2(p, m) {
      const { W, H, N } = F;
      if (m) {
        put.text(p, 'Product', W / 2, H * 0.36, W * 0.8, H * 0.16, N * 0.47);
        put.text(p, 'Designer', W / 2, H * 0.5, W * 0.86, H * 0.16, N * 0.53);
      } else put.text(p, 'Product Designer', W / 2, H * 0.48, W * 0.86, H * 0.4, N);
    },
    dust(p) { put.dust(p, F.N); },
    orb(p, m) {
      const { N } = F, R = region(m), cx = R.x + R.w / 2, cy = R.y + R.h / 2, r = Math.min(R.w, R.h) * 0.44;
      const shell = Math.round(N * 0.82);
      for (let i = 0; i < shell; i++) {
        const y = 1 - (i / (shell - 1)) * 2, rad = Math.sqrt(1 - y * y), a = i * 2.39996;
        p.push(cx + Math.cos(a) * rad * r, cy + y * r, Math.sin(a) * rad * r);
      }
      put.cloud(p, cx, cy, r * 0.16, N - shell);
      return { pivot: [cx, cy] };
    },
    clusters(p, m) {
      const { N } = F, R = region(m), cx = R.x + R.w / 2, cy = R.y + R.h / 2, u = Math.min(R.w, R.h);
      const out = [[-0.36, -0.34], [0.38, -0.3], [-0.4, 0.3], [0.36, 0.36]];
      put.cloud(p, cx, cy, u * 0.085, N * 0.34);
      out.forEach(([x, y], i) => {
        const ox = cx + x * R.w, oy = cy + y * R.h;
        put.cloud(p, ox, oy, u * (0.05 + 0.008 * i), N * 0.125);
        put.line(p, ox, oy, cx, cy, N * 0.025, 1.2);
      });
      put.fill(p, R.x, R.y, R.w, R.h, N * 0.06);
    },
    flow(p, m) {
      const { N } = F, R = region(m), cx = R.x + R.w / 2, n = N / 100;
      const bw = R.w * 0.34, bh = R.h * 0.115, d = R.h * 0.085;
      const y0 = R.y, y1 = R.y + R.h * 0.32, y2 = R.y + R.h * 0.56, y3 = R.y + R.h - bh;
      const xl = cx - R.w * 0.3, xr = cx + R.w * 0.3;
      put.rect(p, cx - bw / 2, y0, bw, bh, n * 11); put.fill(p, cx - bw / 2, y0, bw, bh, n * 3);
      put.line(p, cx, y0 + bh, cx, y1 - d, n * 3);
      put.line(p, cx, y1 - d, cx + d * 1.5, y1, n * 3.5); put.line(p, cx + d * 1.5, y1, cx, y1 + d, n * 3.5);
      put.line(p, cx, y1 + d, cx - d * 1.5, y1, n * 3.5); put.line(p, cx - d * 1.5, y1, cx, y1 - d, n * 3.5);
      put.line(p, cx - d * 1.5, y1, xl, y1, n * 3); put.line(p, xl, y1, xl, y2, n * 3);
      put.line(p, cx + d * 1.5, y1, xr, y1, n * 3); put.line(p, xr, y1, xr, y2, n * 3);
      put.rect(p, xl - bw / 2, y2, bw, bh, n * 11); put.fill(p, xl - bw / 2, y2, bw, bh, n * 2);
      put.rect(p, xr - bw / 2, y2, bw, bh, n * 11); put.fill(p, xr - bw / 2, y2, bw, bh, n * 2);
      put.line(p, xl, y2 + bh, xl, y3 + bh / 2, n * 3); put.line(p, xl, y3 + bh / 2, cx - bw / 2, y3 + bh / 2, n * 3);
      put.line(p, xr, y2 + bh, xr, y3 + bh / 2, n * 3); put.line(p, xr, y3 + bh / 2, cx + bw / 2, y3 + bh / 2, n * 3);
      put.rect(p, cx - bw / 2, y3, bw, bh, n * 11); put.fill(p, cx - bw / 2, y3, bw, bh, n * 6);
    },
    screen(p, m) {
      const { N } = F, R = region(m), n = N / 100, ph = R.h, pw = ph * 0.5, x = R.x + R.w / 2 - pw / 2, y = R.y, g = pw * 0.09, iw = pw - g * 2;
      put.rect(p, x, y, pw, ph, n * 17);
      put.line(p, x + pw * 0.38, y + ph * 0.028, x + pw * 0.62, y + ph * 0.028, n * 2, 1.4);
      put.line(p, x + g, y + ph * 0.1, x + g + iw * 0.42, y + ph * 0.1, n * 3.5);
      put.ring(p, x + pw - g - iw * 0.05, y + ph * 0.1, iw * 0.05, iw * 0.05, n * 2.5, 0.5);
      put.rect(p, x + g, y + ph * 0.16, iw, ph * 0.25, n * 9); put.fill(p, x + g, y + ph * 0.16, iw, ph * 0.25, n * 17);
      put.rect(p, x + g, y + ph * 0.45, iw * 0.47, ph * 0.1, n * 6);
      put.rect(p, x + g + iw * 0.53, y + ph * 0.45, iw * 0.47, ph * 0.1, n * 6);
      [0.61, 0.66, 0.71].forEach((v, i) => put.line(p, x + g, y + ph * v, x + g + iw * (0.92 - i * 0.22), y + ph * v, n * 4));
      put.rect(p, x + g, y + ph * 0.79, iw, ph * 0.085, n * 5); put.fill(p, x + g, y + ph * 0.79, iw, ph * 0.085, n * 15);
      put.line(p, x + pw * 0.36, y + ph * 0.955, x + pw * 0.64, y + ph * 0.955, n * 2.5, 1.2);
    },
    devices(p, m) {
      const { N } = F, R = region(m), n = N / 100, dw = R.w * 0.9, dh = Math.min(dw * 0.64, R.h * 0.8), x = R.x, y = R.y + (R.h - dh) / 2 - R.h * 0.04;
      put.rect(p, x, y, dw, dh, n * 17);
      put.line(p, x, y + dh * 0.09, x + dw, y + dh * 0.09, n * 6);
      [0.03, 0.06, 0.09].forEach((v) => put.ring(p, x + dw * v, y + dh * 0.045, dh * 0.012, dh * 0.012, n * 0.8, 0.3));
      put.fill(p, x + dw * 0.05, y + dh * 0.17, dw * 0.46, dh * 0.34, n * 15);
      [0.2, 0.27, 0.34].forEach((v, i) => put.line(p, x + dw * 0.57, y + dh * v, x + dw * (0.9 - i * 0.1), y + dh * v, n * 2.5));
      [0.05, 0.36, 0.67].forEach((v) => put.rect(p, x + dw * v, y + dh * 0.6, dw * 0.27, dh * 0.3, n * 5.5));
      const ph = dh * 0.92, pw = ph * 0.5, px = x + dw - pw * 0.55, py = y + dh - ph * 0.74;
      put.fill(p, px, py, pw, ph, n * 3);
      put.rect(p, px, py, pw, ph, n * 13);
      put.fill(p, px + pw * 0.12, py + ph * 0.12, pw * 0.76, ph * 0.28, n * 7);
      [0.5, 0.58].forEach((v) => put.line(p, px + pw * 0.12, py + ph * v, px + pw * 0.8, py + ph * v, n * 1.6));
      put.fill(p, px + pw * 0.12, py + ph * 0.76, pw * 0.76, ph * 0.09, n * 5);
    },
    hi(p, m) {
      const { W, H, N } = F;
      // On a phone the about text fills the screen, so the points stay as a quiet field behind it
      if (m) { put.dust(p, N); return { dim: 0.45 }; }
      put.text(p, 'Hi.', W * 0.25, H * 0.5, W * 0.3, H * 0.5, N * 0.9); put.dust(p, N * 0.1);
    },
    // Contact: rows of points roll away like a quiet landscape along the bottom of the screen
    wave(p, m) {
      const { W, H, N } = F, rows = m ? 16 : 22, per = Math.floor((N * 0.9) / rows);
      for (let r = 0; r < rows; r++) {
        const depth = r / (rows - 1), z = 260 - depth * 900, base = H * (1.02 - depth * 0.17);
        for (let i = 0; i < per; i++) {
          const x = rnd(-0.5, 1.5), a = x * 5.2 + r * 0.55;
          const y = base + Math.sin(a) * H * 0.035 + Math.sin(a * 0.43 + 1.7) * H * 0.045;
          p.push(x * W, y + gauss() * 0.8, z);
        }
      }
      put.dust(p, N * 0.1);
    },
  };

  const makeShape = (name, m) => {
    const { W, H, N } = F, pts = [];
    const extra = build[name](pts, m) || {};
    const L = pts.length / 3, t = new Float32Array(N * 3);
    for (let i = 0; i < N; i++) {
      const k = (L >= N ? i : (Math.random() * L) | 0) * 3;
      t[i * 3] = pts[k] - W / 2; t[i * 3 + 1] = pts[k + 1] - H / 2; t[i * 3 + 2] = pts[k + 2];
    }
    // Shuffle, so a point's place in one shape says nothing about its place in the next
    for (let i = N - 1; i > 0; i--) {
      const j = ((Math.random() * (i + 1)) | 0) * 3, a = i * 3;
      for (let c = 0; c < 3; c++) { const v = t[a + c]; t[a + c] = t[j + c]; t[j + c] = v; }
    }
    return { data: t, dim: extra.dim || 0, spin: name === 'orb' ? 1 : 0, pivot: extra.pivot ? [extra.pivot[0] - W / 2, extra.pivot[1] - H / 2] : [0, 0] };
  };

  const ORDER = ['orb', 'clusters', 'flow', 'screen', 'devices'];
  const measureField = () => {
    const H = innerHeight, top = (el) => (el ? el.getBoundingClientRect().top + scrollY : 0);
    const keys = [{ y: 0, shape: F.word ? 'name2' : 'name', dim: 1 }];
    ORDER.forEach((shape, i) => keys.push({ y: st.top + st.gap * i, shape, dim: 1 }));
    keys.push({ y: top($('.band')) + H * 0.4, shape: 'dust', dim: 0.5 });
    keys.push({ y: top($('[data-about]')), shape: 'hi', dim: 1 });
    keys.push({ y: top($('[data-contact]')), shape: 'wave', dim: 0.9 });
    F.keys = keys;
  };

  const setupField = () => {
    if (!gl) return;
    F.dpr = Math.min(devicePixelRatio || 1, 2);
    F.W = innerWidth; F.H = innerHeight;
    canvas.width = Math.round(F.W * F.dpr); canvas.height = Math.round(F.H * F.dpr);
    gl.viewport(0, 0, canvas.width, canvas.height);
    const m = F.W < 760, n = m ? 9000 : 24000;
    if (n !== F.N) {
      F.N = n;
      const r = new Float32Array(n * 4);
      for (let i = 0; i < n * 4; i++) r[i] = Math.random();
      const rb = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, rb); gl.bufferData(gl.ARRAY_BUFFER, r, gl.STATIC_DRAW);
      gl.enableVertexAttribArray(U.aRnd); gl.vertexAttribPointer(U.aRnd, 4, gl.FLOAT, false, 0, 0);
    }
    // Step text sits at the bottom of a phone screen; find where the tallest one starts
    let tall = 0;
    document.querySelectorAll('.step__in').forEach((el) => { tall = Math.max(tall, el.offsetHeight); });
    F.textTop = m && tall ? F.H - F.H * 0.16 - tall : 0;
    F.shapes = {};
    ['name', 'name2', 'dust', 'hi', 'wave', ...ORDER].forEach((s) => { F.shapes[s] = makeShape(s, m); });
    F.pair = null;
    F.paper = cssColor('--color-paper');
    gl.uniform3fv(U.uInk, cssColor('--color-ink'));
    gl.uniform3fv(U.uAcc, cssColor('--color-accent'));
    gl.uniform2f(U.uRes, F.W, F.H);
    gl.uniform1f(U.uDpr, F.dpr);
  };

  const initField = () => {
    if (!gl) return;
    const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; };
    prog = gl.createProgram();
    gl.attachShader(prog, sh(gl.VERTEX_SHADER, VERT)); gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FRAG));
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) { gl = null; root.classList.add('no-gl'); return; }
    gl.useProgram(prog);
    ['uP', 'uT', 'uDpr', 'uDim', 'uSpin', 'uWob', 'uLiftA', 'uLiftB', 'uRes', 'uMouse', 'uTilt', 'uPivot', 'uInk', 'uAcc'].forEach((n) => { U[n] = gl.getUniformLocation(prog, n); });
    ['aFrom', 'aTo', 'aRnd'].forEach((n) => { U[n] = gl.getAttribLocation(prog, n); });
    bufA = gl.createBuffer(); bufB = gl.createBuffer();
    gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE);
    gl.disable(gl.DEPTH_TEST);
  };

  const usePair = (a, b) => {
    if (F.pair && F.pair[0] === a && F.pair[1] === b) return;
    F.pair = [a, b];
    gl.bindBuffer(gl.ARRAY_BUFFER, bufA); gl.bufferData(gl.ARRAY_BUFFER, a.data, gl.DYNAMIC_DRAW);
    gl.enableVertexAttribArray(U.aFrom); gl.vertexAttribPointer(U.aFrom, 3, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ARRAY_BUFFER, bufB); gl.bufferData(gl.ARRAY_BUFFER, b.data, gl.DYNAMIC_DRAW);
    gl.enableVertexAttribArray(U.aTo); gl.vertexAttribPointer(U.aTo, 3, gl.FLOAT, false, 0, 0);
  };

  const drawField = (now) => {
    if (!gl || !F.keys.length) return;
    const { H, keys, shapes } = F, sy = scrollY;
    let k = 0;
    for (let i = 1; i < keys.length; i++) if (sy >= keys[i].y - H * 0.85) k = i;
    let goal = 0;
    if (k > 0) goal = k - 1 + clamp((sy - (keys[k].y - H * 0.85)) / (H * 0.7));
    // The shapes follow the scroll with a little give, so they keep flowing after the page stops
    const dt = Math.min(0.1, Math.max(0, (now - (F.last || now)) / 1000)); F.last = now;
    if (reduce || F.pos == null) F.pos = reduce ? Math.round(goal) : goal;
    else F.pos += (goal - F.pos) * (1 - Math.exp(-dt * 2.1));
    if (Math.abs(goal - F.pos) < 0.0005) F.pos = goal;
    const i = Math.min(Math.floor(F.pos), Math.max(0, keys.length - 2));
    let a = keys[i], b = keys[Math.min(i + 1, keys.length - 1)], s = clamp(F.pos - i);
    let A = shapes[a.shape], B = shapes[b.shape], dimA = A.dim || a.dim, dimB = B.dim || b.dim;
    const age = (now - F.born - 1300) / 3400;
    if (anim && goal === 0 && F.pos < 0.02 && age < 1) { A = shapes.dust; B = shapes.name; s = clamp(age); s = 1 - Math.pow(1 - s, 3); dimA = 0; }
    // At rest in the hero, the points take turns spelling the two roles
    if (!reduce && goal === 0 && F.pos < 0.02 && age >= 1) {
      if (F.heroT == null) F.heroT = now;
      const t = (now - F.heroT) / 1000, HOLD = 3.6, TURN = 2.6;
      A = shapes[F.word ? 'name2' : 'name']; B = shapes[F.word ? 'name' : 'name2']; dimB = dimA;
      s = clamp((t - HOLD) / TURN);
      if (t >= HOLD + TURN) { F.word = F.word ? 0 : 1; keys[0].shape = F.word ? 'name2' : 'name'; F.heroT = now; }
    } else F.heroT = null;
    usePair(A, B);
    const e = smooth(s), spin = A.spin * (1 - e) + B.spin * e, pv = B.spin ? B.pivot : A.pivot;
    mouse.x += (mouse.tx - mouse.x) * 0.06; mouse.y += (mouse.ty - mouse.y) * 0.06;
    mouse.px += (mouse.tpx - mouse.px) * 0.18; mouse.py += (mouse.tpy - mouse.py) * 0.18;
    gl.clearColor(F.paper[0], F.paper[1], F.paper[2], 1);
    gl.clear(gl.COLOR_BUFFER_BIT);
    // When the story lets go, its last shape leaves with the text instead of staying behind it
    const lift = Math.max(0, sy - st.end), last = shapes[ORDER[ORDER.length - 1]];
    gl.uniform1f(U.uLiftA, A === last ? lift : 0);
    gl.uniform1f(U.uLiftB, B === last ? lift : 0);
    gl.uniform1f(U.uP, s);
    gl.uniform1f(U.uT, reduce ? 0 : now / 1000);
    gl.uniform1f(U.uDim, dimA + (dimB - dimA) * e);
    gl.uniform1f(U.uSpin, reduce ? 0 : (now / 1000) * 0.28 * spin);
    gl.uniform1f(U.uWob, reduce ? 0 : 1.6);
    gl.uniform2f(U.uMouse, mouse.px, mouse.py);
    gl.uniform2f(U.uTilt, mouse.x * 0.2, -mouse.y * 0.14);
    gl.uniform3f(U.uPivot, pv[0], pv[1], 0);
    gl.drawArrays(gl.POINTS, 0, F.N);
  };

  /* ---------- One loop, one scroll handler ---------- */

  const bar = $('[data-progress]');
  const onScroll = () => {
    moveStory(); moveCards();
    if (bar) bar.style.transform = 'scaleX(' + clamp(scrollY / Math.max(1, limit())).toFixed(4) + ')';
    if (lead && leadWords.length) {
      const r = lead.getBoundingClientRect();
      const lit = clamp((innerHeight * 0.86 - r.top) / (innerHeight * 0.4 + r.height)) * leadWords.length;
      leadWords.forEach((w, i) => w.classList.toggle('is-lit', i < lit));
    }
    if (reduce) drawField(0);
  };
  let ticking = 0;
  addEventListener('scroll', () => { if (!ticking) ticking = requestAnimationFrame(() => { ticking = 0; onScroll(); }); }, { passive: true });

  let raf = 0;
  const loop = (now) => { drawField(now); raf = requestAnimationFrame(loop); };
  const start = () => { cancelAnimationFrame(raf); if (!gl) return; if (reduce) drawField(0); else raf = requestAnimationFrame(loop); };

  const layout = () => { layoutStory(); setupField(); measureField(); onScroll(); if (reduce) drawField(0); };
  let rt = 0, lastW = innerWidth;
  addEventListener('resize', () => {
    // A phone's address bar changes the height while scrolling: only a width change needs new shapes
    clearTimeout(rt);
    rt = setTimeout(() => { if (innerWidth !== lastW || !fine) { lastW = innerWidth; } layout(); }, 180);
  });
  addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse') return;
    mouse.tx = e.clientX / innerWidth - 0.5; mouse.ty = e.clientY / innerHeight - 0.5;
    mouse.tpx = e.clientX - innerWidth / 2; mouse.tpy = e.clientY - innerHeight / 2;
  }, { passive: true });
  document.addEventListener('pointerleave', () => { mouse.tpx = mouse.tpy = -9999; });
  document.addEventListener('visibilitychange', () => { if (document.hidden) cancelAnimationFrame(raf); else start(); });

  initField();
  F.born = performance.now();
  layout();
  start();
  addEventListener('load', () => { layoutStory(); measureField(); onScroll(); });
  if (document.fonts && document.fonts.load) {
    document.fonts.load('400 120px "Hedvig Letters Serif"', 'Pooja GHi.').then(() => { layout(); }).catch(() => {});
  }
})();
