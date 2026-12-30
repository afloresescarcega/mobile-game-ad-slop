import { chromium } from "playwright";
const browser = await chromium.launch({ channel: "chrome" });
try {
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
  });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e));
  await page.addInitScript(() => {
    let next, t;
    window.requestAnimationFrame = (fn) => {
      next = fn;
    };
    window.advance = (ms) => {
      t ??= performance.now();
      while (ms > 0) {
        const step = Math.min(150, ms);
        next((t += step));
        ms -= step;
      }
    };
  });
  await page.goto("http://localhost:5173/fishery/");
  await page.evaluate(() => advance(10));
  async function move(keys, frames) {
    for (const key of keys) await page.keyboard.down(key);
    await page.evaluate((ms) => advance(ms), (frames * 1000) / 60);
    for (const key of keys) await page.keyboard.up(key);
  }
  const expectText = async (text) => {
    if (!(await page.getByText(text, { exact: true }).count()))
      throw Error(
        text + " missing " + (await page.locator("body").innerText()),
      );
  };
  await move("a", 54);
  await expectText("5 raw");
  await move("sd", 42);
  await move("d", 12);
  await move("", 310);
  await expectText("Meals 5");
  async function sell() {
    await move("w", 50);
    await expectText("5 meals");
    await move("wa", 28);
    await move("w", 27);
    await move("", 455);
    await expectText("$25");
    await move("d", 24);
    await expectText("$ 25");
  }
  await sell();
  await move("s", 95);
  await move("a", 40);
  await move("", 115);
  await expectText(/Serve belt/);
  await page.locator("#sound").tap();
  await move("d", 36);
  await move("", 720);
  await sell();
  await move("s", 31);
  await move("a", 40);
  await move("", 115);
  await move("d", 65);
  await move("", 1100);
  await expectText("Muted");
  await expectText(/Auto serving/);
  await expectText(/^\$[1-9]\d+$/);
  await page.goto("http://localhost:5173/fishery/?mode=direct");
  await page.evaluate(() => advance(10));
  await move("s", 20);
  await move("", 250);
  await move("a", 31);
  await move("w", 45);
  await move("d", 155);
  await move("", 300);
  await expectText("Wider wheel!");
  await expectText("$15");
  await expectText("★ Golden fish within 5 catches");
  // One catch short of the promise, so the next has to be golden.
  await page.evaluate(() => (localStorage.fisheryDry = 5));
  await page.selectOption("#mode", "combined");
  await page.waitForURL("**/?mode=combined");
  await page.waitForLoadState();
  await page.evaluate(() => advance(10));
  const touch = await page.context().newCDPSession(page);
  for (const [type, y] of [
    ["touchStart", 300],
    ["touchMove", 390],
    ["touchEnd", 0],
  ]) {
    await touch.send("Input.dispatchTouchEvent", {
      type,
      touchPoints: y ? [{ x: 170, y }] : [],
    });
    if (y === 390) await move("", 20);
  }
  await expectText("Preparing fish…");
  await expectText("★ Next catch is golden!");
  await move("", 250);
  await expectText("★ Golden fish! +$10 a slice");
  await move("a", 31);
  await move("w", 45);
  await move("d", 155);
  await expectText("Raw 3");
  await expectText("$30");
  if (errors.length) throw errors[0];
} finally {
  await browser.close();
}
