# 文件上传漏洞 Cheatsheet (kb/file-upload.md)

> 源:《File Upload Cheatsheet》(0xAwali 等公开 bounty 资料)。
> 《Bug Bounty from Scratch》称文件上传为 "winning horse" — 高影响、常被错误配置。
> ⚠️ 白帽纪律:上传的 payload 只用无害探针(如 `<?php system("id") ?>` 这类**只输出本机
> 信息的验证串**);不投真实 webshell、不维持访问、测完通知删除(kb/vuln-gotchas.md RCE 行)。

## 绕过技巧清单(按层)
### 1. Content-Type 层
- 改 MIME:`application/x-php` → `image/jpeg` / `image/gif`(服务端只信 Content-Type 即中招)

### 2. 扩展名层
- 双扩展:`file.php.jpg` / `file.jpg.php`
- 冷门扩展:`php4/php5/php6/phtml/phar/phtm/pht/pgif/inc/shtml`
- 大小写混淆:`file.pHP5`
- null byte(历史漏洞):`file.php%00.gif`

### 3. 魔术字节层
- GIF 头伪装:`GIF89a;` + payload,Content-Type 设 image/gif
- PNG/JPEG 头同理

### 4. 校验逻辑层
- 长度校验:用极短 payload(`<?=\`$_GET[x]\`?>`)
- 黑名单不完整 → 冷门扩展混用

## 上传功能的影响映射(按扩展类型)
| 可上传类型 | 潜在影响 |
| --- | --- |
| ASP/ASPX/PHP* | Webshell/RCE(证明原语即止) |
| SVG | Stored XSS、SSRF、XXE |
| GIF | Stored XSS、SSRF |
| CSV | CSV 注入(公式注入) |
| XML | XXE |
| AVI | LFI、SSRF |
| HTML/JS | HTML 注入、XSS、Open redirect |
| PNG/JPEG | Pixel flood(DoS — **不算发现**,RoE 违规) |
| ZIP | 经 LFI 的 RCE、DoS |
| PDF/PPTX | SSRF、Blind XXE |

## 报告标准
- 证明"可上传 + 可执行(或可达影响)"两步;只有上传无执行 = 通常 N/A 或低危
- SVG→Stored XSS 按 XSS 行标准:目标 origin 上 JS 执行证明(kb/vuln-gotchas.md)
- 上传的测试文件清单写进报告 Cleanup 段
- 参考资源:0xAwali vulnerability-Checklist 仓库(公开)
