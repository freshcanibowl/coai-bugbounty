from __future__ import annotations
from dataclasses import dataclass
from typing import Optional
from urllib.parse import urlparse


@dataclass(frozen=True)
class ScopeDecision:
    allowed: bool
    matched_rule: Optional[str]
    reason: str


class ScopeGuard:
    """请求发出前的 scope 判定。exclude 永远优先；通配符不匹配裸域。

    scope.json 由人工从官方 program 页面逐条抄录（含 captured_at），
    不做自动抓取 — 官方页面是唯一事实来源。
    """

    def __init__(self, scope_doc: dict):
        self.program = scope_doc.get("program", "unknown")
        self._allow = [r.lower().strip() for r in scope_doc.get("allow", [])]
        self._exclude = [r.lower().strip() for r in scope_doc.get("exclude", [])]

    @staticmethod
    def _extract_host(value: str) -> str:
        value = value.strip()
        if "://" in value:
            return (urlparse(value).hostname or "").lower().rstrip(".")
        return value.lower().rstrip(".")

    @staticmethod
    def _matches(rule: str, host: str) -> bool:
        if rule.startswith("*."):
            base = rule[2:]
            # 通配符匹配一层或多层子域，不匹配裸域本身
            return host != base and host.endswith("." + base)
        return host == rule

    def check(self, target: str) -> ScopeDecision:
        host = self._extract_host(target)
        if not host:
            return ScopeDecision(False, None, "invalid_host")

        for rule in self._exclude:
            if self._matches(rule, host):
                return ScopeDecision(False, rule, "excluded")

        for rule in self._allow:
            if self._matches(rule, host):
                return ScopeDecision(True, rule, "allowed")

        return ScopeDecision(False, None, "not_in_scope")
