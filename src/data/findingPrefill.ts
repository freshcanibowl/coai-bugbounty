/* 发现级报告预填信号:漏洞队列 → Immunefi Composer 直达
   与 programs.ts 的 requestReportPrefill(programId) 平行,但携带 findingId+programId。 */

let findingPrefill: { programId: string; findingId: string } | null = null;
const listeners = new Set<() => void>();

export function requestFindingPrefill(programId: string, findingId: string) {
  findingPrefill = { programId, findingId };
  listeners.forEach((l) => l());
}

export function subscribeFindingPrefill(cb: () => void): () => void {
  listeners.add(cb);
  return () => listeners.delete(cb);
}

export function consumeFindingPrefill(): { programId: string; findingId: string } | null {
  const t = findingPrefill;
  findingPrefill = null;
  return t;
}
