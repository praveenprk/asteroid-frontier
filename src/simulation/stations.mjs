export const STATION_COST={metal:120,credits:1200,seconds:60};
export function upgradeStation(o,p){const c=STATION_COST;if(o.construction||o.station||o.metal<c.metal||p.credits<c.credits)return false;o.metal-=c.metal;p.credits-=c.credits;o.station={remaining:c.seconds};o.autoExport=false;return true}
export function stationOnline(o){return o.station?.remaining===0}
export function advanceStations(s,dt,event=()=>{}){if(!Number.isFinite(dt)||dt<=0)return;for(const o of s.sites){if(o.station?.remaining>0){o.station.remaining=Math.max(0,o.station.remaining-dt);if(stationOnline(o))event(o,'Industrial station online')}}}
export function validStation(o){return o.station===undefined||(o.station&&Number.isFinite(o.station.remaining)&&o.station.remaining>=0&&o.station.remaining<=STATION_COST.seconds&&o.construction===0)}
