# Fishery

Run `npm ci` and `npm run dev`, then open [Fishery](http://localhost:5173/fishery/). Drag anywhere on the floor or use WASD. The scene selector starts a fresh run.

- **Kitchen** starts with refillable raw fish. Carry five portions to the grill, take meals to the counter, then walk over the green bills. Stand on a green pad to pay. Build both belts and step aside to watch sales continue. A second counter and its belt are available next.
- **Combined** starts at the harpoon. Walk down to catch, then push the broad end of the fish to the right. Carry the sliced portions from raw storage upstairs to the grill. If the small wheel stalls and you cannot afford to upgrade, visit empty storage for a hand-carried reserve.
- **Fishery** sends slices directly to dock customers. Collect $15 for the wider wheel, then $20 for the feeder. Return to the harpoon for each catch.

In both fishing scenes, a golden fish pays an extra $10 a slice. The counter at the top shows how soon one is guaranteed, and it carries over between runs.

Run `npm test` for simulation checks. With Chrome installed and the dev server on port 5173, run `node fishery/check.mjs` for the accelerated mobile playthrough.

# Ducknami

[Play Ducknami](https://afloresescarcega.github.io/mobile-game-ad-slop/ducknami/) on your phone. A bathtub war: your rubber ducks against an army of dust bunnies.

- Drag to slide the cannon. The left chute hatches more ducks, but you cannot fire while you are there.
- Ducks that pass through a gate multiply. Get enough through and you have a ducknami.
- Shoot the gift crate on the right to release golden eggs.
- Popping bunnies charges the Mega Duck. Tap **HONK!** to send it up the lane.
- Bonk the boss before it, or its bunnies, reach your line. Later bosses throw things, so keep moving.
- Win and pick a hat. Each hat is a permanent power that your ducks wear.
- Three secret pairs of hats unlock an extra power. The title screen tracks what you have found.

Five worlds and bosses repeat, getting tougher. The music and sounds are synthesised in the browser. Desktop controls are drag, arrow keys or A/D, Space to honk, and Escape to pause.

Run `npm ci` and `npm run dev`, then open `/ducknami/`. Add `?level=3` to jump to a level, or `?auto` to watch it play itself without touching your save. `npm test` covers the rules and proves the levels are winnable. With Chrome installed and the server on port 5173, `node ducknami/check.mjs` plays a phone-sized run with real touch input.

# Dune Pop

[Play Dune Pop](https://afloresescarcega.github.io/mobile-game-ad-slop/dune-pop/) on your phone. Normal starts by default. Drag buckets through empty spaces to reach matching sand. Walls and other buckets block movement. Select Easy for free dragging, swaps, and tap-to-place. Fill all 24 to clear the level.

Fill more buckets before the sand settles to build a chain. The third is worth far more than the first two. Your best chain is saved.

Run `npm ci` and `npm run dev`, then open `/dune-pop/`. Run `node dune-pop/check.mjs` with Chrome installed and the server on port 5173 to check mobile controls. The production build includes every game.

# Crowd Runner

A touch-first 3D crowd runner made with Three.js and Vite.

<img src="assets/screenshot.png" alt="Crowd Runner on mobile, with blue runners approaching +10 and ×3 gates and a red enemy crowd ahead" width="430" />

Run `npm ci` and `npm run dev -- --host` to play on a phone on the same trusted network. Open the network URL Vite prints. Use `npm run build` to produce the static site in `dist/`.

Drag left or right to pick a gate. Each red runner takes out one blue runner. Keep at least one survivor through every wave to earn coins. Winning levels in a row adds a growing coin bonus. Starting at level 3, steer around the red rollers after the gates. Use the coin button to buy permanent upgrades. Progress is saved in this browser.

Desktop controls are drag, arrow keys or A/D, and Escape to pause.

Run `npm test` to check course balance. With the development server on port 5173 and Chrome installed, run `npm run test:browser` for a mobile-sized playthrough.

## License

Project code is available under the [MIT License](LICENSE).
Third-party libraries and fonts retain their own licenses; see
[third-party notices](public/THIRD_PARTY_NOTICES.txt), also included in production builds.

## Publishing

Pushing to `main` runs the tests and builds all four games. GitHub Actions publishes `dist/` to GitHub Pages after the build succeeds. The `github-pages` environment allows deployments only from `main`.
