---
name: talkdeck
description: Use when the user has a finalized Chinese spoken script and wants a semantic outline, natural-delivery cues, a TALKDECK-1 file, or content that can be imported into the TalkDeck website.
---

# TalkDeck

## 定位

把一篇已写好的中文口播稿转换为结构驱动的 `talkdeck.md`。录制者主要看结构自然表达，原稿只作兜底。

本 Skill 只组织和标注，不改稿、不补事实、不评分，也不生成录制分页、剪辑点或 `[断录]`。

## 输入

接受一篇完整的纯口播正文，或只含固定文件壳与唯一口播正文区段的 Markdown。正文必须已经定稿；输入不完整或同时包含多个候选正文时停止并说明缺口。

## 执行

1. 全文阅读后，用一句内部判断明确内容目的、目标听众、核心判断和期望变化；这些分析不写进成品。
2. 阅读 [语义切分原则](references/semantic-segmentation.md)，按表达任务变化切成完整意思块。不得按字数、句号、页高或时长切分。
3. 为每块生成一个 1–10 字的动作型结构标签。标签说明“这段在完成什么”，不摘抄主题词。
4. 在每块原文中稀疏插入 `/`、`//`、`**重读**`、`↗/↘`、`〔慢〕〔快〕〔轻〕〔亮〕`。先理解语义，再标节奏。
5. 阅读 [输出合同](references/output-contract.md)，写出唯一 `talkdeck.md`。删除结构与标记后，正文字符必须与输入一致。
6. 运行：

   ```bash
   node <skill-dir>/scripts/validate-talkdeck.mjs <talkdeck.md> --source <原口播稿>
   ```

   只有返回 `VALID TALKDECK-1` 才交付；失败时修正结构或标记，不修改来源稿来迁就校验器。

## 交付

返回生成文件路径、语义块数量和校验结果。说明该文件可直接导入 TalkDeck 网站。

## 常见错误

- 把长段按固定字数切开：重新合并完整因果、案例或动作。
- 左侧写成摘要或章节名：改成“解释问题根因”一类表达动作。
- 为每个标点加提示：删除不影响表达方向的密集标记。
- 顺手润色原文：恢复来源原字词，只保留结构和允许标记。
