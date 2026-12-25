# Run a local reef

Players can [play online](https://diveinreborn.pages.dev/) without installing anything. The steps below are for contributors.

Install Node.js 24 and npm. From the repository root run

~~~sh
npm ci
npm run build
npm test
npm run dev
~~~

Open http://127.0.0.1:8894/ in two browser tabs. Pick two different guest names to check multiplayer. Stop the local server with Ctrl+C. Rebuild and restart after changes.

The local adapter runs the server logic in memory on the loopback interface. It has no production credentials, persistent bans or owner login. Keep it local. It does not connect players to the public reef.

## Source guide

| Path | Purpose |
| --- | --- |
| game.js and page.html | Base game and user interface |
| models/ | Converted assets, material groups and generated interface artwork |
| pack.cjs | Packs the base client into an intermediate HTML file |
| online/build.cjs and online/hooks.cjs | Combine the base game with the multiplayer client and feature modules |
| online/network.txt and online/social.js | Networking and player interactions |
| online/reef.js, backreef.js, giants.js and crabs.js | Environment and wildlife |
| online/graphics.js, post.js and skylight.js | Settings and rendering |
| online/src/worker.js | WebSocket server and Reef Durable Object |
| online/pages/ | Asset optimization and Cloudflare Pages routing |
| dev.cjs | Local guest server |
| docs/ | Screenshots and a static project page |

The playable output is in online/pages/dist. The intermediate DiveIn.html does not include the full online update set. Production uses a Pages frontend and a separate Cloudflare Worker with a SQLite-backed Durable Object. A static host alone cannot provide multiplayer. If running your own deployment, use your own project names and bindings. Keep OWNER_DIGEST exclusively in secret storage. Never commit credentials or player data.

## Contributions

Use a separate branch, describe the change, and include a screenshot for visual work. Run the tests and try two local clients before opening a pull request. Only contribute material you have permission to share.
