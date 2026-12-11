import { test, expect } from "@playwright/test";

test.describe("static smoke", () => {
  test("verify and document pages load", async ({ page }) => {
    await page.route(/^https?:\/\/(?!127\.0\.0\.1(?::|\/)).*/, route => route.abort());
    for (const path of ["/verify-07.html", "/document-07.html"]) {
      const response = await page.goto(path);
      expect(response?.ok()).toBeTruthy();
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    }
  });
});
