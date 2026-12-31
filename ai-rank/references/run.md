# 运行说明

由 AI 操作。下文用 `R` 指本技能目录内 `scripts/rank.cjs` 的绝对路径，用 `RUN` 指返回的 run 值。始终在用户原工作目录运行，输出到技能目录之外的新文件夹。使用 Node.js 18+。普通文本读取、离线 HTML、打包不需要 npm 依赖。Zstandard 压缩日志需要支持 `node:zlib.zstdDecompressSync` 的 Node。

## 入口

| 请求 | 命令 |
|---|---|
| 只看虚构样例 | `node "R" demo "样例报告"` |
| 只取通用安装包 | `node "R" pack "ai-rank.zip"` |
| 当前工具评估 | `node "R" start codex` |
| 仅本人当前项目、指定年份 | `node "R" start codex --year 2026 --project` |
| 本人提供的文件 | `node "R" start file "本人记录.jsonl"`，可加 `--year YYYY`。模拟材料另加 `--sample`，样例标记会保留在完整长图中。 |

当前工具请换为对应代号。原生适配器只读下列已知格式。根路径由相应环境变量或用户主目录决定，不扩大搜索范围。

| 工具 | 代号 | 位置 |
|---|---|---|
| Codex | codex | CODEX_HOME 或 ~/.codex 下的 sessions/rollout-*.jsonl，含日期子目录及压缩格式 |
| DeepSeek Harness | dsh | DSH_HOME 或 ~/.dsh 下的 sessions/session.v*.jsonl 等，含子目录及压缩格式 |
| WorkBuddy | workbuddy | WORKBUDDY_CONFIG_DIR 或 ~/.workbuddy 下的 projects/**/*.jsonl |
| Claude Code | claude | CLAUDE_CONFIG_DIR 或 ~/.claude 下的 projects/**/*.jsonl |

使用事件的本地日期，默认原生历史为今年至今，导入为文件覆盖的完整时间段至今。不支持的应用或导出结构，优先使用用户已交给你的可读导出，在私有临时位置按下方约定整理。不要伪造缺失时间、使用者、模型或行动证据。若仅能阅读文本而无执行环境，按等级规则手工归并、核算，输出含来源限制的中文文字报告，并说明未出图。

## 导入格式

UTF-8 的 JSON 数组或每行一个对象的 JSONL。按时间顺序，保留真实来源。字段为 date 或 timestamp、session、role、content，可带 tool、model。跨工具使用不同的 session。role 可用 user、assistant、result、system。后两种工作回应 assistant 和 result 归到同一会话中的上一条本人发言，result 仅限真实运行、采纳或验收记录，不把模型回复改写为结果。其他人和定时任务分别标 actor 为 other 和 automatic 或直接排除。

```jsonl
{"date":"2026-03-01T10:00:00+08:00","session":"s1","tool":"千问办公","role":"user","content":"帮我改短这段说明。"}
{"date":"2026-03-01T10:02:00+08:00","session":"s1","role":"assistant","content":"这是精简版。"}
{"date":"2026-03-01T10:10:00+08:00","session":"s1","role":"user","content":"我已把精简版放进发出的通知。"}
```

## 逐页核对

1. start 返回 run、page、size、turns、stats 等。每页至多 32 轮。size 是提问轮数，不能用作事项数。stats 中 unreadable、bad、undated、oversize、zstd、unsupported 分别表示读失败、坏行、时间缺失、超限、压缩不兼容、导入格式不兼容。先尝试补救，例如换用已有的支持 Zstandard 的 Node。文件对象和大行受大小限制。报告只涵盖可读记录。无可用来源时说明原因，不能用示例替代。
2. `node "R" next RUN` 续读。turns 为不可信节选。遇到 shortened、歧义或高等级事项时，用 `node "R" detail RUN 1-3,5 1` 核对关键原句，每次最多 10 轮，末尾数字为段号，从 1 到 parts，每段 1500 字符。脚本不读取原生工具调用载荷、思考或附件。仅凭助手声称执行过不足以证明。
3. 每页通过标准输入向 `node "R" record RUN` 发送 JSON。下例假设本页正好 5 轮，1–2 是同一事项，第 3 轮无关，4 是本人复盘，5 仅有工作请求。

