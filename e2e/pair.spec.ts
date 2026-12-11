import { test, expect } from "@playwright/test";
import { setup4 } from "./helpers";

test("pair: set1 แพ้ออก set2 veterans ออกไม่สนผล", async ({ page }) => {
  await setup4(page); // pair default
  const court = page.getByTestId("court-0");
  // เลือกเอง A B C D แล้วส่งลงสนาม
  for (const n of ["A", "B", "C", "D"]) {
    await page.getByRole("button", { name: n, exact: true }).click();
  }
  await court.getByRole("button", { name: /ส่งลงสนาม/ }).click();
  await court.getByRole("button", { name: "เริ่มเกม", exact: true }).click();
  await expect(page.getByRole("button", { name: "จบเกม" })).toBeVisible();

  // set1: A ชนะ → C,D ออก
  await page.getByRole("button", { name: "จบเกม" }).click();
  await page.getByRole("button", { name: "ทีม A ชนะ" }).click();
  await expect(page.getByRole("button", { name: /ยืนยัน/ })).toContainText("ออก 2 เล่นต่อ 2");
  await page.getByRole("button", { name: /ยืนยัน/ }).click();

  // เพิ่ม E F แล้วส่งลงสนามเดียวกัน (A,B อยู่ต่อ)
  const single = page.getByPlaceholder("ชื่อผู้เล่น (เดี่ยว)");
  for (const n of ["E", "F"]) {
    await single.fill(n);
    await single.press("Enter");
  }
  for (const n of ["E", "F"]) {
    await page.getByRole("button", { name: n, exact: true }).click();
  }
  await court.getByRole("button", { name: /ส่งลงสนาม/ }).click();
  await court.getByRole("button", { name: "เริ่มเกม", exact: true }).click();
  await expect(page.getByRole("button", { name: "จบเกม" })).toBeVisible();

  // set2: E,F ชนะ (ทีม B) แต่ A,B เก๋าต้องออกอยู่ดี
  await page.getByRole("button", { name: "จบเกม" }).click();
  await page.getByRole("button", { name: "ทีม B ชนะ" }).click();
  await expect(page.getByRole("button", { name: /ยืนยัน/ })).toContainText("ออก 2 เล่นต่อ 2");
  await page.getByRole("button", { name: /ยืนยัน/ }).click();
  // E,F อยู่ต่อในสนาม
  await expect(court.getByText(/E/)).toBeVisible();
  await expect(court.getByText(/F/)).toBeVisible();
});
