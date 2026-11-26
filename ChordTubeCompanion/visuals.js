import { NAMES, TUNING, connectNotes, scalePitchClasses } from './music.js';
export const NOTE_COLORS={root:'#b8edb9',tone:'#7ca9c2',outside:'#ee8b91'};
const pitch=n=>((n%12)+12)%12;
export const outsideScale=(note,scale)=>scale!==null&&!scale.includes(pitch(note));
export function noteColor(note,root,scale) {
  return outsideScale(note,scale)?NOTE_COLORS.outside:pitch(note)===root?NOTE_COLORS.root:NOTE_COLORS.tone;
}
const escape = value => String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const label=(x,y,s,color='#a9bcaf',size=11)=>`<text x="${x}" y="${y}" fill="${color}" font-size="${size}" text-anchor="middle" font-family="sans-serif">${escape(s)}</text>`;
const line=(x1,y1,x2,y2,color='#53645c',width=1)=>`<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${color}" stroke-width="${width}"/>`;
export function noteNames(notes,root,key,octaves=false) {
  const scale=scalePitchClasses(key);
  return notes.map(n=>`<span style="color:${noteColor(n,root,scale)}">${NAMES[pitch(n)]}${octaves?Math.floor(n/12)-1:''}</span>`).join(' · ');
}
export function horizontalFret(shape, root, key='') {
  const start=shape.max<=5?1:shape.min;
  const scale=scalePitchClasses(key);
  let body='';
  for(let f=0;f<=5;f++) body+=line(66+f*47,42,66+f*47,202,'#64786a',f===0&&start===1?4:1);
  for(let f=0;f<5;f++) body+=label(66+(f+.5)*47,24,`${start+f}fr`);
  for(let row=0;row<6;row++){
    const s=5-row, y=42+row*32, fret=shape.frets[s];
    body+=line(66,y,301,y,'#64786a',1+row*.22)+label(15,y+4,`${row+1} ${['E','A','D','G','B','e'][s]}`);
    if(fret<=0) body+=label(46,y+5,fret===0?'○':'×',fret===0?noteColor(TUNING[s],root,scale):'#8eaa98',17);
    else {
      const x=66+(fret-start+.5)*47;
      body+=`<circle cx="${x}" cy="${y}" r="12" fill="${noteColor(TUNING[s]+fret,root,scale)}"/>`+label(x,y+4,fret,'#14261b',12);
    }
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 228" role="img" aria-label="横向きのギター指板。上から1弦、左から右へフレットが上がります">${body}</svg>`;
}
export function midiRoll(entries) {
  const scales=entries.map(e=>scalePitchClasses(e.key));
  const pitches=entries.flatMap(e=>e.notes);
  if(!pitches.length) return '<p class="roll-empty">コードが変わると音の履歴が並びます。</p>';
  const low=Math.min(...pitches)-2, high=Math.max(...pitches)+2;
  const row=13, left=46, top=52, col=110, width=left+entries.length*col+8, height=top+(high-low+1)*row+20;
  const y=n=>top+(high-n)*row;
  let body='';
  for(let n=low;n<=high;n++){
    body+=`<rect x="${left}" y="${y(n)-row/2}" width="${width-left}" height="${row}" fill="${[1,3,6,8,10].includes(n%12)?'#141b1e':'#202a2c'}"/>`;
    body+=label(22,y(n)+3,`${NAMES[n%12]}${Math.floor(n/12)-1}`,'#91a79a',9);
  }
  entries.forEach((e,i)=>{
    const x=left+i*col, color=e.kind==='next'?'#7ca9c2':e.kind==='current'?'#b8edb9':'#789781';
    body+=line(x,top-12,x,height-12,'#3b4b45');
    body+=label(x+col/2,14,e.kind==='next'?'次（予測）':e.kind==='current'?'現在':'履歴',color,10);
    body+=label(x+col/2,34,e.symbol,color,12);
    if(i>0) for(const [a,b] of connectNotes(entries[i-1].notes,e.notes)) {
      const linkColor=outsideScale(a,scales[i-1])||outsideScale(b,scales[i])?NOTE_COLORS.outside:a===b?'#b8edb9':'#98b8c9';
      body+=`<path d="M ${x-24} ${y(a)} L ${x+10} ${y(b)}" fill="none" stroke="${linkColor}" stroke-width="${a===b?2:1}" ${a===b?'':'stroke-dasharray="3 3"'} opacity=".75"/>`;
    }
    for(const n of new Set(e.notes)) body+=`<rect x="${x+10}" y="${y(n)-4}" width="${col-34}" height="8" rx="3" fill="${outsideScale(n,scales[i])?NOTE_COLORS.outside:color}" ${e.kind==='next'?'opacity=".65"':''}/>`;
  });
  return `<svg class="midi-roll" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}" role="img" aria-label="コード順のピアノロール。縦が音高、横がコードの変化。実線は共通音、点線は近い音への接続候補です">${body}</svg>`;
}
