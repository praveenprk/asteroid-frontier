import {SECTORS} from './expeditions.mjs';
// Primary ship is never duplicated. During a recovery mission its local simulation is suspended.
export function newPrimaryMission(){return {commissioned:false,sector:null,phase:'idle',remaining:0,work:0}}
export function commissionPrimary(s){if(s.commissioned)return false;s.commissioned=true;return true}
// Personal transit is independent of the destination's mining reserve.
export function primaryTravelReason(s,p,fleet,sector){
 if(!s.commissioned)return 'Commission the primary mothership first';
 if(s.phase!=='idle')return 'Return to Kepler before starting another trip';
 if(!Object.hasOwn(SECTORS,sector))return 'Select a valid destination';
 if(p.cargo>=p.cap)return 'Unload cargo before departure';
 if(fleet.some(d=>d.cargo!==0))return 'Wait for drones to unload';
 return '';
}
export function launchPrimary(s,p,fleet,sector,expeditions){
 if(primaryTravelReason(s,p,fleet,sector))return false;
 s.sector=sector;s.phase='outbound';s.remaining=SECTORS[sector].travel;s.work=0;
 for(const d of fleet){d.target=null;d.slot=null;d.state='IDLE';d.x=p.x;d.y=p.y;d.clock=0}
 return true;
}
export function recallPrimary(s){if(s.phase!=='mining')return false;s.phase='return';s.remaining=SECTORS[s.sector].travel;s.work=0;return true}
export function advancePrimary(s,p,fleet,expeditions,dt,engine=0){
 if(s.phase==='idle'||!Number.isFinite(dt)||dt<=0)return null;
 if(s.phase==='mining'){
  // Abstract remote operation; finite shared deposit, bounded fleet throughput.
  s.work+=dt*(4+Math.min(fleet.length,32)*.6)*(1+engine*.25);
  const n=Math.min(Math.floor(s.work),p.cap-p.cargo,expeditions.deposits[s.sector]);
  p.cargo+=n;expeditions.deposits[s.sector]-=n;s.work-=n;
  if(p.cargo>=p.cap||!expeditions.deposits[s.sector]){recallPrimary(s);return 'Returning with '+p.cargo+' ore'}return null;
 }
 s.remaining-=dt;if(s.remaining>0)return null;s.remaining=0;
 if(s.phase==='outbound'){s.phase='mining';return 'Arrived at '+SECTORS[s.sector].name}
 s.phase='idle';s.sector=null;s.work=0;return 'Returned to Kepler — cargo aboard';
}
export function validPrimary(s){return !!s&&typeof s.commissioned==='boolean'&&['idle','outbound','mining','return'].includes(s.phase)&&Number.isFinite(s.work)&&s.work>=0&&s.work<1&&Number.isFinite(s.remaining)&&(s.phase==='idle'?s.sector===null&&s.remaining===0&&s.work===0:s.commissioned&&Object.hasOwn(SECTORS,s.sector)&&(s.phase==='mining'?s.remaining===0:s.remaining>0&&s.remaining<=SECTORS[s.sector].travel))}

