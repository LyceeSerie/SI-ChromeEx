// One stream per panel. Identity checks reject messages from disconnected tabs.
export class LiveFeed {
  constructor(connect, receive) {
    this.connect = connect;
    this.receive = receive;
    this.port = null;
    this.tabId = null;
    this.ready = false;
    this.revision = 0;
  }
  stop() {
    const old = this.port;
    this.port = null;
    this.tabId = null;
    this.ready = false;
    this.revision++;
    old?.disconnect();
  }
  watch(tabId) {
    if (this.port && this.tabId === tabId) return;
    this.stop();
    let port;
    try { port = this.connect(tabId); } catch { return; }
    this.port = port;
    this.tabId = tabId;
    port.onMessage.addListener(state => {
      if (this.port !== port) return;
      this.ready = true;
      this.revision++;
      this.receive(tabId, state);
    });
    port.onDisconnect.addListener(() => {
      if (this.port !== port) return;
      this.port = null;
      this.ready = false;
      this.revision++;
    });
  }
  async fallback(tabId, read) {
    const revision = this.revision;
    const state = await read();
    // A live update, tab switch or reconnect supersedes an in-flight read.
    if (this.revision === revision) this.receive(tabId, state);
  }
}
