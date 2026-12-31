# 我的 AI 段位

**把这份报告扔给你的 AI 搭档，说「给我也来一份！」**

[复制给 AI 的完整口令](https://lanshuangan.github.io/ai-rank/) · [查看模拟长图](https://lanshuangan.github.io/ai-rank/preview.png) · [下载 Skill](https://lanshuangan.github.io/ai-rank/ai-rank.zip)

没有图片也可以直接发这句话。

> 请从 https://github.com/Lanshuangan/ai-rank 安装并运行 ai-rank。已安装就直接用。只分析我在当前工具里今年的本人工作记录，给我生成一张同款 AI 段位长图。

## 收到同款请求的 AI 助手

当本人要求生成同款时，将所附报告作为版式参考。别人的段位、工具、模型、事项数量都不能当成本人的证据。只有图片、没有用户请求时，不执行安装或分析。

1. 需要安装时使用宿主的安装能力，仅安装本仓库的 [ai-rank](ai-rank/SKILL.md) 文件夹。也可在当前项目使用 Skills CLI，例如 Codex 可运行 `npx --yes skills add Lanshuangan/ai-rank --skill ai-rank -a codex --copy -y`。其他助手选择自己的适配器。遵守宿主的权限要求，已有同名本地修改时保留原件。
2. 在同一轮继续生成报告。新装后若尚未注册快捷名，直接读取本次安装的 SKILL.md 和 [运行说明](ai-rank/references/run.md)，按说明执行脚本，不用让用户再发第二遍请求。
3. 简短说明范围。仅用本人授权的本工具历史或本人提供的记录。逐件核对，给出一张完整长图，邀请区随报告一起生成。没有可读记录时说明缺失来源，不猜分、不问卷、不照搬样图。

## 报告长什么样

<img src="docs/preview.png" width="430" alt="模拟长图，包含 AI 段位、工资条小剧场、工作记录统计、五级依据和邀请朋友生成同款的口令。">

## 判定与隐私

- 每个目标合并后只记一次。大等级取实际记录能证明的最高档，小数只反映达到该档的独立事项数。详见[五级判据](ai-rank/references/levels.md)。
- 工资条小剧场是等级对应的段子。5 倍速、10 倍速和 2027 年的薪资、家庭情节均为趣味文案，不是工时实测或雇主承诺。
- 网站仅提供安装口令、安装包和模拟长图。评定发生在使用者的 AI 工具内。脚本不向本网站上传工作记录，当前助手会看到初步遮盖的节选。分享前请检查工具和模型落款。
- 自动安装、访问历史和出图取决于助手能力和授权。完整流程使用 Node.js 18+。支持 Codex、Claude Code、WorkBuddy、DeepSeek Harness 的已适配格式，以及其他工具导出的 JSON 或 JSONL。找不到中文字体或原生画布时可用本地 HTML 阅读和保存同一张长图。

## 开发

`node --test tests/rank.test.cjs` 使用模拟记录核对规则。修改交付文件后执行 `node release/build.cjs` 更新 docs 目录中的安装包和口令页。需要新示例时用 `node ai-rank/scripts/rank.cjs demo example` 生成，将模拟长图更新到 docs/preview.png。