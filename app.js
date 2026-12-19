/* Everything on the page comes from content.json. To post a new note, add it to "notes" there. */
(async () => {
  const $ = s => document.querySelector(s);
  const $$ = s => [...document.querySelectorAll(s)];
  const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

  let C;
  try { C = await (await fetch('content.json', {cache: 'no-cache'})).json(); }
  catch (e) { document.body.innerHTML = '<p style="padding:40px">Could not load content.json</p>'; return; }
  const P = C.profile;
  const sectorName = id => (C.sectors.find(s => s.id === id) || {}).name || id;
  const fmt = d => new Date(d + 'T12:00:00').toLocaleDateString('en-CA', {month: 'short', day: 'numeric', year: 'numeric'});

  /* profile fields + links */
  $$('[data-f]').forEach(el => { el.textContent = P[el.dataset.f] ?? ''; });
  $('#handle').textContent = '@' + P.handle;
  $$('[data-link="x"]').forEach(a => a.href = P.x);
  if (P.github) document.querySelectorAll('.links,.foot').forEach(w => w.insertAdjacentHTML('beforeend', `<a class="${w.classList.contains('links') ? 'ob' : ''}" href="https://github.com/${esc(P.github)}" target="_blank" rel="noopener">GitHub</a>`));
  $$('[data-link="mail"]').forEach(a => { a.href = 'mailto:' + P.email; a.title = P.email; });

  /* avatar: assets/avatar.jpg if it exists, otherwise initials */
  const initials = P.name.split(' ').map(w => w[0]).join('');
  $$('[data-avatar]').forEach(el => el.textContent = initials);
  const img = new Image();
  img.onload = () => $$('[data-avatar], .av.p').forEach(el => { el.textContent = ''; el.style.backgroundImage = 'url(assets/avatar.jpg)'; });
  img.src = 'assets/avatar.jpg';
  const avatarHtml = () => `<span class="av p">${img.complete && img.naturalWidth ? '' : initials}</span>`;

  /* notes feed */
  const notes = [...C.notes].sort((a, b) => (b.pinned - a.pinned) || b.date.localeCompare(a.date));
  $('#count').textContent = `${C.notes.length} notes`;
  let filter = 'all';
  const counts = id => C.notes.filter(n => n.sector === id).length;

  function drawChips() {
    $('#chips').innerHTML = [{id: 'all', name: 'All'}, ...C.sectors].map(s =>
      `<button data-s="${esc(s.id)}" aria-pressed="${s.id === filter}">${esc(s.name)}</button>`).join('');
  }
  function drawFeed() {
    const list = notes.filter(n => filter === 'all' || n.sector === filter);
    $('#feed').innerHTML = list.length ? list.map(n => `
      <article class="note">
        ${avatarHtml()}
        <div class="nb">
          ${n.pinned ? '<p class="pin">Pinned</p>' : ''}
          <div class="nh"><strong>${esc(P.name)}</strong><span>· ${esc(fmt(n.date))}</span><span class="tag">${esc(sectorName(n.sector))}</span></div>
          <h3>${esc(n.title)}</h3>
          ${n.body.map(p => `<p>${esc(p)}</p>`).join('')}
          ${n.link ? `<p><a class="lk" href="${esc(n.link.url)}" target="_blank" rel="noopener">${esc(n.link.label)} →</a></p>` : ''}
        </div>
      </article>`).join('')
      : `<p class="empty">Nothing on ${esc(sectorName(filter))} yet. First notes soon.</p>`;
  }
  $('#chips').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    filter = b.dataset.s; drawChips(); drawFeed();
  });
  function showSector(id) { filter = id; drawChips(); drawFeed(); location.hash = 'notes'; }

  /* sectors */
  $('#p-sectors').innerHTML = `<p class="sh">What I'm paying attention to. Each one has its own notes.</p>` +
    C.sectors.map(s => `<a class="sec" href="#notes" data-sector="${esc(s.id)}"><h4>${esc(s.name)}</h4><p>${esc(s.line)}</p><small>${counts(s.id)} ${counts(s.id) === 1 ? 'note' : 'notes'} →</small></a>`).join('');
  $('#railSectors').innerHTML = C.sectors.map(s => `<a class="rs" href="#notes" data-sector="${esc(s.id)}">${esc(s.name)}<span>${counts(s.id)}</span></a>`).join('');
  document.addEventListener('click', e => {
    const a = e.target.closest('[data-sector]'); if (!a) return;
    e.preventDefault(); showSector(a.dataset.sector);
  });

  /* building + about */
  const rows = list => list.map(r => `<div class="row"><div style="flex:1"><h4>${esc(r.name)}</h4><div class="r">${esc(r.role)}</div><p>${esc(r.text)}</p></div><span class="w">${esc(r.when)}</span></div>`).join('');
  $('#p-building').innerHTML = `<p class="sh">Building</p>${rows(C.building)}<p class="sh">Experience</p>${rows(C.experience)}`;
  $('#p-about').innerHTML = `<div class="ab">${C.about.map(p => `<p>${esc(p)}</p>`).join('')}<p>Best way to reach me: <a class="lk" style="color:var(--accent)" href="mailto:${esc(P.email)}">${esc(P.email)}</a></p></div>`;

  drawChips(); drawFeed();

  /* tabs on the URL hash */
  const tabs = ['notes', 'sectors', 'building', 'about'];
  let done = false;
  function route(scroll) {
    let t = location.hash.slice(1); if (!tabs.includes(t)) t = 'notes';
    tabs.forEach(x => $('#p-' + x).hidden = x !== t);
    $$('[data-tab]').forEach(a => {
      const on = a.dataset.tab === t;
      if (a.getAttribute('role') === 'tab') a.setAttribute('aria-selected', on);
      else on ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current');
    });
    if (scroll && done) { const y = $('.tabs').getBoundingClientRect().top + scrollY - 56; if (scrollY > y) scrollTo({top: y}); }
  }
  addEventListener('hashchange', () => route(true));

  /* ---------- hero layers ----------
     Background: assets/hero-bg.mp4 (looping video) or assets/hero-bg.jpg, else the drawn scene.
     Foreground: assets/hero-fg.png (cutout with transparent background), else the drawn ridge.
     Both are 3:1. The banner gets its own copy of each layer so the hand-off is seamless. */
  const L = {bg: $('#L-bg'), fg: $('#L-fg')};
  const SW = 2240, SH = 960;  // scene size in px (matches assets/hero-*); the banner shows the middle 3:1 band
  const TEE = [690, 732], CTRL = [1340, -520], LAND = [1888, 790];  // ball on the tee -> the flag on the green
  const exists = url => fetch(url, {method: 'HEAD'}).then(r => r.ok && !/text\/html/.test(r.headers.get('content-type') || '')).catch(() => false);
  function media(kind, url) {
    if (kind === 'video') { const v = document.createElement('video'); Object.assign(v, {src: url, muted: true, loop: true, playsInline: true, autoplay: true}); v.setAttribute('muted', ''); v.play?.().catch(() => {}); return v; }
    const i = new Image(); i.src = url; i.alt = ''; return i;
  }
  let MC = null;   // motion-capture golfer (assets/swing.json), drawn in code
  async function useAssets() {
    const [mp4, jpg, png] = await Promise.all(['assets/hero-bg.mp4', 'assets/hero-bg.jpg', 'assets/hero-fg.png'].map(exists));
    if (mp4 || jpg) L.bg.replaceChildren(media(mp4 ? 'video' : 'img', mp4 ? 'assets/hero-bg.mp4' : 'assets/hero-bg.jpg'));
    MC = await fetch('assets/swing.json').then(r => r.ok ? r.json() : null).catch(() => null);
    if (MC) { setupGolfer(MC); L.fg.replaceChildren(); }
    else if (png) L.fg.replaceChildren(media('img', 'assets/hero-fg.png'));
    buildBanner(); schedule();
  }
  function buildBanner() {
    const banner = $('#banner'); banner.replaceChildren();
    ['bg', 'fg'].forEach(k => {
      const wrap = document.createElement('div');
      if (!L[k].firstElementChild) return;
      const node = L[k].firstElementChild.cloneNode(true);
      node.querySelectorAll?.('[id]').forEach(n => {
        const o = n.id; n.id = 'b' + k + '-' + o;
        node.querySelectorAll('*').forEach(m => ['fill', 'filter'].forEach(at => { if (m.getAttribute(at) === `url(#${o})`) m.setAttribute(at, `url(#b${k}-${o})`); }));
      });
      if (node.tagName === 'VIDEO') { node.muted = true; node.play().catch(() => {}); }
      wrap.appendChild(node); banner.appendChild(wrap);
    });
    if (MC) { banner.insertAdjacentHTML('beforeend', '<canvas class="golfer-cv"></canvas>'); drawBannerGolfer(); }
  }
  function drawBannerGolfer() {
    const c = $('#banner .golfer-cv'); if (!c || !MC) return;
    const r = $('#banner').getBoundingClientRect(), dpr = Math.min(2, devicePixelRatio || 1);
    c.width = r.width * dpr; c.height = r.height * dpr;
    const g = c.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0);
    drawGolfer(g, 0, -(r.width * SH / SW - r.width / 3) / 2, r.width, MC.events.finish);
  }

  /* ---------- motion-capture golfer ----------
     Real swing data: CMU Graphics Lab Motion Capture Database, subject 64 (golf), free for any use.
     Body joints come from the mocap; the club is modelled on a 57-degree swing plane and keyframed to the swing's
     positions. A virtual camera sits behind the golfer's back (down the line), and the figure is drawn as a
     backlit silhouette with a warm rim of sunset light. */
  const CAMERA = {back: [14, 5, 92], aim: [0, -3, 0], fov: .9};   // offsets from the hips at address: down the line, just outside the hands, a touch above hip height
  const GOLFER_PX = 400;    // golfer height on the 2240x960 scene at address
  const SEG = [['LeftUpLeg','LeftLeg',1.3,1],['LeftLeg','LeftFoot',1,.62],['LeftFoot','LeftToeBase_end',.6,.45],
    ['RightUpLeg','RightLeg',1.3,1],['RightLeg','RightFoot',1,.62],['RightFoot','RightToeBase_end',.6,.45],
    ['Hips','Spine1',2.1,2.25],['Spine1','Neck',2,.9],['Neck','Head',.6,.6],['LeftUpLeg','RightUpLeg',1.3,1.3],
    ['LeftArm','RightArm',.9,.9],['Spine1','LeftArm',1.2,.8],['Spine1','RightArm',1.2,.8],
    ['LeftArm','LeftForeArm',.75,.58],['LeftForeArm','LeftHand',.58,.45],['RightArm','RightForeArm',.75,.58],['RightForeArm','RightHand',.58,.45]];
  let J = {}, CAM = null, G = 1, BALL2 = [0, 0];
  const sub = (a, b) => a.map((v, i) => v - b[i]), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const norm = a => { const l = Math.hypot(...a); return a.map(v => v / l); };
  function joint(f, name) {           // fractional frame -> interpolated joint position
    const fr = MC.frames, i = Math.max(0, Math.min(fr.length - 1, Math.floor(f))), n = Math.min(fr.length - 1, i + 1), t = f - i, o = J[name] * 3;
    return [0, 1, 2].map(k => fr[i][o + k] + (fr[n][o + k] - fr[i][o + k]) * t);
  }
  function proj(X) { const v = sub(X, CAM.pos), z = dot(v, CAM.f), s = 1 / Math.tan(CAMERA.fov / 2); return [dot(v, CAM.r) / z * s, dot(v, CAM.u) / z * s, s / z]; }
  function setupGolfer(m) {
    m.joints.forEach((n, i) => J[n] = i);
    const hips = joint(m.events.address, 'Hips');
    const pos = hips.map((v, i) => v + CAMERA.back[i]), look = hips.map((v, i) => v + CAMERA.aim[i]);
    const f = norm(sub(look, pos)), r = norm(cross(f, [0, 1, 0])), u = cross(r, f);
    CAM = {pos, f, r, u};
    BALL2 = proj([0, m.ground + .45, 0]);
    const top = proj(joint(m.events.address, 'Head_end')), foot = proj(joint(m.events.address, 'LeftToeBase_end'));
    G = GOLFER_PX / Math.abs(top[1] - foot[1]);
  }
  function drawGolfer(g, x, y, w, f, blur = 0) {
    const k = w / SW;
    const P = X => { const p = proj(X); return [x + (TEE[0] + (p[0] - BALL2[0]) * G) * k, y + (TEE[1] - (p[1] - BALL2[1]) * G) * k, p[2] * G * k]; };
    const capsule = (a, b, ra, rb) => {
      ra *= a[2]; rb *= b[2]; const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l;
      g.beginPath(); g.moveTo(a[0] + nx * ra, a[1] + ny * ra); g.lineTo(b[0] + nx * rb, b[1] + ny * rb); g.lineTo(b[0] - nx * rb, b[1] - ny * rb); g.lineTo(a[0] - nx * ra, a[1] - ny * ra); g.fill();
      g.beginPath(); g.arc(a[0], a[1], ra, 0, 7); g.arc(b[0], b[1], rb, 0, 7); g.fill();
    };
    const body = (dx, dy, col) => {
      g.save(); g.translate(dx, dy); g.fillStyle = g.strokeStyle = col;
      const pts = {}; MC.joints.forEach(n => pts[n] = P(joint(f, n)));
      SEG.forEach(([a, b, ra, rb]) => capsule(pts[a], pts[b], ra, rb));
      const hd = joint(f, 'Head'), he = joint(f, 'Head_end'), hc = P(hd.map((v, i) => v + (he[i] - v) * .45));
      g.beginPath(); g.ellipse(hc[0], hc[1], 1.6 * hc[2], 1.75 * hc[2], 0, 0, 7); g.fill();
      const gp = pts.grip, ch = pts.club;
      g.lineCap = 'round'; g.lineWidth = Math.max(1.2, .3 * ch[2]); g.beginPath(); g.moveTo(gp[0], gp[1]); g.lineTo(ch[0], ch[1]); g.stroke();
      g.beginPath(); g.ellipse(ch[0], ch[1], .85 * ch[2], .6 * ch[2], 0, 0, 7); g.fill();
      g.restore();
    };
    if (blur) {                       // motion blur on the club through the fast part of the swing
      g.save(); g.lineCap = 'round';
      for (let s = 1; s <= 5; s++) {
        const a = P(joint(f - s * blur, 'grip')), b = P(joint(f - s * blur, 'club'));
        g.strokeStyle = `rgba(30,28,22,${.22 - s * .035})`; g.lineWidth = Math.max(1, .35 * b[2]);
        g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke();
      }
      g.restore();
    }
    body(2.2 * k, -1 * k, 'rgba(240,190,120,.9)');   // rim light from the sun on the right
    body(0, 0, '#11120e');
  }
  // scroll progress through the swing -> mocap frame. Slow, smooth backswing; fast downswing; easing follow-through.
  function swingFrame(s) {
    const e = MC.events;
    if (s < .1) return e.address;
    if (s < .55) return e.address + (e.top - e.address) * smooth((s - .1) / .45);
    if (s < .66) return e.top + (e.impact - e.top) * ((s - .55) / .11) ** 1.5;
    return e.impact + (e.finish - e.impact) * (1 - (1 - (s - .66) / .34) ** 2);
  }
  buildBanner();
  useAssets();

  /* ---------- the intro ----------
     Same idea as gregbrenner.ca: a window that starts full screen and shrinks to the banner.
     The foreground starts zoomed in on its subject; the background starts covering the screen.
     Both converge on the banner along one eased curve, which is what gives it depth. */
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clamp = n => Math.min(1, Math.max(0, n));
  const smooth = n => { n = clamp(n); return n * n * (3 - 2 * n); };
  const range = (n, a, b) => smooth((n - a) / (b - a));
  const lerp = (a, b, t) => a + (b - a) * t;
  const FOCUS_X = .27;   // where the golfer sits, as a share of the scene width
  const FOCUS_Y = .55;
  const intro = $('#intro'), shell = $('#shell'), spacer = $('#spacer');
  let travel = 0, tX = 0, tW = 0, tDocY = 0, raf = 0;

  function measure() {
    travel = spacer.offsetHeight;
    shell.style.transform = 'none';
    const r = $('#banner').getBoundingClientRect();
    tX = r.left; tW = r.width; tDocY = r.top + scrollY;
    render();
  }
  const crop = w => (w * SH / SW - w / 3) / 2;  // how much of the scene sits above the banner's 3:1 window
  function place(el, x, y, w) { el.style.width = w + 'px'; el.style.height = w * SH / SW + 'px'; el.style.transform = `translate3d(${x}px,${y}px,0)`; }
  function render() {
    raf = 0;
    if (document.body.classList.contains('no-intro')) { done = true; shell.style.opacity = 1; return; }
    const p = travel ? clamp(scrollY / travel) : 1, f = range(p, 0, 1);
    const W = innerWidth, H = innerHeight, tY = tDocY - travel;
    done = p >= .999;
    intro.style.visibility = done ? 'hidden' : 'visible';
    $('#skip').style.visibility = p > .9 ? 'hidden' : 'visible';
    shell.style.transform = done ? 'none' : `translate3d(0,${scrollY - travel}px,0)`;
    // camera: opens zoomed in on the golfer (always covering the screen), then pulls back into the banner.
    // Both layers share one rect so the golfer stays planted on the tee.
    const open = Math.max(Math.min(W < 650 ? W * 3.5 : W * 1.7, 2600), W, H * SW / SH);
    const oh = open * SH / SW;
    const ox = Math.min(0, Math.max(W - open, W / 2 - open * FOCUS_X));
    const oy = Math.min(0, Math.max(H - oh, H / 2 - oh * FOCUS_Y));
    const cx0 = lerp(ox, tX, f), cy0 = lerp(oy, tY - crop(tW), f), cw = lerp(open, tW, f);
    place(L.fg, cx0, cy0, cw); place(L.bg, cx0, cy0, cw);
    drawFlight(p, cx0, cy0, cw);
    // the window itself: full screen to banner
    const fx = lerp(0, tX, f), fy = lerp(0, tY, f), fw = lerp(W, tW, f), fh = lerp(H, tW / 3, f);
    intro.style.clipPath = `inset(${Math.max(0, fy)}px ${Math.max(0, W - fx - fw)}px ${Math.max(0, H - fy - fh)}px ${Math.max(0, fx)}px)`;
    $('.intro-bg').style.opacity = 1 - range(p, .6, .9);
    shell.style.opacity = range(p, .62, .92);
    $('#cue').style.opacity = $('.brand').style.opacity = 1 - range(p, .02, .14);
  }
  /* ---------- the shot ----------
     0-25% of the scroll: the swing (frames from assets/swing/ if present).
     15-80%: the ball launches and a tracer draws its arc across the sky toward the flag.
     The arc lives in the foreground's coordinates, so it zooms out with the scene. */
  const cv = $('#flight'), cx = cv.getContext('2d');
    const at = (t, i) => (1 - t) ** 2 * TEE[i] + 2 * (1 - t) * t * CTRL[i] + t * t * LAND[i];
  /* Swing frames (optional): assets/swing/manifest.json =
     {"count": 72, "pattern": "assets/swing/{n}.webp", "pad": 4, "impact": 41}
     Frames are cut-outs on the same 2240x960 canvas as the scene. The swing plays over SWING_END of the scroll,
     and the ball leaves the tee on the impact frame. */
  const SWING_END = .42;
  let frames = [], launch = .15;
  const impactAt = () => MC ? SWING_END * .66 : launch;
  fetch('assets/swing/manifest.json').then(r => r.ok ? r.json() : null).then(m => {
    if (!m) return;
    frames = Array.from({length: m.count}, (_, k) => { const i = new Image(); i.decoding = 'async'; i.src = m.pattern.replace('{n}', String(k + 1).padStart(m.pad || 4, '0')); return i; });
    launch = SWING_END * (m.impact ?? Math.round(m.count * .55)) / m.count;
    L.fg.style.visibility = 'hidden';          // the still finish pose is replaced by the frames during the intro
    schedule();
  }).catch(() => {});
  function drawFlight(p, x, y, w) {
    const dpr = Math.min(2, devicePixelRatio || 1), W = innerWidth, H = innerHeight;
    if (cv.width !== W * dpr || cv.height !== H * dpr) { cv.width = W * dpr; cv.height = H * dpr; }
    cx.setTransform(dpr, 0, 0, dpr, 0, 0); cx.clearRect(0, 0, W, H);
    const k = w / SW, X = v => x + v * k, Y = v => y + v * k;
    if (MC) {                                  // the mocap swing, scrubbed by scroll
      const s = clamp(p / SWING_END), fr = swingFrame(s);
      drawGolfer(cx, x, y, w, fr, s > .5 && s < .78 ? .8 : 0);
    } else if (frames.length) {                // or a filmed swing as frames
      const n = Math.min(frames.length - 1, Math.floor(clamp(p / SWING_END) * frames.length));
      let i = frames[n]; for (let b = n; b >= 0 && !(i.complete && i.naturalWidth); b--) i = frames[b];  // fall back to the nearest loaded frame
      if (i.complete && i.naturalWidth) cx.drawImage(i, x, y, w, w * SH / SW);
    }
  }
  const schedule = () => { if (!raf) raf = requestAnimationFrame(render); };
  addEventListener('scroll', schedule, {passive: true});
  addEventListener('resize', () => requestAnimationFrame(() => { measure(); drawBannerGolfer(); }));

  /* smooth wheel during the intro only, so the zoom glides instead of stepping */
  let goal = null, sraf = 0, last = 0;
  function glide(t) {
    sraf = 0; if (goal === null) return;
    const dt = last ? Math.min(50, t - last) : 16; last = t;
    const next = lerp(scrollY, goal, 1 - Math.exp(-dt / 85));
    scrollTo({top: next, behavior: 'instant'});
    if (Math.abs(goal - next) < 2) { scrollTo({top: goal, behavior: 'instant'}); goal = null; last = 0; }
    else sraf = requestAnimationFrame(glide);
  }
  addEventListener('wheel', e => {
    if (reduce || done || !e.cancelable || e.ctrlKey || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
    const unit = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? innerHeight : 1;
    goal = Math.max(0, Math.min(travel, (goal ?? scrollY) + e.deltaY * unit * .8));
    e.preventDefault();
    if (!sraf) sraf = requestAnimationFrame(glide);
  }, {passive: false});
  ['pointerdown', 'touchstart', 'keydown'].forEach(t => addEventListener(t, () => { goal = null; }, {passive: true}));

  $('#skip').onclick = () => { goal = null; scrollTo({top: travel, behavior: 'instant'}); };
  $('#replay').onclick = () => { document.body.classList.remove('no-intro'); scrollTo({top: 0, behavior: 'instant'}); measure(); };
  $('#share').onclick = async e => {
    try { await navigator.clipboard.writeText(location.href.split('#')[0]); e.target.textContent = 'Copied'; }
    catch (_) { e.target.textContent = 'Copy from the address bar'; }
    setTimeout(() => e.target.textContent = 'Copy link', 2000);
  };

  if (reduce || location.hash) document.body.classList.add('no-intro');
  route(false); measure();
})();
