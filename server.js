// Simple local proxy to bypass browser CORS for arbitrary API requests.
// Run: node server.js
// Then open http://localhost:8000 and use the Send button.
const http = require('http');
const fs = require('fs');
const path = require('path');
const net = require('net');

const PORT = process.env.PORT || 8000;

const MIME = {
  '.html': 'text/html',
  '.css': 'text/css',
  '.js': 'application/javascript',
};

// Block targets that point at localhost/private networks so the proxy
// can't be used to poke at internal services.
function isPrivateHost(hostname) {
  const lower = hostname.toLowerCase();
  if (lower === 'localhost' || lower.endsWith('.local') || lower.endsWith('.internal')) return true;
  if (net.isIP(lower)) {
    if (lower === '0.0.0.0' || lower === '::' || lower === '::1') return true;
    if (/^127\./.test(lower)) return true;
    if (/^10\./.test(lower)) return true;
    if (/^192\.168\./.test(lower)) return true;
    if (/^172\.(1[6-9]|2\d|3[01])\./.test(lower)) return true;
    if (/^169\.254\./.test(lower)) return true;
    if (/^f[cd]/.test(lower)) return true; // fc00::/7
  }
  return false;
}

function serveStatic(req, res) {
  const filePath = req.url === '/' ? '/index.html' : req.url.split('?')[0];
  const fullPath = path.join(__dirname, filePath);

  if (!fullPath.startsWith(__dirname)) {
    res.writeHead(403);
    res.end('Forbidden');
    return;
  }

  fs.readFile(fullPath, (err, data) => {
    if (err) {
      res.writeHead(404);
      res.end('Not found');
      return;
    }
    const ext = path.extname(fullPath);
    res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
    res.end(data);
  });
}

function sendJson(res, status, obj) {
  res.writeHead(status, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify(obj));
}

function proxyRequest(req, res) {
  let raw = '';
  req.on('data', (chunk) => (raw += chunk));
  req.on('end', async () => {
    let parsed;
    try {
      parsed = JSON.parse(raw);
    } catch (e) {
      sendJson(res, 400, { error: 'Invalid JSON in proxy request' });
      return;
    }

    const { method, url: targetUrl, headers, body } = parsed;

    let target;
    try {
      target = new URL(targetUrl);
    } catch (e) {
      sendJson(res, 400, { error: 'Invalid target URL' });
      return;
    }

    if (!/^https?:$/.test(target.protocol) || isPrivateHost(target.hostname)) {
      sendJson(res, 400, { error: 'Target URL is not allowed' });
      return;
    }

    try {
      const upstreamRes = await fetch(target.toString(), {
        method: method || 'GET',
        headers: headers || {},
        body: method && method !== 'GET' && body !== undefined ? JSON.stringify(body) : undefined,
      });

      const text = await upstreamRes.text();
      sendJson(res, 200, { status: upstreamRes.status, statusText: upstreamRes.statusText, body: text });
    } catch (err) {
      sendJson(res, 502, { error: 'Proxy request failed', detail: err.message });
    }
  });
}

const server = http.createServer((req, res) => {
  if (req.method === 'POST' && req.url === '/api/proxy') {
    proxyRequest(req, res);
    return;
  }
  serveStatic(req, res);
});

server.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}`);
});
