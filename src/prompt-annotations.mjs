export function formatPauseCue(count) {
  const clampedCount = Math.max(1, Math.min(Number(count) || 1, 3));
  return "/".repeat(clampedCount);
}

export function tokenizePromptLine(line) {
  const tokens = [];
  let index = 0;

  while (index < line.length) {
    if (line.startsWith("**", index)) {
      const end = line.indexOf("**", index + 2);
      if (end > index + 2) {
        tokens.push({ type: "emphasis", value: line.slice(index + 2, end) });
        index = end + 2;
        continue;
      }
    }

    if (line[index] === "｜") {
      let runLength = 1;
      while (line[index + runLength] === "｜") runLength += 1;
      tokens.push({ type: "pause", count: Math.min(runLength, 3) });
      index += runLength;
      continue;
    }

    const toneMatch = line.slice(index).match(/^〔(慢|快|轻|亮)〕/);
    if (toneMatch) {
      tokens.push({ type: "tone", value: toneMatch[1] });
      index += toneMatch[0].length;
      continue;
    }

    if (line[index] === "↘" || line[index] === "↗") {
      tokens.push({ type: "pitch", value: line[index] });
      index += 1;
      continue;
    }

    if (line[index] === "/") {
      let runLength = 1;
      while (line[index + runLength] === "/") runLength += 1;
      const previous = line[index - 1] || "";
      const following = line[index + runLength] || "";
      const isStandalone = runLength <= 2 && (!previous || /\s/.test(previous)) && (!following || /\s/.test(following));
      if (isStandalone) {
        tokens.push({ type: "pause", count: runLength });
        index += runLength;
        continue;
      }
    }

    let next = index + 1;
    while (next < line.length) {
      const toneAhead = line.slice(next).match(/^〔(慢|快|轻|亮)〕/);
      const slashRun = line.slice(next).match(/^\/{1,2}(?!\/)/);
      const previous = line[next - 1] || "";
      const following = slashRun ? line[next + slashRun[0].length] || "" : "";
      const standaloneSlash = slashRun && (!previous || /\s/.test(previous)) && (!following || /\s/.test(following));
      if (
        line.startsWith("**", next) ||
        line[next] === "｜" ||
        toneAhead ||
        line[next] === "↘" ||
        line[next] === "↗" ||
        standaloneSlash
      ) {
        break;
      }
      next += 1;
    }
    tokens.push({ type: "text", value: line.slice(index, next) });
    index = next;
  }

  return tokens;
}

export function stripPromptAnnotations(text) {
  return String(text)
    .split("\n")
    .map((line) => tokenizePromptLine(line)
      .filter((token) => token.type === "text" || token.type === "emphasis")
      .map((token) => token.value)
      .join(""))
    .join("\n")
    .replace(/\s+/g, " ")
    .trim();
}
