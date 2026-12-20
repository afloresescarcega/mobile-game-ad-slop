# Dune Pop

[Play Dune Pop](https://afloresescarcega.github.io/mobile-game-ad-slop/dune-pop/) on your phone. Normal starts by default. Drag buckets through empty spaces to reach matching sand. Walls and other buckets block movement. Select Easy for free dragging, swaps, and tap-to-place. Fill all 24 to clear the level.

Run `npm ci` and `npm run dev`, then open `/dune-pop/`. Run `node dune-pop/check.mjs` with Chrome installed and the server on port 5173 to check mobile controls. The production build includes both games.

# Crowd Runner

A touch-first 3D crowd runner made with Three.js and Vite.

<img src="assets/screenshot.png" alt="Crowd Runner on mobile, with blue runners approaching +10 and ×3 gates and a red enemy crowd ahead" width="430" />

Run `npm ci` and `npm run dev -- --host` to play on a phone on the same trusted network. Open the network URL Vite prints. Use `npm run build` to produce the static site in `dist/`.

Drag left or right to pick a gate. Each red runner takes out one blue runner. Keep at least one survivor through every wave to earn coins. Starting at level 3, steer around the red rollers after the gates. Use the coin button to buy permanent upgrades. Progress is saved in this browser.

Desktop controls are drag, arrow keys or A/D, and Escape to pause.

Run `npm test` to check course balance. With the development server on port 5173 and Chrome installed, run `npm run test:browser` for a mobile-sized playthrough.

## License

Project code is available under the [MIT License](LICENSE).
Third-party libraries and fonts retain their own licenses; see
[third-party notices](public/THIRD_PARTY_NOTICES.txt), also included in production builds.

## Publishing

Pushing to `main` runs the tests and builds both games. GitHub Actions publishes `dist/` to GitHub Pages after the build succeeds. The `github-pages` environment allows deployments only from `main`.
