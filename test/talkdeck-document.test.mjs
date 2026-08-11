import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import test from "node:test";

import {
  parseTalkDeckDocument,
  sourceMatchesTalkDeck,
} from "../src/talkdeck-document.mjs";

const VALID_DOCUMENT = `# TalkDeck 结构化口播稿

格式：TALKDECK-1

## 01｜承认自己太装，建立反思起点

〔慢〕我之前有点**太装了**。 ↘ //

## 02｜对比机位变化，说明念稿感仍在

稿子挪到了镜头上方， / 但我还是在逐字念。 //
`;

test("段落任务提示允许在 32 个字符内写明任务和对象", () => {
  const label = "回到八年程序员经历，说明为何不想回去";
  const result = parseTalkDeckDocument(VALID_DOCUMENT.replace("承认自己太装，建立反思起点", label));

  assert.equal(result.ok, true);
  assert.equal(result.sections[0].label, label);
});

test("TALKDECK-1 解析为连续语义区段", () => {
  const result = parseTalkDeckDocument(VALID_DOCUMENT);

  assert.equal(result.ok, true);
  assert.equal(result.kind, "talkdeck-1");
  assert.deepEqual(result.sections, [
    {
      index: 1,
      number: "01",
      label: "承认自己太装，建立反思起点",
      body: "〔慢〕我之前有点**太装了**。 ↘ //",
    },
    {
      index: 2,
      number: "02",
      label: "对比机位变化，说明念稿感仍在",
      body: "稿子挪到了镜头上方， / 但我还是在逐字念。 //",
    },
  ]);
});

test("单一完整表达任务不被强制拆成两段", () => {
  const result = parseTalkDeckDocument(`# TalkDeck 结构化口播稿

格式：TALKDECK-1

## 01｜给出结论

先完成最重要的一件事。 //`);

  assert.equal(result.ok, true);
  assert.equal(result.sections.length, 1);
  assert.equal(result.sections[0].label, "给出结论");
});

for (const [name, document, message] of [
  [
    "编号必须从 01 开始",
    VALID_DOCUMENT.replace("## 01｜", "## 02｜").replace("## 02｜", "## 03｜"),
    "结构编号必须从 01 开始并连续递增。",
  ],
  [
    "编号不能跳号",
    VALID_DOCUMENT.replace("## 02｜", "## 03｜"),
    "结构编号必须从 01 开始并连续递增。",
  ],
  [
    "结构标签最多三十二个字符",
    VALID_DOCUMENT.replace("承认自己太装，建立反思起点", "一二三四五六七八九十一二三四五六七八九十一二三四五六七八九十一二三"),
    "结构标签必须为 1–32 个字符。",
  ],
  [
    "每个结构区段正文不能为空",
    VALID_DOCUMENT.replace("〔慢〕我之前有点**太装了**。 ↘ //", ""),
    "每个结构区段都必须包含正文。",
  ],
  [
    "新合同拒绝断录标记",
    VALID_DOCUMENT.replace(" ↘ //", " ↘ //\n\n[断录]"),
    "TALKDECK-1 不允许 [断录]、PAGE、代码围栏、HTML 或额外标题。",
  ],
  [
    "新合同拒绝 PAGE 元数据",
    VALID_DOCUMENT.replace("格式：TALKDECK-1", "格式：TALKDECK-1\n\n---PAGE 01---"),
    "TALKDECK-1 不允许 [断录]、PAGE、代码围栏、HTML 或额外标题。",
  ],
  [
    "新合同拒绝三级标题",
    VALID_DOCUMENT.replace("稿子挪到了", "### 旁支\n\n稿子挪到了"),
    "TALKDECK-1 不允许 [断录]、PAGE、代码围栏、HTML 或额外标题。",
  ],
  [
    "新合同拒绝代码围栏",
    VALID_DOCUMENT.replace("稿子挪到了", "```text\n稿子挪到了").replace("我还是在逐字念。 //", "我还是在逐字念。 //\n```"),
    "TALKDECK-1 不允许 [断录]、PAGE、代码围栏、HTML 或额外标题。",
  ],
  [
    "新合同拒绝 JSON 载荷",
    VALID_DOCUMENT.replace("〔慢〕我之前有点**太装了**。 ↘ //", '{"body":"我之前有点太装了。"}'),
    "TALKDECK-1 正文不能包含 JSON 载荷。",
  ],
  [
    "新合同拒绝正文全角竖线",
    VALID_DOCUMENT.replace("太装了", "太｜装了"),
    "TALKDECK-1 正文不能包含旧版全角竖线标记。",
  ],
  [
    "新合同拒绝内嵌断录",
    VALID_DOCUMENT.replace("我之前", "这里有[断录]字样。我之前"),
    "TALKDECK-1 不允许 [断录]、PAGE、代码围栏、HTML 或额外标题。",
  ],
  [
    "新合同拒绝 PAGE 变体",
    VALID_DOCUMENT.replace("我之前", "---PAGE---\n我之前"),
    "TALKDECK-1 不允许 [断录]、PAGE、代码围栏、HTML 或额外标题。",
  ],
  [
    "新合同拒绝 HTML 标签",
    VALID_DOCUMENT.replace("我之前", "<script>alert(1)</script>我之前"),
    "TALKDECK-1 不允许 [断录]、PAGE、代码围栏、HTML 或额外标题。",
  ],
  [
    "新合同拒绝内嵌 JSON 对象",
    VALID_DOCUMENT.replace("我之前", '这里有 {"x": 1}。我之前'),
    "TALKDECK-1 正文不能包含 JSON 载荷。",
  ],
  [
    "新合同拒绝空重读",
    VALID_DOCUMENT.replace("我之前", "****我之前"),
    "重读标记必须使用成对且非空的 **文本**。",
  ],
  [
    "新合同拒绝三斜线停顿",
    VALID_DOCUMENT.replace(" ↘ //", " ↘ ///"),
    "停顿标记只能使用独立的 / 或 //。",
  ],
]) {
  test(name, () => {
    const result = parseTalkDeckDocument(document);

    assert.equal(result.ok, false);
    assert.equal(result.error, message);
  });
}

