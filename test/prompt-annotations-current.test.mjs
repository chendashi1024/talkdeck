import assert from "node:assert/strict";
import test from "node:test";

import { stripPromptAnnotations, tokenizePromptLine } from "../src/prompt-annotations.mjs";

test("当前节奏标记被解析且不改正文", () => {
  const tokens = tokenizePromptLine("〔慢〕这句要**重读**。 ↘ //");

  assert.deepEqual(tokens.map((token) => token.type), [
    "tone", "text", "emphasis", "text", "pitch", "text", "pause",
  ]);
  assert.equal(stripPromptAnnotations("〔慢〕这句要**重读**。 ↘ //"), "这句要重读。");
});

test("自然 A/B 与 URL 斜线保持原文", () => {
  const line = "A/B 与 https://example.com/a/b 都不构成停顿。";

  assert.deepEqual(tokenizePromptLine(line), [{ type: "text", value: line }]);
});

test("独立单双斜线分别渲染为微停和短停", () => {
  const tokens = tokenizePromptLine("第一句。 / 第二句。 //");

  assert.deepEqual(
    tokens.filter((token) => token.type === "pause").map((token) => token.count),
    [1, 2],
  );
});
