import { test, expect, type Page } from "@playwright/test";
import { writeFileSync } from "node:fs";

async function addNames(page: Page, names: string[]) {
  const single = page.getByPlaceholder("ชื่อผู้เล่น (เดี่ยว)");
  for (const n of names) {
    await single.fill(n);
    await single.press("Enter");
  }
}

test("live: 2 contexts เห็นห้องเดียวกัน realtime", async ({ browser }) => {
  const ctx1 = await browser.newContext();
  const ctx2 = await browser.newContext();
  const page1 = await ctx1.newPage();
  const page2 = await ctx2.newPage();

  await page1.goto("/setup");
  await addNames(page1, ["A", "B", "C", "D"]);
  await page1.getByRole("button", { name: "เริ่มเกม" }).click();
  await expect(page1).toHaveURL(/\/play/);
  const sessionId = (await page1.evaluate(() => {
    const raw = localStorage.getItem("badm_v4") ?? "{}";
    return (JSON.parse(raw).sessionId ?? "") as string;
  })) as string;
  expect(sessionId).toMatch(/^BD-/);
  writeFileSync("test-results/live-session.txt", sessionId);

  await page1.getByTestId("court-0").getByRole("button", { name: /อัตโนมัติ/ }).click();
  await page1.getByTestId("court-0").getByRole("button", { name: "เริ่มเกม", exact: true }).click();
  await expect(page1.getByRole("button", { name: "จบเกม" })).toBeVisible();

  await page2.goto(`/join/${sessionId}`);
  await expect(page2.getByRole("button", { name: "เข้าห้อง" })).toBeVisible({ timeout: 15000 });
  await page2.getByRole("button", { name: "เข้าห้อง" }).click();
  await expect(page2.getByText("กำลังเล่น 4")).toBeVisible({ timeout: 15000 });
  await expect(page2.getByRole("button", { name: "จบเกม" })).toBeVisible();

  // เครื่อง 2 กดจบเกม เครื่อง 1 ต้องเห็น fin ภายในไม่กี่วิ (realtime)
  await page2.getByRole("button", { name: "จบเกม" }).click();
  await expect(page1.getByRole("button", { name: "ทีม A ชนะ" })).toBeVisible({ timeout: 10000 });

  await ctx1.close();
  await ctx2.close();
});
