// Self-contained outpost state: no shared ore or metal inventory.
export const OUTPOST_COST={metal:120,credits:1200};
export function newOutposts(){return {kits:0,nextId:1,sites:[]}}
export function buyOutpostKit(s,p,industry){
 if(s.kits>=1||s.sites.length>=12||industry.metal<OUTPOST_COST.metal||p.credits<OUTPOST_COST.credits)return false;
 industry.metal-=OUTPOST_COST.metal;p.credits-=OUTPOST_COST.credits;s.kits++;return true;
}
export function canDeploy(s,x,y,rocks){
 return s.kits>0&&s.sites.length<12&&Number.isFinite(x)&&Number.isFinite(y)&&Math.hypot(x,y)>=1000&&Math.hypot(x,y)<=3350&&s.sites.every(o=>Math.hypot(o.x-x,o.y-y)>=360)&&rocks.every(r=>Math.hypot(r.x-x,r.y-y)>=r.rad+140);
}
export function deployOutpost(s,x,y,rocks){
 if(!canDeploy(s,x,y,rocks))return false;
 s.kits--;s.sites.push({id:s.nextId++,x,y,construction:60,ore:0,metal:0,waste:0,refine:0,shipment:null});return true;
}
export function nearestOutpost(s,x,y){return s.sites.find(o=>o.construction===0&&Math.hypot(o.x-x,o.y-y)<120)??null}
export function depositOutpost(o,p){if(o.construction>0||!Number.isSafeInteger(p.cargo)||p.cargo<0||!Number.isSafeInteger(o.ore+p.cargo))return 0;const qty=p.cargo;o.ore+=qty;p.cargo=0;return qty}
export function sendMetal(o){if(o.construction>0||o.shipment||o.metal===0)return false;const duration=Math.hypot(o.x,o.y)/100;o.shipment={amount:o.metal,remaining:duration,duration};o.metal=0;return true}
export function advanceOutposts(s,industry,dt){
 if(!Number.isFinite(dt)||dt<=0)return;
 for(const o of s.sites){
  if(o.construction>0){o.construction=Math.max(0,o.construction-dt);continue;}
  if(o.shipment){o.shipment.remaining-=dt;if(o.shipment.remaining<=0){industry.metal+=o.shipment.amount;o.shipment=null;}}
  if(o.refine>0){o.refine-=dt;if(o.refine<=0){o.refine=0;o.metal+=12;o.waste+=8;}}
  if(o.refine===0&&o.ore>=20){o.ore-=20;o.refine=12;}
 }
}
export function validOutposts(s){
 const int=v=>Number.isSafeInteger(v)&&v>=0,range=(v,min,max)=>Number.isFinite(v)&&v>=min&&v<=max;
 return !!s&&int(s.kits)&&s.kits<=1&&int(s.nextId)&&s.nextId>=1&&Array.isArray(s.sites)&&s.sites.length<=12&&new Set(s.sites.map(o=>o?.id)).size===s.sites.length&&s.sites.every(o=>o&&int(o.id)&&o.id>0&&o.id<s.nextId&&Number.isFinite(o.x)&&Number.isFinite(o.y)&&range(Math.hypot(o.x,o.y),1000,3350)&&range(o.construction,0,60)&&range(o.refine,0,12)&&['ore','metal','waste'].every(k=>int(o[k]))&&(o.shipment===null||(o.shipment&&int(o.shipment.amount)&&o.shipment.amount>0&&Number.isFinite(o.shipment.duration)&&o.shipment.duration>0&&range(o.shipment.remaining,Number.EPSILON,o.shipment.duration))));
}
