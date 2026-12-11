import { test, expect } from "@playwright/test";

// โหมด local (ไม่มี Supabase keys): state restore จาก localStorage + ซ่อนปุ่มแชร์
test("reload แล้วข้อมูลเดิมกลับมา ไม่มีปุ่มแชร์ห้อง", async ({ page }) => {
  await page.goto("/setup");
  const single = page.getByPlaceholder("ชื่อผู้เล่น (เดี่ยว)");
  for (const n of ["A", "B", "C", "D"]) {
    await single.fill(n);
    await single.press("Enter");
  }
  await page.reload();
  await expect(page.getByRole("button", { name: "A", exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: "D", exact: true })).toBeVisible();

  await page.getByRole("button", { name: "เริ่มเกม" }).click();
  await expect(page).toHaveURL(/\/play/);
  await expect(page.getByRole("button", { name: "แชร์ห้อง" })).toBeHidden();
});
