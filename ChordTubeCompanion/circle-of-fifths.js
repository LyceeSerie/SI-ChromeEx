import {scalePitchClasses} from './music.js';
const MAJOR=['C','G','D','A','E','B','F#','Db','Ab','Eb','Bb','F'];
const MINOR=['Am','Em','Bm','F#m','C#m','G#m','D#m','Bbm','Fm','Cm','Gm','Dm'];
const escape=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export function circleKey(key) {
  const scale=scalePitchClasses(key);
  if(!scale)return null;
  const minor=scale[2]===(scale[0]+3)%12;
  return {slot:((scale[0]+(minor?3:0))*7)%12,minor};
}
const id=key=>{const k=circleKey(key);return k?`${k.slot}:${k.minor}`:'';};
export class KeyJourney {
  constructor(){this.reset();}
  reset(){this.current='';this.previous='';}
  update(key){
    if(!circleKey(key)){this.reset();return;}
    if(this.current && id(this.current)!==id(key))this.previous=this.current;
    this.current=key;
  }
}
const point=k=>{
  const angle=k.slot*Math.PI/6-Math.PI/2,r=k.minor?59:94;
  return {x:110+Math.cos(angle)*r,y:110+Math.sin(angle)*r};
};
export function circleOfFifths(current,next='',previous='') {
  const now=circleKey(current), upcoming=circleKey(next), before=circleKey(previous);
  const active=id(current), target=id(next), past=id(previous);
  let body='<circle cx="110" cy="110" r="94" fill="none" stroke="#33443d"/><circle cx="110" cy="110" r="59" fill="none" stroke="#33443d"/>';
  const from=upcoming&&now&&target!==active?now:before&&now&&past!==active?before:null;
  const to=upcoming&&now&&target!==active?upcoming:from?now:null;
  if(from&&to){
    const a=point(from),b=point(to),dx=b.x-a.x,dy=b.y-a.y,length=Math.hypot(dx,dy)||1;
    const color=upcoming&&target!==active?'#f1c488':'#7ca9c2';
    body+=`<defs><marker id="fifths-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse"><path d="M 0 0 L 10 5 L 0 10 z" fill="${color}"/></marker></defs>`;
    // Stop short of the label; curve away from the center for distant keys.
    const end={x:b.x-dx/length*18,y:b.y-dy/length*18};
    const bend=Math.min(42,length*.3);
    body+=`<path d="M ${a.x} ${a.y} Q ${(a.x+b.x)/2-dy/length*bend} ${(a.y+b.y)/2+dx/length*bend} ${end.x} ${end.y}" fill="none" stroke="${color}" stroke-width="2" ${upcoming&&target!==active?'stroke-dasharray="4 3"':''} marker-end="url(#fifths-arrow)"/>`;
  }
  for(let slot=0;slot<12;slot++)for(const minor of [false,true]){
    const keyId=`${slot}:${minor}`,p=point({slot,minor}),name=(minor?MINOR:MAJOR)[slot];
    const state=keyId===active?'current':keyId===target?'next':keyId===past?'previous':'idle';
    const fill=state==='current'?'#b8edb9':state==='next'?'#f1c488':'#1b2526';
    const ink=state==='current'||state==='next'?'#152b1d':state==='previous'?'#b6d9ee':'#859d8f';
    const stroke=state==='previous'?'#7ca9c2':state==='idle'?'#33443d':fill;
    const w=minor?28:34,h=minor?18:22;
    body+=`<g data-key="${name}" data-state="${state}"><title>${escape(name)}${state==='current'?'（現在）':state==='next'?'（予告）':state==='previous'?'（直前）':''}</title><rect x="${p.x-w/2}" y="${p.y-h/2}" width="${w}" height="${h}" rx="7" fill="${fill}" stroke="${stroke}" stroke-width="${state==='previous'?2:1}"/><text x="${p.x}" y="${p.y+4}" fill="${ink}" font-size="${minor?11:13}" font-weight="${state==='idle'?400:700}" text-anchor="middle" font-family="sans-serif">${name}</text></g>`;
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 220 220" role="img" aria-label="${escape(`五度圏。外周は長調、内周は短調。現在 ${current||'未取得'}${next?'、予告 '+next:''}${previous?'、直前 '+previous:''}`)}">${body}</svg>`;
}
