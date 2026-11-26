const DEFAULT_SETTINGS = {
  enabled: true,
  submitShortcut: "shift"
};

chrome.storage.sync.get(DEFAULT_SETTINGS, (storedSettings) => {
  sendSettings(storedSettings);
  setTimeout(() => sendSettings(storedSettings), 0);
  setTimeout(() => sendSettings(storedSettings), 500);
});

chrome.storage.onChanged.addListener((changes, areaName) => {
  if (areaName !== "sync") {
    return;
  }

  chrome.storage.sync.get(DEFAULT_SETTINGS, (storedSettings) => {
    sendSettings(storedSettings);
  });
});

function sendSettings(settings) {
  document.documentElement.setAttribute("data-chatgpt-shift-enter-settings", JSON.stringify(settings));
  window.dispatchEvent(
    new CustomEvent("chatgpt-shift-enter-settings", {
      detail: JSON.stringify(settings)
    })
  );
}
