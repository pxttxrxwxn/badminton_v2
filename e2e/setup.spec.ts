import { test, expect } from "@playwright/test";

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

test("setup: โหมดหลายคน วางผสม comma+newline ทีเดียว", async ({ page }) => {
  await page.goto("/setup");
  await page.getByRole("tab", { name: "หลายคน" }).click();
  await page.getByPlaceholder("วางรายชื่อหลายคน").fill("A, B\nC;D");
  await page.getByRole("button", { name: /เพิ่ม 4 คน/ }).click();
  await expect(page.getByText("รายชื่อ (4)")).toBeVisible();
  await page.getByRole("button", { name: "เริ่มเกม" }).click();
  await expect(page).toHaveURL(/\/play/);
});

test("setup: โหมดทีละคน ใส่คู่จับคู่กัน auto", async ({ page }) => {
  await page.goto("/setup");
  await page.getByPlaceholder("ชื่อผู้เล่น (เดี่ยว)").fill("A");
  await page.getByPlaceholder("ชื่อคู่ (ถ้ามาเป็นคู่)").fill("B");
  await page.getByRole("button", { name: "เพิ่ม", exact: true }).click();
  const single = page.getByPlaceholder("ชื่อผู้เล่น (เดี่ยว)");
  for (const n of ["C", "D"]) {
    await single.fill(n);
    await single.press("Enter");
  }
  await expect(page.getByText("รายชื่อ (4)")).toBeVisible();
  // A กับ B อยู่ปุ่มเดียวกัน (เป็นคู่กัน)
  await expect(page.getByRole("button", { name: "A & B" })).toBeVisible();
  await page.getByRole("button", { name: "เริ่มเกม" }).click();
  await expect(page).toHaveURL(/\/play/);
});
