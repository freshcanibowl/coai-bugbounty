import { describe, expect, it } from "vitest";
import {
  buildImmunefiReport,
  PRE_SUBMISSION_CHECKS,
  IMMUNEFI_TABLES,
} from "../src/data/immunefi";

/* Immunefi 模板生成器测试:结构完整性、清单门禁、类别表 */

const baseInput = {
  title: "IDOR in user profile endpoint",
  severity: "high" as const,
  category: "web-app" as const,
  summary: "Endpoint returns other users' data without ownership check.",
  detail: "Handler trusts the id parameter without comparing to session user.",
  impact: "Privileged access to other users' personal data.",
  steps: "1. login as A\n2. GET /api/users/B\n3. observed: B's data",
  evidence: "HAR + screenshots (masked)",
  verdict: "CONFIRMED" as const,
  mitigation: "Server-side ownership check on every object access.",
  notes: "",
  programName: "Example Program",
  scopes: ["*.example.com"],
  authorizationProof: "policy URL",
  checksPassed: PRE_SUBMISSION_CHECKS.map((c) => ({ id: c.id, label: c.label })),
};

describe("buildImmunefiReport", () => {
  it("renders all required sections in order", () => {
    const md = buildImmunefiReport(baseInput);
    const positions = [
      md.indexOf("# High IDOR"),
      md.indexOf("**Validation verdict**: CONFIRMED"),
      md.indexOf("## Summary"),
      md.indexOf("## Vulnerability Detail"),
      md.indexOf("## Impact"),
      md.indexOf("## Proof of Concept"),
      md.indexOf("## Mitigation"),
      md.indexOf("## Notes"),
    ];
    positions.forEach((p) => expect(p).toBeGreaterThan(-1));
    // 顺序:标题 → verdict → Summary → Detail → Impact → PoC → Mitigation → Notes
    expect(positions).toEqual([...positions].sort((a, b) => a - b));
  });

  it("includes program context header", () => {
    const md = buildImmunefiReport(baseInput);
    expect(md).toContain("**Program**: Example Program");
    expect(md).toContain("**In-scope**: *.example.com");
    expect(md).toContain("**Authorization**: policy URL");
  });

  it("marks incomplete checklist honestly", () => {
    const md = buildImmunefiReport({ ...baseInput, checksPassed: [] });
    expect(md).toMatch(/\[ \] Pre-submission checklist: 0\/6 passed/);
  });

  it("does not invent missing content — placeholders stay explicit", () => {
    const md = buildImmunefiReport({
      ...baseInput,
      summary: "",
      detail: "",
      verdict: "",
    });
    expect(md).toContain("[One or two sentences");
    expect(md).toContain("[Technical root cause");
    expect(md).toContain("[UNKNOWN — run finding-validation]");
  });

  it("uses severity label from the selected level", () => {
    const md = buildImmunefiReport({ ...baseInput, severity: "critical" });
    expect(md.startsWith("# Critical ")).toBe(true);
  });
});

describe("Immunefi severity tables", () => {
  it("all three categories cover 5 levels each", () => {
    for (const rows of Object.values(IMMUNEFI_TABLES)) {
      expect(rows).toHaveLength(5);
      expect(rows.map((r) => r.level)).toEqual([
        "critical",
        "high",
        "medium",
        "low",
        "none",
      ]);
    }
  });

  it("pre-submission checklist has exactly 6 checks", () => {
    expect(PRE_SUBMISSION_CHECKS).toHaveLength(6);
  });
});
