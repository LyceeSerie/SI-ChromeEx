chrome.runtime.onMessage.addListener((message, _sender, respond) => {
  if (message?.type === 'CHORDTUBE_READ') {
    respond(globalThis.ChordTubeAdapter.read(document, location.href));
  }
});
