function makePeerLobby(PeerCtor, opts = {}) {
  const dbg = opts.log || (() => {});
  const isHostMode = opts.isHost || (() => typeof NET !== 'undefined' && NET.mode === 'host');
  function makeRoom(name, asHost) {
    const hostId = name; // e.g. lic-abcd
    let peer = null, myId = null, closed = false, mine = Object.freeze({}), dirty = false, connected = false;
    const conns = new Map();     // host: peerId -> DataConnection; client: 'host' -> conn
    const remote = new Map();    // peerId -> {presence, updatedAt}
    const listeners = new Set(), connL = new Set();
    let prevSet = new Map(), snap = Object.freeze([]), pending = false, retryT = null;
    const mk = (id, presence, updatedAt) => Object.freeze({peer: id, by: null, isMe: id === myId, sameTab: id === myId, kind: 'viewer', guest: false, presence, updatedAt});
    function rebuild() {
      const list = [mk(myId || 'me', mine, Date.now())];
      for (const [id, v] of remote) list.push(v.obj || (v.obj = mk(id, v.presence, v.updatedAt)));
      const out = list.map(x => { const o = prevSet.get(x.peer); return o && o.presence === x.presence ? o : x; });
      const joined = out.filter(x => !prevSet.has(x.peer)), left = [...prevSet.values()].filter(x => !out.some(y => y.peer === x.peer)), updated = out.filter(x => prevSet.has(x.peer) && prevSet.get(x.peer) !== x);
      prevSet = new Map(out.map(x => [x.peer, x])); snap = Object.freeze(out);
      return {peers: snap, joined, left, updated};
    }
    function notify() { if (pending) return; pending = true; setTimeout(() => { pending = false; if (closed) return; const c = rebuild(); for (const f of listeners) try { f(c); } catch (e) { console.error(e); } }, 0); }
    function setConnected(v) { if (connected === v) return; connected = v; for (const f of connL) try { f(v); } catch (e) {} }
    function setRemote(id, raw) {
      if (!id || id === myId) return;
      const v = remote.get(id);
      if (v && v.raw === raw) return;
      let pr; try { pr = Object.freeze(JSON.parse(raw)); } catch (e) { return; }
      remote.set(id, {raw, presence: pr, updatedAt: Date.now()}); notify();
    }
    function dropRemote(id) { if (remote.delete(id)) notify(); }
    const sendTo = (c, m) => { try { if (c && c.open) c.send(m); } catch (e) {} };
    // host: relay a peer's presence to every other client
    function relay(fromId, raw, except) { for (const [id, c] of conns) if (id !== except) sendTo(c, {k: 'p', id: fromId, raw}); }
    function onData(c, fromId, m) {
      if (!m || typeof m !== 'object' || closed) return;
      if (asHost) {
        if (m.k === 'p' && typeof m.raw === 'string' && m.raw.length < 6000) { setRemote(fromId, m.raw); relay(fromId, m.raw, fromId); }
      } else {
        if (m.k === 'p' && typeof m.raw === 'string' && m.raw.length < 6000) setRemote(String(m.id), m.raw);
        else if (m.k === 'bye') dropRemote(String(m.id));
        else if (m.k === 'all' && Array.isArray(m.list)) for (const [id, raw] of m.list) setRemote(String(id), raw);
      }
    }
    function hostAccept(c) {
      if (closed) { try { c.close(); } catch (e) {} return; }
      const id = c.peer; dbg('host: incoming ' + id);
      c.on('open', () => { dbg('host: conn open ' + id);
        const old = conns.get(id); if (old && old !== c) try { old.close(); } catch (e) {}
        conns.set(id, c);
        // the newcomer gets the host and everyone already here
        const list = [[myId, JSON.stringify(mine)]]; for (const [rid, v] of remote) if (rid !== id) list.push([rid, v.raw]);
        sendTo(c, {k: 'all', list});
      });
      c.on('data', m => onData(c, id, m));
      const gone = () => { if (conns.get(id) !== c) return; conns.delete(id); dropRemote(id); for (const [, o] of conns) sendTo(o, {k: 'bye', id}); };
      c.on('close', gone); c.on('error', gone);
    }
    function clientConnect() {
      if (closed || !peer || peer.destroyed) return;
      const c = peer.connect(hostId, {reliable: true, serialization: 'json'}); dbg('client: connecting');
      c.on('iceStateChanged', st => dbg('client: ice ' + st));
      c.on('open', () => { dbg('client: conn open'); conns.set('host', c); setConnected(true); sendTo(c, {k: 'p', raw: JSON.stringify(mine)}); });
      c.on('data', m => onData(c, 'host', m));
      const gone = () => { if (conns.get('host') !== c) return; conns.delete('host'); for (const id of [...remote.keys()]) remote.delete(id); notify(); setConnected(false); scheduleRetry(); };
      c.on('close', gone); c.on('error', gone);
    }
    function scheduleRetry() { if (closed || retryT) return; retryT = setTimeout(() => { retryT = null; if (!conns.get('host')) clientConnect(); }, 2500); }
    function send() {
      if (closed) return; const raw = JSON.stringify(mine);
      if (asHost) relay(myId, raw, null); else sendTo(conns.get('host'), {k: 'p', raw});
    }
    const tick = setInterval(() => { if (dirty) { dirty = false; send(); } }, 33);
    const ready = new Promise((resolve, reject) => {
      peer = asHost ? new PeerCtor(hostId, {debug: 0}) : new PeerCtor(undefined, {debug: 0});
      let opened = false;
      peer.on('open', id => {
        opened = true; myId = id; notify();
        if (asHost) { setConnected(true); peer.on('connection', hostAccept); } else clientConnect();
        resolve();
      });
      peer.on('disconnected', () => { if (!closed && !peer.destroyed) setTimeout(() => { try { peer.reconnect(); } catch (e) {} }, 1000); });
      peer.on('error', err => {
        const t = err && err.type; dbg((asHost ? 'host' : 'client') + ': error ' + t + ' ' + (err && err.message));
        if (!opened) { reject({code: t === 'unavailable-id' ? 'taken' : t || 'offline', message: String(err && err.message || err)}); return; }
        if (t === 'peer-unavailable' && !asHost) scheduleRetry();
      });
      setTimeout(() => { if (!opened) reject({code: 'timeout', message: 'could not reach the matchmaking server'}); }, 15000);
    });
    const R = {
      name,
      presence(patch) {
        const next = {...mine}; for (const [k, v] of Object.entries(patch || {})) { if (v === null) delete next[k]; else next[k] = v; }
        const n = new TextEncoder().encode(JSON.stringify(next)).length;
        if (n > 5800) return Promise.reject({code: 'invalid_argument', message: 'presence too large: ' + n});
        mine = Object.freeze(JSON.parse(JSON.stringify(next))); dirty = true; notify(); return Promise.resolve();
      },
      peers: () => snap,
      onPeers(f) { listeners.add(f); notify(); return () => listeners.delete(f); },
      emit() { return Promise.reject({code: 'not_permitted'}); }, on() { return () => {}; },
      connected: () => connected && !closed,
      onConnection(f) { connL.add(f); setTimeout(() => f(connected && !closed), 0); return () => connL.delete(f); },
      leave() {
        closed = true; clearInterval(tick); if (retryT) clearTimeout(retryT);
        for (const [, c] of conns) try { c.close(); } catch (e) {} conns.clear();
        listeners.clear(); connL.clear(); try { peer && peer.destroy(); } catch (e) {}
        return Promise.resolve();
      },
    };
    return ready.then(() => R, e => { R.leave(); throw e; });
  }
  return {
    join: async (name, o) => {
      if (!/^[a-z0-9][a-z0-9_.-]{0,47}$/.test(name)) throw {code: 'invalid_argument'};
      return makeRoom(name, o && 'host' in o ? !!o.host : isHostMode());
    },
    presence: () => Promise.resolve(), peers: () => [], onPeers: () => () => {}, connected: () => true,
    onConnection: f => { setTimeout(() => f(true), 0); return () => {}; },
  };
}
window.makePeerLobby = makePeerLobby;
if (!window.claude && window.Peer) window.claude = {use: async n => n === 'room' ? makePeerLobby(window.Peer) : null};
