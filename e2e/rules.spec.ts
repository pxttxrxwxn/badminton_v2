import { test, expect } from "@playwright/test";
import { setup4 } from "./helpers";

test("เปลี่ยนกฎกลางคันเซตค้างใช้กฎเดิม + คิวไม่พอปุ่ม disable", async ({ page }) => {
  await setup4(page); // pair default
  const court0 = page.getByTestId("court-0");
  for (const n of ["A", "B", "C", "D"]) {
    await page.getByRole("button", { name: n, exact: true }).click();
  }
  await court0.getByRole("button", { name: /ส่งลงสนาม/ }).click();
  await court0.getByRole("button", { name: "เริ่มเกม", exact: true }).click();
  await page.getByRole("button", { name: "จบเกม" }).click();

  // เปลี่ยนเป็น busy กลางคัน แต่เซตนี้ล็อก pair ไว้แล้ว
  await page.getByRole("button", { name: /คนเยอะ/ }).click();
  await page.getByRole("button", { name: "ทีม A ชนะ" }).click();
  // pair: แค่ผู้แพ้ 2 คนออก ไม่ใช่ 4
  await expect(page.getByRole("button", { name: /ยืนยัน/ })).toContainText("ออก 2 เล่นต่อ 2");
  await page.getByRole("button", { name: /ยืนยัน/ }).click();

  // เพิ่มสนาม 2: คิวรอแค่ C,D (2 คน) น้อยกว่า need=4 ปุ่มต้อง disable ไม่ crash
  await page.getByRole("button", { name: "เพิ่มสนาม" }).click();
  const court1 = page.getByTestId("court-1");
  await expect(court1.getByRole("button", { name: /ส่งลงสนาม/ })).toBeDisabled();
  await expect(court1.getByRole("button", { name: /อัตโนมัติ/ })).toBeDisabled();
});