test("剥离结构与节奏标记后保留原稿字符", () => {
  const source = "我之前有点太装了。\n\n稿子挪到了镜头上方，但我还是在逐字念。";

  assert.equal(sourceMatchesTalkDeck(source, VALID_DOCUMENT), true);
  assert.equal(sourceMatchesTalkDeck(source.replace("逐字念", "照稿念"), VALID_DOCUMENT), false);
  const fullwidthDocument = VALID_DOCUMENT.replace("我之前", "Ａ之前");
  const asciiSource = source.replace("我之前", "A之前");
  assert.equal(sourceMatchesTalkDeck(asciiSource, fullwidthDocument), false);
});

test("校验 CLI 验证格式和来源且不改输入", () => {
  const projectRoot = fileURLToPath(new URL("..", import.meta.url));
  const temporaryDirectory = mkdtempSync(join(tmpdir(), "talkdeck-v1-cli-"));
  const talkdeckPath = join(temporaryDirectory, "talkdeck.md");
  const sourcePath = join(temporaryDirectory, "口播稿.md");
  const badSourcePath = join(temporaryDirectory, "错误口播稿.md");
  writeFileSync(talkdeckPath, VALID_DOCUMENT);
  writeFileSync(sourcePath, "我之前有点太装了。\n\n稿子挪到了镜头上方，但我还是在逐字念。\n");
  writeFileSync(badSourcePath, "另一篇口播稿。\n");

  try {
    const valid = spawnSync(
      process.execPath,
      ["tools/validate-talkdeck.js", talkdeckPath, "--source", sourcePath],
      { cwd: projectRoot, encoding: "utf8" },
    );
    const invalid = spawnSync(
      process.execPath,
      ["tools/validate-talkdeck.js", talkdeckPath, "--source", badSourcePath],
      { cwd: projectRoot, encoding: "utf8" },
    );

    assert.equal(valid.status, 0, valid.stderr);
    assert.match(valid.stdout, /VALID TALKDECK-1：2 个语义块。/);
    assert.notEqual(invalid.status, 0);
    assert.match(invalid.stderr, /TALKDECK_SOURCE_MISMATCH/);
    assert.equal(readFileSync(talkdeckPath, "utf8"), VALID_DOCUMENT);
  } finally {
    rmSync(temporaryDirectory, { recursive: true, force: true });
  }
});
