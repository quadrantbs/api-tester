// Cloudflare Worker entry point.
// Serves static assets and proxies arbitrary requests via POST /api/proxy
// to avoid browser CORS. Localhost/private targets are rejected so this
// can't be used to reach internal services.
export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.pathname === '/api/proxy' && request.method === 'POST') {
      const { method, url: targetUrl, headers, body } = await request.json();

      let target;
      try {
        target = new URL(targetUrl);
      } catch (e) {
        return jsonResponse({ error: 'Invalid target URL' }, 400);
      }

      if (!/^https?:$/.test(target.protocol) || isPrivateHost(target.hostname)) {
        return jsonResponse({ error: 'Target URL is not allowed' }, 400);
      }

      const upstreamRes = await fetch(target.toString(), {
        method: method || 'GET',
        headers: headers || {},
        body: method && method !== 'GET' && body !== undefined ? JSON.stringify(body) : undefined,
      });

      const text = await upstreamRes.text();
      return jsonResponse(
        { status: upstreamRes.status, statusText: upstreamRes.statusText, body: text },
        200
      );
    }

    return env.ASSETS.fetch(request);
  },
};

function isPrivateHost(hostname) {
  const lower = hostname.toLowerCase();
  if (lower === 'localhost' || lower.endsWith('.local') || lower.endsWith('.internal')) return true;
  if (lower === '0.0.0.0' || lower === '::' || lower === '::1' || lower === '[::1]') return true;
  if (/^127\./.test(lower)) return true;
  if (/^10\./.test(lower)) return true;
  if (/^192\.168\./.test(lower)) return true;
  if (/^172\.(1[6-9]|2\d|3[01])\./.test(lower)) return true;
  if (/^169\.254\./.test(lower)) return true;
  return false;
}

function jsonResponse(obj, status) {
  return new Response(JSON.stringify(obj), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}
