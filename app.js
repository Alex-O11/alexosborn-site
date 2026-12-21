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
  const extra = [P.linkedin && ['LinkedIn', P.linkedin], P.github && ['GitHub', 'https://github.com/' + P.github]].filter(Boolean);
  document.querySelectorAll('.links,.foot').forEach(w => {
    const share = w.querySelector('#share');
    extra.forEach(([label, url]) => {
      const a = Object.assign(document.createElement('a'), {href: url, target: '_blank', rel: 'noopener', textContent: label});
      if (w.classList.contains('links')) a.className = 'ob';
      share ? w.insertBefore(a, share) : w.appendChild(a);
    });
  });
  if (P.linkedin) $('.side').insertAdjacentHTML('beforeend', `<a class="nav" href="${esc(P.linkedin)}" target="_blank" rel="noopener"><svg class="i" viewBox="0 0 24 24"><rect x="3" y="3" width="18" height="18" rx="3"/><path d="M8 10v7M8 7v.01M12 17v-4a2 2 0 0 1 4 0v4M12 10v7"/></svg><span>LinkedIn</span></a>`);
  $$('[data-link="mail"]').forEach(a => { a.href = 'mailto:' + P.email; a.title = P.email; });

  /* avatar: assets/avatar.jpg if it exists, otherwise initials */
  const initials = P.name.split(' ').map(w => w[0]).join('');
  $$('[data-avatar]').forEach(el => el.textContent = initials);
  const img = new Image();
  img.onload = () => $$('[data-avatar], .av.p').forEach(el => { el.textContent = ''; el.style.backgroundImage = 'url(assets/avatar.jpg)'; });
  img.src = 'assets/avatar.jpg';
  const soon = (h, t) => `<div class="soon"><span class="dot"></span><h3>${esc(h)}</h3><p>${t}</p><a class="ob" href="${esc(P.x)}" target="_blank" rel="noopener">Follow along on X</a></div>`;
  const avatarHtml = () => `<span class="av p">${img.complete && img.naturalWidth ? '' : initials}</span>`;

  /* notes feed */
  const notes = [...C.notes].sort((a, b) => (!!b.pinned - !!a.pinned) || (b.date || '').localeCompare(a.date || ''));
  $('#count').textContent = C.notes.length ? `${C.notes.length} notes` : 'Notes coming soon';
  let filter = 'all';
  const counts = id => C.notes.filter(n => n.sector === id).length;

  function drawChips() {
    $('#chips').innerHTML = [{id: 'all', name: 'All'}, ...C.sectors.filter(s => counts(s.id))].map(s =>
      `<button data-s="${esc(s.id)}" aria-pressed="${s.id === filter}">${esc(s.name)}</button>`).join('');
  }
  function drawFeed() {
    const list = notes.filter(n => filter === 'all' || n.sector === filter);
    if (!C.notes.length) { $('#feed').innerHTML = soon('First notes are on the way', `I'm writing about the spaces I'm watching and what I'm building. New posts will show up here as I go.`); return; }
    $('#feed').innerHTML = list.length ? list.map(n => `
      <article class="note">
        <div class="nb">
          <div class="nh">${n.pinned ? '<span class="pin">📌 Pinned</span>' : ''}${n.date ? `<span>${esc(fmt(n.date))}</span>` : ''}<span class="tag">${esc(sectorName(n.sector))}</span></div>
          <h3><button class="tgl" aria-expanded="false">${esc(n.title)}<svg class="chev" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg></button></h3>
          <div class="fold"><div class="fi2">
          ${n.body.map(p => { const m = p.match(/^([A-Z][A-Za-z ]{2,24}): (.*)$/); return m ? `<p><b class="lbl">${esc(m[1])}</b> ${esc(m[2])}</p>` : `<p>${esc(p)}</p>`; }).join('')}
          ${n.link ? `<p><a class="lk" href="${esc(n.link.url)}" target="_blank" rel="noopener">${esc(n.link.label)} →</a></p>` : ''}
          ${n.sources && n.sources.length ? `<div class="src"><span>Sources</span>${n.sources.map(s => `<a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.label)} ↗</a>`).join('')}</div>` : ''}
          </div></div>
        </div>
      </article>`).join('')
      : `<p class="empty">Nothing on ${esc(sectorName(filter))} yet. First notes soon.</p>`;
  }
  $('#chips').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    filter = b.dataset.s; drawChips(); drawFeed();
  });
  function showSector(id) { filter = id; drawChips(); drawFeed(); location.hash = 'notes'; }

  /* spaces I'm watching: their own tab, listed in the rail */
  const W = C.watching || [];
  const folderIcon = `<svg class="fi" viewBox="0 0 48 40" aria-hidden="true"><path d="M3 8a4 4 0 0 1 4-4h11l4 5h19a4 4 0 0 1 4 4v20a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4z"/><path class="fl" d="M3 15h42v18a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4z"/></svg>`;
  $('#railSectors').innerHTML = W.map(w => `<a class="rs" href="#watching/${esc(w.id)}">${esc(w.name)}${w.items.length ? `<span>${w.items.length}</span>` : ''}</a>`).join('');
  /* watching graph: an Obsidian-style map of the spaces and the topics that connect them */
  let graphStop = null;
  function drawGraph(host) {
    if (graphStop) graphStop();
    const G = C.graph || {hubs: [], topics: []};
    const cv = document.createElement('canvas'); cv.className = 'graph';
    const tip = document.createElement('div'); tip.className = 'gtip'; tip.hidden = true;
    host.append(cv, tip);
    const g = cv.getContext('2d');
    const N = [], E = [], byId = {};
    const add = n => { N.push(n); byId[n.id] = n; };
    W.forEach(w => add({id: w.id, label: w.name, kind: 'space', r: 13}));
    G.hubs.forEach(h => add({id: h.id, label: h.label, kind: 'hub', r: 10}));
    G.topics.forEach(t => { add({id: t.id, label: t.label, kind: 'topic', r: 4.5, home: t.links.find(l => W.some(w => w.id === l))});
      t.links.forEach(l => byId[l] && E.push([byId[t.id], byId[l]])); });
    let Wd = 0, Ht = 0, dpr = 1;
    const size = () => { dpr = Math.min(2, devicePixelRatio || 1); Wd = host.clientWidth; Ht = Wd < 520 ? 380 : 440;
      cv.width = Wd * dpr; cv.height = Ht * dpr; cv.style.height = Ht + 'px'; };
    // seed positions: spaces on a ring, everything else near what it links to
    const seed = () => N.forEach((n, i) => { const a = i / N.length * Math.PI * 2; const k = n.kind === 'space' ? .28 : .4;
      n.x = Wd / 2 + Math.cos(a) * Wd * k; n.y = Ht / 2 + Math.sin(a) * Ht * k; n.vx = n.vy = 0; });
    // the tab may still be hidden when this runs, so size and seed once it has a width
    const ready = () => { if (Wd) return true; size(); if (!Wd) return false; seed(); return true; };
    const nbr = n => new Set(E.filter(e => e[0] === n || e[1] === n).flatMap(e => e));
    let hover = null, drag = null, t0 = performance.now(), raf = 0, visible = true;
    function step(t) {
      for (const a of N) for (const b of N) { if (a === b) continue;
        const dx = a.x - b.x, dy = a.y - b.y, d2 = dx * dx + dy * dy + 30, f = (a.kind === 'topic' ? 1300 : 2800) / d2;
        a.vx += dx * f / Math.sqrt(d2); a.vy += dy * f / Math.sqrt(d2); }
      for (const [a, b] of E) { const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1, L = Wd < 520 ? 62 : 82, f = (d - L) * .012;
        a.vx += dx / d * f; a.vy += dy / d * f; b.vx -= dx / d * f; b.vy -= dy / d * f; }
      for (const n of N) { n.vx += (Wd / 2 - n.x) * .0016; n.vy += (Ht / 2 - n.y) * .0024;
        n.vx += Math.sin(t / 1900 + n.x * .02) * .012; n.vy += Math.cos(t / 2300 + n.y * .02) * .012;   // slow drift
        if (n === drag) continue; n.vx *= .86; n.vy *= .86; n.x += n.vx; n.y += n.vy;
        const hw = Math.max(n.r + 6, n.label.length * (n.kind === 'topic' ? 3.2 : 3.9) + 6); n.x = Math.max(hw, Math.min(Wd - hw, n.x)); n.y = Math.max(n.r + 6, Math.min(Ht - n.r - 18, n.y)); }
    }
    function paint() {
      g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, Wd, Ht);
      const lit = hover ? nbr(hover) : null;
      for (const [a, b] of E) { const on = lit && lit.has(a) && lit.has(b) && (a === hover || b === hover);
        g.strokeStyle = on ? 'rgba(227,181,122,.85)' : lit ? 'rgba(255,255,255,.05)' : 'rgba(255,255,255,.14)';
        g.lineWidth = on ? 1.6 : 1; g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(b.x, b.y); g.stroke(); }
      for (const n of N) {
        const dim = lit && !lit.has(n) && n !== hover;
        g.globalAlpha = dim ? .25 : 1;
        if (n.kind === 'space') { const gr = g.createRadialGradient(n.x, n.y, 0, n.x, n.y, n.r * 3);
          gr.addColorStop(0, 'rgba(227,181,122,.35)'); gr.addColorStop(1, 'rgba(227,181,122,0)'); g.fillStyle = gr;
          g.beginPath(); g.arc(n.x, n.y, n.r * 3, 0, 7); g.fill(); g.fillStyle = '#e3b57a'; g.beginPath(); g.arc(n.x, n.y, n.r, 0, 7); g.fill(); }
        else if (n.kind === 'hub') { g.strokeStyle = '#e3b57a'; g.lineWidth = 2; g.fillStyle = '#0a0c0d';
          g.beginPath(); g.arc(n.x, n.y, n.r, 0, 7); g.fill(); g.stroke(); }
        else { g.fillStyle = n === hover ? '#e3b57a' : 'rgba(233,231,226,.85)'; g.beginPath(); g.arc(n.x, n.y, n.r, 0, 7); g.fill(); }
        const big = n.kind !== 'topic';
        g.font = `${big ? 600 : 400} ${big ? 13 : 11.5}px Inter, system-ui, sans-serif`; g.textAlign = 'center';
        g.fillStyle = big ? '#f2efe8' : 'rgba(200,204,206,.8)'; g.fillText(n.label, n.x, n.y + n.r + (big ? 17 : 14));
      }
      g.globalAlpha = 1;
    }
    function loop(t) { if (visible && ready()) { step(t); paint(); } raf = requestAnimationFrame(loop); }
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce) { const go = () => { if (!ready()) return requestAnimationFrame(go); for (let i = 0; i < 400; i++) step(i * 16); paint(); }; go(); } else raf = requestAnimationFrame(loop);
    const at = e => { const r = cv.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
      return N.slice().reverse().find(n => Math.hypot(n.x - x, n.y - y) < n.r + 8) || null; };
    let moved = false;
    cv.addEventListener('pointerdown', e => { drag = at(e); moved = false; if (drag) cv.setPointerCapture(e.pointerId); });
    cv.addEventListener('pointermove', e => {
      const r = cv.getBoundingClientRect();
      if (drag) { moved = true; drag.x = e.clientX - r.left; drag.y = e.clientY - r.top; drag.vx = drag.vy = 0; if (reduce) paint(); return; }
      hover = at(e); cv.style.cursor = hover ? 'pointer' : 'default';
      if (hover) { const w = W.find(x => x.id === (hover.kind === 'space' ? hover.id : hover.home));
        tip.textContent = hover.kind === 'space' ? `${hover.label}: open folder` : hover.kind === 'hub' ? 'Runs through everything I watch' : `${hover.label}${w ? ' · ' + w.name : ''}`;
        tip.style.left = (hover.x) + 'px'; tip.style.top = (hover.y - hover.r - 30) + 'px'; tip.hidden = false; } else tip.hidden = true;
      if (reduce) paint(); });
    cv.addEventListener('pointerleave', () => { hover = null; tip.hidden = true; if (reduce) paint(); });
    cv.addEventListener('pointerup', e => { const n = drag; drag = null;
      if (n && !moved) { const id = n.kind === 'space' ? n.id : n.home; if (id) location.hash = '#watching/' + id; } });
    const io = new IntersectionObserver(es => { visible = es[0].isIntersecting && !document.hidden; }); io.observe(cv);
    const onResize = () => { const w0 = Wd; size(); if (!w0) seed(); if (reduce) paint(); }; addEventListener('resize', onResize);
    graphStop = () => { cancelAnimationFrame(raf); io.disconnect(); removeEventListener('resize', onResize); graphStop = null; };
  }
  // watching: a grid of folders; each opens to its own notes (#watching/<id>)
  function drawWatching(id) {
    if (graphStop) graphStop();
    const f = W.find(w => w.id === id);
    $('#p-watching').innerHTML = f
      ? `<div class="fh"><a class="back" href="#watching">← Watching</a><div class="ft">${folderIcon}<div><h3>${esc(f.name)}</h3><p>${esc(f.line)}</p></div></div></div>` +
        (() => {
          const card = n => `<article class="note"><div class="nb">${n.date ? `<div class="nh"><span>${esc(fmt(n.date))}</span></div>` : ''}<h3><button class="tgl" aria-expanded="false">${esc(n.title)}<svg class="chev" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg></button></h3><div class="fold"><div class="fi2">${n.body.map(p => `<p>${esc(p)}</p>`).join('')}${n.link ? `<p><a class="lk" href="${esc(n.link.url)}" target="_blank" rel="noopener">${esc(n.link.label)} →</a></p>` : ''}${n.sources && n.sources.length ? `<div class="src"><span>Sources</span>${n.sources.map(s => `<a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.label)} ↗</a>`).join('')}</div>` : ''}</div></div></div></article>`;
          const groups = [...new Set(f.items.map(n => n.group).filter(Boolean))];
          if (!f.items.length) return soon('Coming soon', `I'm putting together my notes on ${esc(f.name.toLowerCase())}. They'll land here as I post them.`);
          if (!groups.length) return f.items.map(card).join('');
          return groups.map(g => `<div class="gh">${esc(g)}<span>${f.items.filter(n => n.group === g).length}</span></div>` + f.items.filter(n => n.group === g).map(card).join('')).join('');
        })()
      : `<p class="sh">Spaces I'm keeping an eye on and how they connect. Drag things around, or click a space to open it.</p><div class="gwrap" id="gwrap"></div><p class="sh">Folders</p><div class="fg">` +
        W.map(w => `<a class="fd" href="#watching/${esc(w.id)}">${folderIcon}<strong>${esc(w.name)}</strong><small>${w.items.length ? `${w.items.length} ${w.items.length === 1 ? 'note' : 'notes'}` : 'Coming soon'}</small></a>`).join('') + `</div>`;
    if (!f && $('#gwrap')) drawGraph($('#gwrap'));
  }
  // only show the sector filters when the notes cover more than one sector
  if (new Set(C.notes.map(n => n.sector)).size < 2) $('#chips').hidden = true;
  document.addEventListener('click', e => {
    const a = e.target.closest('[data-sector]'); if (!a) return;
    e.preventDefault(); showSector(a.dataset.sector);
  });

  /* experience + building: a card per place, logo, roles on a timeline */
  const logo = r => r.logo ? `<img class="lg" src="${esc(r.logo)}" alt="" loading="lazy">` : '';
  const xp = r => `<article class="xp">${logo(r)}<div class="xb">
      <h4>${esc(r.name)}</h4><div class="r">${esc(r.where)} · ${esc(r.when)}</div>
      ${r.roles.length > 1 ? `<ol class="tl">${r.roles.map(([t, w]) => `<li><b>${esc(t)}</b><span>${esc(w)}</span></li>`).join('')}</ol>` : `<div class="r1">${esc(r.roles[0][0])}</div>`}
      ${r.text.map(p => `<p>${esc(p)}</p>`).join('')}
      ${r.stats.length ? `<div class="st">${r.stats.map(s => `<span>${esc(s)}</span>`).join('')}</div>` : ''}
      ${r.tag ? `<p class="tg"><b>Result</b>${esc(r.tag)}</p>` : ''}</div></article>`;
  $('#p-experience').innerHTML = C.experience.map(xp).join('');
  const bd = r => `<article class="xp">${logo(r)}<div class="xb">
      <h4>${esc(r.name)}</h4><div class="r">${esc(r.role)} · ${esc(r.when)}</div><p>${esc(r.text)}</p>
      ${r.timeline && r.timeline.length ? `<ol class="tl">${r.timeline.map(([w, t]) => `<li><b>${esc(w)}</b><span class="tt">${esc(t)}</span></li>`).join('')}</ol>` : ''}</div></article>`;
  $('#p-building').innerHTML = C.building.map(bd).join('');
  const offline = (C.offline || []).map(o => `<div class="off"><small>${esc(o.tag || '')}</small><strong>${esc(o.title)}</strong><p>${esc(o.line)}</p></div>`).join('');
  $('#p-about').innerHTML = `<div class="ab">${C.about.map(p => `<p>${esc(p)}</p>`).join('')}<p>Best way to reach me: <a class="lk" style="color:var(--accent)" href="mailto:${esc(P.email)}">${esc(P.email)}</a></p></div>`
    + (offline ? `<div class="offh">Offline</div><div class="offg">${offline}</div>` : '');

  drawChips(); drawFeed();

  /* posts are folded to their headline; click to open */
  document.addEventListener('click', e => {
    if (e.target.closest('a')) return;
    const card = e.target.closest('.note'); if (!card || !card.querySelector('.tgl')) return;
    if (!e.target.closest('.tgl') && card.classList.contains('open')) return;   // let people select text in an open post
    const open = card.classList.toggle('open');
    card.querySelector('.tgl').setAttribute('aria-expanded', open);
  });

  /* tabs on the URL hash */
  const tabs = ['notes', 'experience', 'building', 'watching', 'about'];
  let done = false;
  function route(scroll) {
    const [h, sub] = location.hash.slice(1).split('/'); let t = h; if (!tabs.includes(t)) t = 'notes';
    if (t === 'watching') drawWatching(sub);
    tabs.forEach(x => $('#p-' + x).hidden = x !== t);
    $$('[data-tab]').forEach(a => {
      const on = a.dataset.tab === t;
      if (a.getAttribute('role') === 'tab') a.setAttribute('aria-selected', on);
      else on ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current');
    });
    if (scroll && done) { const y = $('.tabs').getBoundingClientRect().top + scrollY - 56; if (scrollY > y) scrollTo({top: y}); }
  }
  addEventListener('hashchange', () => route(true));

  /* ---------- the scene: Whistler at dusk ----------
     One photo (assets/whistler.jpg) brought to life in a canvas:
       - clouds drift (the sky is a separate layer, cross-faded between two offsets so it loops seamlessly)
       - village lights flicker, a little snow falls
     assets/whistler.json holds the run's centreline (x, y, half-width) and the village light positions. */
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clamp = n => Math.min(1, Math.max(0, n));
  const smooth = n => { n = clamp(n); return n * n * (3 - 2 * n); };
  const range = (n, a, b) => smooth((n - a) / (b - a));
  const lerp = (a, b, t) => a + (b - a) * t;
  const load = src => new Promise(ok => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = src; });
  const [SCN, IMG, SKY, MASK] = await Promise.all([
    fetch('assets/whistler.json').then(r => r.json()).catch(() => null),
    load('assets/whistler.jpg'), load('assets/whistler-sky.webp'), load('assets/whistler-skymask.webp')]);
  const [SW, SH] = SCN ? SCN.size : [1672, 941];
  const RUN = SCN ? SCN.run : [], LIGHTS = SCN ? SCN.lights : [];

  // sky layer, re-composited once per frame
  const skyCv = document.createElement('canvas'); skyCv.width = SW; skyCv.height = SKY ? SKY.height : 1;
  const sk = skyCv.getContext('2d');
  function updateSky(t) {
    if (!SKY || !MASK) return;
    const D = 34, per = 26, ph = (t / per) % 1, ph2 = (ph + .5) % 1, w2 = 1 - Math.abs(2 * ph2 - 1);
    sk.globalCompositeOperation = 'source-over'; sk.globalAlpha = 1; sk.clearRect(0, 0, SW, skyCv.height);
    sk.drawImage(SKY, ph * D - D / 2, 0);
    sk.globalAlpha = w2; sk.drawImage(SKY, ph2 * D - D / 2, 0);
    sk.globalAlpha = 1; sk.globalCompositeOperation = 'destination-in'; sk.drawImage(MASK, 0, 0);
    sk.globalCompositeOperation = 'source-over';
  }
  // soft light sprite for the village
  const glow = document.createElement('canvas'); glow.width = glow.height = 32;
  { const g = glow.getContext('2d'), r = g.createRadialGradient(16, 16, 0, 16, 16, 16);
    r.addColorStop(0, 'rgba(255,214,150,1)'); r.addColorStop(.35, 'rgba(255,180,100,.45)'); r.addColorStop(1, 'rgba(255,160,80,0)');
    g.fillStyle = r; g.fillRect(0, 0, 32, 32); }
  // falling snow, as a camera sees it: small soft specks, a little motion blur, and a few
  // out-of-focus flakes near the lens. Three depths that drift with the wind and parallax on scroll.
  const rnd = (i, k) => { const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return v - Math.floor(v); };
  const dot = document.createElement('canvas'); dot.width = dot.height = 64;
  { const g = dot.getContext('2d'), r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    r.addColorStop(0, 'rgba(255,252,248,1)'); r.addColorStop(.35, 'rgba(246,242,250,.75)'); r.addColorStop(1, 'rgba(240,238,250,0)');
    g.fillStyle = r; g.fillRect(0, 0, 64, 64); }
  const FLAKES = [];
  const add = (n, d, s0, s1, a, sp0, sp1) => { for (let i = 0; i < n; i++) { const k = FLAKES.length;
    FLAKES.push({d, x: rnd(k, 1), y: rnd(k, 2), size: s0 + rnd(k, 3) ** 2 * (s1 - s0), a: a * (.6 + rnd(k, 4) * .4), sp: sp0 + rnd(k, 5) * (sp1 - sp0), ph: rnd(k, 6) * 6.3, sq: .8 + rnd(k, 7) * .35}); } };
  add(220, 0, 1.2, 2.4, .55, .035, .06);   // far: fine specks
  add(70, 1, 2.2, 4.2, .75, .07, .11);     // mid
  add(10, 2, 9, 18, .22, .14, .2);         // near the lens, out of focus
  function drawSnow(g, t, p, W, H) {
    const keep = Math.min(1, W * H / (1280 * 820) * 1.1), wind = .018;
    for (let i = 0; i < FLAKES.length; i++) {
      const fl = FLAKES[i]; if (fl.d < 2 && rnd(i, 9) > keep) continue;   // fewer on small screens
      const depth = [.4, .75, 1.3][fl.d], m = fl.size * 2;
      const y = (((fl.y + t * fl.sp - p * .5 * depth) % 1) + 1) % 1 * (H + 2 * m) - m;
      const x = (((fl.x + t * wind * depth) % 1) + 1) % 1 * (W + 2 * m) - m + Math.sin(t * (.5 + depth * .35) + fl.ph) * 9 * depth;
      const s = fl.size * 2, st = 1 + depth * .35;          // stretched slightly along the fall: motion blur
      g.globalAlpha = fl.a; g.drawImage(dot, x - s * fl.sq / 2, y - s * st / 2, s * fl.sq, s * st);
    }
    g.globalAlpha = 1;
  }

  // draw everything for scene rect (x, y, w) at scroll progress p, time t, zoom f (0 open .. 1 docked)
  function drawScene(g, x, y, w, p, t, f, W, H) {
    const k = w / SW, h = w * SH / SW;
    g.save(); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H);
    if (IMG) g.drawImage(IMG, x, y, w, h);
    if (SKY && !reduce) g.drawImage(skyCv, x, y, w, skyCv.height * k);
    // village lights
    g.globalCompositeOperation = 'lighter';
    for (let i = 0; i < LIGHTS.length; i++) {
      const [lx, ly, s] = LIGHTS[i], a = .18 + .22 * (.5 + .5 * Math.sin(t * (1.3 + (i % 7) * .37) + i * 2.1));
      const r = (3 + Math.sqrt(s) * 1.6) * k; g.globalAlpha = a; g.drawImage(glow, x + lx * k - r, y + ly * k - r, r * 2, r * 2);
    }
    g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
    if (!reduce) drawSnow(g, t, p, W, H);
    // film grain-ish vignette to settle the photo
    const v = g.createRadialGradient(W / 2, H / 2, Math.min(W, H) * .35, W / 2, H / 2, Math.max(W, H) * .75);
    v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,.28)'); g.fillStyle = v; g.fillRect(0, 0, W, H);
    g.restore();
  }
  /* ---------- the intro ----------
     Same idea as gregbrenner.ca: a window that starts full screen and shrinks into the banner.
     The camera opens close on the top of the run and pulls back. */
  const intro = $('#intro'), shell = $('#shell'), spacer = $('#spacer'), cv = $('#scene-cv'), cx = cv.getContext('2d');
  const banner = $('#banner'), bcv = document.createElement('canvas'); bcv.className = 'scene-cv'; banner.replaceChildren(bcv);
  const bx = bcv.getContext('2d');
  let dpr = Math.min(2, devicePixelRatio || 1);
  let travel = 0, tX = 0, tW = 0, tDocY = 0, P0 = 0;
  const FOCUS = [.5, .44];   // where the opening close-up is centred: the middle of the landscape
  const ZOOM = 1.7;          // how close the opening shot is, relative to the starting frame
  // the starting frame: a landscape rectangle in the middle of the screen, the photo's own shape
  function startRect(W, H) {
    const pad = W < 650 ? 14 : Math.max(40, W * .05);
    const w = Math.min(W - 2 * pad, (H - 2 * pad) * SW / SH), h = w * SH / SW;
    return {x: (W - w) / 2, y: (H - h) / 2, w, h};
  }
  const BA = 2.2;            // banner shape (width / height); taller than before so the mountain reads bigger
  const crop = w => (w * SH / SW - w / BA) * .58;  // how much of the scene sits above the banner window

  function measure() {
    travel = spacer.offsetHeight;
    shell.style.transform = 'none';
    const r = banner.getBoundingClientRect();
    tX = r.left; tW = r.width; tDocY = r.top + scrollY;
    dpr = Math.min(2, devicePixelRatio || 1);
    cv.width = innerWidth * dpr; cv.height = innerHeight * dpr;
    bcv.width = r.width * dpr; bcv.height = r.height * dpr;
    render();
  }
  function frame(t) {
    const p = P0, W = innerWidth, H = innerHeight, tY = tDocY - travel, f = range(p, 0, 1);
    if (!done) {
      // camera: opens close on the middle of the landscape, then pulls back into the banner
      const s = startRect(W, H), open = s.w * ZOOM, oh = open * SH / SW;
      const ox = s.x + s.w / 2 - open * FOCUS[0], oy = s.y + s.h / 2 - oh * FOCUS[1];
      let x = lerp(ox, tX, f), y = lerp(oy, tY - crop(tW), f), w = lerp(open, tW, f);
      // the photo must cover the shrinking window at every step (no gaps mid-transition)
      const s0 = startRect(W, H), fx = lerp(s0.x, tX, f), fy = lerp(s0.y, tY, f), fw = lerp(s0.w, tW, f), fh = lerp(s0.h, tW / BA, f);
      w = Math.max(w, fw, fh * SW / SH); const h = w * SH / SW;
      x = Math.min(fx, Math.max(fx + fw - w, x)); y = Math.min(fy, Math.max(fy + fh - h, y));
      drawScene(cx, x, y, w, p, t, f, W, H);
    }
    if (done || p > .75) { const bw = bcv.width / dpr, bh = bcv.height / dpr; drawScene(bx, 0, -crop(bw), bw, 1, t, 1, bw, bh); }
  }
  function render() {
    if (document.body.classList.contains('no-intro')) { done = true; shell.style.opacity = 1; shell.classList.add('rv'); P0 = 1; return; }
    const p = travel ? clamp(scrollY / travel) : 1, f = range(p, 0, 1);
    const W = innerWidth, H = innerHeight, tY = tDocY - travel;
    P0 = p; done = p >= .999;
    // like gregbrenner.ca: once you're through, the intro is gone for good. The scroll space above
    // collapses, so scrolling up stops at the top of the profile (the Replay button brings it back).
    if (done) { lock(); return; }
    intro.style.visibility = done ? 'hidden' : 'visible';
    $('#skip').style.visibility = p > .9 ? 'hidden' : 'visible';
    shell.style.transform = done ? 'none' : `translate3d(0,${scrollY - travel}px,0)`;
    // the window itself: a centred landscape rectangle that moves and shrinks into the banner
    const s = startRect(W, H), fx = lerp(s.x, tX, f), fy = lerp(s.y, tY, f), fw = lerp(s.w, tW, f), fh = lerp(s.h, tW / BA, f);
    // name and scroll cue sit inside the starting frame
    const br = $('.brand').style, cu = $('#cue').style, inset = W < 650 ? 14 : 24;
    br.left = s.x + inset + 'px'; br.top = s.y + inset + 'px';
    cu.top = s.y + s.h - inset - 20 + 'px'; cu.bottom = 'auto';
    intro.style.clipPath = `inset(${Math.max(0, fy)}px ${Math.max(0, W - fx - fw)}px ${Math.max(0, H - fy - fh)}px ${Math.max(0, fx)}px)`;
    $('.intro-bg').style.opacity = 1 - range(p, .6, .9);
    // once the window sits on the banner, hand over to the banner itself so the profile photo isn't covered
    intro.style.opacity = 1 - range(p, .8, .9);
    shell.style.opacity = range(p, .62, .92);
    $('#cue').style.opacity = $('.brand').style.opacity = 1 - range(p, .02, .14);
  }
  function lock() {
    goal = null;
    const y = Math.max(0, scrollY - travel);
    document.body.classList.add('no-intro');
    shell.style.transform = 'none'; shell.style.opacity = 1; intro.style.visibility = 'hidden';
    scrollTo({top: y, behavior: 'instant'});
    measure();
    // then the profile fades in piece by piece: photo, name, bio, tabs, side columns
    requestAnimationFrame(() => shell.classList.add('rv'));
  }
  // one animation loop for clouds, lights and snow; pauses when the tab is hidden
  let t0 = performance.now();
  function loop(now) {
    const t = (now - t0) / 1000;
    if (!reduce) updateSky(t);
    const bannerOn = banner.getBoundingClientRect().bottom > 0;
    if (!done || bannerOn) frame(t);
    if (!reduce) requestAnimationFrame(loop);
  }
  const schedule = () => render();
  addEventListener('scroll', schedule, {passive: true});
  addEventListener('resize', () => requestAnimationFrame(measure));
  requestAnimationFrame(loop);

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
  $('#replay').onclick = () => { shell.classList.remove('rv'); document.body.classList.remove('no-intro'); done = false; scrollTo({top: 0, behavior: 'instant'}); measure(); };
  $('#share').onclick = async e => {
    try { await navigator.clipboard.writeText(location.href.split('#')[0]); e.target.textContent = 'Copied'; }
    catch (_) { e.target.textContent = 'Copy from the address bar'; }
    setTimeout(() => e.target.textContent = 'Copy link', 2000);
  };

  if (reduce || location.hash) document.body.classList.add('no-intro');
  route(false); measure(); if (reduce) frame(0);
})();
