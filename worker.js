// 走遍美国地产棋 · online room server (Cloudflare Worker + Durable Objects)
//
//   wss://<host>/room/<CODE>?cid=<client id>&name=<nickname>   join room CODE (4 letters/digits)
//   anything else                                              the game page, from ./public
//
// Each room is one Durable Object. It relays messages between the people in the room and decides who the host is:
// the earliest joiner still connected. The host's device runs the game; the room keeps the host's latest state so a
// reconnecting player, or someone opening the link mid-game, catches up. A room forgets everything after 24 hours
// with nobody in it.

const MAX_MSG = 256 * 1024;   // a game state is a few KB; this is a generous ceiling
const MAX_PEOPLE = 12;        // four players plus some watchers
const IDLE_MS = 24 * 60 * 60 * 1000;

const clean = (s, n) => String(s || '').replace(/[^\p{L}\p{N}_ -]/gu, '').trim().slice(0, n);

import PAGE from './public/index.html';

// a cheap content hash of the page (FNV-1a), fixed for the lifetime of a deployment
const ETAG = (() => {
  let h = 0x811c9dc5;
  for (let i = 0; i < PAGE.length; i++) { h ^= PAGE.charCodeAt(i); h = Math.imul(h, 0x01000193); }
  return `W/"${(h >>> 0).toString(36)}-${PAGE.length.toString(36)}"`; // weak: Cloudflare keeps weak tags on HTML it rewrites
})();

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    const m = url.pathname.match(/^\/room\/([A-Z0-9]{4})$/);
    if (m) {
      if (req.headers.get('Upgrade') !== 'websocket') return new Response('Expected a WebSocket upgrade', { status: 426 });
      return env.ROOMS.get(env.ROOMS.idFromName(m[1])).fetch(req);
    }
    if (url.pathname === '/health') return new Response('ok');
    if (url.pathname === '/' || url.pathname === '/index.html') {
      // the page is a few hundred KB with its fonts inlined: browsers revalidate and get a 304 when nothing changed
      const headers = { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-cache', etag: ETAG };
      const seen = (req.headers.get('If-None-Match') || '').split(',').map((x) => x.trim().replace(/^W\//, ''));
      if (seen.includes(ETAG.replace(/^W\//, ''))) return new Response(null, { status: 304, headers });
      return new Response(req.method === 'HEAD' ? null : PAGE, { headers });
    }
    return new Response('Not found', { status: 404 });
  },
};

export class Room {
  constructor(state, env) {
    this.state = state;
    this.env = env;
  }

  // connected people, one per client id, in the order they first came
  async people(leaving) {
    const order = (await this.state.storage.get('order')) || [];
    const seen = new Map();
    for (const ws of this.state.getWebSockets()) {
      if (ws === leaving || ws.readyState !== 1) continue; // a connection being closed no longer counts
      const a = ws.deserializeAttachment();
      if (a && a.cid) seen.set(a.cid, a.name);
    }
    return order.filter((cid) => seen.has(cid)).map((cid) => ({ cid, name: seen.get(cid) }));
  }

  async announce(leaving) {
    const list = await this.people(leaving);
    const host = list.length ? list[0].cid : '';
    await this.state.storage.put('host', host);
    this.sendAll({ t: 'members', list, host });
    return host;
  }

  sendAll(msg, except) {
    const text = JSON.stringify(msg);
    for (const ws of this.state.getWebSockets()) {
      if (ws === except) continue;
      try { ws.send(text); } catch (e) { /* closing */ }
    }
  }

  async fetch(req) {
    const url = new URL(req.url);
    const cid = clean(url.searchParams.get('cid'), 24);
    const name = clean(url.searchParams.get('name'), 8) || '旅客';
    if (!cid) return new Response('Missing client id', { status: 400 });

    const pair = new WebSocketPair();
    const [client, server] = Object.values(pair);

    // the same person reconnecting replaces their old connection
    for (const ws of this.state.getWebSockets(cid)) { try { ws.close(4000, 'replaced'); } catch (e) { /* gone */ } }

    const order = (await this.state.storage.get('order')) || [];
    const live = new Set((await this.people()).map((p) => p.cid));
    if (!order.includes(cid)) {
      if (live.size >= MAX_PEOPLE) {
        this.state.acceptWebSocket(server, [cid]);
        server.send(JSON.stringify({ t: 'error', x: 'full' }));
        server.close(4001, 'full');
        return new Response(null, { status: 101, webSocket: client });
      }
      order.push(cid);
      await this.state.storage.put('order', order);
    }

    this.state.acceptWebSocket(server, [cid]);
    server.serializeAttachment({ cid, name });
    await this.announce();

    // catch the newcomer up: the game in progress, or the room's settings
    const snap = await this.state.storage.get('snap');
    const cfg = await this.state.storage.get('cfg');
    if (snap) server.send(JSON.stringify(Object.assign({ t: 'snap' }, snap)));
    else if (cfg) server.send(JSON.stringify({ t: 'cfg', cfg }));

    await this.state.storage.setAlarm(Date.now() + IDLE_MS);
    return new Response(null, { status: 101, webSocket: client });
  }

  async webSocketMessage(ws, data) {
    if (typeof data !== 'string' || data.length > MAX_MSG) return;
    let m;
    try { m = JSON.parse(data); } catch (e) { return; }
    const me = ws.deserializeAttachment();
    if (!me || !m || typeof m !== 'object') return;
    const host = await this.state.storage.get('host');
    const fromHost = me.cid === host;

    switch (m.t) {
      case 'ev': // what happened, and the new state: only the host's count
        if (!fromHost) return;
        await this.state.storage.put('snap', { st: m.st, seats: m.seats, seq: m.seq });
        this.sendAll(m, ws);
        break;
      case 'cfg':
        if (!fromHost) return;
        await this.state.storage.put('cfg', m.cfg);
        this.sendAll({ t: 'cfg', cfg: m.cfg }, ws);
        break;
      case 'reset': // the host took everyone back to the room
        if (!fromHost) return;
        await this.state.storage.delete('snap');
        this.sendAll({ t: 'reset' }, ws);
        break;
      case 'act': { // a guest's move goes to the host only
        const out = JSON.stringify({ t: 'act', a: m.a, seq: m.seq, from: me.cid });
        for (const h of this.state.getWebSockets(host)) { try { h.send(out); } catch (e) { /* closing */ } }
        break;
      }
    }
    await this.state.storage.setAlarm(Date.now() + IDLE_MS);
  }

  async webSocketClose(ws) {
    try { ws.close(1000, 'bye'); } catch (e) { /* already closed */ }
    await this.announce(ws);
  }

  async webSocketError(ws) {
    await this.announce(ws);
  }

  async alarm() {
    if (this.state.getWebSockets().length) await this.state.storage.setAlarm(Date.now() + IDLE_MS);
    else await this.state.storage.deleteAll();
  }
}
