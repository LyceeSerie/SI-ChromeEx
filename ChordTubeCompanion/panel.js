import { parseChord, guitarVoicings, sortVoicings, pianoNotes, degreeForChord, scalePitchClasses, NAMES } from './music.js';
import { horizontalFret, midiRoll, noteColor, noteNames } from './visuals.js';
import { LiveFeed } from './live-feed.js';
import { circleOfFifths, KeyJourney } from './circle-of-fifths.js';
const $ = id => document.getElementById(id);
let settings = { view: 'fret', mode: 'low', inversion: 0, midiSource: 'piano', fifthsOpen:true };
let chord = null, shapes = [], index = 0, previous = null, manual = false, signature = '', audio;
let lastTab = null, lastUrl = null;
let history = [], nextSymbol = '';
let currentKey = '', modulationKey = '';
const keyJourney=new KeyJourney();
let fifthsSignature='';
const shortKey=key=>key.replace(/\s+major$/,'').replace(/\s+minor$/,'m');
function renderFifths(){
  const next=manual?'':modulationKey;
  $('fifths-toggle').setAttribute('aria-expanded',String(settings.fifthsOpen));
  $('fifths-body').hidden=!settings.fifthsOpen;
  $('fifths-chevron').textContent=settings.fifthsOpen?'▾':'▸';
  const from=next?currentKey:keyJourney.previous;
  const to=next||currentKey;
  $('fifths-route').textContent=from&&to?`${shortKey(from)} → ${shortKey(to)}`:shortKey(currentKey)||'—';
  const key=JSON.stringify([currentKey,next,keyJourney.previous]);
  if(settings.fifthsOpen&&fifthsSignature!==key){
    fifthsSignature=key;
    $('fifths-visual').innerHTML=circleOfFifths(currentKey,next,keyJourney.previous);
  }
}
function renderHarmony() {
  renderFifths();
  $('current-key').textContent=currentKey;
  $('current-key').hidden=!currentKey;
  $('next-key').textContent=modulationKey;
  $('next-key').hidden=manual||!modulationKey;
  const degree=degreeForChord($('chord').textContent,currentKey);
  $('degree').textContent=degree;$('degree').hidden=!degree;
  const nextDegree=manual?'':degreeForChord($('next').textContent,modulationKey||currentKey);
  $('next-degree').textContent=nextDegree;$('next-degree').hidden=!nextDegree;
}
const svg = body => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 240" role="img" aria-label="コードの演奏位置">${body}</svg>`;
const text = (x,y,value,color='#d9e7db',size=14) => `<text x="${x}" y="${y}" fill="${color}" font-size="${size}" text-anchor="middle" font-family="monospace">${value}</text>`;
function getPiano() { return pianoNotes(chord, Math.min(settings.inversion, chord.intervals.length-1)); }
function snapshot() {
  return {symbol:chord.symbol, key:currentKey, piano:chord.empty?[]:getPiano(), guitar:shapes[index]?.notes.slice()||[]};
}
function updateSnapshot() {
  if(chord && history.length) history[history.length-1]=snapshot();
}
function rollEntries() {
  const entries=history.slice(-4).map((e,i,a)=>({symbol:e.symbol,key:e.key,notes:e[settings.midiSource],kind:i===a.length-1?'current':'history'}));
  if(nextSymbol && !manual) try {
    const next=parseChord(nextSymbol);
    const notes=settings.midiSource==='piano'?pianoNotes(next, next.empty?0:Math.min(settings.inversion,next.intervals.length-1)):
      sortVoicings(guitarVoicings(next),settings.mode,shapes[index])[0]?.notes || [];
    entries.push({symbol:next.symbol,key:modulationKey||currentKey,notes,kind:'next'});
  } catch { /* Unrecognized next chord is not substituted. */ }
  return entries;
}
function drawPiano(notes) {
  const scale=scalePitchClasses(currentKey);
  // Adaptive range includes the separate bass and every right-hand note.
  const start=Math.floor(Math.min(...notes)/12)*12, end=Math.floor(Math.max(...notes)/12)*12+11;
  const isBlack=n=>[1,3,6,8,10].includes(n%12);
  const whites=Array.from({length:end-start+1},(_,i)=>start+i).filter(n=>!isBlack(n));
  const w=280/whites.length; let body='';
  whites.forEach((n,i)=>{
    const on=notes.includes(n), x=10+i*w;
    body+=`<rect x="${x}" y="48" width="${w-1}" height="142" rx="2" fill="${on?noteColor(n,chord.root,scale):'#e5ebe5'}"/>`;
    if(on || n%12===0) body+=text(x+w/2,177,`${NAMES[n%12]}${Math.floor(n/12)-1}`,'#244433',Math.min(9,w*.56));
  });
  for(let n=start;n<=end;n++) if(isBlack(n)) {
    const i=whites.indexOf(n-1), x=10+(i+1)*w-w*.32, on=notes.includes(n);
    body+=`<rect x="${x}" y="48" width="${w*.64}" height="88" rx="2" fill="${on?noteColor(n,chord.root,scale):'#26312e'}"/>`;
    if(on) body+=text(x+w*.32,119,'●','#152b1d',8);
  }
  body+=text(150,222,'左手ベース ＋ 右手コード','#9caf9f',12);
  return svg(body);
}
function render() {
  renderHarmony();
  document.querySelectorAll('[data-view]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.view===settings.view)));
  const midi=settings.view==='midi', piano=settings.view==='piano'||(midi&&settings.midiSource==='piano'), shape=shapes[index];
  $('guitar-options').hidden=piano; $('piano-options').hidden=!piano; $('shape-controls').hidden=piano;
  $('midi-options').hidden=!midi; $('clear-history').hidden=!midi;
  $('visual').classList.toggle('roll-container',midi);
  $('view-title').textContent=midi?'MIDI PIANO ROLL':piano?'PIANO VOICING':'CHORD SHAPE';
  $('tuning').textContent=midi?'音高 ↑ / コード順 →':piano?'C4 = 中央ド':'1弦 ↑ / 6弦 ↓';
  $('shape-count').textContent=`${shapes.length?index+1:0} / ${shapes.length}`;
  $('prev').disabled=$('forward').disabled=shapes.length<2;
  $('play').disabled=!chord || chord.empty || (!piano&&!shape);
  $('visual').innerHTML=''; $('notes').textContent='';
  if(midi && history.length) {
    $('visual').innerHTML=midiRoll(rollEntries());
    // Keep the current chord in view when new history pushes it to the right.
    $('visual').scrollLeft=Math.max(0,46+(history.length-.5)*110-$('visual').clientWidth/2);
    $('message').textContent='実線＝同じ高さの音、点線＝近い音への接続候補';
    return;
  }
  if(!chord || chord.empty) return;
  if(piano) {
    const notes=getPiano(); $('visual').innerHTML=drawPiano(notes);
    $('notes').innerHTML=noteNames(notes,chord.root,currentKey,true);
    $('message').textContent='';
  } else if(shape) {
    $('visual').innerHTML=horizontalFret(shape,chord.root,currentKey);
    $('notes').innerHTML=noteNames(shape.notes,chord.root,currentKey);
    $('message').textContent='緑：ルート / 青：構成音 / 赤：スケール外';
  } else $('message').textContent='15フレット以内・4フレット幅の候補がありません。鍵盤表示で構成音を確認できます。';
}
function setChord(symbol, force=false) {
  if(!force && chord?.symbol===symbol) return;
  if(shapes[index]) previous=shapes[index];
  $('chord').textContent=symbol || '—';
  try {
    chord=parseChord(symbol); shapes=sortVoicings(guitarVoicings(chord),settings.mode,previous); index=0;
    if(history.at(-1)?.symbol===chord.symbol) updateSnapshot();
    else {history.push(snapshot());history=history.slice(-4);}
    $('message').textContent=chord.empty?'コードなし / 再生を待っています。':'';
  } catch(error) { chord=null; shapes=[]; index=0; history=[]; $('message').textContent=error.message; }
  render();
}
function clear(message) { chord=null; shapes=[]; index=0; previous=null;history=[];nextSymbol='';currentKey='';modulationKey='';keyJourney.reset(); $('chord').textContent='—'; $('next').textContent='—'; $('message').textContent=message; render(); }
function save() { chrome.storage.local.set({preferences:settings}).catch(console.error); }
$('fifths-toggle').addEventListener('click',()=>{settings.fifthsOpen=!settings.fifthsOpen;save();renderFifths();});
document.querySelectorAll('[data-view]').forEach(b=>b.addEventListener('click',()=>{settings.view=b.dataset.view;save();render();}));
$('voicing-mode').addEventListener('change',()=>{settings.mode=$('voicing-mode').value; shapes=chord?sortVoicings(guitarVoicings(chord),settings.mode,previous):[];index=0;updateSnapshot();save();render();});
$('inversion').addEventListener('change',()=>{settings.inversion=Number($('inversion').value);updateSnapshot();save();render();});
$('midi-source').addEventListener('change',()=>{settings.midiSource=$('midi-source').value;save();render();});
$('clear-history').addEventListener('click',()=>{history=chord?[snapshot()]:[];render();});
function step(delta) { if(shapes.length) {index=(index+delta+shapes.length)%shapes.length;updateSnapshot();render();} }
$('prev').addEventListener('click',()=>step(-1)); $('forward').addEventListener('click',()=>step(1));
$('manual-form').addEventListener('submit',e=>{e.preventDefault();if(!manual)history=[];manual=true;nextSymbol='';$('next').textContent='—';$('source').textContent='MANUAL';setChord($('manual').value,true);});
$('live').addEventListener('click',()=>{manual=false;signature='';previous=null;$('source').textContent='NOW PLAYING';clear('再生中のコードを取得しています…');poll();});
let voices=[];
$('play').addEventListener('click',async()=>{
  if(!chord || chord.empty) return;
  audio ||= new AudioContext(); await audio.resume();
  voices.forEach(v=>{try{v.stop();}catch{}});voices=[];
  const notes=settings.view==='piano'||(settings.view==='midi'&&settings.midiSource==='piano')?getPiano():shapes[index]?.notes || [];
  const now=audio.currentTime;
  notes.forEach((n,i)=>{
    const osc=audio.createOscillator(), gain=audio.createGain(), at=now+i*.025;
    osc.type='triangle'; osc.frequency.value=440*2**((n-69)/12);
    gain.gain.setValueAtTime(0,at); gain.gain.linearRampToValueAtTime(.12/Math.sqrt(notes.length),at+.015);gain.gain.exponentialRampToValueAtTime(.0001,at+1.5);
    osc.connect(gain).connect(audio.destination);osc.start(at);osc.stop(at+1.6);voices.push(osc);
    osc.onended=()=>{osc.disconnect();gain.disconnect();};
  });
});
let warmup = null;
function prepareNext(symbol) {
  if(warmup!==null) clearTimeout(warmup);
  warmup=setTimeout(()=>{
    warmup=null;
    try {guitarVoicings(parseChord(symbol));} catch { /* Unsupported next chord. */ }
  },0);
}
function applyState(tabId,state) {
  if(tabId!==lastTab) return;
  $('status').textContent=state.status==='connected'?'● 接続中':'○ 未接続';
  if(manual) return;
  if(state.url!==lastUrl){lastUrl=state.url;clear('接続中…');signature='';}
  if(state.status!=='connected') {
    const key=state.status;
    if(signature!==key){signature=key;clear(state.status==='waiting'?'ChordTubeのプレーヤーを読み込み中です。曲を再生してください。':'ChordTubeの動画ページを開いてください。拡張を読み込んだ直後はページを再読み込みしてください。');$('song').textContent='ChordTubeで曲を開いてください';}
    return;
  }
  const nextChanged=nextSymbol!==(state.next||'');
  const keyChanged=currentKey!==(state.key||'')||modulationKey!==(state.modulationKey||'');
  nextSymbol=state.next||'';
  currentKey=state.key||'';modulationKey=state.modulationKey||'';
  keyJourney.update(currentKey);
  $('song').textContent=state.title; $('next').textContent=nextSymbol||'—';
  const key=`${tabId}|${state.url}|${state.chord}`;
  const chordChanged=signature!==key;
  if(chordChanged){signature=key;setChord(state.chord);}
  if(keyChanged&&!chordChanged)updateSnapshot();
  if(!chordChanged&&(keyChanged||(nextChanged&&settings.view==='midi')))render();
  renderHarmony();
  if(nextChanged)prepareNext(nextSymbol);
}
const feed=new LiveFeed(
  tabId=>{
    const port=chrome.tabs.connect(tabId,{name:'CHORDTUBE_WATCH'});
    // Other sites have no content script; consume the expected disconnect error.
    port.onDisconnect.addListener(()=>{void chrome.runtime.lastError;});
    return port;
  },
  applyState
);
let busy=false, pollAgain=false, boundWindow=null;
async function poll() {
  if(busy) {pollAgain=true;return;} busy=true;
  try {
    const [tab]=await chrome.tabs.query({active:true,currentWindow:true});
    boundWindow=tab?.windowId??null;
    if(tab?.id!==lastTab){feed.stop();lastTab=tab?.id;lastUrl=null;signature='';previous=null;if(!manual)clear('接続中…');}
    if(!tab?.id){applyState(lastTab,{status:'unavailable'});return;}
    feed.watch(tab.id);
    if(!feed.ready) await feed.fallback(tab.id,async()=>{
      try { return await chrome.tabs.sendMessage(tab.id,{type:'CHORDTUBE_READ'}); }
      catch { return {status:'unavailable'}; }
    });
  } catch { if(!manual) clear('タブに接続できません。ChordTubeを開き直してください。'); }
  finally {busy=false;if(pollAgain){pollAgain=false;poll();}}
}
chrome.tabs.onActivated?.addListener(info=>{
  if(boundWindow!==null && info.windowId!==boundWindow)return;
  feed.stop();lastTab=info.tabId;
  if(!manual){lastUrl=null;signature='';clear('接続中…');}
  poll();
});
chrome.tabs.onUpdated?.addListener((tabId,change)=>{
  if(tabId===lastTab && change.status==='complete')poll();
});
async function init(){
  try{const stored=(await chrome.storage.local.get('preferences')).preferences;
    if(stored){settings.view=['fret','piano','midi'].includes(stored.view)?stored.view:'fret';settings.mode=['low','high','smooth'].includes(stored.mode)?stored.mode:'low';settings.inversion=[0,1,2,3].includes(stored.inversion)?stored.inversion:0;settings.midiSource=stored.midiSource==='guitar'?'guitar':'piano';settings.fifthsOpen=stored.fifthsOpen!==false;}
  }catch{}
  $('voicing-mode').value=settings.mode;$('inversion').value=settings.inversion;$('midi-source').value=settings.midiSource;render();poll();setInterval(poll,1000);
}
init();
