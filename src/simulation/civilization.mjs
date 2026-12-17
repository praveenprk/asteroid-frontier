// Abstract game resource units; no real life-support engineering claims.
export const CONSUMPTION_SECONDS=120;
export function settlementStatus(o){
 const h=o.habitation??{},people=h.residents??0;
 const supplied=people>0&&(h.waterReserve??0)>=people&&(h.oxygenReserve??0)>=people;
 return {people,supplied,workers:supplied?people:0,clock:h.civilClock??0};
}
export function advanceResidents(o,dt,event=()=>{}){
 const h=o.habitation;if(!h?.residents||!Number.isFinite(dt)||dt<=0)return;
 const n=h.residents, before=h.supplyAlert??false;
 // Maintain a reserve for consumption and incoming charters, drawing only actual local water.
 const target=(n+(h.crewTransfer?.people??0))*2;
 if(h.oxygenReserve<target){const batches=Math.min(Math.ceil((target-h.oxygenReserve)/8),Math.floor((o.water??0)/9));o.water=(o.water??0)-9*batches;h.oxygenReserve+=8*batches;o.hydrogen=(o.hydrogen??0)+batches}
 const amount=Math.min(Math.max(0,target-h.waterReserve),o.water??0);o.water=(o.water??0)-amount;h.waterReserve+=amount;
 h.civilClock=(h.civilClock??0)+dt;
 while(h.civilClock>=CONSUMPTION_SECONDS){h.civilClock-=CONSUMPTION_SECONDS;h.waterReserve=Math.max(0,h.waterReserve-n);h.oxygenReserve=Math.max(0,h.oxygenReserve-n)}
 h.supplyAlert=!settlementStatus(o).supplied;
 if(h.supplyAlert!==before)event(o,h.supplyAlert?'Life support supply shortage — workforce paused':'Life support supplies restored',h.supplyAlert?'alert':'history');
}
export function validCivilization(o){const h=o.habitation;if(!h)return true;return (h.civilClock===undefined||Number.isFinite(h.civilClock)&&h.civilClock>=0&&h.civilClock<CONSUMPTION_SECONDS)&&(h.supplyAlert===undefined||typeof h.supplyAlert==='boolean')}
