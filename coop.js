/* Conquest with a friend. The match runs on one device only, the host's. The friend (the guest) gets the state of the match about seven times a second over an EraLink line, and sends back orders, the same ones the buttons give (cmd). The host plays side 0 and the guest side 3; the guest's device swaps the two, so there too the player is side 0 and everything on the screen works as always.

 A packet from the host, all parts optional:
 all  the whole match (first packet)          q   what changed in the match besides troops, a patch (see diff)
 b    the big line of text (ban)
 n    new troops and buildings                d   [id, {field: value}] what changed on them
 v    [id, x, y, ...] who moved, in 1/100     x   ids of the fallen, l: ids of those who are simply gone
 s p z  new shots, strikes and zones          f u effects and sounds     t  the time     w  supply of the guest, supply per second
 e    why an order was refused                m   a message    r  the end of the match
 D: what this needs from the game (see index.html) */
window.EraCoop = function (D) {
  const RATE = .14, VER = 1, swap = s => s === 0 ? 3 : s === 3 ? 0 : s, r2 = v => Math.round(v * 100) / 100;
  /* what the guest's device works out by itself, or nobody there needs */
  const SKIP = new Set('id x y lane scan had idle mire mt brT vp way wt wd ws wx wy lt tack nd nt nv bcd px py x0 y0 vx vy hd face walk calm kx ky kb rally haste spot run0 pk st set'.split(' '));
  /* fields that run down to zero by themselves: they are only sent when they jump */
  const TIMER = new Set('atkT bless br brave burn cdl clayT daze dep dmt fixT flash flee ftA ftD ftV guard hexed hid hij lcd marked meth ret rush sdh sdt seen shield sick slow spT stand stun thr thru tire works icd'.split(' '));
  const NOM = new Set('t ban ents shots zones pend solid fell ai cq nid sel online guest watch played res held late'.split(' ')), NOQ = new Set('ai hot mem tip sent gl tk jt sr sr3 fog sid wkd low v px0'.split(' ')), SITE = new Set('own hold who was ally'.split(' ')), NOSITE = new Set('seen al gt at'.split(' '));
  const NEW = new D.Body({}), five = a => [a[3], a[1], a[2], a[0], ...a.slice(4)], num = v => typeof v === 'number' ? Number.isFinite(v) ? r2(v) : 0 : v, own = o => Object.prototype.hasOwnProperty.call(o, 'k');
  let ban = null, line = null, role = '', last = null, acc = 0, beat = 0, heard = 0, tick = 0, out = [], fxs = [], snd = [], rec = false, friend = null, waiting = false, sent = new WeakSet(), hist = null;

  /* ---------- the state as the guest sees it ---------- */
  const clean = (v, d = 0) => { if (v == null || typeof v === 'boolean' || typeof v === 'string') return v ?? null; if (typeof v === 'number') return num(v); if (typeof v !== 'object' || d > 7) return null; if (Array.isArray(v)) return Array.from(v, q => clean(q, d + 1)); const o = {}; for (const k in v) if (v[k] !== undefined && typeof v[k] !== 'function') o[k] = clean(v[k], d + 1); return o; };
  function view(m) {
    const o = {}, Q = m.cq, q = {}; for (const k in m) if (!NOM.has(k)) o[k] = clean(m[k]);
    o.p = five(o.p); o.p.forEach(p => { p.gold = Math.floor(p.gold); delete p.sup; }); if (o.taken) o.taken = five(o.taken);
    for (const k in Q) {
      if (NOQ.has(k)) continue; let v = clean(Q[k]);
      if (k === 'sites') v = v.map(z => { for (const j in z) if (NOSITE.has(j)) delete z[j]; else if (SITE.has(j)) z[j] = swap(z[j]); return z; });
      else if (k === 'arms') v = [v[3] || null, null, null, v[0] || null]; else if (k === 'pact' || k === 'dn' || k === 'sour') v = five(v).map(five); else if (k === 'callT' || k === 'back') v = Object.fromEntries(Object.entries(v).map(([a, b]) => [swap(+a), b]));
      else if (k === 'pt') for (const j in v) v[j].own = swap(v[j].own); else if (Array.isArray(v) && v.length === 5) v = five(v); else if (v && typeof v === 'object') { if ('s' in v) v.s = swap(v.s); if ('o' in v) v.o = swap(v.o); }
      if (k === 'stk') v.forEach(a => { for (const j in a) a[j] = Math.floor(a[j] * 10) / 10; }); q[k] = v;
    }
    o.cq = q; const lift = m.p[3].q.some(k => (D.CARD(m.p[3].f, k) || {}).rise); o.fell = lift ? (m.fell || []).map(e => ({ ...clean(e), s: swap(e.s) })) : []; return o;
  }
  /* [0, value]: put this. [1, {key: patch}, [keys that are gone]]: go inside */
  function diff(a, b) {
    if (a === b) return null; if (!a || !b || typeof a !== 'object' || typeof b !== 'object' || Array.isArray(a) !== Array.isArray(b) || Array.isArray(a) && a.length !== b.length) return [0, b];
    const o = {}, gone = []; let any = false; for (const k in b) { const v = k in a ? diff(a[k], b[k]) : [0, b[k]]; if (v) { o[k] = v; any = true; } } for (const k in a) if (!(k in b)) gone.push(k); return any || gone.length ? gone.length ? [1, o, gone] : [1, o] : null;
  }
  const okKey = k => k !== '__proto__' && k !== 'constructor' && k !== 'prototype';
  function patch(a, p) { if (!Array.isArray(p)) return a; if (p[0] === 0) return p[1]; if (!a || typeof a !== 'object') a = {}; for (const k in p[1]) if (okKey(k)) a[k] = patch(a[k], p[1][k]); for (const k of p[2] || []) if (okKey(k)) delete a[k]; return a; }
  const field = (k, v) => k === 's' || k === 'by' ? typeof v === 'number' ? swap(v) : v : k === 'hp' ? v > 0 ? Math.max(1, Math.round(v)) : 0 : k === 'mhp' ? Math.round(v) : num(v);
  const plain = o => { const q = {}; for (const k in o) { const v = o[k]; if (v == null || typeof v === 'function' || k === 'src') continue; if (typeof v !== 'object') q[k] = k === 's' ? swap(v) : num(v); else if (k === 'dot') q[k] = plain(v); } if (o.src && o.src.x != null) q.src = { x: r2(o.src.x), y: r2(o.src.y), id: o.src.id }; return q; };

  /* ---------- the host ---------- */
  function bodyOut(e) {
    const o = { id: e.id, x: r2(e.x), y: r2(e.y), hd: r2(e.hd || 0), walk: r2((e.walk || 0) % 99) }, h = { x: Math.round(e.x * 100), y: Math.round(e.y * 100), st: e.st, _sj: JSON.stringify(clean(e.st)) };
    for (const k in e) { if (SKIP.has(k)) continue; let v = e[k]; if (typeof v === 'function') continue; if (v && typeof v === 'object') { v = JSON.stringify(clean(v)); h[k] = v; o[k] = JSON.parse(v); continue; } v = field(k, v); if (TIMER.has(k)) v = Math.max(0, v || 0); h[k] = v; if (v !== NEW[k] && v != null) o[k] = v; }
    o.st = JSON.parse(h._sj); hist.set(e.id, h); h._e = e; return o;
  }
  const S = () => D.S.m;
  function changes(e, h, t, dt) {
    let o = null; const put = (k, v) => { (o = o || {})[k] = v; };
    for (const k in e) {
      if (SKIP.has(k)) continue; let v = e[k]; if (v && typeof v === 'object') { if ((e.id + tick) % 6) continue; v = JSON.stringify(clean(v)); if (v !== h[k]) { h[k] = v; put(k, JSON.parse(v)); } continue; }
      if (TIMER.has(k)) { const want = Math.max(0, v || 0), is = Math.max(0, (h[k] || 0) - dt); h[k] = is; if (Math.abs(want - is) > .12) { h[k] = want; put(k, r2(want)); } continue; }
      v = field(k, v); if (k === 'aim') { const a = Math.atan2(Math.sin(v - (h.aim || 0)), Math.cos(v - (h.aim || 0))); if (Math.abs(a) < .12) continue; }
      if (v !== h[k] && !(v == null && h[k] == null)) { h[k] = v; put(k, v ?? null); }
    }
    if (e.st !== h.st || (e.id + tick) % 14 === 0) { h.st = e.st; const j = JSON.stringify(clean(e.st)); if (j !== h._sj) { h._sj = j; put('st', JSON.parse(j)); } }
    return o;
  }
  const fresh = l => l.filter(o => !sent.has(o)).map(o => { sent.add(o); return plain(o); });
  function all() {
    const m = S(); hist = new Map(); sent = new WeakSet(); last = view(m); tick = 0; acc = 0; for (const l of [m.shots, m.pend, m.zones]) for (const o of l) sent.add(o);
    line.send({ all: 1, m: last, n: m.ents.filter(e => e.hp > 0).map(bodyOut), s: m.shots.map(plain), p: m.pend.map(plain), z: m.zones.map(plain), t: r2(m.t), w: [r2(m.p[3].sup), r2(m.cq.sr3 || 0)], paused: D.S.paused ? 1 : 0 });
  }
  function packet(dt) {
    const m = S(), o = { t: r2(m.t) }, n = [], d = [], v = [], x = [], l = []; tick++;
    const live = new Set(); for (const e of m.ents) { if (e.hp <= 0) continue; live.add(e.id); const h = hist.get(e.id); if (!h) { n.push(bodyOut(e)); continue; } const X = Math.round(e.x * 100), Y = Math.round(e.y * 100); if (X !== h.x || Y !== h.y) { v.push(e.id, X, Y); h.x = X; h.y = Y; } const c = changes(e, h, m.t, dt); if (c) d.push([e.id, c]); }
    for (const [id, h] of hist) if (!live.has(id)) { (h._e.hp <= 0 ? x : l).push(id); hist.delete(id); }
    if (n.length) o.n = n; if (d.length) o.d = d; if (v.length) o.v = v; if (x.length) o.x = x; if (l.length) o.l = l;
    if (m.ban !== ban) { ban = m.ban; if (ban) o.b = plain(ban); }
    const s = fresh(m.shots), p = fresh(m.pend), z = fresh(m.zones); if (s.length) o.s = s; if (p.length) o.p = p; if (z.length) o.z = z; if (fxs.length) o.f = fxs.splice(0, 60); fxs.length = 0; if (snd.length) o.u = snd.splice(0, 24); snd.length = 0;
    o.w = [r2(m.p[3].sup), r2(m.cq.sr3 || 0)]; if (tick % 3 === 0 || asked) { asked = false; const w = view(m), q = diff(last, w); last = w; if (q) o.q = q; }
    line.send(o);
  }
  let asked = false, held = 0;
  /* after every step of the match */
  function step(dt) { if (role !== 'host' || !line || line.now !== 'open') return; const m = S(); acc += dt; held += dt; if (acc < RATE) return; if (line.full()) { if (held < 3) return; } acc = Math.min(acc - RATE, RATE); const h = held; held = 0; packet(h); if (m.res) over(); }
  function over() { const m = S(); if (role === 'host' && line && m && m.res) line.send({ r: m.res, held: m.held || 0, late: m.late || 0 }); }
  const ACT = new Set('card power build up grow sell age ally call give gift solve hold work train crew rest trade lead arm split join group go'.split(' '));
  /* a short word that is not the name of something every object has */
  const word = v => typeof v === 'string' && v.length < 40 && !(v in {});
  function order(c) {
    const m = S(); if (!m || !m.cq || !c || !ACT.has(c.a)) return; const o = {}; for (const k in c) { if (!okKey(k)) continue; const v = c[k]; if (typeof v === 'number' && Number.isFinite(v) || word(v) || typeof v === 'boolean') o[k] = v; else if (Array.isArray(v) && v.length < 400 && v.every(q => typeof q === 'number' && Number.isFinite(q) || word(q))) o[k] = v; }
    if (o.a === 'build' && !D.canBuild(o.id) || o.a === 'card' && !m.p[3].q[o.i]) return; let er = ''; rec = true; try { er = D.cmd(3, o); } catch (e) { console.warn('order of the friend', o, e); er = 'That did not work'; } rec = false; asked = true; if (er) line.send({ e: er }); else if (o.a === 'gift') line.send({ m: 'gave' }); acc = RATE;
  }

  /* ---------- the guest ---------- */
  function arrive(o) {
    const m = S(), dep = o.dep; const e = new D.Body({ ...o, s: +o.s || 0 }); if (!e.st) e.st = {}; e.qx = e.x; e.qy = e.y; e.qt = 0; if (dep) e.dep = dep; m.ents.push(e); return e;
  }
  function begin(o) {
    const w = o.m; w.ents = []; Object.assign(w, { t: o.t, nid: 1, shots: o.s || [], pend: o.p || [], zones: o.z || [], ai: [0, 0, 0, 0, 0].map(() => ({ t: 1e9, o: 1e9, gr: [] })), sel: -1, res: null, watch: false, guest: 1, online: 1, played: [0, 0, 0, 0, 0] }); w.p.forEach(p => { p.sup = 0; }); Object.assign(w.cq, { hot: {}, mem: {}, tip: 0, v: 12, ai: [], tk: 0, jt: 1e9 });
    const m0 = D.S.m; D.S.m = w; for (const e of o.n) arrive(e); w.p[0].sup = o.w[0]; w.cq.sr = o.w[1]; D.S.m = m0; if (!D.begin(w)) { stop(); D.tell('map'); return; } news(null); D.S.paused = !!o.paused; D.show(); waiting = false;
  }
  function take(o) {
    const m = S(); if (o.all) return begin(o); if (!m || !m.guest || m.res) return; const by = new Map(m.ents.map(e => [e.id, e]));
    if (o.t != null) { const d = o.t - m.t; m.t += Math.abs(d) > 1 ? d : d * .25; }
    if (o.w) { const p = m.p[0]; p.sup = Math.abs(p.sup - o.w[0]) > .25 ? o.w[0] : p.sup + (o.w[0] - p.sup) * .3; m.cq.sr = o.w[1]; }
    for (const e of o.n || []) if (!by.has(e.id)) by.set(e.id, arrive(e));
    for (const [id, c] of o.d || []) { const e = by.get(id); if (!e) continue; for (const k in c) if (okKey(k)) e[k] = c[k] ?? undefined; if (!e.st) e.st = {}; }
    if (o.v) for (let i = 0; i < o.v.length; i += 3) { const e = by.get(o.v[i]); if (!e) continue; e.qx = o.v[i + 1] / 100; e.qy = o.v[i + 2] / 100; e.qt = RATE * 1.25; const d = Math.hypot(e.qx - e.x, e.qy - e.y); if (d > 6) { e.x = e.qx; e.y = e.qy; } }
    for (const l of [o.x, o.l]) if (l) { const s = new Set(l); for (const e of m.ents) if (s.has(e.id)) { if (l === o.x) e.hp = 0; } m.ents = m.ents.filter(e => !s.has(e.id)); }
    if (o.q) { const old = snap(m), { arms } = m.cq, sel = arms[0] ? arms[0].sel : 0; patch(m, o.q); if (m.cq.arms[0]) m.cq.arms[0].sel = sel; D.scan(m); news(old); }
    if (o.s) m.shots.push(...o.s); if (o.p) m.pend.push(...o.p); if (o.z) m.zones.push(...o.z);
    if (o.b) m.ban = o.b; for (const f of o.f || []) D.fx(f); for (const u of o.u || []) D.sfx(...u);
    if (o.e) D.say(String(o.e), 2.5); if (o.m === 'gave') D.say('Your partner has your gold', 3); else if (o.m === 'gift') D.say('Your partner sent you gold', 3); if (o.r) { m.held = o.held; m.late = o.late; D.end(); }
  }
  /* what the host's game tells its own player is worked out here from what changed */
  const snap = m => ({ own: m.cq.sites.map(q => q.own), hold: m.cq.sites.map(q => q.hold), war: m.cq.war, ping: m.cq.ping && m.cq.ping.t, joint: m.cq.joint && m.cq.joint.t, out: m.p.map(p => !!p.out), age: m.cq.age.slice(), ally: m.cq.sites.map(q => q.ally) });
  function news(a) { const m = S(); if (a && m) D.news(a, m); }
  const near = (a, b, v) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * Math.min(1, v);
  function guestStep(dt) {
    const m = S(), Q = m.cq; m.t += dt; D.index(m);
    for (const e of m.ents) {
      for (const k of TIMER) if (e[k] > 0) e[k] -= dt; e.calm = e.flash > 0 ? 0 : (e.calm || 0) + dt;
      if (e.qt > 0) { const k = Math.min(1, dt / e.qt), dx = (e.qx - e.x) * k, dy = (e.qy - e.y) * k, v = Math.hypot(dx, dy); e.qt -= dt; e.x += dx; e.y += dy; if (v > .002) { if (e.k === 't') { const a = Math.atan2(dy, dx); e.walk = (e.walk || 0) + v * 9; e.hd = near(e.hd || 0, a, dt * 6); if (!(e.atkT > 0)) e.face = Math.sign(dx) || e.face; } e.vx = dx / dt; e.vy = dy / dt; } } else if (e.vx || e.vy) e.vx = e.vy = 0;
      if (e.k === 't' && e.lock && e.tgt && !(e.qt > 0)) { const t = D.byId(e.tgt); if (t) { e.aim = Math.atan2(t.y - e.y, t.x - e.x); e.hd = near(e.hd || 0, e.aim, dt * 5); } }
    }
    for (const p of m.shots) { if (p.wait > 0) { p.wait -= dt; continue; } const t = D.byId(p.tid); if (t && t.hp > 0) { p.tx = t.x; p.ty = t.y; } const dx = p.tx - p.x, dy = p.ty - p.y, d = Math.hypot(dx, dy), st = p.v * dt; if (d <= st + .05) { p.done = 1; D.land(p); } else { p.x += dx / d * st; p.y += dy / d * st; } }
    m.shots = m.shots.filter(p => !p.done); for (const p of m.pend) p.t -= dt; m.pend = m.pend.filter(p => p.t > 0); for (const z of m.zones) { z.t -= dt; if (z.arm > 0) z.arm -= dt; } m.zones = m.zones.filter(z => z.t > 0);
    const P = m.p[0]; P.sup = Math.min(10, P.sup + (Q.sr || 0) * dt); m.p.forEach((q, s) => { if (q.out) return; q.gold += (Q.inc[s] || 0) * dt; if (q.pt > 0) q.pt -= dt; const R = Q.res[s]; if (R) R.t -= dt; }); for (const k in P.cd) if ((P.cd[k] -= dt) <= 0) delete P.cd[k]; if (m.ban && (m.ban.t -= dt) <= 0) m.ban = null;
    if ((Q.tk -= dt) <= 0) { Q.tk = .5; D.watch(m); }
  }
  /* an order of the guest: refused at once if it cannot work, else on its way to the host. What only this screen shows changes right away */
  function send(c) { const m = S(); if (!line || line.now !== 'open') return 'No connection to your friend'; const er = D.check(c); if (er) return er; D.mark(c); line.send({ c }); return ''; }

  /* ---------- the line ---------- */
  /* nothing that comes from outside may carry markup: names and messages end up on the page */
  const safe = v => typeof v === 'string' ? v.replace(/[<>&"'`]/g, '') : Array.isArray(v) ? v.map(safe) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).filter(([k]) => okKey(k) && !/[<>&"'`]/.test(k)).map(([k, q]) => [k, safe(q)])) : v;
  function hear(o) {
    if (!o || typeof o !== 'object') return; heard = performance.now(); o = safe(o); if (o.hi) return hello(o.hi); if (o.bye) return lost(true); if (o.pz != null) { D.pause(!!o.pz, true); return; }
    try { if (role === 'host') { if (o.c) order(o.c); } else take(o); } catch (e) { console.warn('from the other side', e); if (role === 'guest' && ++bad > 40) { bad = 0; stop(); D.tell('lost'); } }
  }
  let bad = 0, mine = null;
  function hello(h) {
    if (h.v !== VER || h.k !== D.key) { line.send({ hi: { v: VER, k: D.key, no: 1 } }); stop(); D.tell('version'); return; } if (h.no) { stop(); D.tell('version'); return; }
    if (role === 'host') { if (friend) return; friend = { f: D.isArmy(h.f) ? h.f : '', bar: Array.isArray(h.bar) ? h.bar.filter(k => typeof k === 'string').slice(0, 12) : null }; D.tell('ready'); } else { D.tell('open', h); }
  }
  function lost(bye) { const was = role; line = line && (line.close(), null); role = ''; friend = null; waiting = false; D.tell(bye ? 'bye' : 'lost', was); }
  function use(l, r) {
    stop(); line = l; role = r; bad = 0; heard = performance.now(); l.on(hear); l.state(s => { if (line !== l) return; if (s === 'open') { l.send({ hi: { v: VER, k: D.key, ...mine } }); if (r === 'guest') waiting = true; } else if (s === 'lost') lost(false); else if (s === 'failed') { stop(); D.tell('failed'); } }); return l;
  }
  function stop(bye) { if (line) { if (bye) line.send({ bye: 1 }); const l = line; line = null; setTimeout(() => l.close(), bye ? 250 : 0); } role = ''; friend = null; waiting = false; fxs = []; snd = []; hist = null; }
  setInterval(() => { if (line && line.now === 'open') line.send({ k: 1 }); }, 1000);
  return {
    async invite(me) { mine = me; const l = await window.EraLink.host(); return use(l, 'host'); }, async join(code, me) { mine = me; const l = await window.EraLink.join(code); return l && use(l, 'guest'); }, set mine(v) { mine = v; if (line && line.now === 'open' && role === 'guest') line.send({ hi: { v: VER, k: D.key, ...v } }); },
    get on() { return !!line && line.now === 'open'; }, get role() { return role; }, get friend() { return friend; }, get waiting() { return waiting; }, get rec() { return rec || role === 'host' && !!hist; }, get line() { return line; },
    /* seconds without a word from the other side. Their screen may be off, or the connection gone */
    get quiet() { return line && line.now === 'open' ? (performance.now() - heard) / 1000 : 0; },
    all, step, over, send, guestStep, stop, fx(o) { if (fxs.length < 90) { const q = plain(o), i = D.TEAM.indexOf(o.c); if (i === 0 || i === 3) q.c = D.TEAM[3 - i]; fxs.push(q); } }, sfx(...a) { if (snd.length < 30) snd.push(a.map(v => typeof v === 'number' ? r2(v) : v ?? null)); }, pause(v) { if (line) line.send({ pz: v ? 1 : 0 }); }, msg(t) { if (line) line.send({ m: t }); }
  };
};
