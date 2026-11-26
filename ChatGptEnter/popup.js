const DEFAULT_SETTINGS = {
  enabled: true,
  submitShortcut: "shift"
};

const enabledInput = document.querySelector("#enabled");
const shortcutInputs = document.querySelectorAll("input[name='submitShortcut']");
const stateText = document.querySelector("#stateText");

chrome.storage.sync.get(DEFAULT_SETTINGS, ({ enabled, submitShortcut }) => {
  enabledInput.checked = enabled;
  setShortcutInput(submitShortcut);
  updateStateText(enabled);
});

enabledInput.addEventListener("change", () => {
  const enabled = enabledInput.checked;
  chrome.storage.sync.set({ enabled });
  updateStateText(enabled);
});

shortcutInputs.forEach((input) => {
  input.addEventListener("change", () => {
    if (input.checked) {
      chrome.storage.sync.set({ submitShortcut: input.value });
    }
  });
});

function updateStateText(enabled) {
  stateText.textContent = enabled ? "現在オン" : "現在オフ";
}

function setShortcutInput(submitShortcut) {
  const selectedInput = document.querySelector(`input[name='submitShortcut'][value='${submitShortcut}']`);
  (selectedInput || shortcutInputs[0]).checked = true;
}
