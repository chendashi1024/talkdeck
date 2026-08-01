#!/usr/bin/env node

import { readFileSync } from "node:fs";
import { resolve } from "node:path";

import { parseTalkDeckDocument, sourceMatchesTalkDeck } from "./talkdeck-contract.mjs";

function fail(message) {
  process.stderr.write(`${message}\n`);
  process.exitCode = 1;
}

const args = process.argv.slice(2);
const inputPath = args[0];
if (!inputPath) {
  fail("用法：node validate-talkdeck.mjs <talkdeck.md> [--source <口播稿.md>]");
} else {
  const sourceFlag = args.indexOf("--source");
  if (sourceFlag >= 0 && !args[sourceFlag + 1]) {
    fail("--source 后必须提供口播稿路径。");
  } else {
    try {
      const talkdeck = readFileSync(resolve(inputPath), "utf8");
      const result = parseTalkDeckDocument(talkdeck);
      if (!result.ok) {
        fail(`INVALID_TALKDECK_FORMAT：${result.error}`);
      } else if (sourceFlag >= 0) {
        const source = readFileSync(resolve(args[sourceFlag + 1]), "utf8");
        if (!sourceMatchesTalkDeck(source, talkdeck)) {
          fail("TALKDECK_SOURCE_MISMATCH：剥离结构与节奏标记后，正文与来源口播稿不一致。");
        } else {
          process.stdout.write(`VALID TALKDECK-1：${result.sections.length} 个语义块。\n`);
        }
      } else {
        process.stdout.write(`VALID TALKDECK-1：${result.sections.length} 个语义块。\n`);
      }
    } catch (error) {
      fail(`INVALID_TALKDECK_FORMAT：${error.message}`);
    }
  }
}
