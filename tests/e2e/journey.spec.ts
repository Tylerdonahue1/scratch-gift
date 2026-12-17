import { expect, test, type Page } from "@playwright/test";

async function buyClassic(page: Page, patch?: Record<string, unknown>) {
  await page.goto("/");
  await page.getByTestId("send-one").click();
  await page.getByTestId("amount-5000").click();
  await page.getByTestId("pool-foodie").click();
  await page.getByTestId("next").click();
  await page.getByTestId("recipient-name").fill("Dave");
  await page.getByTestId("giver-name").fill("Tyler");
  await page.getByTestId("note").fill("Scratch slow.");
  await page.getByTestId("next").click();
  if (patch) {
    const saved = await page.evaluate(async (body) => {
      const response = await fetch("/api/draft", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ patch: body }),
      });
      return response.ok;
    }, patch);
    expect(saved).toBe(true);
  }
  await page.getByTestId("buyer-email").fill(`buyer-${Date.now()}@example.com`);
  await page.getByTestId("pay").click();
  await page.getByTestId("mock-pay-confirm").click();
  await expect(page.getByTestId("share-link")).toContainText("/g/");
  return (await page.getByTestId("share-link").innerText()).trim();
}

async function claimCode(page: Page, link: string, fakeOut: boolean) {
  await page.goto(link);
  await expect(page.getByText("MOCK-")).toHaveCount(0);
  await page.getByTestId("tap-to-open").click();
  await page.getByRole("button", { name: "Continue" }).click();
  if (fakeOut) await page.getByRole("button", { name: "Scratch again" }).click();
  await page.getByRole("button", { name: "Or tap to reveal" }).click();
  await page.getByTestId("claim").click();
  await page.getByTestId("show-code").click();
  await expect(page.getByTestId("card-code")).toContainText("MOCK-");
}

test("buys a classic gift and claims the mock code on a second profile", async ({ page, browser, request }) => {
  const link = await buyClassic(page);
  const crawler = await request.get(link, { headers: { "user-agent": "facebookexternalhit/1.1" } });
  const html = await crawler.text();
  expect(html).toContain("Tap to open");
  expect(html).not.toContain("MOCK-");
  const guest = await browser.newContext();
  const recipient = await guest.newPage();
  await claimCode(recipient, link, false);
  await guest.close();
});

test("scratches through the fake-out before the real card", async ({ page, browser }) => {
  const link = await buyClassic(page, { addons: ["fake_out"] });
  const guest = await browser.newContext();
  const recipient = await guest.newPage();
  await claimCode(recipient, link, true);
  await guest.close();
});

test("refunds a failed extra and lets an admin finish a failed claim", async ({ page, browser }) => {
  const link = await buyClassic(page, { addons: ["song"], drillRender: "fail_all", drillSupplier: "both_fail" });
  await expect(page.getByText("failed refunded")).toBeVisible();
  const guest = await browser.newContext();
  const recipient = await guest.newPage();
  await recipient.goto(link);
  await recipient.getByTestId("tap-to-open").click();
  await recipient.getByRole("button", { name: "Continue" }).click();
  await recipient.getByRole("button", { name: "Or tap to reveal" }).click();
  await recipient.getByTestId("claim").click();
  await expect(recipient.getByText("on the way")).toBeVisible();
  const giftId = await page.locator("[data-gift-id]").getAttribute("data-gift-id");
  const bought = await page.request.post(`/api/admin/gifts/${giftId}/manual-buy`, {
    headers: {
      origin: "http://127.0.0.1:3000",
      "content-type": "application/json",
      "x-test-admin": "1",
    },
    data: {},
  });
  expect(bought.ok()).toBe(true);
  await recipient.reload();
  await recipient.getByTestId("tap-to-open").click();
  await recipient.getByTestId("show-code").click();
  await expect(recipient.getByTestId("card-code")).toContainText("MOCK-");
  await guest.close();
});
