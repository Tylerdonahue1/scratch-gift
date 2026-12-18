import { expect, test, type Page } from "@playwright/test";

async function reachExtras(page: Page) {
  await page.addInitScript(() => {
    const stale = JSON.stringify({ recipientFirstName: "Stale", poolKey: null, amountCents: 5000 });
    localStorage.setItem("sg_draft_state", stale);
    sessionStorage.setItem("sg_draft_state", stale);
  });
  await page.goto("/send/amount");
  await page.getByTestId("amount-5000").click();
  await page.getByTestId("pool-foodie").click();
  await expect(page.getByTestId("next")).toContainText("Next: who's it for");
  await expect(page.getByText("vibe", { exact: false })).toHaveCount(0);
  await page.getByTestId("next").click();
  await page.getByTestId("recipient-name").fill("Dave");
  await page.getByTestId("giver-name").fill("Tyler");
}

async function scratchSample(page: Page) {
  const canvas = page.getByTestId("preview-scratch");
  const box = await canvas.boundingBox();
  if (!box) throw new Error("missing scratch preview");
  await page.mouse.move(box.x + 12, box.y + 16);
  await page.mouse.down();
  for (let y = 16; y < box.height - 8; y += 14) {
    await page.mouse.move(box.x + 10, box.y + y, { steps: 2 });
    await page.mouse.move(box.x + box.width - 10, box.y + y, { steps: 4 });
  }
  await page.mouse.up();
}

test("a stale draft cannot trap the brand pool, and previews play", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("response", (response) => {
    if (response.status() >= 400 && response.url().includes("/api/")) errors.push(`${response.status()} ${response.url()}`);
  });

  await reachExtras(page);
  await expect(page.getByTestId("recipient-name")).toHaveValue("Dave");
  await page.getByTestId("preview-fake_out").click();
  await expect(page.getByTestId("preview-sheet")).toBeVisible();
  await expect(page.getByText("What you give us:")).toBeVisible();
  await scratchSample(page);
  await expect(page.getByText("Kidding.")).toBeVisible();
  await page.getByTestId("preview-reset").click();
  await expect(page.getByTestId("preview-scratch")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByTestId("preview-sheet")).toHaveCount(0);

  await page.getByTestId("preview-song").click();
  await page.getByTestId("sample-play").click();
  await expect(page.getByText("Sample preview")).toBeVisible();
  await page.getByRole("button", { name: "Close" }).click();

  await page.getByTestId("preview-announcer").click();
  await expect(page.getByText("DAVE!")).toBeVisible();
  await page.getByRole("button", { name: "Close" }).click();

  await page.getByTestId("preview-trailer").click();
  await page.getByTestId("trailer-style-romcom").click();
  await expect(page.getByText("MEET CUTE")).toBeVisible();
  await page.locator(".sheet-back").click({ position: { x: 8, y: 8 } });
  await expect(page.getByTestId("preview-sheet")).toHaveCount(0);

  await page.getByTestId("preview-pet").click();
  await expect(page.getByRole("dialog")).toContainText("100% digital");
  await page.getByTestId("pet-replay").click();
  await expect(page.getByRole("dialog")).toContainText("What they get");
  await page.getByRole("button", { name: "Close" }).click();

  await page.getByTestId("addon-song").click();
  await page.getByTestId("song-style").fill("Pop anthem");
  await page.getByTestId("addon-trailer").click();
  await page.getByTestId("favorite-movie").fill("The Sandlot");
  await page.getByTestId("next").click();
  await expect(page.getByTestId("step-label")).toContainText("Step 3 of 3");
  expect(errors).toEqual([]);
});

test("step 2 sends a missing brand pool back to the picker", async ({ page }) => {
  await page.goto("/send/amount");
  const saved = page.waitForResponse((response) => response.url().includes("/api/draft") && response.request().method() === "POST" && response.ok());
  await page.getByTestId("amount-5000").click();
  await saved;
  await page.goto("/send/who");
  await page.getByTestId("recipient-name").fill("Dave");
  await page.getByTestId("giver-name").fill("Tyler");
  await expect(page.getByTestId("next")).toContainText("Pick a brand pool");
  await page.getByTestId("next").click();
  await expect(page.getByTestId("step-label")).toContainText("Step 1 of 3");
  await expect(page.getByTestId("pool-prompt")).toBeVisible();
  await page.getByTestId("pool-treat").click();
  await expect(page.getByTestId("pool-treat")).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByTestId("next")).toContainText("Next: who's it for");
});
