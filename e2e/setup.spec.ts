import { test, expect } from "@playwright/test";
import { setup4 } from "./helpers";

test("setup: 4 ชื่อ ตั้ง 1 สนาม เลือก pair เริ่มได้", async ({ page }) => {
  await page.goto("/setup");
  const single = page.getByPlaceholder("ชื่อผู้เล่น (เดี่ยว)");
  for (const n of ["A", "B", "C", "D"]) {
    await single.fill(n);
    await single.press("Enter");
  }
  await expect(page.locator('input[type="number"]')).toHaveValue("1");
  await expect(page.getByRole("button", { name: /คู่ประจำ/ })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await page.getByRole("button", { name: "เริ่มเกม" }).click();
  await expect(page).toHaveURL(/\/play/);
  await expect(page.getByText("คิวรอ (4)")).toBeVisible();
});

test("setup: ปุ่มเริ่ม disabled ถ้าไม่ถึง 4 คน", async ({ page }) => {
  await page.goto("/setup");
  await expect(page.getByRole("button", { name: "เริ่มเกม" })).toBeDisabled();
  await expect(page.getByText(/ต้องมีอย่างน้อย 4 คน/)).toBeVisible();
  const single = page.getByPlaceholder("ชื่อผู้เล่น (เดี่ยว)");
  await single.fill("A");
  await single.press("Enter");
  await expect(page.getByRole("button", { name: "เริ่มเกม" })).toBeDisabled();
});
