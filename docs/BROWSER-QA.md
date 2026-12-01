# Local browser verification

When the browser-control host is unavailable, use a dedicated Chrome profile and the dependency-free Node 22 smoke script. Do not point it at a browser containing personal tabs.

Start a preview from the repository (`npm run preview`). In another terminal on macOS:

```sh
'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome' --headless=new --user-data-dir=/tmp/rook-visual-qa-chrome --remote-debugging-port=9226 --no-first-run --no-default-browser-check about:blank
```

Then run:

```sh
node scripts/browser-smoke.mjs
```

`ROOK_CDP_URL` and `ROOK_PREVIEW_URL` override the localhost defaults. The script opens and closes its own tab, disables HTTP caching, checks parsed stylesheet rules and full-viewport dimensions, starts a free-flight fixture, checks WebGL, runs a timed docking approach and opens the ship dealer. It fails on uncaught JavaScript exceptions. The fixture can write a free-flight save in this disposable browser profile.

This caught a stylesheet overwritten with JavaScript that the Node simulation tests missed. The build now also rejects that specific class of corruption. Passing these checks does not establish audio quality, smooth animation, beam visibility or full gameplay parity; inspect those separately.
