const DEFAULT_SETTINGS = {
  enabled: true,
  submitShortcut: "shift"
};

let settings = { ...DEFAULT_SETTINGS };
let isInsertingLineBreak = false;
const handledKeyDownEvents = new WeakSet();
const settingsObserver = new MutationObserver(readSettingsAttribute);

readSettingsAttribute();
settingsObserver.observe(document.documentElement, {
  attributes: true,
  attributeFilter: ["data-chatgpt-shift-enter-settings"]
});

window.addEventListener("chatgpt-shift-enter-settings", (event) => {
  applySettings(event.detail);
});

window.addEventListener("keydown", handleKeyDown, true);
document.addEventListener("keydown", handleKeyDown, true);
window.addEventListener("beforeinput", handleBeforeInput, true);
document.addEventListener("beforeinput", handleBeforeInput, true);
window.addEventListener("keypress", suppressEnter, true);
document.addEventListener("keypress", suppressEnter, true);
window.addEventListener("keyup", suppressEnter, true);
document.addEventListener("keyup", suppressEnter, true);

function handleKeyDown(event) {
  if (handledKeyDownEvents.has(event) || !shouldHandleKeyboardEvent(event)) {
    return;
  }

  const editor = getComposerEditor(event);
  if (!editor) {
    return;
  }

  handledKeyDownEvents.add(event);
  stopEvent(event);

  if (isSubmitShortcut(event)) {
    submitComposer(editor);
    return;
  }

  insertNewLine(editor);
}

function handleBeforeInput(event) {
  if (isInsertingLineBreak || !settings.enabled || event.isComposing || !isEnterInput(event) || !getComposerEditor(event)) {
    return;
  }

  stopEvent(event);
}

function suppressEnter(event) {
  if (!shouldHandleKeyboardEvent(event) || !getComposerEditor(event)) {
    return;
  }

  stopEvent(event);
}

function shouldHandleKeyboardEvent(event) {
  return settings.enabled && !event.isComposing && event.key === "Enter" && (isPlainEnter(event) || isSubmitShortcut(event));
}

function isPlainEnter(event) {
  return !event.shiftKey && !event.ctrlKey && !event.altKey && !event.metaKey;
}

function isSubmitShortcut(event) {
  if (event.altKey || event.metaKey) {
    return false;
  }

  if (settings.submitShortcut === "ctrl") {
    return event.ctrlKey && !event.shiftKey;
  }

  return event.shiftKey && !event.ctrlKey;
}

function isEnterInput(event) {
  return event.inputType === "insertParagraph" || event.inputType === "insertLineBreak";
}

function stopEvent(event) {
  event.preventDefault();
  event.stopPropagation();
  event.stopImmediatePropagation();
}

function readSettingsAttribute() {
  applySettings(document.documentElement.getAttribute("data-chatgpt-shift-enter-settings"));
}

function applySettings(rawSettings) {
  if (!rawSettings) {
    return;
  }

  try {
    settings = { ...DEFAULT_SETTINGS, ...JSON.parse(rawSettings) };
  } catch {
    settings = { ...DEFAULT_SETTINGS };
  }
}

function getComposerEditor(event) {
  const candidates = [
    ...(event.composedPath?.() || []),
    document.activeElement,
    document.querySelector("#prompt-textarea")
  ];

  for (const candidate of candidates) {
    const element = candidate instanceof Element ? candidate : candidate?.parentElement;

    if (!element) {
      continue;
    }

    const editor = element.closest("textarea[name='prompt-textarea'], #prompt-textarea, [contenteditable][role='textbox']");

    if (editor && isLikelyComposerEditor(editor)) {
      return editor;
    }
  }

  return null;
}

function isLikelyComposerEditor(editor) {
  if (editor.matches("input, select")) {
    return false;
  }

  if (editor.id === "prompt-textarea" || editor.matches("textarea[name='prompt-textarea']")) {
    return true;
  }

  return Boolean(editor.closest("form[data-type='unified-composer'], form, [data-composer-surface='true']"));
}

function insertNewLine(editor) {
  editor.focus();

  if (editor instanceof HTMLTextAreaElement) {
    const start = editor.selectionStart;
    const end = editor.selectionEnd;

    editor.setRangeText("\n", start, end, "end");
    editor.dispatchEvent(new InputEvent("input", { bubbles: true, inputType: "insertLineBreak", data: "\n" }));
    return;
  }

  isInsertingLineBreak = true;
  try {
    if (document.queryCommandSupported?.("insertParagraph") && document.execCommand("insertParagraph")) {
      return;
    }

    if (document.queryCommandSupported?.("insertLineBreak") && document.execCommand("insertLineBreak")) {
      return;
    }
  } finally {
    isInsertingLineBreak = false;
  }

  insertParagraphFallback();
}

function insertParagraphFallback() {
  const selection = window.getSelection();

  if (!selection || selection.rangeCount === 0) {
    return;
  }

  const range = selection.getRangeAt(0);
  const paragraph = document.createElement("p");
  paragraph.append(document.createElement("br"));

  range.deleteContents();
  range.insertNode(paragraph);
  range.setStart(paragraph, 0);
  range.collapse(true);
  selection.removeAllRanges();
  selection.addRange(range);
}

function submitComposer(editor) {
  const form = editor.closest("form");
  const sendButton = findSendButton(form) || findSendButton(document);

  if (sendButton) {
    sendButton.click();
    return;
  }

  form?.requestSubmit?.();
}

function findSendButton(root) {
  if (!root) {
    return null;
  }

  const selectors = [
    "button[data-testid='send-button']",
    "button[aria-label='Send prompt']",
    "button[aria-label='Send message']",
    "button[aria-label='送信']",
    "button[type='submit']"
  ];

  return selectors
    .flatMap((selector) => Array.from(root.querySelectorAll(selector)))
    .find((button) => !button.disabled && button.getAttribute("aria-disabled") !== "true");
}
