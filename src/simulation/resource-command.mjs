import {materialFor} from './materials.mjs';
export const TARGETS=['any','iron','nickel','silicate','ice','carbon','demand'];
export const COLORS={iron:'#d3a37b',nickel:'#b5c4db',silicate:'#f0d35b',ice:'#68d4ff',carbon:'#83cb92'};
export function miningTarget(policy,industry){return policy==='demand'?(industry.ceramic<24?'silicate':industry.metal<120?'iron':'any'):policy}
export function matchesTarget(a,sector,target){return a.ore>0&&(target==='any'||materialFor(sector,a)===target)}
export function scanResources(rocks,sector,p,target){const totals={iron:0,nickel:0,silicate:0,ice:0,carbon:0};let nearest=null,distance=Infinity;for(const a of rocks){if(a.ore<=0)continue;totals[materialFor(sector,a)]+=a.ore;if(matchesTarget(a,sector,target)){const d=Math.hypot(a.x-p.x,a.y-p.y);if(d<distance){nearest=a;distance=d}}}return {totals,nearest,distance}}
export function missingCost(cost,industry,credits){return ['metal','ceramic','droneKits','credits'].flatMap(k=>{const n=Math.max(0,(cost[k==='droneKits'?'kits':k]??0)-(k==='credits'?credits:industry[k]??0));return n?[n+' '+(k==='droneKits'?'drone kits':k)]:[]})}
