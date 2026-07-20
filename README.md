# API Tester

Client kecil ala Postman untuk bikin, mengirim, dan menyimpan request API langsung dari browser.

## Fitur
- Request builder: method, URL, headers, auth (Basic API key / Bearer), body JSON.
- Response viewer dengan status dan body yang di-pretty-print.
- Collections: simpan request ke collection (localStorage), load ulang, rename, hapus.
- Proxy same-origin (`POST /api/proxy`) supaya tidak kena CORS. Target ke localhost/jaringan privat ditolak.

## Menjalankan lokal
```
node server.js
```
Lalu buka http://localhost:8000.

## Deploy ke Cloudflare Workers
```
npx wrangler deploy
```
