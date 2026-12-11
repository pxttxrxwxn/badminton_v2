import { expect, type Page } from "@playwright/test";

// เติมทีละชื่อ (โหมดทีละคน) แล้วเริ่มเกม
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

// เติมหลายชื่อทีเดียว (โหมดหลายคน) แล้วเริ่มเกม
export async function setupBulk(page: Page, raw: string) {
  await page.goto("/setup");
  await page.getByRole("tab", { name: "หลายคน" }).click();
  await page.getByPlaceholder("วางรายชื่อหลายคน").fill(raw);
  await page.getByRole("button", { name: /เพิ่ม .* คน/ }).click();
  await page.getByRole("button", { name: "เริ่มเกม" }).click();
  await expect(page).toHaveURL(/\/play/);
}
