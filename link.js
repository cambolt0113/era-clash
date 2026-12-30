/* A direct line between two players, without a server or an account (WebRTC data channel). EraLink.host() makes an invite code, EraLink.join(code) makes the reply to it, and accept(reply) on the first side opens the line. Codes are short because they hold only what the two browsers need to find and trust each other: a name, a password, a fingerprint and a few addresses. They work once.
 A line has send(object), on(message => …), state(s => …) with 'open', 'lost' or 'failed', full() (the other side is not keeping up) and close(). Big messages are cut into pieces */
(function () {
  const ICE = [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun.cloudflare.com:3478'] }], PIECE = 15000, MARK = 0xE5;
  const RTC = () => window.RTCPeerConnection, b64 = a => btoa(String.fromCharCode(...a)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''), un64 = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
  const sum = a => a.reduce((v, b) => (v * 31 + b) & 255, 7);
  /* from the long text of the browser to a short code */
  function pack(sdp, answer) {
    const get = k => (sdp.match(new RegExp('a=' + k + ':(.+)')) || [])[1].trim(), str = s => [s.length, ...[...s].map(c => c.charCodeAt(0))], out = [MARK, answer ? 1 : 0, ...str(get('ice-ufrag')), ...str(get('ice-pwd'))];
    out.push(...get('fingerprint').split(' ')[1].split(':').map(h => parseInt(h, 16)));
    const seen = new Set(), list = [];
    for (const m of sdp.matchAll(/a=candidate:(.+)/g)) {
      const p = m[1].trim().split(' '), ip = p[4], port = +p[5], pub = p[7] === 'srflx' ? 8 : 0, key = ip + ' ' + port; if (p[2].toLowerCase() !== 'udp' || p[1] !== '1' || seen.has(key) || p[7] === 'relay') continue; seen.add(key);
      const v4 = /^(\d+)\.(\d+)\.(\d+)\.(\d+)$/.exec(ip), md = /^([0-9a-f-]{36})\.local$/.exec(ip), a = v4 ? [pub, ...v4.slice(1).map(Number)] : md ? [pub | 1, ...md[1].replace(/-/g, '').match(/../g).map(h => parseInt(h, 16))] : [pub | 2, ...str(ip)];
      list.push([pub ? 0 : 1, [...a, port >> 8, port & 255]]);
    }
    list.sort((a, b) => a[0] - b[0]); const l = list.slice(0, 7); out.push(l.length, ...l.flatMap(q => q[1]));
    /* apps that turn text into links leave out a dash at the end, so a code never ends with one */
    for (;;) { const c = b64([...out, sum(out)]); if (/\w$/.test(c) && !c.endsWith('_')) return c; out.push(out.length & 255); }
  }
  function unpack(code) {
    let a; try { a = [...un64(code)]; } catch { return null; } if (a.length < 60 || a[0] !== MARK || sum(a.slice(0, -1)) !== a[a.length - 1]) return null;
    let i = 1; const n = () => a[i++], str = () => { const l = n(), s = String.fromCharCode(...a.slice(i, i + l)); i += l; return s; }, hex = k => a.slice(i, i += k).map(b => b.toString(16).padStart(2, '0'));
    const answer = n() === 1, ufrag = str(), pwd = str(), fp = hex(32).join(':').toUpperCase(), c = []; if (!/^[\w+/]+$/.test(ufrag + pwd)) return null;
    for (let k = n(); k > 0; k--) {
      const t = n(), pub = t & 8; let ip; if ((t & 3) === 0) { ip = a.slice(i, i + 4).join('.'); i += 4; } else if ((t & 3) === 1) { const h = hex(16).join(''); ip = h.replace(/^(.{8})(.{4})(.{4})(.{4})(.{12})$/, '$1-$2-$3-$4-$5') + '.local'; } else ip = str(); const port = n() << 8 | n();
      if (!/^[\w.:-]+$/.test(ip)) return null; c.push(`a=candidate:${c.length + 1} 1 udp ${(pub ? 1694498815 : 2130706431) - c.length * 256} ${ip} ${port} typ ${pub ? 'srflx raddr 0.0.0.0 rport 0' : 'host'}`);
    }
    return { answer, sdp: ['v=0', 'o=- 4611731400430051336 2 IN IP4 127.0.0.1', 's=-', 't=0 0', 'a=group:BUNDLE 0', 'm=application 9 UDP/DTLS/SCTP webrtc-datachannel', 'c=IN IP4 0.0.0.0', 'a=ice-ufrag:' + ufrag, 'a=ice-pwd:' + pwd, 'a=fingerprint:sha-256 ' + fp, 'a=setup:' + (answer ? 'active' : 'actpass'), 'a=mid:0', 'a=sctp-port:5000', 'a=max-message-size:262144', ...c, 'a=end-of-candidates', ''].join('\r\n') };
  }
  /* all addresses are known, or it takes too long to find more */
  const ready = pc => new Promise(ok => { if (pc.iceGatheringState === 'complete') return ok(); const t = setTimeout(ok, 3500); pc.addEventListener('icegatheringstatechange', () => { if (pc.iceGatheringState === 'complete') { clearTimeout(t); ok(); } }); });
  function line(pc) {
    let dc = null, hear = () => {}, tell = () => {}, part = '', now = '', gone = false; const early = [];
    const set = s => { if (now !== s && !gone) { now = s; tell(s); } }, L = {
      use(d) { dc = d; d.onopen = () => set('open'); d.onclose = () => set('lost'); d.onmessage = e => { const s = String(e.data); part += s.slice(1); if (s[0] === '+') return; const t = part; part = ''; let o; try { o = JSON.parse(t); } catch { return; } if (hear) hear(o); else early.push(o); }; if (d.readyState === 'open') set('open'); },
      send(o) { if (!dc || dc.readyState !== 'open') return false; const s = JSON.stringify(o); try { for (let i = 0; i < s.length; i += PIECE) dc.send((i + PIECE < s.length ? '+' : '.') + s.slice(i, i + PIECE)); } catch { return false; } return true; },
      full: () => !!dc && dc.bufferedAmount > 400000, on(f) { hear = f; }, state(f) { tell = f; if (now) f(now); }, get now() { return now; }, close() { gone = true; try { if (dc) dc.close(); pc.close(); } catch {} }
    };
    pc.onconnectionstatechange = () => { if (pc.connectionState === 'failed') set(now === 'open' ? 'lost' : 'failed'); }; return L;
  }
  /* the code inside whatever was pasted: the code alone, a link, or a whole message around it */
  const find = t => (String(t || '').match(/[A-Za-z0-9_-]{80,}/g) || []).find(c => unpack(c)) || '';
  window.EraLink = {
    ok: () => !!RTC(), find, kind: c => { const u = unpack(c); return u ? u.answer ? 'reply' : 'invite' : ''; },
    async host() {
      const pc = new (RTC())({ iceServers: ICE }), L = line(pc); L.use(pc.createDataChannel('era')); await pc.setLocalDescription(await pc.createOffer()); await ready(pc); L.code = pack(pc.localDescription.sdp, false);
      L.accept = async c => { const u = unpack(find(c)); if (!u || !u.answer) return false; await pc.setRemoteDescription({ type: 'answer', sdp: u.sdp }); return true; }; return L;
    },
    async join(c) {
      const u = unpack(find(c)); if (!u || u.answer) return null; const pc = new (RTC())({ iceServers: ICE }), L = line(pc); pc.ondatachannel = e => L.use(e.channel); await pc.setRemoteDescription({ type: 'offer', sdp: u.sdp }); await pc.setLocalDescription(await pc.createAnswer()); await ready(pc); L.code = pack(pc.localDescription.sdp, true); return L;
    }
  };
})();
