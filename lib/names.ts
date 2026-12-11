/** แยกชื่อหลายคนจาก textarea: รองรับขึ้นบรรทัดใหม่ comma semicolon
 *  ไม่ split ด้วยเว้นวรรค เพื่อกันชื่อ-นามสกุลแตก เช่น "สมชาย ใจดี"
 */
export function parseBulkNames(raw: string): string[] {
  const parts = raw.split(/[\n,;]+/);
  const seen = new Set<string>();
  const out: string[] = [];
  for (const p of parts) {
    const name = p.trim();
    if (name.length === 0) continue;
    if (seen.has(name)) continue;
    seen.add(name);
    out.push(name);
  }
  return out;
}
