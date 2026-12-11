import { expect, type Page } from "@playwright/test";

// เติมเดี่ยวตามชื่อแล้วเริ่มเกม
export async function setup4(page: Page, names = ["A", "B", "C", "D"]) {
  await page.goto("/setup");
  const single = page.getByPlaceholder("ชื่อผู้เล่น (เดี่ยว)");
  for (const n of names) {
    await single.fill(n);
    await single.press("Enter");
  }
  await page.getByRole("button", { name: "เริ่มเกม" }).click();
  await expect(page).toHaveURL(/\/play/);
}
