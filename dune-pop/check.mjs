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
  await p.locator(".cup").nth(1).tap();
  await p
    .getByText("1 / 24 FILLED", { exact: true })
    .waitFor({ timeout: 5000 });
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
