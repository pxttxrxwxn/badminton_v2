import { test, expect } from "@playwright/test";
import { setup4 } from "./helpers";

test("busy: auto เต็ม 4 → done → win → finDone ออก 4", async ({ page }) => {
  await setup4(page);
  await page.getByRole("button", { name: /คนเยอะ/ }).click();
  const court = page.getByTestId("court-0");
  await court.getByRole("button", { name: /อัตโนมัติ/ }).click();
  await court.getByRole("button", { name: "เริ่มเกม", exact: true }).click();
  await expect(page.getByRole("button", { name: "จบเกม" })).toBeVisible();
  await page.getByRole("button", { name: "จบเกม" }).click();
  await page.getByRole("button", { name: "ทีม A ชนะ" }).click();
  await expect(page.getByRole("button", { name: /ยืนยัน/ })).toContainText("ออก 4 เล่นต่อ 0");
  await page.getByRole("button", { name: /ยืนยัน/ }).click();
  await expect(court.getByText("สนามว่าง")).toBeVisible();
  await expect(page.getByText("คิวรอ (4)")).toBeVisible();
});
