export const NAMES = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'];
export const TUNING = [40, 45, 50, 55, 59, 64]; // 6th -> 1st string, E A D G B E
const mod = n => ((n % 12) + 12) % 12;
function parseKey(keyName) {
  return /^([A-G][#b]*)(?:\s+(major|minor)|([m]))$/.exec((keyName||'').trim().replace(/♯/g,'#').replace(/♭/g,'b'));
}
export function scalePitchClasses(keyName) {
  const key=parseKey(keyName);
  if(!key)return null;
  const intervals=key[2]==='minor'||key[3]==='m'?[0,2,3,5,7,8,10]:[0,2,4,5,7,9,11];
  return intervals.map(n=>mod(pc(key[1])+n));
}
export function degreeForChord(symbol, keyName) {
  const key = parseKey(keyName);
  if(!key) return '';
  let chord;
  try {chord=parseChord(symbol);} catch {return '';}
  if(chord.empty) return '';
  const minor=key[2]==='minor'||key[3]==='m';
  const scale=minor?[0,2,3,5,7,8,10]:[0,2,4,5,7,9,11];
  const letters='CDEFGAB', roman=['I','II','III','IV','V','VI','VII'];
  function degree(note) {
    const step=(letters.indexOf(note[0])-letters.indexOf(key[1][0])+7)%7;
    let alteration=mod(pc(note)-pc(key[1])-scale[step]);
    if(alteration>6)alteration-=12;
    return (alteration<0?'♭'.repeat(-alteration):'♯'.repeat(alteration))+roman[step];
  }
  const parts=/^([A-G][#b]*)([^/]*)(?:\/([A-G][#b]*))?$/.exec(chord.symbol);
  return degree(parts[1])+parts[2]+(parts[3]?'/'+degree(parts[3]):'');
}
function pc(note) {
  const m = /^([A-G])([#b]*)$/.exec(note);
  return m ? mod({ C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }[m[1]] + [...m[2]].reduce((s, c) => s + (c === '#' ? 1 : -1), 0)) : null;
}
export function parseChord(input) {
  const text = input.trim().replace(/♯/g, '#').replace(/♭/g, 'b').replace(/△|Δ/g, 'M').replace(/[−－](?=5)/g, '-').replace(/−/g, 'm');
  if (/^(N\.?C\.?|—|–|-|)$/i.test(text)) return { empty: true, symbol: text || '—', tones: [] };
  const m = /^([A-G][#b]*)([^/]*)(?:\/([A-G][#b]*))?$/.exec(text);
  if (!m) throw new Error('コード名を読み取れません。ChordTubeの表記を「コード名」にしてください。');
  const root = pc(m[1]), bass = m[3] ? pc(m[3]) : root;
  let q = m[2].replace(/maj/g, 'M').replace(/min/g, 'm').replace(/ø/g, 'm7b5').replace(/°/g, 'dim').replace(/-5/g, 'b5');
  const match = /^(m|dim|aug|\+|sus2|sus4|sus)?(M13|M11|M9|M7|13|11|9|7|6|5)?(.*)$/.exec(q);
  const quality = match[1] || '', extension = match[2] || '';
  let tail = match[3], intervals = quality === 'm' ? [0, 3, 7] : quality === 'dim' ? [0, 3, 6] : /aug|\+/.test(quality) ? [0, 4, 8] : quality === 'sus2' ? [0, 2, 7] : /sus/.test(quality) ? [0, 5, 7] : [0, 4, 7];
  if (extension === '5') intervals = [0, 7];
  if (extension === '6') intervals.push(9);
  if (/7|9|11|13/.test(extension)) intervals.push(extension.startsWith('M') ? 11 : quality === 'dim' ? 9 : 10);
  if (/9|11|13/.test(extension)) intervals.push(2);
  if (/11|13/.test(extension)) intervals.push(5);
  if (/13/.test(extension)) intervals.push(9);
  // Parenthesized tensions, add chords, altered fifths, and trailing sus.
  tail = tail.replace(/[(),\s]/g, '');
  while (tail) {
    const t = /^(add(?:2|4|6|9|11|13)|[#b](?:5|9|11|13)|sus[24]?|omit[35]|no[35]|2|4|9|11|13)/.exec(tail);
    if (!t) throw new Error(`未対応のコード表記: ${input}`);
    const token = t[0]; tail = tail.slice(token.length);
    if (/^(omit|no)/.test(token)) intervals = intervals.filter(n => token.endsWith('3') ? n !== 3 && n !== 4 : n !== 7);
    else if (token.startsWith('sus')) { intervals = intervals.filter(n => n !== 3 && n !== 4); intervals.push(token.endsWith('2') ? 2 : 5); }
    else {
      const degree = Number(token.replace(/\D/g, ''));
      const base = { 2: 2, 4: 5, 5: 7, 6: 9, 9: 2, 11: 5, 13: 9 }[degree];
      if (degree === 5 && /^[#b]/.test(token)) intervals = intervals.filter(n => n !== 7);
      intervals.push(mod(base + (token[0] === '#' ? 1 : token[0] === 'b' ? -1 : 0)));
    }
  }
  intervals = [...new Set(intervals)].sort((a, b) => a - b);
  const tones = intervals.map(i => mod(root + i));
  // For extended chords the natural fifth may be omitted; other tones stay required.
  const required = intervals.filter(i => !(intervals.length >= 5 && i === 7)).map(i => mod(root + i));
  return { symbol: text, root, bass, tones, required, intervals, empty: false };
}

const cache = new Map();
export function guitarVoicings(chord) {
  if (chord.empty) return [];
  if (cache.has(chord.symbol)) return cache.get(chord.symbol);
  const allowed = new Set([...chord.tones, chord.bass]);
  const required = new Set([...chord.required, chord.bass]);
  const found = new Map();
  for (let position = 1; position <= 12; position++) {
    const choices = TUNING.map(open => [-1, ...(allowed.has(open % 12) ? [0] : []), ...Array.from({ length: 4 }, (_, i) => position + i).filter(f => allowed.has((open + f) % 12))]);
    function visit(shape, index) {
      if (index < 6) { for (const fret of choices[index]) visit([...shape, fret], index + 1); return; }
      const notes = shape.flatMap((f, i) => f < 0 ? [] : [TUNING[i] + f]);
      if (notes.length < Math.max(3, required.size) || mod(Math.min(...notes)) !== chord.bass) return;
      const pcs = new Set(notes.map(mod));
      if ([...required].some(n => !pcs.has(n))) return;
      const fretted = shape.filter(f => f > 0);
      if (!fretted.length) return;
      const min = Math.min(...fretted), max = Math.max(...fretted);
      // A partial barre can cover repeated frets only if no lower/open note crosses it.
      let fingers = fretted.length;
      for (const f of new Set(fretted)) {
        const indices = shape.map((x, i) => x === f ? i : -1).filter(i => i >= 0);
        if (indices.length > 1 && shape.slice(indices[0], indices.at(-1) + 1).every(x => x >= f)) fingers -= indices.length - 1;
      }
      if (fingers > 4 || max - min > 3) return;
      const mute = shape.filter(f => f < 0).length;
      const score = min * .7 + (max - min) * 1.4 + fingers * .65 + mute * .6;
      found.set(shape.join(','), { frets: shape, notes, min, max, fingers, score });
    }
    visit([], 0);
  }
  const result = [...found.values()].sort((a, b) => a.score - b.score).slice(0, 160);
  cache.set(chord.symbol, result);
  if (cache.size > 150) cache.delete(cache.keys().next().value);
  return result;
}
export function sortVoicings(shapes, mode, previous) {
  const movement = s => previous ? s.frets.reduce((sum, f, i) => sum + (f < 0 || previous.frets[i] < 0 ? f === previous.frets[i] ? 0 : 3 : Math.abs(f - previous.frets[i])), 0) : s.score;
  return [...shapes].sort((a, b) => mode === 'high' ? b.min - a.min || a.score - b.score : mode === 'smooth' ? movement(a) - movement(b) || a.score - b.score : a.score - b.score);
}
export function pianoNotes(chord, inversion = 0) {
  if (chord.empty) return [];
  const notes = chord.intervals.map(i => 60 + chord.root + i).sort((a, b) => a - b);
  for (let i = 0; i < inversion; i++) notes.push(notes.shift() + 12);
  // Separate left-hand bass keeps slash-chord bass correct in every inversion.
  return [36 + chord.bass, ...notes];
}

// Minimum-motion, ordered one-to-one pairing. Extra voices may enter or leave.
// These are visual suggestions, not voices transcribed from the recording.
export function connectNotes(from, to) {
  const a = [...new Set(from)].sort((x,y)=>x-y), b = [...new Set(to)].sort((x,y)=>x-y);
  const memo = new Map();
  function solve(i,j) {
    if(i===a.length) return {cost:(b.length-j)*12, pairs:[]};
    if(j===b.length) return {cost:(a.length-i)*12, pairs:[]};
    const key=`${i},${j}`;
    if(memo.has(key)) return memo.get(key);
    const rest=solve(i+1,j+1);
    const choices=[{cost:Math.abs(a[i]-b[j])+rest.cost,pairs:[[a[i],b[j]],...rest.pairs]},
      {...solve(i+1,j),cost:12+solve(i+1,j).cost}, {...solve(i,j+1),cost:12+solve(i,j+1).cost}];
    const best=choices.reduce((x,y)=>x.cost<=y.cost?x:y);memo.set(key,best);return best;
  }
  return solve(0,0).pairs;
}
