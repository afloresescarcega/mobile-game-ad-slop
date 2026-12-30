// Accelerated mobile playthrough with real touch and key input.
// Needs Chrome, and the dev server on port 5173.
import { chromium } from "playwright";
import assert from "node:assert/strict";

const url = (process.env.BASE || "http://localhost:5173") + "/ducknami/";
const browser = await chromium.launch({
  channel: "chrome",
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
  });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.addInitScript(() => {
    let queue = [],
      now = 0;
    window.requestAnimationFrame = (cb) => queue.push(cb);
    window.advance = (ms) => {
      for (; ms > 0; ms -= 50) {
        const due = queue;
        queue = [];
        now += 50;
        due.forEach((cb) => cb(now));
      }
    };
  });
  await page.goto(url);
  await page.waitForFunction(() => window.ducknami);
  const advance = (ms) => page.evaluate((ms) => window.advance(ms), ms);
  const state = () => page.evaluate(() => window.ducknami());

  await page.getByRole("button", { name: /PLAY LEVEL 1/ }).tap();
  assert.equal((await state()).mode, "ready");
  await advance(500);
  assert.equal((await state()).squad, 1, "nothing moves before a touch");

  const touch = await page.context().newCDPSession(page);
  const send = (type, x) =>
    touch.send("Input.dispatchTouchEvent", {
      type,
      touchPoints: x === undefined ? [] : [{ x, y: 700 }],
    });
  await send("touchStart", 250);
  await send("touchMove", 40);
  await advance(4000);
  await send("touchEnd");
  let now = await state();
  assert.equal(now.mode, "play");
  assert.ok(now.x < -2.85, "dragged into the egg chute");
  assert.ok(now.squad > 8, "eggs collected: " + now.squad);

  await page.locator("#pause").tap();
  const paused = await state();
  await advance(2000);
  assert.deepEqual(await state(), paused, "pause freezes the game");
  await page.getByRole("button", { name: "Resume" }).tap();

  // Walk back to the middle and hold the line until the boss goes down.
  await page.keyboard.down("ArrowRight");
  while ((await state()).x < -0.3) await advance(50);
  await page.keyboard.up("ArrowRight");
  await advance(1500);
  assert.ok((await state()).shots > 0, "ducks are flying");
  for (let i = 0; i < 90 && (await state()).mode === "play"; i++) {
    if (await page.locator("#honk.ready").count())
      // It pulses while ready, so it never counts as "stable".
      await page.locator("#honk").tap({ force: true });
    await advance(1000);
  }
  assert.equal((await state()).mode, "won");

  await page.locator(".hats button").first().tap();
  now = await state();
  assert.equal(now.level, 2);
  assert.equal(now.mode, "ready");
  await page.reload();
  await page.waitForFunction(() => window.ducknami);
  await page.getByRole("button", { name: /PLAY LEVEL 2/ }).waitFor();
  assert.equal(await page.locator(".closet > :not(.missing)").count(), 1);
  assert.equal(await page.locator(".secrets li").count(), 3);
  const save = await page.evaluate(() => JSON.parse(localStorage.ducknami1));
  assert.equal(save.hats.length, 1);

  // Leaving the lane undefended must end in a defeat with a way back.
  await page.getByRole("button", { name: /PLAY LEVEL 2/ }).tap();
  await page.keyboard.press("ArrowLeft");
  for (let i = 0; i < 90 && (await state()).mode !== "lost"; i++)
    await advance(1000);
  assert.equal((await state()).mode, "lost");
  await page.getByRole("button", { name: "Try again" }).tap();
  assert.equal((await state()).mode, "ready");

  // Completing a pair reveals it before the next level. Level 1 offers these.
  const offered = await page.evaluate(async () => {
    const { offer, pairs } = await import("/ducknami/levels.js");
    const index = 0;
    const pick = offer(1)[index].id;
    const pair = pairs.find((p) => p.hats.includes(pick));
    localStorage.ducknami1 = JSON.stringify({
      level: 1,
      hats: Array(12).fill(pair.hats.find((id) => id !== pick)),
    });
    return pair.name;
  });
  await page.goto(url + "?level=1");
  await page.waitForFunction(() => window.ducknami);
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("ArrowLeft");
  await page.keyboard.down("ArrowLeft");
  await advance(5000);
  await page.keyboard.up("ArrowLeft");
  await page.keyboard.down("ArrowRight");
  while ((await state()).x < -0.3) await advance(50);
  await page.keyboard.up("ArrowRight");
  for (let i = 0; i < 90 && (await state()).mode === "play"; i++) {
    await page.keyboard.press(" ");
    await advance(1000);
  }
  assert.equal((await state()).mode, "won");
  await page.locator(".hats button").first().tap();
  assert.equal((await state()).mode, "pair");
  await page.getByText(offered).waitFor();
  await page.getByRole("button", { name: "Quack on!" }).tap();
  assert.equal((await state()).mode, "ready");

  assert.deepEqual(errors, []);
  console.log("touch, eggs, pause, win, hat, save, loss and retry passed");
} finally {
  await browser.close();
}
