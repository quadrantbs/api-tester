# API Tester

A small Postman-like client for building, sending, and saving API requests, right from the browser.

## Features
- Request builder: method, URL, headers, auth (Basic API key / Bearer), JSON body.
- Response viewer with status and pretty-printed body.
- Collections: save requests into a collection (localStorage), reload, rename, delete.
- Same-origin proxy (`POST /api/proxy`) to avoid CORS. Requests to localhost/private networks are rejected.

## Running locally
```
node server.js
```
Then open http://localhost:8000.

## Deploying to Cloudflare Workers
1. Push this repo to GitHub.
2. In the Cloudflare dashboard → **Compute (Workers)** → **Create** → **Connect to Git** → select this repo.
3. Cloudflare automatically detects `wrangler.toml` and deploys `worker.js` along with the static assets.
4. Open the `*.workers.dev` URL (or a custom domain) — the Send button works right away.

Every `git push` to the connected branch triggers an automatic re-deploy.
