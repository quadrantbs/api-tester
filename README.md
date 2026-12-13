# API Tester

Build a request in the browser, inspect the response, and save the request in a collection for the next test.

## Explore without an API

Select **Local demo** and edit the JSON for **Add a book**. Run the example to see a simulated `201`. Remove the title to try `422`, or break the JSON syntax to see `400`. **List books** returns a fixed collection. These examples never call the proxy or save a book.

![Local API example showing a JSON request and its simulated response](docs/preview.jpg)

Choose **Live request** to return to your draft. Switching modes keeps the live inputs and response separate from the examples.

## Run locally

With Node.js installed, run the following command from the repository root.

```sh
node server.js
```

Open [localhost:8000](http://localhost:8000). Choose a method, enter the URL of an API you are authorized to test, and add headers or a JSON body as needed. The response panel shows the HTTP status and formatted body.

## Request collections

- Configure Basic, API key, or Bearer authentication in the request builder.
- Save a request, reopen it, rename it, or delete it from its collection. Collections live in this browser’s `localStorage`.
- Use test credentials and keep sensitive values out of saved examples, especially on shared devices.

## How requests travel

The browser sends requests through the same-origin `POST /api/proxy` endpoint. The proxy rejects localhost and private-network destinations. The local entry point is [server.js](server.js), and the Worker entry point is [worker.js](worker.js).

## Cloudflare Workers

Connect the GitHub repository under **Compute (Workers) → Create → Connect to Git**. Review [wrangler.toml](wrangler.toml) for the entry point and static assets. After deployment, open the Worker URL or configured domain and send a test request. Pushes to a connected deployment branch trigger new builds.
