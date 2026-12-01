// Vercel serverless function: passes beyondrepair.us through so it can open
// inside the portfolio's side panel (same job serve.py does locally).
const STORE = 'https://beyondrepair.us';
const DROP = new Set(['x-frame-options', 'content-security-policy', 'content-security-policy-report-only',
  'strict-transport-security', 'content-encoding', 'content-length', 'transfer-encoding', 'connection', 'alt-svc']);
const TEXT = ['text/html', 'javascript', 'json', 'text/css'];

module.exports = async (req, res) => {
  let path = (req.query.p || '/');
  if (path.startsWith('/br')) path = path.slice(3) || '/';
  if (path.startsWith('/__probe')) { res.setHeader('X-BR-Proxy', '1'); res.status(204).end(); return; }
  const qs = req.url.includes('?') ? req.url.slice(req.url.indexOf('?')).replace(/([?&])p=[^&]*&?/, '$1').replace(/[?&]$/, '') : '';
  const headers = { ...req.headers }; ['host', 'accept-encoding', 'origin', 'referer', 'connection'].forEach(h => delete headers[h]);
  let body;
  if (req.method === 'POST') body = await new Promise(r => { const c = []; req.on('data', d => c.push(d)); req.on('end', () => r(Buffer.concat(c))); });
  const r = await fetch(STORE + path + qs, { method: req.method, headers, body, redirect: 'manual' });
  r.headers.forEach((v, k) => {
    if (DROP.has(k) || k === 'set-cookie') return;
    res.setHeader(k, k === 'location' ? v.replace(STORE, '/br') : v);
  });
  const cookies = r.headers.getSetCookie ? r.headers.getSetCookie() : [];
  if (cookies.length) res.setHeader('set-cookie', cookies.map(c => c.replace(/;\s*domain=[^;]+/i, '')));
  const ct = r.headers.get('content-type') || '';
  let buf = Buffer.from(await r.arrayBuffer());
  if (TEXT.some(t => ct.includes(t))) {
    let s = buf.toString('utf8')
      .split('https://beyondrepair.us/').join('/br/').split('https://beyondrepair.us"').join('/br/"')
      .split('https:\/\/beyondrepair.us\/').join('\/br\/').split('//beyondrepair.us/').join('/br/');
    if (ct.includes('text/html')) s = s.replace(/(href|action)="\/"/g, '$1="/br/"');
    buf = Buffer.from(s);
  }
  res.status(r.status).send(buf);
};
