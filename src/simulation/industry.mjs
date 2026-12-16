import {emptyMaterials,migrateMaterials,moveMaterials,refineMaterials,validMaterials} from './materials.mjs';
import {facilityPosition} from './facility-layout.mjs';
// Prototype recipes in abstract mass units, not validated metallurgy.
export const RECIPES=Object.freeze({
 refine:Object.freeze({seconds:12,ore:20,metal:0,credits:0,output:'metal',amount:12,waste:8}),
 fabricate:Object.freeze({seconds:25,ore:0,metal:12,credits:80,output:'droneKits',amount:1,waste:0})
});
export function newIndustry(){return {ore:0,metal:0,waste:0,droneKits:0,kitImports:0,job:null,completed:0}}
export function validIndustry(s){
 const n=v=>Number.isSafeInteger(v)&&v>=0;
 return !!s&&['ore','metal','waste','droneKits','kitImports','completed'].every(k=>n(s[k]))&&(s.job===null||(
 s.job&&Object.hasOwn(RECIPES,s.job.kind)&&Number.isFinite(s.job.remaining)&&s.job.remaining>0&&s.job.remaining<=RECIPES[s.job.kind].seconds));
}
export function deposit(s,p){const amount=p.cargo;if(!Number.isSafeInteger(amount)||amount<0||!Number.isSafeInteger(s.ore+amount))return 0;s.ore+=amount;p.cargo=0;return amount}
export function queue(s,p,kind){
 if(!Object.hasOwn(RECIPES,kind)||s.job)return false;
 const r=RECIPES[kind];
 if(s.ore<r.ore||s.metal<r.metal||p.credits<r.credits)return false;
 s.ore-=r.ore;s.metal-=r.metal;p.credits-=r.credits;
 if(kind==='fabricate')s.kitImports++;
 s.job={kind,remaining:r.seconds};return true;
}
export function advanceIndustry(s,dt){
 if(!s.job||!Number.isFinite(dt)||dt<=0)return false;
 s.job.remaining-=dt;
 if(s.job.remaining>0)return false;
 const r=RECIPES[s.job.kind];s[r.output]+=r.amount;s.waste+=r.waste;s.completed++;s.job=null;return true;
}

// Separate facility slots; the original job field is retained for legacy checkpoints.
export function upgradeIndustry(s){
 if(s.facilities!==undefined)return s;
 s.facilities=[{id:1,kind:'refine',job:null},{id:2,kind:'fabricate',job:null}];
 if(s.job){s.facilities.find(f=>f.kind===s.job.kind).job=s.job;s.job=null;}
 s.orders={refine:0,fabricate:0};s.repeat={refine:false,fabricate:false};s.autoDeploy=false;
 return s;
}
export function validAutomation(s){
 if(s.facilities===undefined)return true;
 const int=v=>Number.isSafeInteger(v)&&v>=0;
 return s.job===null&&Array.isArray(s.facilities)&&s.facilities.length>=2&&s.facilities.length<=32&&
 new Set(s.facilities.map(f=>f?.id)).size===s.facilities.length&&
 s.facilities.every(f=>f&&int(f.id)&&Object.hasOwn(RECIPES,f.kind)&&(f.job===null||(f.job?.kind===f.kind&&Number.isFinite(f.job.remaining)&&f.job.remaining>0&&f.job.remaining<=RECIPES[f.kind].seconds)))&&
 ['refine','fabricate'].every(k=>int(s.orders?.[k])&&s.orders[k]<=10000&&typeof s.repeat?.[k]==='boolean')&&typeof s.autoDeploy==='boolean';
}
export function addFacility(s,p,kind){
 if(!Object.hasOwn(RECIPES,kind)||s.facilities.length>=32||s.metal<60||p.credits<500)return false;
 s.metal-=60;p.credits-=500;
 s.facilities.push({id:Math.max(...s.facilities.map(f=>f.id))+1,kind,job:null});return true;
}
export function addOrders(s,kind,count){
 if(!Object.hasOwn(RECIPES,kind)||!Number.isSafeInteger(count)||count<1||s.orders[kind]+count>10000)return false;
 s.orders[kind]+=count;return true;
}
export function runFacilities(s,p,dt,onComplete=()=>{}){
 if(!Number.isFinite(dt)||dt<=0)return 0;
 let finished=0;
 // Complete existing work first, then dispatch; no job consumes the same tick twice.
 for(const f of s.facilities){
  if(!f.job)continue;
  f.job.remaining-=dt;
  if(f.job.remaining<=0){const r=RECIPES[f.kind];const products=f.job.products;if(s.logistics){const distance=Math.hypot(...Object.values(facilityPosition(f.id)));const duration=Math.max(1,distance/100);f.shipment={kind:f.kind,remaining:duration,duration,...(products?{products}:{})};}else{applyProducts(s,r,products);}s.completed++;f.job=null;finished++;onComplete(f,r,products);}
 }
 for(const f of s.facilities){
  if(f.construction||f.shipment||f.job||(!s.orders[f.kind]&&!s.repeat[f.kind]))continue;
  const r=RECIPES[f.kind];
  if(s.ore<r.ore||s.metal<r.metal||p.credits<r.credits)continue;
  const products=s.materials&&f.kind==='refine'?refineMaterials(moveMaterials(s.materials,emptyMaterials(),r.ore)):undefined;
  s.ore-=r.ore;s.metal-=r.metal;p.credits-=r.credits;
  if(f.kind==='fabricate')s.kitImports++;
  if(s.orders[f.kind])s.orders[f.kind]--;
  f.job={kind:f.kind,remaining:r.seconds,...(products?{products}:{})};
 }
 return finished;
}

