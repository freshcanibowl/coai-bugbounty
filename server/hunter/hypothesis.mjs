/* CoAi Hunter — AI 候选假设生成器。
   原则（kb/telenor-playbook.md + kb/vuln-gotchas.md）：
   - AI 只生成假设,不生成结论
   - 每条假设必须带：判定标准 + 最小验证动作 + 置信度
   - 逻辑类优先（IDOR/AuthZ/业务逻辑/信息泄露）,符合真实项目 Qualifying 矩阵
   - 不输出自动化利用代码
   输入是侦察记录（endpoints/headers/wayback 等），输出是结构化候选清单。 */

const HYPOTHESIS_TEMPLATES = [
  {
    id: "H-IDOR",
    type: "IDOR",
    cwe: "CWE-639",
    confidence: "MEDIUM",
    trigger: (ctx) => ctx.endpoints.some((e) => /\{|\bid\b|user|profile|order|invoice|account|document/i.test(e)),
    hypothesis: (e) => ({
      title: `可能的 IDOR：${e} 含资源标识参数`,
      endpoint: e,
      minVerification: "注册测试账号 A/B，A 会话请求 B 的资源标识，对比响应归属字段",
      criteria: "A 会话返回 B 的数据字段（email/username）→ CWE-639；返回 403/404 → 服务端有归属校验",
      note: "kb/vuln-gotchas.md：双账号标准，缺数据归属证明即 N/A",
    }),
  },
  {
    id: "H-AUTHZ",
    type: "AUTHZ_BYPASS",
    cwe: "CWE-285",
    confidence: "LOW",
    trigger: (ctx) => ctx.endpoints.some((e) => /admin|manage|internal|debug|console/i.test(e)),
    hypothesis: (e) => ({
      title: `可能的管理面越权：${e}`,
      endpoint: e,
      minVerification: "低权限会话直接请求该端点，观察 403 vs 200",
      criteria: "低权限返回业务数据 → CWE-285；SPA 壳加载不算（kb/vuln-gotchas.md）",
      note: "需要服务端鉴权缺失证据",
    }),
  },
  {
    id: "H-INFO",
    type: "INFO_DISCLOSURE",
    cwe: "CWE-200",
    confidence: "LOW",
    trigger: (ctx) => ctx.endpoints.some((e) => /swagger|openapi|\.json$|debug|config|backup|\.map$/i.test(e)),
    hypothesis: (e) => ({
      title: `可能的配置/文档暴露：${e}`,
      endpoint: e,
      minVerification: "请求该路径，检查是否含内部端点、密钥形态字段",
      criteria: "暴露的可利用凭证才合格（需利用 PoC）— 仅文档/堆栈不符合 Telenor 类规则",
      note: "kb/telenor-playbook.md：无利用证明的信息泄露不合格",
    }),
  },
  {
    id: "H-LOGIC",
    type: "BUSINESS_LOGIC",
    cwe: "CWE-840",
    confidence: "LOW",
    trigger: (ctx) => ctx.endpoints.some((e) => /checkout|payment|coupon|cart|order|price|quantity/i.test(e)),
    hypothesis: (e) => ({
      title: `可能的业务逻辑缺陷：${e} 状态机校验`,
      endpoint: e,
      minVerification: "构造边界值（负数量/重复使用/前后状态不一致），观察实际状态/金额变化",
      criteria: "实际金额或状态非预期变化 → CWE-840；理论可行不算",
      note: "kb/vuln-gotchas.md：竞态证据是最终账本不是响应码",
    }),
  },
  {
    id: "H-CORS",
    type: "CORS",
    cwe: "CWE-942",
    confidence: "MEDIUM",
    trigger: (ctx) => ctx.headersWithCredentials,
    hypothesis: () => ({
      title: "CORS 反射 + 凭证组合",
      endpoint: "(从 http 模块响应头中发现的 ACAO 端点)",
      minVerification: "三条件验证：①ACAO 允许跨域 ②响应含 JS 可读凭证 ③可复现跨域读取",
      criteria: "三条件齐 → 合格；缺一 → NOT_QUALIFYING（kb/telenor-playbook.md）",
      note: "仅头部反射无凭证读 = 不合格",
    }),
  },
];

/**
 * @param {object} reconData — 一次侦察 run 的 records（来自 /api/recon/run 输出）
 * @returns {{ hypotheses: Array, summary: object }}
 */
export function generateHypotheses(reconRecords) {
  const ctx = {
    endpoints: [],
    headersWithCredentials: false,
  };

  for (const rec of reconRecords) {
    if (rec.module === "endpoints" && rec.ok) {
      ctx.endpoints.push(...(rec.data.endpoints || []));
    }
    if (rec.module === "http" && rec.ok && rec.data.headers) {
      const h = rec.data.headers;
      const acao = h["access-control-allow-origin"];
      if (acao && h["access-control-allow-credentials"] === "true") {
        ctx.headersWithCredentials = true;
      }
    }
  }

  ctx.endpoints = [...new Set(ctx.endpoints)];
  const hypotheses = [];

  for (const tmpl of HYPOTHESIS_TEMPLATES) {
    if (!tmpl.trigger(ctx)) continue;
    if (tmpl.id === "H-CORS") {
      hypotheses.push({ id: `${tmpl.id}-1`, type: tmpl.type, cwe: tmpl.cwe, confidence: tmpl.confidence, ...tmpl.hypothesis(ctx) });
    } else {
      // 每类最多取 5 个端点生成假设，防噪音
      const matches = ctx.endpoints.filter((e) => {
        const t = tmpl.id;
        if (t === "H-IDOR") return /\{|\bid\b|user|profile|order|invoice|account|document/i.test(e);
        if (t === "H-AUTHZ") return /admin|manage|internal|debug|console/i.test(e);
        if (t === "H-INFO") return /swagger|openapi|\.json$|debug|config|backup|\.map$/i.test(e);
        return /checkout|payment|coupon|cart|order|price|quantity/i.test(e);
      }).slice(0, 5);
      for (const e of matches) {
        hypotheses.push({ id: `${tmpl.id}-${hypotheses.length + 1}`, type: tmpl.type, cwe: tmpl.cwe, confidence: tmpl.confidence, ...tmpl.hypothesis(e) });
      }
    }
  }

  return {
    hypotheses,
    summary: {
      endpointsScanned: ctx.endpoints.length,
      credentialCorsDetected: ctx.headersWithCredentials,
      totalHypotheses: hypotheses.length,
      byType: hypotheses.reduce((acc, h) => ((acc[h.type] = (acc[h.type] || 0) + 1), acc), {}),
      disclaimer: "AI 只生成假设不生成结论 — 每条须经人工最小复现 + EvidenceKit 签封后才可进入报告",
    },
  };
}

/** 构建约束版 AI 提示词（供人工粘贴到 LLM,或未来接入 LLM API） */
export function buildConstrainedPrompt(hypotheses, target) {
  const list = hypotheses.map((h, i) =>
    `${i + 1}. [${h.confidence}] ${h.title}\n   端点: ${h.endpoint}\n   最小验证: ${h.minVerification}\n   判定: ${h.criteria}`
  ).join("\n");
  return `你是一位资深白帽测试工程师。以下目标是【已授权测试范围】。
目标：${target}

以下是基于被动侦察生成的候选假设清单（共 ${hypotheses.length} 条）：
${list}

任务：
1) 对每条假设,评估其验证步骤是否完整、判定标准是否可操作;有遗漏请补全
2) 标注你认为 [LOW-CONFIDENCE] 需要额外信息的条目
3) 不确定的明确说"证据缺失",禁止编造影响范围
4) 只输出人工可执行的验证步骤,不输出自动化利用代码
5) 输出格式：按假设编号,每条给"补全后的验证步骤 + 判定标准"`;
}
