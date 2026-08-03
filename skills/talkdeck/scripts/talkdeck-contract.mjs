const TITLE = "# TalkDeck 结构化口播稿";
const FORMAT = "格式：TALKDECK-1";
const SECTION_PATTERN = /^##\s+(\d{2})｜([^\n]+?)\s*$/gm;
const FORBIDDEN_PATTERN = /\[断录\]|---PAGE[^\n]*|```|<!--|-->|<\/?[A-Za-z][^>\n]*>|^#{3,6}\s|^#\s+(?!TalkDeck 结构化口播稿$)/m;
const ALLOWED_TONES = new Set(["慢", "快", "轻", "亮"]);
const PAUSE_TOKEN_PATTERN = /(?<!\S)\/{1,2}(?!\S)/g;

function failure(error) {
  return {
    ok: false,
    kind: "talkdeck-1-invalid",
    sections: [],
    sourceText: "",
    error,
  };
}

function countCharacters(text) {
  return Array.from(text.normalize("NFKC")).length;
}

function validateBody(body) {
  if (body.includes("｜")) return "TALKDECK-1 正文不能包含旧版全角竖线标记。";
  if (/(?<!\S)\/{3,}(?!\S)/.test(body)) return "停顿标记只能使用独立的 / 或 //。";
  if (/\{[^{}\n]*"[^"\n]+"\s*:[^{}\n]*\}/.test(body) || /\[[^\[\]\n]*"[^"\n]*"[^\[\]\n]*\]/.test(body)) {
    return "TALKDECK-1 正文不能包含 JSON 载荷。";
  }
  const trimmed = body.trim();
  if ((trimmed.startsWith("{") && trimmed.endsWith("}")) || (trimmed.startsWith("[") && trimmed.endsWith("]"))) {
    try {
      JSON.parse(trimmed);
      return "TALKDECK-1 正文不能是 JSON 载荷。";
    } catch {
      // 原稿中自然出现的方括号或花括号不是 JSON，继续按正文校验。
    }
  }
  for (const match of body.matchAll(/〔([^〔〕]+)〕/g)) {
    if (!ALLOWED_TONES.has(match[1])) return `不支持的语气标记：〔${match[1]}〕。`;
  }
  const emphasisRemainder = body.replace(/\*\*([^*\n]+)\*\*/g, (_match, content) => content.trim() ? "" : "**");
  if (emphasisRemainder.includes("*")) {
    return "重读标记必须使用成对且非空的 **文本**。";
  }
  return "";
}

export function stripTalkDeckAnnotations(text) {
  return String(text)
    .replace(/〔(?:慢|快|轻|亮)〕/g, "")
    .replace(/[↗↘]/g, "")
    .replace(/\*\*/g, "")
    .replace(PAUSE_TOKEN_PATTERN, "")
    .replace(/\s+/g, " ")
    .trim();
}

export function normalizeSourceText(text) {
  return String(text).replace(/\r\n/g, "\n").replace(/\s+/g, "");
}

export function extractSourceBody(source) {
  const text = String(source).replace(/\r\n/g, "\n").trim();
  if (!text.startsWith("# OPC 口播稿")) return text;
  const matches = [...text.matchAll(/^##\s+(?:口播成片稿|口播节奏标注稿)\s*$/gm)];
  if (matches.length !== 1) return "";
  const start = matches[0].index + matches[0][0].length;
  const rest = text.slice(start);
  const next = rest.search(/^##\s+/m);
  return (next >= 0 ? rest.slice(0, next) : rest).trim();
}

export function parseTalkDeckDocument(input) {
  const text = String(input || "").replace(/\r\n/g, "\n").trim();
  if (!text) return failure("请导入由 $talkdeck 生成的 talkdeck.md。");
  if (FORBIDDEN_PATTERN.test(text)) {
    return failure("TALKDECK-1 不允许 [断录]、PAGE、代码围栏、HTML 或额外标题。");
  }

  const headings = [...text.matchAll(/^#{1,6}\s+[^\n]+$/gm)];
  if (!headings.length || headings[0][0] !== TITLE) {
    return failure(`文档必须以「${TITLE}」开始。`);
  }
  if ((text.match(/^格式：TALKDECK-1\s*$/gm) || []).length !== 1) {
    return failure(`文档必须且只能包含一行「${FORMAT}」。`);
  }

  const sectionMatches = [...text.matchAll(SECTION_PATTERN)];
  if (sectionMatches.length < 1) return failure("TALKDECK-1 至少需要一个完整语义区段。");
  if (headings.length !== sectionMatches.length + 1) {
    return failure("TALKDECK-1 不允许 [断录]、PAGE、代码围栏、HTML 或额外标题。");
  }

  const preamble = text.slice(0, sectionMatches[0].index).trim();
  const preambleLines = preamble.split("\n").map((line) => line.trim()).filter(Boolean);
  if (preambleLines.length !== 2 || preambleLines[0] !== TITLE || preambleLines[1] !== FORMAT) {
    return failure("标题与格式声明之间不得包含其它内容。");
  }

  const sections = [];
  for (let index = 0; index < sectionMatches.length; index += 1) {
    const match = sectionMatches[index];
    const expected = index + 1;
    if (Number(match[1]) !== expected) return failure("结构编号必须从 01 开始并连续递增。");
    const label = match[2].trim();
    if (countCharacters(label) < 1 || countCharacters(label) > 32) {
      return failure("结构标签必须为 1–32 个字符。");
    }
    if (/\s|[｜#*`\[\]{}<>]/.test(label)) {
      return failure("结构标签不能包含空白、Markdown 或节奏标记。");
    }
    const bodyStart = match.index + match[0].length;
    const bodyEnd = sectionMatches[index + 1]?.index ?? text.length;
    const body = text.slice(bodyStart, bodyEnd).trim();
    if (!body) return failure("每个结构区段都必须包含正文。");
    const bodyError = validateBody(body);
    if (bodyError) return failure(bodyError);
    sections.push({ index: expected, number: match[1], label, body });
  }

  const sourceText = sections.map((section) => stripTalkDeckAnnotations(section.body)).join("\n\n");
  return { ok: true, kind: "talkdeck-1", sections, sourceText, error: "" };
}

export function sourceMatchesTalkDeck(source, talkdeck) {
  const result = parseTalkDeckDocument(talkdeck);
  if (!result.ok) return false;
  const sourceBody = extractSourceBody(source);
  return Boolean(sourceBody) && normalizeSourceText(sourceBody) === normalizeSourceText(result.sourceText);
}
