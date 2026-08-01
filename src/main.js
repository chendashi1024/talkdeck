import "./styles.css";
import { parseTalkDeckDocument } from "./talkdeck-document.mjs";
import { INVALID_INPUT_MESSAGE, renderTalkDeckRows } from "./talkdeck-view.mjs";

const STORAGE_KEY = "talkdeck-state-v2";
const DEFAULT_TEXT = `# TalkDeck 结构化口播稿

格式：TALKDECK-1

## 01｜承认问题

〔慢〕我之前有点太装了。 //

## 02｜解释变化

我以为只要把话说得足够专业，别人就会相信我。 / 后来我才明白，**专业不是距离感**。 ↘

## 03｜回到真实

真正有用的表达，是先把问题说清楚，再把自己放回真实的位置。 //`;

const app = document.querySelector("#app");
const documentEl = document.querySelector("#talkdeckDocument");
const scrollEl = document.querySelector("#talkdeckScroll");
const emptyState = document.querySelector("#emptyState");
const emptyMessage = document.querySelector("#emptyMessage");
const parseStatus = document.querySelector("#parseStatus");
const progressText = document.querySelector("#progressText");
const fileInput = document.querySelector("#fileInput");
const usageNote = document.querySelector("#usageNote");

let sourceText = "";
let sections = [];
let currentIndex = 0;
let saveTimer = null;
let observer = null;

function readState() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
  } catch {
    return {};
  }
}

function scheduleSave() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({
      text: sourceText,
      scrollTop: scrollEl.scrollTop,
      noteDismissed: usageNote.hidden,
    }));
  }, 160);
}

function setProgress(index = 0) {
  currentIndex = sections.length ? Math.max(0, Math.min(index, sections.length - 1)) : 0;
  progressText.textContent = sections.length ? `${currentIndex + 1} / ${sections.length}` : "0 / 0";
  for (const [rowIndex, row] of [...documentEl.children].entries()) {
    row.classList.toggle("is-current", rowIndex === currentIndex);
  }
}

function observeSections() {
  observer?.disconnect();
  if (!sections.length || !("IntersectionObserver" in window)) return;
  observer = new IntersectionObserver((entries) => {
    const visible = entries
      .filter((entry) => entry.isIntersecting)
      .sort((a, b) => Math.abs(a.boundingClientRect.top - 150) - Math.abs(b.boundingClientRect.top - 150));
    if (!visible.length) return;
    const index = Number(visible[0].target.dataset.section) - 1;
    setProgress(index);
  }, { root: scrollEl, rootMargin: "-12% 0px -64% 0px", threshold: 0 });
  for (const row of documentEl.children) observer.observe(row);
}

function renderResult(result, restoreScroll = false) {
  sections = result.ok ? result.sections : [];
  documentEl.hidden = !result.ok;
  emptyState.hidden = result.ok;
  app.classList.toggle("has-document", result.ok);

  if (!result.ok) {
    documentEl.replaceChildren();
    emptyMessage.textContent = result.error ? `${result.error} ${INVALID_INPUT_MESSAGE}` : INVALID_INPUT_MESSAGE;
    parseStatus.textContent = "格式无效";
    setProgress(0);
    observer?.disconnect();
    return;
  }

  renderTalkDeckRows(documentEl, result.sections);
  parseStatus.textContent = `TALKDECK-1 · ${result.sections.length} 个语义块`;
  setProgress(0);
  observeSections();
  requestAnimationFrame(() => {
    if (!restoreScroll) scrollEl.scrollTop = 0;
    setProgress(Math.max(0, [...documentEl.children].findIndex((row) => row.offsetTop >= scrollEl.scrollTop + 40)));
  });
}

function loadText(text, restoreScroll = false) {
  sourceText = text;
  renderResult(parseTalkDeckDocument(text), restoreScroll);
  scheduleSave();
}

async function importFile(file) {
  if (!file) return;
  loadText(await file.text());
  fileInput.value = "";
  scrollEl.focus({ preventScroll: true });
}

function goToSection(delta) {
  if (!sections.length) return;
  const next = Math.max(0, Math.min(currentIndex + delta, sections.length - 1));
  documentEl.children[next]?.scrollIntoView({ behavior: "smooth", block: "start" });
  setProgress(next);
}

async function toggleFullscreen() {
  if (document.fullscreenElement) {
    await document.exitFullscreen();
  } else {
    await document.documentElement.requestFullscreen();
  }
}

function bindEvents() {
  document.querySelector("#fileButton").addEventListener("click", () => fileInput.click());
  document.querySelector("#emptyImportButton").addEventListener("click", () => fileInput.click());
  fileInput.addEventListener("change", () => importFile(fileInput.files?.[0]));
  document.querySelector("#startButton").addEventListener("click", () => {
    app.classList.add("recording-mode");
    scrollEl.focus({ preventScroll: true });
    toggleFullscreen().catch(() => {});
  });
  document.querySelector("#dismissNote").addEventListener("click", () => {
    usageNote.hidden = true;
    scheduleSave();
  });
  scrollEl.addEventListener("scroll", scheduleSave, { passive: true });
  window.addEventListener("keydown", (event) => {
    if (event.key === "ArrowDown" || event.key === "PageDown" || event.key === " ") {
      event.preventDefault();
      goToSection(1);
    } else if (event.key === "ArrowUp" || event.key === "PageUp") {
      event.preventDefault();
      goToSection(-1);
    } else if (event.key.toLowerCase() === "r") {
      event.preventDefault();
      documentEl.children[0]?.scrollIntoView({ behavior: "smooth", block: "start" });
      setProgress(0);
    } else if (event.key.toLowerCase() === "f") {
      event.preventDefault();
      toggleFullscreen().catch(() => {});
    } else if (event.key === "Escape") {
      app.classList.remove("recording-mode");
    }
  });
  window.addEventListener("dragover", (event) => {
    event.preventDefault();
    app.classList.add("drop-active");
  });
  window.addEventListener("dragleave", () => app.classList.remove("drop-active"));
  window.addEventListener("drop", (event) => {
    event.preventDefault();
    app.classList.remove("drop-active");
    importFile(event.dataTransfer?.files?.[0]);
  });
  document.addEventListener("fullscreenchange", () => {
    if (!document.fullscreenElement) app.classList.remove("recording-mode");
  });
}

function init() {
  const state = readState();
  usageNote.hidden = Boolean(state.noteDismissed);
  bindEvents();
  loadText(state.text || window.TALKDECK_DEFAULT_TEXT || DEFAULT_TEXT, true);
  requestAnimationFrame(() => {
    scrollEl.scrollTop = Number(state.scrollTop) || 0;
  });
}

init();
