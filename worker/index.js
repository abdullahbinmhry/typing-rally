import { game } from './game.js';

const types = { '/': 'text/html', '/style.css': 'text/css', '/app.js': 'text/javascript', '/texts.js': 'text/javascript', '/applause.js': 'text/javascript', '/solo.js': 'text/javascript', '/typing.js': 'text/javascript' };
const change = result => !!result.meta.changes;

function repository(binding) {
  return {
    read: (pin, now) => binding.prepare('SELECT revision, data FROM rooms WHERE pin=? AND expires>?').bind(pin, now).first(),
    async prune(now) {
      await binding.prepare('DELETE FROM rooms WHERE expires<=?').bind(now).run();
    },
    async insert(pin, expires, data) {
      return change(await binding.prepare('INSERT OR IGNORE INTO rooms (pin, expires, data) VALUES (?, ?, ?)')
        .bind(pin, expires, data).run());
    },
    async save(pin, revision, data) {
      return change(await binding.prepare('UPDATE rooms SET data=?, revision=revision+1 WHERE pin=? AND revision=?')
        .bind(data, pin, revision).run());
    }
  };
}

function qrImage(value) {
  const code = new QRCode(-1, 1);
  code.addData(value);
  code.make();
  const size = code.getModuleCount();
  let squares = '';
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) if (code.isDark(y, x)) squares += `M${x + 4},${y + 4}h1v1h-1z`;
  }
  return new Response(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size + 8} ${size + 8}" shape-rendering="crispEdges"><rect width="100%" height="100%" fill="white"/><path fill="#14283e" d="${squares}"/></svg>`, {
    headers: { 'content-type': 'image/svg+xml', 'cache-control': 'public, max-age=86400' }
  });
}

export default {
  async fetch(request, env) {
    const receivedAt = Date.now();
    const url = new URL(request.url);
    if (request.method === 'GET') {
      if (Object.hasOwn(assets, url.pathname)) {
        return new Response(assets[url.pathname], { headers: {
          'content-type': types[url.pathname] + '; charset=utf-8',
          'content-security-policy': "default-src 'self'; frame-ancestors 'self'; base-uri 'none'; form-action 'self'",
          'x-content-type-options': 'nosniff'
        } });
      }
      const qr = url.pathname.match(/^\/qr\/(\d{6})$/);
      if (qr) return qrImage(url.origin + '/?pin=' + qr[1]);
    }
    const route = url.pathname.match(/^\/api\/(?:(create)|(\d{6})\/(state|join|start|submit|close|lock|remove|end))$/);
    if (route) {
      const response = await game(request, repository(env.DB), route[1] || route[3], route[2], receivedAt);
      response.headers.set('cache-control', 'no-store');
      return response;
    }
    return new Response('Not found', { status: 404 });
  }
};
