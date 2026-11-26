import {test} from 'node:test';
import assert from 'node:assert/strict';
import {connectNotes, parseChord, guitarVoicings, scalePitchClasses} from '../music.js';
import {midiRoll, horizontalFret, noteColor, noteNames, NOTE_COLORS} from '../visuals.js';
test('voice links preserve common pitches, avoid crossings and allow voices to leave',()=>{
  assert.deepEqual(connectNotes([60,64,67],[60,65,69]),[[60,60],[64,65],[67,69]]);
  assert.deepEqual(connectNotes([48,60,64,67],[48,64,67]),[[48,48],[64,64],[67,67]]);
  assert.deepEqual(connectNotes([], [60]),[]);
  assert.deepEqual(connectNotes([36],[84]),[]);
});
test('roll renders pitch motion and keeps no-chord gaps disconnected',()=>{
  const roll=midiRoll([{symbol:'C',notes:[60,64],kind:'history'},{symbol:'F',notes:[60,65],kind:'current'}]);
  assert.ok(roll.includes('stroke-dasharray'));
  assert.ok(roll.includes('現在'));
  const gap=midiRoll([{symbol:'C',notes:[60],kind:'history'},{symbol:'N.C.',notes:[],kind:'history'},{symbol:'F',notes:[65],kind:'current'}]);
  assert.ok(!gap.includes('<path'));
  assert.ok(!midiRoll([{symbol:'<script>',notes:[60],kind:'next'}]).includes('<script>'));
});
test('guitar diagram is horizontal and labels the string and fret direction',()=>{
  const c=parseChord('C');
  const diagram=horizontalFret(guitarVoicings(c)[0],c.root);
  assert.ok(diagram.includes('viewBox="0 0 320 228"'));
  assert.ok(diagram.includes('上から1弦'));
  assert.ok(diagram.includes('1 e'));
  assert.ok(diagram.includes('6 E'));
});
test('scale membership handles minor keys, enharmonic pitches and unknown keys',()=>{
  assert.deepEqual(scalePitchClasses('C major'),[0,2,4,5,7,9,11]);
  assert.deepEqual(scalePitchClasses('C minor'),[0,2,3,5,7,8,10]);
  assert.deepEqual(scalePitchClasses('G♭ major'),scalePitchClasses('F# major'));
  assert.equal(scalePitchClasses('—'),null);
  assert.equal(scalePitchClasses(''),null);
  const scale=scalePitchClasses('C major');
  assert.equal(noteColor(60,0,scale),NOTE_COLORS.root);
  assert.equal(noteColor(64,0,scale),NOTE_COLORS.tone);
  assert.equal(noteColor(70,0,scale),NOTE_COLORS.outside);
  // Out-of-scale roots must still be red, rather than hidden by root green.
  assert.equal(noteColor(63,3,scale),NOTE_COLORS.outside);
  assert.equal(noteColor(63,3,null),NOTE_COLORS.root);
});
test('open strings and note names use the same out-of-scale color as fretted notes',()=>{
  const shape={frets:[-1,3,2,0,1,0],min:1,max:3}; // C major includes open E
  const minor=horizontalFret(shape,0,'C minor');
  assert.ok(minor.includes(`<text x="46" y="47" fill="${NOTE_COLORS.outside}"`));
  assert.ok(minor.includes(`r="12" fill="${NOTE_COLORS.outside}"`));
  assert.ok(!horizontalFret(shape,0,'C major').includes(NOTE_COLORS.outside));
  assert.ok(noteNames([60,64],0,'C minor').includes(`color:${NOTE_COLORS.outside}">E`));
});
test('MIDI history colors each note against its own key, including held notes over modulation',()=>{
  const roll=midiRoll([
    {symbol:'F#',notes:[66],key:'G major',kind:'history'},
    {symbol:'F#',notes:[66],key:'C major',kind:'current'}
  ]);
  assert.equal([...roll.matchAll(new RegExp(`height="8" rx="3" fill="${NOTE_COLORS.outside}"`,'g'))].length,1);
  assert.ok(roll.includes(`stroke="${NOTE_COLORS.outside}"`));
});
