export function newSessionId(d = new Date()): string {
  const ymd = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, "0")}${String(
    d.getDate(),
  ).padStart(2, "0")}`;
  const suffix = Math.random().toString(36).slice(2, 4).toUpperCase().padEnd(2, "X");
  return `BD-${ymd}-${suffix}`;
}
