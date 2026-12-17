import {stockTarget,portKey} from './economy.mjs';
import {SECTORS} from './expeditions.mjs';
import {emptyMaterials,migrateMaterials,moveMaterials,refineMaterials,validMaterials} from './materials.mjs';
export const siteSector=o=>o.sector??'kepler';
export const localSites=(s,sector)=>s.sites.filter(o=>siteSector(o)===sector);
// Self-contained outpost state: no shared ore or metal inventory.
export const OUTPOST_COST={metal:120,credits:1200};
export function newOutposts(){return {kits:0,nextId:1,sites:[]}}
export function buyOutpostKit(s,p,industry){
 if(s.kits>=1||s.sites.length>=12||industry.metal<OUTPOST_COST.metal||p.credits<OUTPOST_COST.credits)return false;
 industry.metal-=OUTPOST_COST.metal;p.credits-=OUTPOST_COST.credits;s.kits++;return true;
}
export function canDeploy(s,x,y,rocks,sector='kepler'){
 return (sector==='kepler'||Object.hasOwn(SECTORS,sector))&&s.kits>0&&s.sites.length<12&&Number.isFinite(x)&&Number.isFinite(y)&&Math.hypot(x,y)>=1000&&Math.hypot(x,y)<=3350&&localSites(s,sector).every(o=>Math.hypot(o.x-x,o.y-y)>=360)&&rocks.every(r=>Math.hypot(r.x-x,r.y-y)>=r.rad+140);
}
export function deployOutpost(s,x,y,rocks,sector='kepler'){
 if(!canDeploy(s,x,y,rocks,sector))return false;
 s.kits--;s.sites.push({id:s.nextId++,sector,x,y,construction:60,ore:0,metal:0,waste:0,refine:0,shipment:null});return true;
}
export function nearestOutpost(s,x,y,sector='kepler'){return localSites(s,sector).find(o=>o.construction===0&&Math.hypot(o.x-x,o.y-y)<120)??null}
export function depositOutpost(o,p){if(o.construction>0||!Number.isSafeInteger(p.cargo)||p.cargo<0||!Number.isSafeInteger(o.ore+p.cargo))return 0;const qty=p.cargo;if(p.materials){o.materials=migrateMaterials(o.materials,o.ore);moveMaterials(p.materials,o.materials,qty)}else if(o.materials)o.materials.mixed+=qty;o.ore+=qty;p.cargo=0;return qty}
export function sendMetal(o,reserve=0){const amount=Math.max(0,o.metal-reserve);if(o.construction>0||o.shipment||!amount)return false;const duration=Math.hypot(o.x,o.y)/100+(siteSector(o)==='kepler'?0:SECTORS[siteSector(o)].travel);o.shipment={amount,remaining:duration,duration};o.metal-=amount;return true}
export function advanceOutposts(s,industry,dt,event=()=>{},economy=null){
 if(!Number.isFinite(dt)||dt<=0)return;
 for(const o of s.sites){
  if(o.construction>0){o.construction=Math.max(0,o.construction-dt);continue;}
  if(o.shipment){o.shipment.remaining-=dt;if(o.shipment.remaining<=0){const amount=o.shipment.amount;industry.metal+=amount;o.shipment=null;event(o,'Delivered '+amount+' metal to Kepler');}}
  if(o.refine>0){o.refine-=dt;if(o.refine<=0){o.refine=0;const products=o.products??{metal:12,waste:8};for(const [k,n] of Object.entries(products))o[k]=(o[k]??0)+n;delete o.products;}}
  if(o.refine===0&&o.ore>=20){if(o.materials)o.products=refineMaterials(moveMaterials(o.materials,emptyMaterials(),20));o.ore-=20;o.refine=12;}
  if(o.autoExport&&o.metal-(stockTarget(economy,portKey(o.id),'metal')??0)>=o.exportThreshold&&sendMetal(o,stockTarget(economy,portKey(o.id),'metal')??0))event(o,'Automatic metal shipment dispatched');
 }
}
export function validOutposts(s){
 const int=v=>Number.isSafeInteger(v)&&v>=0,range=(v,min,max)=>Number.isFinite(v)&&v>=min&&v<=max;
 return !!s&&int(s.kits)&&s.kits<=1&&int(s.nextId)&&s.nextId>=1&&Array.isArray(s.sites)&&s.sites.length<=12&&new Set(s.sites.map(o=>o?.id)).size===s.sites.length&&s.sites.every(o=>o&&int(o.id)&&o.id>0&&o.id<s.nextId&&Number.isFinite(o.x)&&Number.isFinite(o.y)&&range(Math.hypot(o.x,o.y),1000,3350)&&(siteSector(o)==='kepler'||Object.hasOwn(SECTORS,siteSector(o)))&&(o.materials===undefined||validMaterials(o.materials,o.ore))&&['water','ceramic','carbonFeed'].every(k=>o[k]===undefined||int(o[k]))&&(o.products===undefined||(o.refine>0&&['metal','waste','water','ceramic','carbonFeed'].every(k=>int(o.products[k]))&&Object.keys(o.products).length===5&&Object.values(o.products).reduce((a,b)=>a+b,0)===20))&&range(o.construction,0,60)&&range(o.refine,0,12)&&(o.autoExport===undefined||(typeof o.autoExport==='boolean'&&Number.isSafeInteger(o.exportThreshold)&&o.exportThreshold>=12&&o.exportThreshold<=1200))&&['ore','metal','waste'].every(k=>int(o[k]))&&(o.shipment===null||(o.shipment&&int(o.shipment.amount)&&o.shipment.amount>0&&Number.isFinite(o.shipment.duration)&&o.shipment.duration>0&&range(o.shipment.remaining,Number.EPSILON,o.shipment.duration))));
}

export function configureExport(o,enabled,threshold){if(!o||typeof enabled!=='boolean'||!Number.isSafeInteger(threshold)||threshold<12||threshold>1200)return false;o.autoExport=enabled;o.exportThreshold=threshold;return true}
