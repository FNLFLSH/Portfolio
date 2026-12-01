# Local preview server for the portfolio.
#  - Serves this folder with caching off, so edits show on a normal reload.
#  - Passes beyondrepair.us through at /br/ so the live store can open inside the
#    side panel (Shopify forbids embedding it directly). Any request for a file
#    that doesn't exist here (the store's own /cart.js, /cdn/..., etc.) is
#    forwarded to the store too.
import http.server, os, re, time, threading, urllib.request, urllib.error

CACHE, LOCK = {}, threading.Lock()   # store assets (/cdn/...) fetched once and reused
LOG = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'proxy-errors.log')

ROOT = os.path.dirname(os.path.abspath(__file__))
STORE = 'https://beyondrepair.us'
HOP = {'connection', 'keep-alive', 'transfer-encoding', 'content-encoding', 'content-length',
       'x-frame-options', 'content-security-policy', 'content-security-policy-report-only',
       'strict-transport-security', 'alt-svc'}
TEXT = ('text/html', 'javascript', 'json', 'text/css')

def rewrite(body, ctype):
    s = body.decode('utf-8', 'replace')
    s = s.replace('https://beyondrepair.us/', '/br/').replace('https://beyondrepair.us"', '/br/"')
    s = s.replace('https:\\/\\/beyondrepair.us\\/', '\\/br\\/').replace('//beyondrepair.us/', '/br/')
    if 'text/html' in ctype:
        s = re.sub(r'(href|action)="/"', r'\1="/br/"', s)
    return s.encode('utf-8')

class Handler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *a, **k): super().__init__(*a, directory=ROOT, **k)

    def end_headers(self):
        self.send_header('Cache-Control', 'no-store')
        super().end_headers()

    def is_local(self):
        p = self.path.split('?')[0]
        if p.startswith('/br/') or p == '/br': return False
        fs = self.translate_path(p)
        return p == '/' or os.path.exists(fs)

    def do_GET(self):
        if self.path.startswith('/br/__probe'):
            self.send_response(204); self.send_header('X-BR-Proxy', '1'); self.end_headers(); return
        if self.is_local(): return super().do_GET()
        self.proxy('GET')

    def do_HEAD(self):
        if self.is_local(): return super().do_HEAD()
        self.proxy('HEAD')

    def do_POST(self): self.proxy('POST')

    def proxy(self, method):
        path = self.path[3:] if self.path.startswith('/br') else self.path
        if not path.startswith('/'): path = '/' + path
        body = self.rfile.read(int(self.headers.get('Content-Length') or 0)) if method == 'POST' else None
        hdrs = {k: v for k, v in self.headers.items() if k.lower() not in ('host', 'accept-encoding', 'origin', 'referer', 'connection')}
        hdrs['Accept-Encoding'] = 'identity'
        hdrs.setdefault('User-Agent', 'Mozilla/5.0')
        cacheable = method == 'GET' and ('/cdn/' in path or path.endswith(('.js', '.css', '.woff2', '.png', '.jpg', '.webp', '.svg', '.glb')))
        with LOCK: hit = CACHE.get(path) if cacheable else None
        if hit: return self.reply(*hit)
        for attempt in range(2):
            req = urllib.request.Request(STORE + path, data=body, method=method, headers=hdrs)
            try:
                r = urllib.request.urlopen(req, timeout=20)
            except urllib.error.HTTPError as e:
                r = e
            except Exception as e:
                self.send_error(502, str(e)); return
            code = r.status if hasattr(r, 'status') else r.code
            if code == 429 and attempt == 0:      # store asked us to slow down: wait briefly, retry once
                time.sleep(min(float(r.headers.get('Retry-After') or 1.5), 3)); continue
            break
        data = r.read() if method != 'HEAD' else b''
        ctype = r.headers.get('Content-Type', '')
        if data and any(t in ctype for t in TEXT): data = rewrite(data, ctype)
        if code >= 400:
            with open(LOG, 'a') as f: f.write(f'{time.strftime("%H:%M:%S")} {code} {method} {path}' + '\n')
        if cacheable and code == 200:
            with LOCK: CACHE[path] = (code, list(r.headers.items()), data)
        self.reply(code, list(r.headers.items()), data)

    def reply(self, code, headers, data):
        self.send_response(code)
        for k, v in headers:
            kl = k.lower()
            if kl in HOP: continue
            if kl == 'set-cookie': v = re.sub(r';\s*domain=[^;]+', '', v, flags=re.I)
            if kl == 'location': v = v.replace(STORE, '/br')
            self.send_header(k, v)
        self.send_header('Content-Length', str(len(data)))
        self.end_headers()
        if data: self.wfile.write(data)

    def log_message(self, *a): pass

if __name__ == '__main__':
    print('Serving on http://localhost:8765  (Ctrl+C to stop)')
    http.server.ThreadingHTTPServer(('127.0.0.1', 8765), Handler).serve_forever()
