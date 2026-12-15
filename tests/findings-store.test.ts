import { beforeEach, describe, expect, it, vi } from "vitest";

/* findings store 回归测试
   背景:b3c5e52 修复了 useSyncExternalStore 引用相等 bug ——
   store 修改函数若复用同一数组引用,React 不重渲染。此测试锁定该行为。 */

// jsdom localStorage
Object.defineProperty(globalThis, "localStorage", {
  value: {
    store: {} as Record<string, string>,
    getItem(k: string) {
      return this.store[k] ?? null;
    },
    setItem(k: string, v: string) {
      this.store[k] = v;
    },
    removeItem(k: string) {
      delete this.store[k];
    },
    clear() {
      this.store = {};
    },
  },
  configurable: true,
});

const { setFindingStatus, setFindingVerdict, mergeDerivedFindings, getFindingsByProgram, subscribeFindings } =
  await import("../src/data/findings");

/* 模块级 store 只在 import 时读一次 localStorage;测试间共享内存态,
   所以每个用例用独立 programId 隔离(同 app 行为:reload 才重读)。 */
const progId = (n: number) => `P-TEST-${n}`;
const RUN = (n: number) =>
  ({
    id: `R-test${n}`,
    domain: "example.test",
    programId: progId(n),
    startedAt: "2026-12-15T00:00:00.000Z",
    records: [
      {
        module: "wellknown",
        ok: true,
        data: { robots: "", securityTxt: null },
        error: null,
      },
    ],
    finishedAt: "2026-12-15T00:01:00.000Z",
  }) as never;

describe("findings store — snapshot reference semantics", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it("mergeDerivedFindings produces a NEW array reference and notifies listeners", () => {
    const before = getFindingsByProgram(progId(1));
    const notified = vi.fn();
    const unsub = subscribeFindings(notified);

    const added = mergeDerivedFindings(RUN(1), progId(1));

    expect(added).toBe(1);
    const after = getFindingsByProgram(progId(1));
    expect(after).not.toBe(before); // 引用必须不同,否则 useSyncExternalStore 不重渲染
    expect(after[0].title).toContain("security.txt");
    expect(notified).toHaveBeenCalled();
    unsub();
  });

  it("setFindingVerdict replaces array reference and links status", () => {
    mergeDerivedFindings(RUN(1), progId(1));
    const refBefore = getFindingsByProgram(progId(1));
    const id = refBefore[0].id;

    setFindingVerdict(progId(1), id, "CONFIRMED");

    const refAfter = getFindingsByProgram(progId(1));
    expect(refAfter).not.toBe(refBefore);
    expect(refAfter[0].verdict).toBe("CONFIRMED");
    expect(refAfter[0].status).toBe("verified");
    expect(refAfter[0].validatedAt).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });

  it("FALSE POSITIVE verdict routes status to false-positive", () => {
    mergeDerivedFindings(RUN(2), progId(2));
    const id = getFindingsByProgram(progId(2))[0].id;

    setFindingVerdict(progId(2), id, "FALSE POSITIVE");

    const f = getFindingsByProgram(progId(2))[0];
    expect(f.verdict).toBe("FALSE POSITIVE");
    expect(f.status).toBe("false-positive");
  });

  it("NOT REPRODUCIBLE verdict routes status to triaged", () => {
    mergeDerivedFindings(RUN(3), progId(3));
    const id = getFindingsByProgram(progId(3))[0].id;

    setFindingVerdict(progId(3), id, "NOT REPRODUCIBLE");

    const f = getFindingsByProgram(progId(3))[0];
    expect(f.status).toBe("triaged");
  });

  it("setFindingStatus also swaps the array reference", () => {
    mergeDerivedFindings(RUN(4), progId(4));
    const refBefore = getFindingsByProgram(progId(4));
    const id = refBefore[0].id;

    setFindingStatus(progId(4), id, "isolated");

    expect(getFindingsByProgram(progId(4))).not.toBe(refBefore);
    expect(getFindingsByProgram(progId(4))[0].status).toBe("isolated");
  });

  it("mergeDerivedFindings dedupes by title on rerun", () => {
    mergeDerivedFindings(RUN(1), progId(1));
    const second = mergeDerivedFindings(RUN(1), progId(1));
    expect(second).toBe(0);
    expect(getFindingsByProgram(progId(1))).toHaveLength(1);
  });
});
