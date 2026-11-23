# EDR 与硬件遥测检测 (kb/edr-hardware-telemetry.md)

> 源:Prelude Research《Closing the Execution Gap: Hardware-Backed Telemetry for Detecting
> Out-Of-Context Execution》(公开论文,34 页)。**防御方视角** — 理解检测原理
> 帮助白帽理解为什么某些行为会触发告警,以及如何设计"不惊动 SOC 的验证动作"。

## 核心论点
- 现代攻击已转向内存执行(无落盘痕迹);EDR 靠固定观察点的规则检测陷入"猫鼠游戏"
- 论文方案:在**执行点本身**(CPU)建立不可绕过的观测 — LBR(Last Branch Record)、
  Intel Processor Trace(IPT)+ OS 上下文切换 + PMI 事件关联
- 观测"私有内存中的代码执行"(无文件恶意软件核心特征)→ 生成事件溯源图
  (进程/线程/内存区域关系图)

## 与赏金/渗透的关系
- **授权测试中 SOC 告警是预期行为**:正规程序会告知你测试会触发告警;
  报告中的"测试声明"段应写明本次验证的行为范围
- **理解"安全指纹"概念**(kb FindingsSection 的 Rookie 模式已含):验证动作应选择
  不改变主机数据的无害探针 — 这不是"规避检测",而是最小影响原则
- **规避检测本身 ≠ 发现**:绕过 EDR 的技术在赏金中不可报告、不可演示
  (对比 kb/aws-pentest.md:CloudTrail 规避永远是违规)

## 检测演进的知识价值
理解规则检测 → 行为检测 → 硬件遥测的演进,有助于:
1. 写报告时描述"该发现为什么现有防御没拦住"(分诊员加分项)
2. 红队/紫队协作场景(如果以后做付费渗透)理解蓝队视角
