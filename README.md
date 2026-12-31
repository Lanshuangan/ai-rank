# 我的 AI 段位

> 同样一件活儿，我干出了 5 倍速。  
> 2027 再不涨薪，天理难容。

上面是一次模拟对比，纯手工 120 分钟，用 AI 后含复核 24 分钟。你的数字由你的记录决定。

**[手机网页自测](https://lanshuangan.github.io/ai-rank/)**　·　[下载完整版 Skill](https://lanshuangan.github.io/ai-rank/ai-rank.zip)

![模拟段位卡和成绩单](docs/preview.png)

## 手机先试试

选自己真正做过的最高一项，生成一张本人自测卡。可填同一件事的两次实测用时，切换「大胆晒」「老板可见」「低调发」。长按图片保存。朋友扫图里的码就能测，不需要找你要文件。

## 让助手安装完整版

复制下面这段话给支持 Agent Skills 的电脑端助手。

> 请从 https://github.com/Lanshuangan/ai-rank 安装 ai-rank 到当前助手的个人技能目录。仅安装这个技能，检查可用后告诉我。先不要读取历史记录。

或者在当前项目运行 [Skills CLI](https://skills.sh/docs/cli)。

```sh
npx skills add Lanshuangan/ai-rank --skill ai-rank
```

也可以解压安装包，把有 SKILL.md 的 ai-rank 文件夹放进助手的技能目录。重新加载后说 **「测测我的 AI 段位」**。只想看模拟示例就说 **「用 ai-rank 生成一份模拟报告，不读取历史」**。

## 两种结果有什么区别

- 手机自测只按你选择的经历给出大等级，不访问本机历史。自测和图片生成在浏览器内完成，网页不收集你填入的工时。
- 完整版按本人授权范围内的记录核实，可生成 L4.3 这样的结果。代表性目标去重，每件只记能证明的最高级。取其中最高一级，同级次数决定小数。小数不代表百分位。
- 倍速只表示同任务、同等质量下的基准用时除以现在用时，计入复核和返工。没有可比用时就不写倍数。工资条相关文案是玩笑。

| 等级 | 看哪件事做成了 |
| --- | --- |
| L1 传统工作者 | 暂未见实际使用 AI 成果的证据 |
| L2 AI 辅助型 | 单个环节已经采用 |
| L3 AI 协作型 | 本人拆开目标，核验并衔接多个成果 |
| L4 AI 原生型 | 重设分工，完整流程已试跑，可以重来 |
| L5 AI 系统构建型 | 实质参与全程系统建设，有团队独立复用证据 |

## 数据和兼容性

安装本身不触发读取。精评时才由当前助手阅读初步遮盖的历史节选。默认只看当前工具内本人本年记录。不要使用未获授权的聊天或工作资料。脚本不把历史发给本项目网站，但当前助手如何处理内容取决于你选择的服务。请先检查落款再分享。

完整版使用 Node.js 18+。带压缩的日志需要带 Zstandard 支持的 Node。包含 Codex、Claude Code、WorkBuddy、DeepSeek Harness 的本地适配器。其他来源可按[导入格式](ai-rank/references/run.md)提供 JSON 或 JSONL。各版本可读格式可能不同。没有原生画图模块也能从 HTML 保存双图。

[完整判级说明](ai-rank/references/levels.md) · [Skill 源码](ai-rank/SKILL.md)

## 开发

`node --test tests/rank.test.cjs` 使用虚构记录验证规则。修改交付文件后执行 `node release/build.cjs` 同步静态页和安装包。GitHub Pages 从 main 分支的 docs 目录发布。分发地址与二维码在 ai-rank/assets/entry.json，迁移时需要一起更换。