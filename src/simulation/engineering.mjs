// Gameplay-scale electrical/thermal model; units are not calibrated flight engineering.
export const ENGINES=Object.freeze({
 standard:{label:'Standard chemical',thrust:1,draw:5,heat:2},
 hall:{label:'Hall electric',thrust:.75,draw:8,heat:1.5,tier:1,metal:40,ceramic:20},
 ion:{label:'Gridded ion',thrust:.45,draw:4,heat:.7,tier:1,metal:30,ceramic:30},
 nuclearThermal:{label:'Nuclear thermal',thrust:1.65,draw:6,heat:5,tier:2,metal:100,ceramic:60},
 nuclearElectric:{label:'Nuclear electric',thrust:1.15,draw:10,heat:3,tier:3,metal:120,ceramic:80}
});
export function newEngineering(){return {engine:'standard',battery:100,temperature:20,arrays:1,radiators:1,batteries:1}}
export function validEngineering(s){return !!s&&Object.hasOwn(ENGINES,s.engine)&&['arrays','radiators','batteries'].every(k=>Number.isInteger(s[k])&&s[k]>=1&&s[k]<=16)&&Number.isFinite(s.battery)&&s.battery>=0&&s.battery<=100*s.batteries&&Number.isFinite(s.temperature)&&s.temperature>=0&&s.temperature<=150}
export function installFamily(s,i,research,key){const e=ENGINES[key];if(!e||key===s.engine)return false;if(key!=='standard'){if(research.unlocked<e.tier||i.metal<e.metal||i.ceramic<e.ceramic)return false;i.metal-=e.metal;i.ceramic-=e.ceramic}s.engine=key;return true}
export function addHardware(s,i,key){if(!['arrays','radiators','batteries'].includes(key)||s[key]>=16||i.metal<24||i.ceramic<12)return false;i.metal-=24;i.ceramic-=12;s[key]++;return true}
export function engineeringFactor(s){return ENGINES[s.engine].thrust*(s.battery<5?.35:1)*(s.temperature>100?.5:1)}
export function advanceEngineering(s,dt,{thrust=false,boost=false,sector='kepler'}={}){if(!Number.isFinite(dt)||dt<=0)return;const e=ENGINES[s.engine],solar=({kepler:1,bennu:1,mars:.45,ceres:.14,psyche:.12,trojans:.04})[sector]??1,load=thrust?(boost?1.8:1):0;s.battery=Math.max(0,Math.min(100*s.batteries,s.battery+dt*(6*s.arrays*solar-e.draw*load)));s.temperature=Math.max(0,Math.min(150,s.temperature+dt*(e.heat*load-1.8*s.radiators)))}
