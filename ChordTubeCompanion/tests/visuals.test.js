import {test} from 'node:test';
import assert from 'node:assert/strict';
import {connectNotes, parseChord, guitarVoicings} from '../music.js';
import {midiRoll, horizontalFret} from '../visuals.js';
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
