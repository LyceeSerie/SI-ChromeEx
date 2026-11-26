// Development preview only. No network access to ChordTube and no extension install.
const html = await (await fetch('../panel.html')).text();
document.documentElement.innerHTML = new DOMParser().parseFromString(html, 'text/html').documentElement.innerHTML;
document.querySelector('link').href = '../panel.css';
const compact=new URLSearchParams(location.search).get('scenario')==='compact';
document.body.style.cssText=`max-width:${compact?325:380}px;margin:0 auto;border:1px solid #354542`;
const progression=compact?['D#dim7','Em7','C#m7(b5)/G#']:['AbM7','Gm7','Cm7(9)','Fm7','N.C.','Bb'];
let position=Math.max(0,Math.min(progression.length-1,Number(new URLSearchParams(location.search).get('position'))||0));
const toolbar=document.createElement('div');
const streams=new Set();
const read=()=>({status:'connected',chord:progression[position],next:progression[(position+1)%progression.length],key:compact?'G major':position<2?'Eb major':'C minor',modulationKey:!compact&&position===1?'C minor':'',bar:String(position),title:'表示確認用サンプル / コード進行',url:'https://chordtube.net/videos/preview'});
toolbar.style.cssText='padding:12px;display:flex;gap:8px';
const advance=document.createElement('button');
advance.textContent='次のサンプルコード';advance.onclick=()=>{position=(position+1)%progression.length;for(const listener of streams)listener(read());};
toolbar.append(advance);document.body.prepend(toolbar);
globalThis.chrome = {
  runtime: {},
  storage: { local: { get: async()=>({}), set: async()=>{} } },
  tabs: {
    query: async()=>[{id:1}],
    sendMessage: async()=>read(),
    connect:()=>{
      let receive,disconnected;
      return {onMessage:{addListener:fn=>{receive=fn;streams.add(fn);queueMicrotask(()=>{if(streams.has(fn))fn(read());});}},
        onDisconnect:{addListener:fn=>disconnected=fn},disconnect:()=>{streams.delete(receive);disconnected?.();}};
    }
  }
};
await import('../panel.js');
