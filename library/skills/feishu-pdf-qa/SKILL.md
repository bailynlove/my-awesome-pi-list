---
name: feishu-pdf-qa
description: 飞书文档 PDF 问答并写回。用户发来含 PDF 附件（@ 引用，存于飞书云盘）的 feishu.cn / larksuite 文档或 wiki 链接并提出问题时，下载并精读该 PDF，用问题的语言作答，再把答案以「二级标题（问题）+ 正文」追加写回该飞书文档。Use whenever the user shares a Feishu/Lark doc or wiki link with an embedded PDF and asks anything about its content (解释公式或章节、论文问答、总结等) — even if the message is just a link plus one question.
---

# feishu-pdf-qa — 飞书文档里的 PDF 问答并写回

一句话流程：解析链接 → 找到 @ 引用的 PDF → 下载 → 抽取并精读 → 按问题语言作答 → 以「h2 问题 + 正文」append 回文档 → 验证清理。

## 前置条件 — 执行对应操作前必读

1. 任何 lark-cli 操作前：[`../lark-shared/SKILL.md`](../lark-shared/SKILL.md)（认证、`--as user`、JSON 信封、路径规则）
2. 读文档前：[`../lark-doc/references/lark-doc-fetch.md`](../lark-doc/references/lark-doc-fetch.md)
3. 写文档前：[`../lark-doc/references/lark-doc-xml.md`](../lark-doc/references/lark-doc-xml.md)、[`../lark-doc/references/style/lark-doc-style.md`](../lark-doc/references/style/lark-doc-style.md)、[`../lark-doc/references/lark-doc-update.md`](../lark-doc/references/lark-doc-update.md)

本 skill 一律 `--as user`：文档和云盘 PDF 都是用户个人资源，bot 身份看不到。

## 1. 解析输入

从用户消息提取两样东西：

- **文档链接**：`https://xxx.feishu.cn/wiki/<token>` 或 `/docx/<token>`
- **问题**：一句话或一段描述。**记住问题的语言——答案必须用同一语言**（中文问中文答，英文问英文答），h2 标题同语言。

## 2. 解析文档 token

`/wiki/` 链接先解析成底层 docx：

```bash
lark-cli wiki +node-get --node-token '<wiki链接或token>' --as user --format json
```

取 `data.obj_token`（docx token）和 `obj_type`（应为 `docx`）。`/docx/` 链接直接用 token。

## 3. 读文档，定位 PDF

```bash
lark-cli docs +fetch --doc <docx_token> --as user --format json
```

大文档输出会被持久化成 stdout 文件——直接 Read 那个路径，不要在终端硬读。在 `content` 里找 PDF 引用：

| 形式 | token 位置 |
|---|---|
| `<cite doc-id="Xxx" file-type="file" title="....pdf" type="doc"></cite>`（@ 附件，最常见） | `doc-id` 即 Drive 文件 token |
| `<source token="..." name="....pdf"/>` | `token` |
| `<a href="https://....pdf">`（外链，兜底） | URL 本身，用 curl 下载 |

多个 PDF 时按文件名/标题选与问题最相关的一个，并在最终答复里说明用了哪个。

## 4. 下载 PDF

```bash
lark-cli drive +download --file-token <file_token> --output ./paper.pdf --as user --format json
```

- 路径参数**只接受相对 cwd 的相对路径**，绝对路径报 `unsafe file path`。
- 遇 HTTP 403 → 按 lark-drive 的 `+preview` 参考改用预览产物下载。

## 5. 抽取并精读相关内容

环境一般没有 pdftotext / PyMuPDF，用 pypdf：

```python
from pypdf import PdfReader
r = PdfReader("paper.pdf")
text = "\n".join(f"=== PAGE {i+1} ===\n{p.extract_text() or ''}" for i, p in enumerate(r.pages))
open("paper_text.txt", "w").write(text)
```

⚠️ 用 Python 搜关键词，**别用 grep**——grep 对抽取出的 PDF 文本经常莫名为空。按问题定位章节（"3.2"、"Equation (5)" 等），把相关段落连同上下文完整读出来；涉及公式时把附录里的对应推导（Algorithm、Lipschitz 证明等）一并读掉再作答。

## 6. 撰写答案

- **语言 = 问题的语言**，全程一致。
- 所有论断以 PDF 原文为据；公式编号、章节号、超参数按 PDF 原样引用，不要凭记忆补。
- 先看文档里是否已有同类问答小节——有就沿用其风格（如 `<p><b>1. 引导句.</b> …</p>` 编号段落）；没有就默认连贯段落，不要拆成 bullet 骨架。
- 公式用行内 `<latex>`；latex 内容里**禁止裸 `<` `>`**（用 `\le` `\ge` `\lt` `\gt` 代替）；普通文本里的 `&` 写成 `&amp;`。
- 答案结构：先直接回答问题，再逐条展开涉及的定义/公式，最后说明它在论文整体设计中的作用。

## 7. 写回文档：h2（问题）+ 正文

XML 内容先写本地文件再传 `@file`（长内容不要塞进 shell 单引号）：

```xml
<h2>用户的问题原文？</h2>
<p>第一段直接回答……<latex>\min_{w \in W} f(w) = \|v - \gamma \operatorname{div}(w)\|^2</latex>……</p>
<p><b>1. 引导句.</b> 展开解释……</p>
```

```bash
lark-cli docs +update --doc <docx_token> --command append --content @answer.xml --as user --format json
```

- h2 = 问题本身（保留原语言，去掉"请/帮我"类前缀；多个问题则每个问题一个小节）。问题含公式符号时标题用纯文本近似（如 "Eq. (5)"），不要在 h2 里塞 latex。
- `append` 固定加在文档末尾，无需 block id。本 skill 只追加，**不改、不删文档已有内容**。

## 8. 验证与清理

写完必须回读验证（keyword 用 h2 标题片段，或用返回的 block id 走 section scope）：

```bash
lark-cli docs +fetch --doc <docx_token> --scope keyword --keyword "<h2标题片段>" --detail with-ids --as user --format json
```

确认四点：h2 存在且位置在文档末尾；`<latex>` 标签成对；中文/希腊字母等非 ASCII 无乱码；原有内容未被触碰。注意 `--detail with-ids` 下 `<hr/>` 会显示为 `<hr id="..."/>`，按字面串计数会误判丢失。

清理中间文件（paper_text.txt、answer.xml）；下载的 PDF 若对用户有复用价值就保留，并在总结里提一句路径。

## 已踩过的坑（实测）

1. **Write 工具可能把非 ASCII 双重编码**（— τ ° 中文 会变成 â Ï Â 类乱码）。写完含中文的 answer.xml 或 SKILL 文件后必须检测修复：

   ```python
   t = open(path, encoding="utf-8").read()
   try:
       fixed = t.encode("latin-1").decode("utf-8")
   except (UnicodeEncodeError, UnicodeDecodeError):
       fixed = None  # 已是正常 Unicode（或无法机械修复），不动
   if fixed and fixed != t:
       open(path, "w", encoding="utf-8").write(fixed)
   ```

   原理：正常中文无法 latin-1 编码（抛异常即不动）；双重编码内容恰能完成 latin-1 → UTF-8 还原；纯 ASCII round-trip 不变。
2. lark-cli 输出过大时 stdout 会被持久化成文件，Read 持久化路径即可。
3. 判断成功用信封 `ok == true`（或退出码 0），不要看 `code == 0`——成功信封没有顶层 `code` 字段。
