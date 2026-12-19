import {civicPower} from './construction.mjs';
import {settlementStatus} from './civilization.mjs';
import {stationOnline} from './stations.mjs';
import {migrateMaterials} from './materials.mjs';
// A speculative game scenario, not an estimate of actual transit time or reserves.
export const ALPHA={name:'Alpha Centauri',deposit:12000,batch:960,metal:600,ceramic:150,credits:10000,outbound:600,survey:120,return:600};
export const newInterstellar=()=>({remainingOre:ALPHA.deposit,delivered:0,mission:null});
const gatewayReady=o=>stationOnline(o)&&o.sector==='luna'&&o.civilWorks?.gateway===true&&settlementStatus(o).workers>=8&&civicPower(o).demand<=civicPower(o).generation;
export function interstellarReason(s,o,p){if(s.mission)return 'Expedition already in progress';if(!o||!gatewayReady(o))return 'Requires a supplied, powered Earth–Moon gateway';if(!s.remainingOre)return 'Survey field exhausted';if(o.metal<ALPHA.metal||(o.ceramic??0)<ALPHA.ceramic||p.credits<ALPHA.credits)return 'Need 600 metal, 150 ceramic, 10000 CR';return ''}
export function launchInterstellar(s,o,p){if(interstellarReason(s,o,p))return false;o.metal-=ALPHA.metal;o.ceramic-=ALPHA.ceramic;p.credits-=ALPHA.credits;s.mission={site:o.id,phase:'outbound',remaining:ALPHA.outbound,cargo:0};return true}
export function advanceInterstellar(s,sites,dt,event=()=>{}){
 if(!Number.isFinite(dt)||dt<=0)return;
 while(s.mission&&dt>0){const m=s.mission,elapsed=Math.min(dt,m.remaining);dt-=elapsed;m.remaining-=elapsed;if(m.remaining>0)break;
 if(m.phase==='outbound'){m.phase='survey';m.remaining=ALPHA.survey;event('Alpha Centauri survey started')}
 else if(m.phase==='survey'){m.cargo=Math.min(ALPHA.batch,s.remainingOre);s.remainingOre-=m.cargo;m.phase='return';m.remaining=ALPHA.return;event('Survey completed · returning with '+m.cargo+' ore')}
 else {const o=sites.find(o=>o.id===m.site);if(!o)throw Error('Missing expedition home');o.materials=migrateMaterials(o.materials,o.ore);o.ore+=m.cargo;o.materials.mixed+=m.cargo;s.delivered+=m.cargo;s.mission=null;event('Alpha Centauri expedition delivered '+m.cargo+' ore')}
 }
}
export function validInterstellar(s,sites){const n=x=>Number.isSafeInteger(x)&&x>=0;if(!s||!n(s.remainingOre)||!n(s.delivered))return false;const m=s.mission;if(m!==null&&(!m||!sites.some(o=>o.id===m.site&&o.sector==='luna'&&o.civilWorks?.gateway&&stationOnline(o))||!Object.hasOwn(ALPHA,m.phase)||!['outbound','survey','return'].includes(m.phase)||!Number.isFinite(m.remaining)||m.remaining<=0||m.remaining>ALPHA[m.phase]||!n(m.cargo)||m.cargo>ALPHA.batch||(m.phase==='return'?m.cargo===0:m.cargo!==0)))return false;return s.remainingOre+s.delivered+(m?.cargo??0)===ALPHA.deposit}
