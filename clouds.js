/* The clouds over a Conquest map: what a player can see. The land starts covered. Troops and bases push the clouds away around them, and where
   nobody has looked for a while they slowly drift back.

   EraClouds(W, H) returns
     look(t, x, y, r)   somebody sees everything within r of (x, y) at time t
     at(x, y, t)        how clear it is there: 1 clear, 0 covered
     known(x, y)        has anybody ever been there
     ease(t, dt)        moves the picture (v) towards what is seen now. True when it changed
     v, seen, nx, ny, C the picture: one number (0 to 1) for every C x C tiles, and whether each was ever seen
     hold               seconds until the clouds start to come back (fade: how long that takes)
     pack(t), load(text, t) for a saved match */
(root => {
const HOLD = 22, FADE = 26;
function EraClouds(W, H) {
  const C = 2, nx = Math.ceil(W / C) + 1, ny = Math.ceil(H / C) + 1, N = nx * ny, last = new Float32Array(N).fill(-1e6), v = new Float32Array(N), seen = new Uint8Array(N);
  const goal = (i, t) => { const a = t - last[i] - o.hold; return a <= 0 ? 1 : a >= FADE ? 0 : 1 - a / FADE };
  const o = {
    C, nx, ny, v, seen, hold: HOLD, fade: FADE,
    look(t, x, y, r) {
      const q = r / C, a = x / C, b = y / C, j1 = Math.min(ny - 1, Math.floor(b + q)); for (let j = Math.max(0, Math.ceil(b - q)); j <= j1; j++) { const w = Math.sqrt(q * q - (j - b) * (j - b)), i1 = Math.min(nx - 1, Math.floor(a + w)); for (let i = Math.max(0, Math.ceil(a - w)); i <= i1; i++) { last[j * nx + i] = t; seen[j * nx + i] = 1 } } },
    at(x, y, t) { const i = Math.max(0, Math.min(nx - 1, Math.round(x / C))), j = Math.max(0, Math.min(ny - 1, Math.round(y / C))); return goal(j * nx + i, t) },
    known(x, y) { return !!seen[Math.max(0, Math.min(ny - 1, Math.round(y / C))) * nx + Math.max(0, Math.min(nx - 1, Math.round(x / C)))] },
    ease(t, dt) { const k = Math.min(1, dt * 3.2); let ch = false; for (let i = 0; i < N; i++) { const g = goal(i, t), d = g - v[i]; if (d > .004 || d < -.004) { v[i] += d * k; ch = true } else if (d) { v[i] = g; ch = true } } return ch },
    /* one letter for every spot: how long ago it was seen */
    pack(t) { let s = ''; for (let i = 0; i < N; i++) s += String.fromCharCode(seen[i] ? 35 + Math.max(0, Math.min(80, Math.round(t - last[i]))) : 33); return s },
    load(s, t) { if (typeof s !== 'string' || s.length !== N) return false; for (let i = 0; i < N; i++) { const c = s.charCodeAt(i); if (c >= 35) { seen[i] = 1; last[i] = t - (c - 35); v[i] = goal(i, t) } } return true }
  };
  return o;
}
root.EraClouds = EraClouds;
})(typeof window === 'undefined' ? globalThis : window);
