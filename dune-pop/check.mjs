import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({ channel: "chrome" });
try {
  const p = await browser.newPage({
    viewport: { width: 375, height: 667 },
    hasTouch: true,
    isMobile: true,
  });
  const errors = [];
  p.on("pageerror", (e) => errors.push(e));
  await p.goto(process.argv[2] || "http://localhost:5173/dune-pop/");
  await p.waitForSelector(".cup", { timeout: 8000 });
  assert.ok(
    await p
      .locator("footer")
      .evaluate((el) => el.getBoundingClientRect().bottom <= innerHeight),
  );
  const slot = (i) => p.locator(".slot").nth(i);
  const bucket = (i) => slot(i).locator(".cup");
  const mode = p.locator("#mode");
  assert.equal(await mode.inputValue(), "normal");
  await bucket(8).tap();
  await bucket(8).press("Enter");
  assert.equal(await bucket(8).count(), 1);
  // A bucket and a wall both block direct swipes to the collection row.
  await bucket(9).dragTo(slot(0));
  await bucket(12).dragTo(slot(3));
  assert.equal(await bucket(9).count(), 1);
  assert.equal(await bucket(12).count(), 1);
  // Follow the left corridor and turn right in one gesture.
  const point = async (i) => {
    const { x, y, width, height } = await slot(i).boundingBox();
    return [x + width / 2, y + height / 2];
  };
  await p.mouse.move(...(await point(7)));
  await p.mouse.down();
  await p.mouse.move(...(await point(0)));
  await p.mouse.move(...(await point(4)));
  await p.mouse.up();
  assert.match(await bucket(4).getAttribute("aria-label"), /^Yellow/);
  await bucket(8).dragTo(slot(6));
  await bucket(6).dragTo(slot(0));
  assert.match(await bucket(5).getAttribute("aria-label"), /^Indigo/);
  assert.match(await bucket(4).getAttribute("aria-label"), /^Yellow/);
  await mode.selectOption("easy");
  assert.equal(await bucket(4).count(), 1);
  await p.locator("#reset").tap();
  await p.locator("#go").tap();
  await p.locator(".cup").nth(1).tap();
  await p
    .getByText("1 / 24 FILLED", { exact: true })
    .waitFor({ timeout: 5000 });
  assert.match(await p.locator("#score").innerText(), /^[1-9]\d* pts$/);
  assert.ok((await p.evaluate(() => Number(localStorage.duneChain))) >= 1);
  await p.setViewportSize({ width: 390, height: 844 });
  await p.locator(".cup").first().dragTo(p.locator(".slot").nth(6));
  await p
    .locator(".slot")
    .nth(6)
    .getByRole("button", { name: /Yellow [1-9]/ })
    .waitFor({ timeout: 5000 });
  await p.locator("#reset").tap();
  await p.locator("#go").tap();
  assert.equal(await p.locator(".cup").count(), 24);
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
