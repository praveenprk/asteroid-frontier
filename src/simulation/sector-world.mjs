import {SECTORS} from './expeditions.mjs';
// Stable, fictional local field geometry. Real destination identity is not a claim of surveyed ore.
export function sectorField(id){
 if(!Object.hasOwn(SECTORS,id))throw Error('Unknown sector');
 let seed=Array.from(id).reduce((n,c)=>(Math.imul(n,31)+c.charCodeAt(0))>>>0,177);
 const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
 const count=96,total=SECTORS[id].stock,rocks=[];
 for(let j=0;j<count;j++){
  const angle=j*2.399963+rand()*.2,dist=350+Math.sqrt(j/count)*2850,rad=25+rand()*35,max=Math.floor(total/count)+(j<total%count?1:0);
  const a={x:Math.cos(angle)*dist,y:Math.sin(angle)*dist,rad,type:rand()<.3?1:0,ore:max,max,a:rand()*Math.PI*2,spin:(rand()-.5)*.12,points:[],craters:[]};
  for(let k=0;k<14;k++)a.points.push(rad*(.78+rand()*.35));
  for(let k=0;k<8;k++)a.craters.push([(rand()-.5)*rad*1.2,(rand()-.5)*rad*1.2,3+rand()*rad*.19]);
  rocks.push(a);
 }
 return rocks;
}
export function fieldSnapshot(rocks){return rocks.map(a=>({ore:a.ore,a:a.a}))}
export function restoreField(rocks,state){if(!validField(rocks,state))throw Error('Invalid sector field');state.forEach((a,i)=>{rocks[i].ore=a.ore;rocks[i].a=a.a});return rocks}
export function validField(rocks,state){return Array.isArray(state)&&state.length===rocks.length&&state.every((a,i)=>a&&Number.isSafeInteger(a.ore)&&a.ore>=0&&a.ore<=rocks[i].max&&Number.isFinite(a.a))}
export function remainingOre(rocks){return rocks.reduce((n,a)=>n+a.ore,0)}
// Reconcile remote autonomous extraction against the same reserve; never add ore.
export function reconcileField(rocks,remaining){
 let excess=remainingOre(rocks)-remaining;
 if(!Number.isSafeInteger(remaining)||remaining<0||excess<0)throw Error('Invalid shared sector reserve');
 for(let i=rocks.length-1;i>=0&&excess>0;i--){const n=Math.min(excess,rocks[i].ore);rocks[i].ore-=n;excess-=n}
}
export function validSectorState(state,home,mission,expeditions){
 if(!state||typeof state!=='object'||!state.fields||!validField(home,state.home))return false;
 if(Object.keys(state.fields).some(k=>!Object.hasOwn(SECTORS,k)))return false;
 for(const [k,v] of Object.entries(state.fields)){const f=sectorField(k);if(!validField(f,v)||v.reduce((n,a)=>n+a.ore,0)<expeditions.deposits[k])return false}
 return state.active==='kepler'||(Object.hasOwn(SECTORS,state.active)&&mission.phase==='mining'&&mission.sector===state.active&&!!state.fields[state.active]);
}
