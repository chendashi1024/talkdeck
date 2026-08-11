import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const skill = readFileSync(new URL("../skills/talkdeck/SKILL.md", import.meta.url), "utf8");
const segmentation = readFileSync(new URL("../skills/talkdeck/references/semantic-segmentation.md", import.meta.url), "utf8");
const metadata = readFileSync(new URL("../skills/talkdeck/agents/openai.yaml", import.meta.url), "utf8");
const readme = readFileSync(new URL("../README.md", import.meta.url), "utf8");

test("TalkDeck 左侧使用段落任务卡而不是关键词记忆卡", () => {
  assert.match(skill, /结构驱动/);
  assert.match(skill, /段落任务提示/);
  assert.match(skill, /表达动作.*内容对象/);
  assert.match(segmentation, /## 段落任务提示/);
  assert.match(segmentation, /这一段要把什么说清楚/);
  assert.match(segmentation, /短块.*不能仅因字数少而合并/);
  assert.match(skill, /1–32 字/);
  assert.match(metadata, /段落任务驱动/);
  assert.match(readme, /段落任务卡/);
  assert.doesNotMatch(skill, /通常 3–6 个/);
  assert.doesNotMatch(segmentation, /通常使用 3–6 项/);
  assert.doesNotMatch(readme, /通常 3–6 个提示词/);
});
