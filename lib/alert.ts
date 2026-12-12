"use client";

import Swal from "sweetalert2";

export async function confirmCloseRoom(): Promise<boolean> {
  const r = await Swal.fire({
    title: "ปิดห้อง?",
    text: "ลิงก์แชร์จะเข้าไม่ได้อีก",
    icon: "warning",
    showCancelButton: true,
    confirmButtonText: "ปิดห้อง",
    cancelButtonText: "ยกเลิก",
    confirmButtonColor: "#b64d68",
    reverseButtons: true,
  });
  return r.isConfirmed;
}

export function showCloseFailed(): Promise<void> {
  return Swal.fire({
    title: "ปิดห้องไม่สำเร็จ",
    text: "ลองอีกครั้ง",
    icon: "error",
    confirmButtonText: "ตกลง",
    confirmButtonColor: "#7557b8",
  }).then(() => {});
}

export function showRoomClosed(text = "ห้องนี้ปิดแล้ว เข้าไม่ได้") {
  return Swal.fire({
    title: "ห้องปิดแล้ว",
    text,
    icon: "error",
    confirmButtonText: "กลับไปหน้า setup",
    confirmButtonColor: "#7557b8",
    allowOutsideClick: false,
  });
}

export function showJoinError(text: string): Promise<void> {
  return Swal.fire({
    title: "เข้าห้องไม่ได้",
    text,
    icon: "error",
    confirmButtonText: "ตกลง",
    confirmButtonColor: "#7557b8",
    allowOutsideClick: false,
  }).then(() => {});
}

export function showSyncError(text: string): Promise<void> {
  return Swal.fire({
    title: "ซิงก์ไม่สำเร็จ",
    text,
    icon: "error",
    confirmButtonText: "ตกลง",
    confirmButtonColor: "#7557b8",
  }).then(() => {});
}
