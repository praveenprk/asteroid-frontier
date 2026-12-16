import {SECTORS} from './expeditions.mjs';
import {emptyMaterials,moveMaterials,validMaterials} from './materials.mjs';
export const CLASSES=Object.freeze({freighter:{label:'Cargo cruiser',capacity:1200,metal:120,ceramic:24,credits:1500,seconds:45},heavy:{label:'Heavy cargo cruiser',capacity:3600,metal:300,ceramic:60,credits:3500,seconds:90}});
export const newCapitalFleet=()=>({nextId:1,ships:[],job:null});
export function buildCapital(s,p,i,kind){const c=CLASSES[kind];if(!Object.hasOwn(CLASSES,kind)||s.job||i.metal<c.metal||i.ceramic<c.ceramic||p.credits<c.credits)return false;i.metal-=c.metal;i.ceramic-=c.ceramic;p.credits-=c.credits;s.job={kind,remaining:c.seconds};return true}
export function dispatchCapital(s,id,sector){const v=s.ships.find(v=>v.id===id);if(!v||v.phase!=='idle'||!Object.hasOwn(SECTORS,sector))return false;v.sector=sector;v.phase='outbound';v.remaining=SECTORS[sector].travel;return true}
export function setCapitalRepeat(s,id,value){const v=s.ships.find(v=>v.id===id);if(!v||typeof value!=='boolean')return false;v.repeat=value;return true}
export function sendCapitalHome(s,id){const v=s.ships.find(v=>v.id===id);if(!v||v.phase!=='collecting')return false;v.phase='return';v.remaining=SECTORS[v.sector].travel;return true}
export function transferCapital(v,p){const n=Math.min(p.cargo,CLASSES[v.kind].capacity-v.cargo);if(n<=0)return 0;moveMaterials(p.materials,v.materials,n);p.cargo-=n;v.cargo+=n;return n}
export function advanceCapital(s,p,i,dt,sector,local,event=()=>{},outposts=[]){
 if(!Number.isFinite(dt)||dt<=0)return;
 if(s.job){s.job.remaining-=dt;if(s.job.remaining<=0){const v={id:s.nextId++,kind:s.job.kind,phase:'idle',sector:null,remaining:0,cargo:0,materials:emptyMaterials(),repeat:false,trips:0};s.ships.push(v);s.job=null;event(v,'Commissioned')}}
 for(const v of s.ships){
  if(v.phase==='idle'){if(v.repeat&&v.sector&&dispatchCapital(s,v.id,v.sector))event(v,'Automatic departure');continue}
  if(v.phase==='collecting'){if(local&&sector===v.sector){const n=transferCapital(v,p);if(n)event(v,'Collected '+n+' ore from flagship');}const destination=outposts.find(o=>o.id===v.deliverySite&&o.construction===0&&(o.sector??'kepler')===v.sector);if(destination&&v.cargo>0){const n=v.cargo;destination.materials??={...emptyMaterials(),mixed:destination.ore};moveMaterials(v.materials,destination.materials,n);destination.ore+=n;v.cargo=0;v.trips++;event(v,'Local delivery '+n+' ore to Station '+destination.id)}else if(v.cargo===CLASSES[v.kind].capacity){sendCapitalHome(s,v.id);event(v,'Departed for Kepler with '+v.cargo+' ore')}continue}
  v.remaining-=dt;if(v.remaining>0)continue;v.remaining=0;
  if(v.phase==='outbound'){v.phase='collecting';event(v,'Ready to collect at '+SECTORS[v.sector].name)}
  else{const n=v.cargo;moveMaterials(v.materials,i.materials,n);i.ore+=n;v.cargo=0;v.trips++;v.phase='idle';event(v,'Delivered '+n+' ore to Kepler')}
 }
}
export function validCapital(s){const int=n=>Number.isSafeInteger(n)&&n>=0;return !!s&&int(s.nextId)&&s.nextId>0&&Array.isArray(s.ships)&&new Set(s.ships.map(v=>v?.id)).size===s.ships.length&&(s.job===null||(s.job&&Object.hasOwn(CLASSES,s.job.kind)&&Number.isFinite(s.job.remaining)&&s.job.remaining>0&&s.job.remaining<=CLASSES[s.job.kind].seconds))&&s.ships.every(v=>v&&int(v.id)&&v.id>0&&v.id<s.nextId&&Object.hasOwn(CLASSES,v.kind)&&['idle','outbound','collecting','return'].includes(v.phase)&&int(v.cargo)&&v.cargo<=CLASSES[v.kind].capacity&&validMaterials(v.materials,v.cargo)&&(v.deliverySite===undefined||v.deliverySite===null||(int(v.deliverySite)&&v.deliverySite>0))&&typeof v.repeat==='boolean'&&int(v.trips)&&(v.sector===null?v.phase==='idle':Object.hasOwn(SECTORS,v.sector))&&Number.isFinite(v.remaining)&&(['outbound','return'].includes(v.phase)?v.remaining>0&&v.remaining<=SECTORS[v.sector].travel:v.remaining===0)&&(v.phase!=='idle'||v.cargo===0))}

export function capitalLocation(v){return v.phase==='idle'?'kepler':v.phase==='collecting'?v.sector:null}
export function capitalStatus(v){return v.phase==='idle'?'At Kepler':v.phase==='collecting'?'At '+SECTORS[v.sector].name:v.phase==='outbound'?'Kepler → '+SECTORS[v.sector].name:SECTORS[v.sector].name+' → Kepler'}
export function recallCapital(s,id){const v=s.ships.find(v=>v.id===id);if(!v)return false;v.repeat=false;if(v.phase==='collecting')return sendCapitalHome(s,id);if(v.phase==='outbound'){const elapsed=SECTORS[v.sector].travel-v.remaining;v.phase='return';v.remaining=Math.max(.001,elapsed);return true}return true}
export function capitalBerth(v){const a=v.id*2.399963;const radius=650+Math.floor((v.id-1)/8)*145;return {x:Math.cos(a)*radius,y:Math.sin(a)*radius}}