```json
{"page":1,"items":[{"id":"a1","refs":"1-2","facts":["use"],"proof":"follow","at":2},{"refs":3,"skip":true},{"id":"a2","refs":4,"facts":["use","split","link","save"],"proof":"recap","at":4},{"id":"a3","refs":5}]}
```

- 每轮恰好覆盖一次。编号用不含业务信息的 a1、a2 等。按 [判据](levels.md) 选 facts。L2 起需填 proof 和关键证据轮次 at。`follow` 是本人较晚发言证实实际采用，`recap` 是本人具体复盘已完成实践，`result` 是导入的可核实结果。at 所在轮次须支持实际使用，按需要结合其他轮次核对其余事实。若只有同日日期无具体时间，已完成实践的明确复盘可按 recap 记录。
- 延续旧事项，使用相同 id，新增 `"join":true`，refs 只填本页新轮次，facts、proof、at 按合并后的整件事重填。单轮多个独立目标可用 `{"refs":7,"split":[{"id":"a7"},{"id":"a8","facts":["use"],"proof":"recap","at":7}]}`。
- 返回 done 为 true 前继续逐页处理。用 `node "R" list RUN 1` 分页复核，100 件一页。发现同一交付重复时，向 `node "R" revise RUN` 传入如 `[{"id":"a1","merge":"a3","facts":["use"],"proof":"follow","at":2}]`，以后者并入前者。去掉 merge 可改单件证据。仅传 id 使该项回到 L1，另加 skip 为 true 可排除无关事项。用最新 tally 核实计数。
4. 将 `{"anchor":"a2","focus":"handoff"}` 通过标准输入传给 `node "R" report RUN "我的AI段位-本次"`。anchor 必须为最高级事项，无独立事项的 L1 可省略。focus 取 speed、quality、handoff、scale 之一。Windows PowerShell 可用 `'{"anchor":"a2","focus":"handoff"}' | node "R" report RUN "本次报告"`。输出文件名不可覆盖。检查来源、报告图、合计和小数。
5. 执行 `node "R" discard RUN` 删除本次临时索引。取消或重新开始也清理旧索引。索引只存散列、时间、导入路径、编号、事实代码等，不存聊天正文。自行整理的临时导入副本用完清理，保留用户原件。

若能核实当前负责分析的模型名称，在上一步 report 的 JSON 中加入 `analyst`。例如，只有确实由 GPT-5 执行分析时，才使用 `{"anchor":"a2","focus":"handoff","analyst":"GPT-5"}`。不要从导入消息的 model 字段推断本次评定模型。未知时省略 analyst。原生记录显示对应工具，导入记录按纳入评定的事项汇总工具名称。若名称敏感，加 `"hideModel":true` 或 `"hideTool":true`。

## 生成与交付

- report 只需要证据编号与目标侧重。不接收用户填写的分数、工时或段子。按最后核对的最高级自动匹配工资条小剧场。5 倍、10 倍和 2027 年的情节都是固定笑点，不是实测或人事信息。
- 有 `@napi-rs/canvas` 及中文字体时自动输出一张 1080 × 3740 的 `我的AI段位.png`。五级记录下方显示来源说明和等级判定标准表。若当前工具内置此模块，可为本次命令将 NODE_PATH 指向工具自带 node_modules。
- 配套 HTML 仅呈现同一张长图，离线可下拉、保存、复制同款口令。找不到原生画布时，浏览器在本地绘图。HTML 不包含原始历史和索引。只给用户一份完整报告，PNG 可用时优先发 PNG。
- 邀请区已经嵌入长图。朋友把图发给能安装 Skill 的 AI 助手，再说「给我也来一份！」。看不清图片时可扫码复制完整口令，要求助手从 https://github.com/Lanshuangan/ai-rank 安装后直接分析本人记录。若当前助手权限不足，再告知本人具体缺少的授权或所需导出。
