import { useEffect, useRef, useState } from "react";
import type { FormEvent, ReactNode } from "react";
import {
  AlertTriangle,
  Calendar,
  ExternalLink,
  FileText,
  Globe,
  ListChecks,
  Pencil,
  Plus,
  Trash2,
  Users,
} from "lucide-react";
import {
  addProgram,
  nextProgramId,
  removeProgram,
  setProgramStage,
  SOURCES,
  STAGES,
  STAGE_LABEL,
  subscribeNewProgram,
  trySetProgramStage,
  updateProgram,
  usePrograms,
} from "../../data/programs";
import type { BountyProgram, ProgramDraft, ProgramStage } from "../../data/programs";
import { Card, SectionTitle } from "../ui";

const STAGE_ORDER: ProgramStage[] = ["candidate", "research", "approved", "hunting", "reporting", "closed"];

export function competitionLabel(n: number) {
  return n > 100 ? "高" : n > 20 ? "中" : "低";
}

type ModalState =
  | { mode: "create" }
  | { mode: "edit"; program: BountyProgram }
  | { mode: "closed" };

type FormState = {
  name: string;
  source: string;
  url: string;
  stage: ProgramStage;
  scopesText: string;
  outOfScopeText: string;
  authorizationProof: string;
  maxBounty: string;
  minBounty: string;
  publicReports: string;
  lastUpdate: string;
  environment: BountyProgram["environment"] | "";
  userAgent: string;
  rulesText: string;
  notes: string;
  contacts: string;
  tags: string;
};

const EMPTY_FORM = (): FormState => ({
  name: "",
  source: SOURCES[0],
  url: "",
  stage: "candidate",
  scopesText: "",
  outOfScopeText: "",
  authorizationProof: "",
  maxBounty: "",
  minBounty: "",
  publicReports: "",
  lastUpdate: "",
  environment: "",
  userAgent: "",
  rulesText: "",
  notes: "",
  contacts: "",
  tags: "",
});

export function ProgramsSection({
  onRequestReport,
}: {
  onRequestReport: (programId: string) => void;
}) {
  const programs = usePrograms();
  const [modal, setModal] = useState<ModalState>({ mode: "closed" });
  const triggerRef = useRef<HTMLElement | null>(null);

  /* 顶栏「+ 新增」信号 → 打开新建弹窗 */
  useEffect(() => subscribeNewProgram(() => openCreate()), []);

  const openCreate = () => {
    triggerRef.current = document.activeElement as HTMLElement | null;
    setModal({ mode: "create" });
  };
  const openEdit = (p: BountyProgram) => {
    triggerRef.current = document.activeElement as HTMLElement | null;
    setModal({ mode: "edit", program: p });
  };
  const close = () => {
    setModal({ mode: "closed" });
    triggerRef.current?.focus?.();
  };

  const grouped = STAGE_ORDER.map((s) => ({
    stage: s,
    items: programs.filter((p) => p.stage === s),
  }));

  const totalScopes = programs.reduce((a, p) => a + p.scopeCount, 0);
  const hunting = programs.filter((p) => p.stage === "hunting" || p.stage === "reporting").length;

  return (
    <Card>
      <SectionTitle
        icon={ListChecks}
        title="研究池"
        meta={`${programs.length} programs · ${totalScopes} scopes · ${hunting} 在测/报告`}
        action={
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex items-center gap-1.5 rounded-md border border-accent/50 bg-accent/10 px-2.5 py-1.5 text-xs font-semibold text-accent transition-all duration-150 ease-out hover:bg-accent/20 focus-visible:outline focus-visible:outline-2 focus-visible:outline-ring active:scale-[0.97]"
          >
            <Plus className="size-3.5" aria-hidden />
            新增 Program
          </button>
        }
      />

      {/* 阶段看板 */}
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
        {grouped.map(({ stage, items }) => (
          <div key={stage} className="rounded-lg border border-border bg-surface/30 p-2.5">
            <div className="mb-2 flex items-center gap-2 px-1">
              <span
                className={`size-1.5 rounded-full ${
                  stage === "hunting"
                    ? "bg-primary"
                    : stage === "reporting"
                      ? "bg-warning"
                      : "bg-muted"
                }`}
                aria-hidden
              />
              <h3 className="text-[11px] font-semibold uppercase tracking-widest text-foreground">
                {STAGE_LABEL[stage]}
              </h3>
              <span className="ml-auto text-[10px] tabular-nums text-muted">{items.length}</span>
            </div>

            {items.length === 0 ? (
              <p className="rounded-md border border-dashed border-border/70 px-2 py-4 text-center text-[11px] text-muted">
                空 — 用「+ 新增」或聊天添加
              </p>
            ) : (
              <ul className="space-y-2">
                {items.map((p) => (
                  <ProgramCard key={p.id} program={p} onEdit={() => openEdit(p)} onReport={onRequestReport} />
                ))}
              </ul>
            )}
          </div>
        ))}
      </div>

      {modal.mode !== "closed" && (
        <ProgramFormModal
          mode={modal.mode}
          program={modal.mode === "edit" ? modal.program : undefined}
          onClose={close}
        />
      )}
    </Card>
  );
}

