# Mob Rush

A touch-first 3D crowd runner made with Three.js and Vite.

<img src="assets/screenshot.png" alt="Mob Rush on mobile, with blue runners approaching +10 and ×3 gates and a red enemy crowd ahead" width="430" />

Run `npm ci` and `npm run dev -- --host` to play on a phone on the same trusted network. Open the network URL Vite prints. Use `npm run build` to produce the static site in `dist/`.

Drag left or right to pick a gate. Each red runner takes out one blue runner. Keep at least one survivor through every wave to earn coins. Starting at level 3, steer around the red rollers after the gates. Use the coin button to buy permanent upgrades. Progress is saved in this browser.

Desktop controls are drag, arrow keys or A/D, and Escape to pause.

Run `npm test` to check course balance. With the development server on port 5173 and Chrome installed, run `npm run test:browser` for a mobile-sized playthrough.
