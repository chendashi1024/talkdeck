import assert from "node:assert/strict";
import test from "node:test";

import {
  INVALID_INPUT_MESSAGE,
  buildTalkDeckRows,
  normalizeStructureLabel,
} from "../src/talkdeck-view.mjs";

test("网站统一显示顿号并兼容旧版中点", () => {
  assert.equal(normalizeStructureLabel("任务进度·最后一条"), "任务进度、最后一条");
});

test("连续视图一次返回全部语义块，不产生分页状态", () => {
  const rows = buildTalkDeckRows([
    { index: 1, label: "承认太装，建立反思起点", body: "〔慢〕我之前有点太装了。 //" },
    { index: 2, label: "解释证明执念如何造成问题", body: "因为我总想证明自己是对的。 /" },
    { index: 3, label: "用先把话说清楚给出改变方向", body: "现在我更愿意先把话说清楚。 ↘" },
  ]);

  assert.deepEqual(rows, [
    {
      number: "01",
      label: "承认太装，建立反思起点",
      body: "〔慢〕我之前有点太装了。 //",
      anchor: "section-01",
    },
    {
      number: "02",
      label: "解释证明执念如何造成问题",
      body: "因为我总想证明自己是对的。 /",
      anchor: "section-02",
    },
    {
      number: "03",
      label: "用先把话说清楚给出改变方向",
      body: "现在我更愿意先把话说清楚。 ↘",
      anchor: "section-03",
    },
  ]);
  assert.equal(Object.hasOwn(rows[0], "page"), false);
});

test("空数组仍保持连续视图的空状态", () => {
  assert.deepEqual(buildTalkDeckRows([]), []);
});

test("无效输入提示明确要求先使用公开 Skill", () => {
  assert.match(INVALID_INPUT_MESSAGE, /\$talkdeck/);
  assert.match(INVALID_INPUT_MESSAGE, /talkdeck\.md/);
});
