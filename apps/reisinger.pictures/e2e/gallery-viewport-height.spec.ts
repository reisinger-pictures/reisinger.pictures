import { expect, type Page } from "@playwright/test";

import { test } from "./helpers";

// Regression guard for the gallery viewport bug (rules/10-ui-review-findings.md
// §2 plus the ACSL Mini Media Day report): `section[data-gallery] img` resets
// `max-height` to none, so ordinary portrait tiles grew several viewport
// heights. ImageGallery now caps each tile wrapper at
// `min(100%, calc(80vh * width / height))`; every rendered gallery image must
// fit within 80vh — no cropping, no row taller than the viewport.

async function expectGalleryImagesWithin80vh(page: Page, minImages: number): Promise<void> {
  const images = page.locator('section[data-gallery] img:not(.pswp__img)');
  const count = await images.count();
  expect(count).toBeGreaterThanOrEqual(minImages);

  const viewportHeight = page.viewportSize()!.height;
  const heights = await images.evaluateAll(elements =>
    elements.map(element => element.getBoundingClientRect().height),
  );
  expect(heights.length).toBe(count);
  for (const height of heights) {
    // Invisible/collapsed boxes must fail too, not just oversized ones.
    expect(height).toBeGreaterThan(0);
    // +2px tolerance for sub-pixel rounding of the aspect-ratio box.
    expect(height).toBeLessThanOrEqual(viewportHeight * 0.8 + 2);
  }
}

test("keeps portrait gallery images within one viewport on the ACSL page (desktop)", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 800 });
  await page.goto("/portfolio/jobs/acsl-minimedia-day-2026/");
  await expectGalleryImagesWithin80vh(page, 10);
});

test("keeps portrait gallery images within one viewport on the ACSL page (mobile)", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/portfolio/jobs/acsl-minimedia-day-2026/");
  await expectGalleryImagesWithin80vh(page, 10);
});

test("keeps gallery images within one viewport on a second presentation page", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 800 });
  await page.goto("/portfolio/akt/boudoir-fine-art/");
  await expectGalleryImagesWithin80vh(page, 5);
});