// Construction consumes the existing facility purchase inputs up front.
// A construction drone travels from Kepler, works on site, then returns.
export function startConstruction(s,p,kind){
 if(!addFacility(s,p,kind))return false;
 const f=s.facilities.at(-1);
 f.construction={phase:'outbound',remaining:3};
 return true;
}
export function validConstruction(s){
 return s.facilities.every(f=>f.construction===undefined||(
 f.job===null&&f.construction&&['outbound','build','return'].includes(f.construction.phase)&&Number.isFinite(f.construction.remaining)&&f.construction.remaining>0&&f.construction.remaining<=(f.construction.phase==='build'?24:3)));
}
export function advanceConstruction(s,dt,onComplete=()=>{}){
 if(!Number.isFinite(dt)||dt<=0)return 0;
 let completed=0;
 for(const f of s.facilities){
  if(!f.construction)continue;
  let left=dt;
  while(f.construction&&left>0){
   const c=f.construction,step=Math.min(left,c.remaining);c.remaining-=step;left-=step;
   if(c.remaining>0)break;
   if(c.phase==='outbound')f.construction={phase:'build',remaining:24};
   else if(c.phase==='build')f.construction={phase:'return',remaining:3};
   else{delete f.construction;completed++;onComplete(f);}
  }
 }
 return completed;
}

export function enableLogistics(s){s.logistics=true;return s}
export function validLogistics(s){return (s.logistics===undefined||s.logistics===true)&&s.facilities.every(f=>f.shipment===undefined||(s.logistics===true&&!f.job&&!f.construction&&f.shipment?.kind===f.kind&&Number.isFinite(f.shipment.duration)&&f.shipment.duration>0&&Number.isFinite(f.shipment.remaining)&&f.shipment.remaining>0&&f.shipment.remaining<=f.shipment.duration))}
export function advanceShipments(s,dt,onComplete=()=>{}){if(!Number.isFinite(dt)||dt<=0)return 0;let n=0;for(const f of s.facilities){if(!f.shipment)continue;f.shipment.remaining-=dt;if(f.shipment.remaining>0)continue;const r=RECIPES[f.shipment.kind];const products=f.shipment.products;applyProducts(s,r,products);delete f.shipment;n++;onComplete(f,r,products)}return n}

export function enableMaterials(s){s.materials=migrateMaterials(s.materials,s.ore);for(const k of ['water','ceramic','carbonFeed'])s[k]??=0;return s}
export function applyProducts(s,r,products){if(products){for(const [k,n] of Object.entries(products))s[k]=(s[k]??0)+n}else{s[r.output]+=r.amount;s.waste+=r.waste}}
export function validIndustrialMaterials(s){
 const keys=['metal','water','ceramic','carbonFeed','waste'];
 const validProducts=v=>v===undefined||(v&&keys.every(k=>Number.isSafeInteger(v[k])&&v[k]>=0)&&Object.keys(v).length===keys.length&&keys.reduce((n,k)=>n+v[k],0)===20);
 return (s.materials===undefined||validMaterials(s.materials,s.ore))&&['water','ceramic','carbonFeed'].every(k=>s[k]===undefined||(Number.isSafeInteger(s[k])&&s[k]>=0))&&(!s.facilities||s.facilities.every(f=>validProducts(f.job?.products)&&validProducts(f.shipment?.products)&&(!f.job?.products||f.kind==='refine')&&(!f.shipment?.products||f.kind==='refine')));
}
export function reconcileMixed(s){const known=Object.values(s.materials).reduce((a,b)=>a+b,0);if(s.ore<known)throw Error('Material ledger exceeds ore');s.materials.mixed+=s.ore-known}
