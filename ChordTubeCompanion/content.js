chrome.runtime.onMessage.addListener((message, _sender, respond) => {
  if (message?.type === 'CHORDTUBE_READ') {
    respond(globalThis.ChordTubeAdapter.read(document, location.href));
  }
});

chrome.runtime.onConnect.addListener(port => {
  if (port.name !== 'CHORDTUBE_WATCH') return;
  let last = '', closed = false;
  const publish = () => {
    if (closed) return;
    const state = globalThis.ChordTubeAdapter.read(document, location.href);
    const signature = JSON.stringify(state);
    if (signature === last) return;
    last = signature;
    try { port.postMessage(state); } catch { stop(); }
  };
  // A MutationObserver batches a DOM update into one callback without a timer
  // delay. Watch chart classes too, so key/bar changes with the same chord sync.
  const observer = new MutationObserver(publish);
  function stop() { closed = true; observer.disconnect(); }
  port.onDisconnect.addListener(stop);
  observer.observe(document.body, {
    subtree: true, childList: true, characterData: true,
    attributes: true, attributeFilter: ['class']
  });
  publish();
});