/* ══ 单卡片 ═══════════════════════════════════════════════ */

function ProgramCard({
  program: p,
  onEdit,
  onReport,
}: {
  program: BountyProgram;
  onEdit: () => void;
  onReport: (id: string) => void;
}) {
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [guardMsg, setGuardMsg] = useState<string | null>(null);
  const comp = competitionLabel(p.publicReports);
  const compTone =
    comp === "高" ? "border-warning/40 bg-warning/10 text-warning"
    : comp === "中" ? "border-sev-info/40 bg-sev-info/10 text-sev-info"
    : "border-accent/40 bg-accent/10 text-accent";

  return (
    <li className="rounded-md border border-border bg-surface-2/40 p-2.5 transition-colors duration-150 hover:border-primary/30">
      {/* 头:名称 + 源 */}
      <div className="flex items-start gap-2">
        <div className="min-w-0">
          <p className="truncate text-[13px] font-bold text-foreground">{p.name}</p>
          <p className="truncate text-[10px] text-muted">
            {p.id} · {p.source}
            {p.url && (
              <a
                href={p.url}
                target="_blank"
                rel="noreferrer"
                className="ml-1 inline-flex items-center gap-0.5 text-primary hover:underline"
              >
                <ExternalLink className="size-3" aria-hidden />
              </a>
            )}
          </p>
        </div>
        <span className={`ml-auto shrink-0 rounded-sm border px-1.5 py-0.5 text-[10px] font-semibold ${compTone}`}>
          竞争{comp}
        </span>
      </div>

      {/* 阶段流转(授权守卫:approved 及之后需 scope+授权证明+out-of-scope) */}
      <StageStepper
        stage={p.stage}
        onMove={(s) => {
          const r = trySetProgramStage(p.id, s);
          if (!r.ok && r.reason) {
            setGuardMsg({ id: p.id, reason: r.reason });
          } else {
            setGuardMsg((m) => (m?.id === p.id ? null : m));
          }
        }}
      />
      {guardMsg?.id === p.id && (
        <p
          role="alert"
          className="mt-1.5 rounded-sm border border-warning/40 bg-warning/10 px-2 py-1 text-[10px] text-warning"
        >
          流转被授权守卫拦截:{guardMsg.reason}
        </p>
      )}

      {/* 关键指标 */}
      <div className="mt-2 flex flex-wrap gap-1.5 text-[10px]">
        <span className="rounded-sm border border-border px-1.5 py-0.5 text-muted">{p.scopeCount} scopes</span>
        {p.maxBounty != null && (
          <span className="rounded-sm border border-accent/40 bg-accent/10 px-1.5 py-0.5 text-accent">
            ${p.maxBounty.toLocaleString()} 上限
          </span>
        )}
        {p.minBounty != null && (
          <span className="rounded-sm border border-border px-1.5 py-0.5 text-muted">
            ${p.minBounty} 起
          </span>
        )}
        <span className="inline-flex items-center gap-1 rounded-sm border border-border px-1.5 py-0.5 text-muted">
          <Users className="size-3" aria-hidden />
          {p.publicReports} 报告
        </span>
        {p.environment && (
          <span
            className={`rounded-sm border px-1.5 py-0.5 ${
              p.environment === "production"
                ? "border-warning/40 bg-warning/10 text-warning"
                : "border-sev-info/40 bg-sev-info/10 text-sev-info"
            }`}
          >
            {p.environment}
          </span>
        )}
        {p.lastUpdate && (
          <span className="inline-flex items-center gap-1 rounded-sm border border-border px-1.5 py-0.5 text-muted">
            <Calendar className="size-3" aria-hidden />
            {p.lastUpdate}
          </span>
        )}
      </div>

      {/* scopes */}
      <div className="mt-2">
        <p className="text-[10px] uppercase tracking-widest text-muted">Scopes</p>
        <ul className="mt-1 flex flex-wrap gap-1">
          {p.scopes.slice(0, 3).map((s) => (
            <li key={s} className="truncate rounded-sm bg-background/70 px-1.5 py-0.5 font-mono text-[10px] text-primary/90 max-w-[160px]">
              {s}
            </li>
          ))}
          {p.scopes.length > 3 && (
            <li className="rounded-sm border border-border px-1.5 py-0.5 text-[10px] text-muted">
              +{p.scopes.length - 3}
            </li>
          )}
        </ul>
      </div>

      {/* UA + rules */}
      {p.userAgent && (
        <p className="mt-1.5 truncate font-mono text-[10px] text-sev-info/80">UA: {p.userAgent}</p>
      )}
      {p.rules.length > 0 && (
        <ul className="mt-1.5 space-y-0.5">
          {p.rules.map((r) => (
            <li key={r} className="flex gap-1.5 text-[10px] text-muted">
              <AlertTriangle className="mt-0.5 size-2.5 shrink-0 text-warning" aria-hidden />
              {r}
            </li>
          ))}
        </ul>
      )}

      {/* 笔记 */}
      {p.notes && (
        <p className="mt-1.5 rounded-sm border-l-2 border-primary/50 bg-background/60 px-2 py-1 text-[10px] leading-relaxed text-foreground/75">
          {p.notes}
        </p>
      )}

      {/* tags */}
      {p.tags.length > 0 && (
        <div className="mt-1.5 flex flex-wrap gap-1">
          {p.tags.map((t) => (
            <span key={t} className="rounded-sm bg-primary/10 px-1.5 py-0.5 text-[9px] uppercase tracking-wider text-primary">
              {t}
            </span>
          ))}
        </div>
      )}

      {/* 操作 */}
      <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
        <button
          type="button"
          onClick={onEdit}
          className="inline-flex items-center gap-1 rounded-sm border border-border px-2 py-1 text-[10px] text-muted transition-colors duration-150 hover:border-primary/40 hover:text-primary focus-visible:outline focus-visible:outline-2 focus-visible:outline-ring"
        >
          <Pencil className="size-3" aria-hidden />
          编辑
        </button>
        {p.stage === "reporting" && (
          <button
            type="button"
            onClick={() => onReport(p.id)}
            className="inline-flex items-center gap-1 rounded-sm border border-accent/50 bg-accent/10 px-2 py-1 text-[10px] font-semibold text-accent transition-all duration-150 ease-out hover:bg-accent/20 focus-visible:outline focus-visible:outline-2 focus-visible:outline-ring active:scale-[0.97]"
          >
            <FileText className="size-3" aria-hidden />
            生成提交报告
          </button>
        )}
        <span className="ml-auto" />
        {confirmDelete ? (
          <span className="inline-flex items-center gap-1.5">
            <span className="text-[10px] text-destructive">删除?(笔记一并删除)</span>
            <button
              type="button"
              onClick={() => removeProgram(p.id)}
              className="rounded-sm border border-destructive/50 bg-destructive/10 px-2 py-1 text-[10px] font-semibold text-destructive transition-all duration-150 ease-out hover:bg-destructive/20 focus-visible:outline focus-visible:outline-2 focus-visible:outline-ring active:scale-[0.97]"
            >
              确认
            </button>
            <button
              type="button"
              onClick={() => setConfirmDelete(false)}
              className="rounded-sm border border-border px-2 py-1 text-[10px] text-muted focus-visible:outline focus-visible:outline-2 focus-visible:outline-ring"
            >
              取消
            </button>
          </span>
        ) : (
          <button
            type="button"
            onClick={() => setConfirmDelete(true)}
            aria-label={`删除 ${p.name}`}
            className="rounded-sm p-1 text-muted transition-colors duration-150 hover:text-destructive focus-visible:outline focus-visible:outline-2 focus-visible:outline-ring"
          >
            <Trash2 className="size-3.5" aria-hidden />
          </button>
        )}
      </div>
    </li>
  );
}

