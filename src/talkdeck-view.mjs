import { formatPauseCue, tokenizePromptLine } from "./prompt-annotations.mjs";

export const INVALID_INPUT_MESSAGE = "请先使用 $talkdeck 生成 talkdeck.md，再导入本网站。";

export function normalizeStructureLabel(label) {
  return String(label).replace(/·/g, "、");
}

export function buildTalkDeckRows(sections) {
  return sections.map((section, index) => {
    const number = String(section.number || section.index || index + 1).padStart(2, "0");
    return {
      number,
      label: section.label,
      body: section.body,
      anchor: `section-${number}`,
    };
  });
}

function createCue(documentRef, token) {
  const cue = documentRef.createElement("span");
  if (token.type === "pause") {
    cue.className = `pause-cue pause-${token.count === 1 ? "micro" : token.count === 2 ? "short" : "long"}`;
    cue.textContent = formatPauseCue(token.count);
    cue.setAttribute("aria-label", token.count === 1 ? "微停" : token.count === 2 ? "短停" : "长停");
    return cue;
  }
  if (token.type === "emphasis") {
    cue.className = "emphasis";
    cue.textContent = token.value;
    return cue;
  }
  if (token.type === "tone") {
    cue.className = `tone-cue tone-${token.value}`;
    cue.textContent = token.value;
    cue.setAttribute("aria-label", `语气：${token.value}`);
    return cue;
  }
  cue.className = "pitch-cue";
  cue.textContent = token.value;
  cue.setAttribute("aria-label", token.value === "↘" ? "降调" : "升调");
  return cue;
}

function appendAnnotatedLine(documentRef, parent, line) {
  for (const token of tokenizePromptLine(line)) {
    if (token.type === "text") {
      parent.appendChild(documentRef.createTextNode(token.value));
    } else {
      parent.appendChild(createCue(documentRef, token));
    }
  }
}

export function renderTalkDeckRows(container, sections, documentRef = document) {
  const fragment = documentRef.createDocumentFragment();
  for (const row of buildTalkDeckRows(sections)) {
    const section = documentRef.createElement("article");
    section.className = "talkdeck-section";
    section.id = row.anchor;
    section.dataset.section = row.number;

    const structure = documentRef.createElement("div");
    structure.className = "structure-cell";
    const structureInner = documentRef.createElement("div");
    structureInner.className = "structure-inner";
    const number = documentRef.createElement("span");
    number.className = "structure-number";
    number.textContent = row.number;
    const label = documentRef.createElement("h2");
    label.className = "structure-label";
    label.textContent = normalizeStructureLabel(row.label);
    structureInner.append(number, label);
    structure.appendChild(structureInner);

    const speech = documentRef.createElement("div");
    speech.className = "speech-cell";
    for (const line of row.body.split("\n")) {
      if (!line.trim()) continue;
      const paragraph = documentRef.createElement("p");
      paragraph.className = "speech-line";
      appendAnnotatedLine(documentRef, paragraph, line);
      speech.appendChild(paragraph);
    }

    section.append(structure, speech);
    fragment.appendChild(section);
  }
  container.replaceChildren(fragment);
}
