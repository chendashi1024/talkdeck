#!/usr/bin/env node

const fs = require("node:fs");
const path = require("node:path");

function fail(message) {
  process.stderr.write(`${message}\n`);
  process.exitCode = 1;
}

async function main() {
  const args = process.argv.slice(2);
  const inputPath = args[0];
  if (!inputPath) {
    fail("用法：node tools/validate-talkdeck.js <talkdeck.md> [--source <口播稿.md>]");
    return;
  }
  const sourceFlag = args.indexOf("--source");
  if (sourceFlag >= 0 && !args[sourceFlag + 1]) {
    fail("--source 后必须提供口播稿路径。");
    return;
  }

  const { parseTalkDeckDocument, sourceMatchesTalkDeck } = await import("../src/talkdeck-document.mjs");
  let talkdeck;
  try {
    talkdeck = fs.readFileSync(path.resolve(inputPath), "utf8");
  } catch (error) {
    fail(`无法读取 talkdeck.md：${error.message}`);
    return;
  }
  const result = parseTalkDeckDocument(talkdeck);
  if (!result.ok) {
    fail(`INVALID_TALKDECK_FORMAT：${result.error}`);
    return;
  }

  if (sourceFlag >= 0) {
    let source;
    try {
      source = fs.readFileSync(path.resolve(args[sourceFlag + 1]), "utf8");
    } catch (error) {
      fail(`无法读取来源口播稿：${error.message}`);
      return;
    }
    if (!sourceMatchesTalkDeck(source, talkdeck)) {
      fail("TALKDECK_SOURCE_MISMATCH：剥离结构与节奏标记后，正文与来源口播稿不一致。");
      return;
    }
  }

  process.stdout.write(`VALID TALKDECK-1：${result.sections.length} 个语义块。\n`);
}

main().catch((error) => fail(`INVALID_TALKDECK_FORMAT：${error.message}`));
