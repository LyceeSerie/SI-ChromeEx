import {test} from 'node:test';
import assert from 'node:assert/strict';
import {degreeForChord} from '../music.js';
import '../site-adapter.js';

test('degrees retain qualities, tensions, accidentals and slash bass',()=>{
  assert.equal(degreeForChord('AbM7','Eb major'),'IVM7');
  assert.equal(degreeForChord('Gm7','Eb major'),'IIIm7');
  assert.equal(degreeForChord('Cm7(9)','Eb major'),'VIm7(9)');
  assert.equal(degreeForChord('Cm7(9)','C minor'),'Im7(9)');
  assert.equal(degreeForChord('C/E','C major'),'I/III');
  assert.equal(degreeForChord('Db7','C major'),'♭II7');
  assert.equal(degreeForChord('C#dim','C major'),'♯Idim');
  assert.equal(degreeForChord('EbM7','C minor'),'IIIM7');
  assert.equal(degreeForChord('G7','C minor'),'V7');
  assert.equal(degreeForChord('Am7-5','G major'),'IIm7-5');
  assert.equal(degreeForChord('N.C.','C major'),'');
  assert.equal(degreeForChord('C',''),'');
  assert.equal(degreeForChord('invalid','C major'),'');
});

// Exercise the adapter's DOM contract without needing an installed extension.
function fixture({activeIndex=0,key='C major',headers={2:'C majorG major'},arrow=true,count=4}={}) {
  const bars=Array.from({length:count},(_,i)=>{
    const badge=headers[i]?{textContent:headers[i],querySelector:()=>arrow?{}:null}:null;
    return {classList:{contains:c=>c==='border-accent'&&i===activeIndex},getAttribute:()=>String(i*4),
      previousElementSibling:{querySelector:()=>badge}};
  });
  const card={querySelector:()=>({textContent:'G7'}),querySelectorAll:()=>[{textContent:key}]};
  let current={textContent:'C',classList:{contains:c=>c==='text-5xl'}};
  const selected=current;
  for(let i=0;i<3;i++){current.parentElement={};current=current.parentElement;}
  current.parentElement=card;
  const doc={querySelector:()=>({textContent:'Song'}),querySelectorAll:selector=>
    selector==='[data-bar]'?bars:[selected]};
  return globalThis.ChordTubeAdapter.read(doc,'https://chordtube.net/videos/test');
}
test('NEXT key is cued one bar before modulation, then moves to the current key',()=>{
  assert.equal(fixture({activeIndex:0}).modulationKey,''); // two bars ahead: too early
  const before=fixture({activeIndex:1});
  assert.equal(before.key,'C major');
  assert.equal(before.modulationKey,'G major');
  assert.equal(before.bar,'4');
  const change=fixture({activeIndex:2,key:'G major'});
  assert.equal(change.key,'G major');
  assert.equal(change.modulationKey,'');
  assert.equal(fixture({activeIndex:3,key:'G major'}).modulationKey,'');
  // Direct seek back to the preceding bar restores the cue without saved state.
  assert.equal(fixture({activeIndex:1}).modulationKey,'G major');
});
test('key cues handle adjacent modulations and missing or opening-key markers',()=>{
  const headers={1:'C majorG major',2:'G majorD major'};
  assert.equal(fixture({activeIndex:0,headers}).modulationKey,'G major');
  assert.equal(fixture({activeIndex:1,key:'G major',headers}).modulationKey,'D major');
  assert.equal(fixture({activeIndex:-1}).modulationKey,''); // no highlighted bar
  assert.equal(fixture({activeIndex:0,headers:{1:'キー C major'},arrow:false}).modulationKey,'');
  assert.equal(fixture({activeIndex:0,headers:{1:'unrecognized'}}).modulationKey,'');
  assert.equal(fixture({key:'—'}).key,'');
});
