import {stationOnline} from './stations.mjs';
import {localIndustry} from './local-industry.mjs';
import {materialFor,migrateMaterials} from './materials.mjs';
export const POLICIES=['any','iron','nickel','silicate','ice','carbon'];
export function deployStationDrone(o){if(!stationOnline(o)||!o.local?.droneKits)return false;const s=o.mining??={drones:0,work:0,target:'any'};o.local.droneKits--;s.drones++;return true}
export function setStationTarget(o,target){if(!stationOnline(o)||!POLICIES.includes(target))return false;(o.mining??={drones:0,work:0,target:'any'}).target=target;return true}
export function advanceStationMining(o,rocks,dt){const s=o.mining;if(!stationOnline(o)||!s?.drones||!Number.isFinite(dt)||dt<=0)return 0;const sector=o.sector??'kepler';let remaining=s.work+dt*s.drones*.6,n=Math.floor(remaining),mined=0;s.work=remaining-n;if(!n)return 0;o.materials=migrateMaterials(o.materials,o.ore);for(const a of rocks){if(a.ore<=0)continue;const k=materialFor(sector,a);if(s.target!=='any'&&s.target!==k)continue;const q=Math.min(n,a.ore);a.ore-=q;o.ore+=q;o.materials[k]+=q;n-=q;mined+=q;if(!n)break}return mined}
export function validStationMining(o){const s=o.mining;return s===undefined||(stationOnline(o)&&s&&Number.isSafeInteger(s.drones)&&s.drones>=0&&Number.isFinite(s.work)&&s.work>=0&&s.work<1&&POLICIES.includes(s.target))}