function StageStepper({
  stage,
  onMove,
}: {
  stage: ProgramStage;
  onMove: (s: ProgramStage) => void;
}) {
  return (
    <div
      role="group"
      aria-label="阶段流转"
      className="mt-2 flex items-center justify-between rounded-sm border border-border/70 bg-background/50 px-2 py-1"
    >
      {STAGE_ORDER.map((s) => {
        const active = s === stage;
        const idx = STAGE_ORDER.indexOf(stage);
        const passed = STAGE_ORDER.indexOf(s) <= idx;
        return (
          <button
            key={s}
            type="button"
            onClick={() => onMove(s)}
            title={s === stage ? STAGE_LABEL[s] : `流转到 ${STAGE_LABEL[s]}`}
            aria-label={`${STAGE_LABEL[s]}${active ? "(当前)" : ""}`}
            aria-current={active ? "step" : undefined}
            className={`flex flex-col items-center gap-0.5 rounded-sm px-1 py-0.5 transition-colors duration-150 focus-visible:outline focus-visible:outline-2 focus-visible:outline-ring ${
              active
                ? "text-primary"
                : passed
                  ? "text-muted hover:text-sev-info"
                  : "text-border hover:text-muted"
            }`}
          >
            <span
              className={`block h-1.5 w-1.5 rounded-full border ${
                active
                  ? "border-primary bg-primary shadow-[0_0_6px_var(--color-primary)]"
                  : passed
                    ? "border-border bg-surface-2"
                    : "border-border bg-transparent"
              }`}
              aria-hidden
            />
            <span className="text-[8px] leading-none">{STAGE_LABEL[s]}</span>
          </button>
        );
      })}
    </div>
  );
}

