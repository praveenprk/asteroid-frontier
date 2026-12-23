import {MATERIALS,emptyMaterials,moveMaterials} from './materials.mjs';
import {PRICES} from './economy.mjs';
// Timed supply orders at Kepler. Delivered ore is a normal ore sale; only the completion bonus is new credit.
export const CONTRACT_KINDS=Object.freeze({iron:{rate:3,client:'Meridian Hullworks'},nickel:{rate:7,client:'Castellan Alloys'},silicate:{rate:4,client:'Lumen Ceramics'},ice:{rate:8,client:'Tideglass Water Trust'},carbon:{rate:8,client:'Verdant Orbital Farms'}});
const KINDS=Object.keys(CONTRACT_KINDS),OFFERS=3,int=n=>Number.isSafeInteger(n)&&n>=0;
export const newContracts=()=>({seed:73211,nextId:1,offers:[],active:null,completed:0,expired:0,streak:0,refresh:0});
function next(s){s.seed=(Math.imul(s.seed,1664525)+1013904223)>>>0;return s.seed/4294967296}
export const streakBonus=s=>Math.min(.5,s.streak*.05);
export function refreshOffers(s,cap,totals){
 // Never offer more than half of what the home field still holds of that material.
 const kinds=KINDS.filter(k=>(totals[k]??0)>=20);s.offers=s.offers.filter(o=>kinds.includes(o.kind)&&o.amount<=totals[o.kind]);
 while(s.offers.length<OFFERS&&kinds.length){
  const unused=kinds.filter(k=>!s.offers.some(o=>o.kind===k)),pool=unused.length?unused:kinds,kind=pool[Math.floor(next(s)*pool.length)],size=next(s);
  const amount=Math.max(10,Math.min(Math.floor(totals[kind]/2),Math.round(cap*(.5+size*1.25)/5)*5)),spare=next(s);
  s.offers.push({id:s.nextId++,kind,amount,delivered:0,seconds:Math.round(150+amount/Math.max(40,cap)*110+spare*60),bonus:Math.round(amount*CONTRACT_KINDS[kind].rate*(1.25-spare*.3)/5)*5});
 }
}
export function acceptContract(s,id){if(s.active)return false;const i=s.offers.findIndex(o=>o.id===id);if(i<0)return false;const [o]=s.offers.splice(i,1);s.active={...o,remaining:o.seconds};return true}
export function abandonContract(s){if(!s.active)return false;s.active=null;s.streak=0;return true}
export function advanceContracts(s,dt,cap,totals){
 if(!Number.isFinite(dt)||dt<=0)return null;let event=null;
 if(s.active){s.active.remaining=Math.max(0,s.active.remaining-dt);if(!s.active.remaining){event={type:'expired',contract:s.active};s.active=null;s.expired++;s.streak=0}}
 s.refresh-=dt;if(s.refresh<=0){s.refresh=180;s.offers=s.offers.slice(1);refreshOffers(s,cap,totals)}
 return event;
}
// Takes only the ordered material from the hold. Caller books the returned quantity as an ore sale.
export function deliverContract(s,p){
 const c=s.active;if(!c||!p.materials)return null;const qty=Math.min(c.amount-c.delivered,p.materials[c.kind]??0);if(!qty)return null;
 const from={...emptyMaterials(),[c.kind]:qty};p.materials[c.kind]-=qty;moveMaterials(from,emptyMaterials(),qty);p.cargo-=qty;c.delivered+=qty;
 if(c.delivered<c.amount)return {qty,kind:c.kind,done:false,bonus:0};
 const bonus=Math.round(c.bonus*(1+streakBonus(s)));s.completed++;s.streak++;s.active=null;return {qty,kind:c.kind,done:true,bonus,client:CONTRACT_KINDS[c.kind].client};
}
export function validContracts(s){
 const order=o=>o&&int(o.id)&&o.id>0&&o.id<s.nextId&&Object.hasOwn(CONTRACT_KINDS,o.kind)&&MATERIALS.includes(o.kind)&&int(o.amount)&&o.amount>0&&int(o.delivered)&&o.delivered<=o.amount&&int(o.bonus)&&Number.isFinite(o.seconds)&&o.seconds>0;
 return !!s&&int(s.seed)&&s.seed<=4294967295&&int(s.nextId)&&s.nextId>0&&Array.isArray(s.offers)&&s.offers.length<=OFFERS&&s.offers.every(o=>order(o)&&o.delivered===0)&&(s.active===null||order(s.active)&&s.active.delivered<s.active.amount&&Number.isFinite(s.active.remaining)&&s.active.remaining>0&&s.active.remaining<=s.active.seconds)&&['completed','expired','streak'].every(k=>int(s[k]))&&Number.isFinite(s.refresh)&&s.refresh<=180;
}
export const contractValue=c=>c.amount*PRICES.ore+c.bonus;
