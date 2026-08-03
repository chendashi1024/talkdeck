import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const skill = readFileSync(new URL("../skills/talkdeck/SKILL.md", import.meta.url), "utf8");
const segmentation = readFileSync(new URL("../skills/talkdeck/references/semantic-segmentation.md", import.meta.url), "utf8");
const metadata = readFileSync(new URL("../skills/talkdeck/agents/openai.yaml", import.meta.url), "utf8");
const readme = readFileSync(new URL("../README.md", import.meta.url), "utf8");

test("TalkDeck 对十几二十字短块执行合并优先检查", () => {
  assert.match(skill, /完成初切后做一次短块回退检查/);
  assert.match(segmentation, /## 短块回退检查/);
  assert.match(segmentation, /只有它属于独立核心判断或真实阶段转折/);
  assert.match(segmentation, /每个记忆单元对应一个提示词/);
  assert.match(segmentation, /5–6 个记忆单元/);
  assert.match(segmentation, /顿号 `、`/);
  assert.match(skill, /1–32 字/);
  assert.match(metadata, /内容提示驱动/);
  assert.match(readme, /粗粒度语义块/);
  assert.doesNotMatch(readme, /动作型结构标签/);
});