/* ══ 弹窗表单(新增/编辑共用) ══════════════════════════════ */

function ProgramFormModal({
  mode,
  program,
  onClose,
}: {
  mode: "create" | "edit";
  program?: BountyProgram;
  onClose: () => void;
}) {
  const [form, setForm] = useState<FormState>(() =>
    program
      ? {
          name: program.name,
          source: program.source,
          url: program.url ?? "",
          stage: program.stage,
          scopesText: program.scopes.join("\n"),
          outOfScopeText: (program.outOfScope ?? []).join("\n"),
          authorizationProof: program.authorizationProof ?? "",
          maxBounty: program.maxBounty != null ? String(program.maxBounty) : "",
          minBounty: program.minBounty != null ? String(program.minBounty) : "",
          publicReports: String(program.publicReports),
          lastUpdate: program.lastUpdate ?? "",
          environment: program.environment ?? "",
          userAgent: program.userAgent ?? "",
          rulesText: program.rules.join("\n"),
          notes: program.notes,
          contacts: program.contacts ?? "",
          tags: program.tags.join(", "),
        }
      : EMPTY_FORM(),
  );
  const [error, setError] = useState("");
  const dialogRef = useRef<HTMLDivElement>(null);

  /* 打开聚焦首字段;Esc 关闭;Tab 圈禁 */
  useEffect(() => {
    const el = dialogRef.current;
    el?.querySelector<HTMLElement>("input, select, textarea, button")?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === "Tab" && el) {
        const focusables = Array.from(
          el.querySelectorAll<HTMLElement>(
            'button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
          ),
        );
        if (focusables.length === 0) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        const active = document.activeElement;
        if (e.shiftKey && (active === first || !el.contains(active))) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && (active === last || !el.contains(active))) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);

  const set = <K extends keyof FormState>(k: K, v: FormState[K]) =>
    setForm((f) => ({ ...f, [k]: v }));

  const scopeCount = form.scopesText
    .split(/[,，\n]+/)
    .map((s) => s.trim())
    .filter(Boolean).length;

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const scopes = form.scopesText
      .split(/[,，\n]+/)
      .map((s) => s.trim())
      .filter(Boolean);
    if (!form.name.trim()) {
      setError("名称不能为空。");
      return;
    }
    if (scopes.length === 0) {
      setError("至少填写一个 scope(逗号或换行分隔)。");
      return;
    }
    const draft: ProgramDraft = {
      name: form.name.trim(),
      source: form.source,
      url: form.url.trim() || undefined,
      stage: form.stage,
      scopes,
      outOfScope: form.outOfScopeText
        .split(/[,，\n]+/)
        .map((s) => s.trim())
        .filter(Boolean),
      authorizationProof: form.authorizationProof.trim() || undefined,
      maxBounty: form.maxBounty ? parseInt(form.maxBounty, 10) : undefined,
      minBounty: form.minBounty ? parseInt(form.minBounty, 10) : undefined,
      publicReports: form.publicReports ? parseInt(form.publicReports, 10) : 0,
      lastUpdate: form.lastUpdate || undefined,
      environment: form.environment || undefined,
      userAgent: form.userAgent.trim() || undefined,
      rules: form.rulesText
        .split("\n")
        .map((s) => s.trim())
        .filter(Boolean),
      notes: form.notes.trim(),
      contacts: form.contacts.trim() || undefined,
      tags: form.tags
        .split(/[,，]/)
        .map((s) => s.trim())
        .filter(Boolean),
    };
    if (mode === "edit" && program) {
      updateProgram(program.id, draft);
    } else {
      addProgram({ ...draft, id: nextProgramId() });
    }
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 grid place-items-center bg-black/60 p-3 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="program-modal-title"
        className="max-h-[88vh] w-full max-w-lg overflow-y-auto rounded-lg border border-border bg-surface p-4 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 id="program-modal-title" className="text-sm font-semibold uppercase tracking-widest text-foreground">
          {mode === "create" ? "新增 Program" : `编辑 ${program?.name}`}
        </h2>

        <form onSubmit={submit} noValidate className="mt-3 space-y-3">
          <Field label="名称 *">
            <input value={form.name} onChange={(e) => set("name", e.target.value)} className={inp} aria-required="true" />
          </Field>

          <div className="grid grid-cols-2 gap-3">
            <Field label="来源">
              <select value={form.source} onChange={(e) => set("source", e.target.value)} className={inp}>
                {SOURCES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="阶段">
              <select value={form.stage} onChange={(e) => set("stage", e.target.value as ProgramStage)} className={inp}>
                {STAGES.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.label}
                  </option>
                ))}
              </select>
            </Field>
          </div>

          <Field label={`Scope 清单 *(${scopeCount} 个)`}>
            <textarea
              rows={3}
              value={form.scopesText}
              onChange={(e) => set("scopesText", e.target.value)}
              placeholder={"*.example.com\napi.example.com"}
              className={`${inp} resize-y font-mono`}
              aria-required="true"
            />
          </Field>

          <Field label="Out-of-scope 清单 *(官方未明示也请注明)">
            <textarea
              rows={2}
              value={form.outOfScopeText}
              onChange={(e) => set("outOfScopeText", e.target.value)}
              placeholder={"admin.example.com\n第三方 SaaS 子域"}
              className={`${inp} resize-y font-mono`}
              aria-required="true"
            />
          </Field>

          <Field label="授权证明 *(项目链接 / 邮件确认 / 授权书)">
            <input
              value={form.authorizationProof}
              onChange={(e) => set("authorizationProof", e.target.value)}
              placeholder="https://hackerone.com/xxx 或 测试授权邮件已收讫"
              className={inp}
              aria-required="true"
            />
          </Field>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <Field label="上限$">
              <input inputMode="numeric" value={form.maxBounty} onChange={(e) => set("maxBounty", e.target.value)} className={inp} />
            </Field>
            <Field label="最低$">
              <input inputMode="numeric" value={form.minBounty} onChange={(e) => set("minBounty", e.target.value)} className={inp} />
            </Field>
            <Field label="公开报告数">
              <input inputMode="numeric" value={form.publicReports} onChange={(e) => set("publicReports", e.target.value)} className={inp} />
            </Field>
            <Field label="最近更新">
              <input type="date" value={form.lastUpdate} onChange={(e) => set("lastUpdate", e.target.value)} className={inp} />
            </Field>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <Field label="环境">
              <select value={form.environment} onChange={(e) => set("environment", e.target.value as BountyProgram["environment"] | "")} className={inp}>
                <option value="">—</option>
                <option value="dedicated">dedicated 专用</option>
                <option value="staging">staging</option>
                <option value="sandbox">sandbox</option>
                <option value="production">production</option>
              </select>
            </Field>
            <Field label="User-Agent">
              <input value={form.userAgent} onChange={(e) => set("userAgent", e.target.value)} className={inp} placeholder="官方要求的 UA" />
            </Field>
          </div>

          <Field label="rules(每行一条禁止项)">
            <textarea rows={2} value={form.rulesText} onChange={(e) => set("rulesText", e.target.value)} className={`${inp} resize-y`} />
          </Field>

          <Field label="研究笔记">
            <textarea rows={2} value={form.notes} onChange={(e) => set("notes", e.target.value)} className={`${inp} resize-y`} />
          </Field>

          <div className="grid grid-cols-2 gap-3">
            <Field label="报告接收渠道">
              <input value={form.contacts} onChange={(e) => set("contacts", e.target.value)} className={inp} />
            </Field>
            <Field label="标签(逗号分隔)">
              <input value={form.tags} onChange={(e) => set("tags", e.target.value)} className={inp} placeholder="cloud, financial" />
            </Field>
          </div>

          {error && (
            <p role="alert" className="rounded-sm border border-destructive/40 bg-destructive/10 px-2 py-1.5 text-[11px] text-destructive">
              {error}
            </p>
          )}

          <div className="flex justify-end gap-2 border-t border-border pt-3">
            <button
              type="button"
              onClick={onClose}
              className="rounded-md border border-border px-3 py-1.5 text-xs text-muted transition-colors duration-150 hover:text-foreground focus-visible:outline focus-visible:outline-2 focus-visible:outline-ring"
            >
              取消
            </button>
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 rounded-md border border-accent/50 bg-accent/10 px-3 py-1.5 text-xs font-semibold text-accent transition-all duration-150 ease-out hover:bg-accent/20 focus-visible:outline focus-visible:outline-2 focus-visible:outline-ring active:scale-[0.97]"
            >
              <Globe className="size-3.5" aria-hidden />
              {mode === "create" ? "保存并入池" : "保存修改"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1 block text-[10px] uppercase tracking-widest text-muted">{label}</span>
      {children}
    </label>
  );
}

const inp =
  "w-full rounded-md border border-border bg-surface-2/60 px-2.5 py-1.5 text-[12px] text-foreground placeholder:text-muted/60 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/30";