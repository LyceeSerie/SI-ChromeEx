import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {LiveFeed} from '../live-feed.js';
function event() {
  const handlers=[];
  return {addListener:fn=>handlers.push(fn),emit:(...args)=>handlers.forEach(fn=>fn(...args))};
}
function port() {
  return {onMessage:event(),onDisconnect:event(),disconnect(){this.onDisconnect.emit();}};
}
test('live updates win over older polling replies; stale tabs and closed ports cannot repaint',async()=>{
  const ports=[], received=[];
  const feed=new LiveFeed(()=>{const p=port();ports.push(p);return p;},(id,state)=>received.push([id,state.chord]));
  feed.watch(1);
  let finish;
  const pending=feed.fallback(1,()=>new Promise(resolve=>finish=resolve));
  ports[0].onMessage.emit({chord:'Dm7'});
  finish({chord:'C'});await pending;
  assert.deepEqual(received,[[1,'Dm7']]);
  assert.ok(feed.ready);
  feed.watch(2);
  ports[0].onMessage.emit({chord:'stale'});
  ports[1].onMessage.emit({chord:'G7'});
  assert.deepEqual(received,[[1,'Dm7'],[2,'G7']]);
  feed.stop();ports[1].onMessage.emit({chord:'closed'});
  assert.equal(received.length,2);
});
test('disconnected feeds fall back to reads and reconnect',async()=>{
  const ports=[],received=[];
  const feed=new LiveFeed(()=>{const p=port();ports.push(p);return p;},(_,s)=>received.push(s));
  feed.watch(1);ports[0].onDisconnect.emit();
  assert.equal(feed.ready,false);
  await feed.fallback(1,async()=>({chord:'F'}));
  assert.equal(received[0].chord,'F');
  feed.watch(1);assert.equal(ports.length,2);
});
test('content observer pushes chord/key changes immediately and disconnects cleanly',()=>{
  const onConnect=event(),p=port(),sent=[];
  let state={status:'connected',chord:'C',key:'C major'}, callback, disconnected=false;
  p.name='CHORDTUBE_WATCH';p.postMessage=s=>sent.push({...s});
  runInNewContext(readFileSync(new URL('../content.js',import.meta.url),'utf8'),{
    chrome:{runtime:{onMessage:event(),onConnect}},document:{body:{}},location:{href:'https://chordtube.net/videos/test'},
    ChordTubeAdapter:{read:()=>state},
    MutationObserver:class{constructor(fn){callback=fn;}observe(){}disconnect(){disconnected=true;}}
  });
  onConnect.emit(p);assert.equal(sent.length,1);
  callback();assert.equal(sent.length,1); // unrelated DOM change
  state={...state,chord:'G7'};callback();assert.equal(sent[1].chord,'G7');
  state={...state,key:'G major'};callback();assert.equal(sent[2].key,'G major');
  p.onDisconnect.emit();assert.ok(disconnected);
  state={...state,chord:'F'};callback();assert.equal(sent.length,3);
});
