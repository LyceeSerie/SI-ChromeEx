import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseChord, guitarVoicings, pianoNotes, TUNING, sortVoicings } from '../music.js';
test('chord spelling and alterations from the reference song',()=>{
  assert.deepEqual(parseChord('AbM7').tones,[8,0,3,7]);
  assert.deepEqual(parseChord('Cm7(9)').tones,[0,2,3,7,10]);
  assert.deepEqual(parseChord('G7(b13)').tones,[7,11,2,3,5]);
  assert.deepEqual(parseChord('Baug').tones,[11,3,7]);
  assert.equal(parseChord('Cm7/F').bass,5);
  assert.equal(parseChord('A#/C##').bass,2);
  assert.deepEqual(parseChord('F#m7b5').tones,[6,9,0,4]);
  assert.deepEqual(parseChord('C7sus4').tones,[0,5,7,10]);
  assert.throws(()=>parseChord('Cbanana'));
  assert.throws(()=>parseChord('IV'));
  assert.ok(parseChord('N.C.').empty);
});
test('all generated voicings respect bass, required tones and fret span',()=>{
  for(const symbol of ['C','F','G7','AbM7','Gm7','Bb','Baug','Cm7(9)','Cm7/F','Cm7/Gb','G7(b13)','F#m7b5','BM7','C/E','Am7-5']){
    const chord=parseChord(symbol), shapes=guitarVoicings(chord);
    assert.ok(shapes.length>1,`${symbol}: expected alternate voicings`);
    for(const shape of shapes){
      const notes=shape.frets.flatMap((f,i)=>f<0?[]:[TUNING[i]+f]);
      assert.equal(Math.min(...notes)%12,chord.bass,symbol);
      assert.ok(chord.required.every(n=>notes.some(v=>v%12===n)),symbol);
      assert.ok(notes.every(n=>[...chord.tones,chord.bass].includes(n%12)),symbol);
      assert.ok(shape.max-shape.min<=3 && shape.fingers<=4,symbol);
    }
  }
});
test('minus-five means a lowered fifth, not an omitted fifth',()=>{
  const expected=[9,0,3,7]; // A C Eb G
  for(const symbol of ['Am7-5','Am7(-5)','Am7−5','Am7－5','Am7b5','Am7♭5']){
    const chord=parseChord(symbol);
    assert.deepEqual(chord.tones,expected,symbol);
    assert.ok(chord.required.includes(3),symbol);
    assert.ok(!chord.tones.includes(4),symbol); // natural fifth E must be replaced
    assert.deepEqual(pianoNotes(chord).map(n=>n%12),[9,...expected],symbol);
  }
  assert.deepEqual(parseChord('Am7omit5').tones,[9,0,7]);
  assert.deepEqual(parseChord('A−7').tones,parseChord('Am7').tones); // minus as minor
  assert.equal(parseChord('Am7-5/Eb').bass,3);
});
test('inversions keep slash bass and chord tones; movement sorting is stable',()=>{
  const chord=parseChord('C/E');
  for(let inversion=0;inversion<3;inversion++){
    const notes=pianoNotes(chord,inversion);
    assert.equal(Math.min(...notes)%12,4);
    assert.ok(chord.tones.every(n=>notes.some(v=>v%12===n)));
  }
  const shapes=guitarVoicings(parseChord('C'));
  assert.deepEqual(sortVoicings(shapes,'smooth',shapes[5])[0],shapes[5]);
});
