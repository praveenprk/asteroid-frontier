// Skill layer on player mining. It changes how fast ore is extracted, never how much exists.
// Transient: deliberately not part of the checkpoint.
export const PERIOD=1.5,COMBO_MAX=8,WINDOW=Object.freeze({from:.66,to:.88,perfectFrom:.74,perfectTo:.81}),LOCKOUT=.7;
export const newResonance=()=>({phase:0,combo:0,lock:0,missed:0,target:null});
export function advanceResonance(r,dt,target){
 if(!Number.isFinite(dt)||dt<=0)return;
 r.lock=Math.max(0,r.lock-dt);
 if(target===null||target===undefined){r.phase=0;r.missed=0;r.target=null;return}
 if(r.target!==target){r.target=target;r.phase=0}
 if(r.lock>0)return;
 r.phase+=dt/PERIOD;
 while(r.phase>=1){r.phase-=1;r.missed++;if(r.missed>=2)r.combo=0}
}
export function strike(r){
 if(r.target===null||r.lock>0)return null;
 const p=r.phase,w=WINDOW,result=p>=w.perfectFrom&&p<=w.perfectTo?'perfect':p>=w.from&&p<=w.to?'good':'miss';
 r.phase=0;r.missed=0;
 if(result==='miss'){r.combo=0;r.lock=LOCKOUT}else r.combo=Math.min(COMBO_MAX,r.combo+1);
 return result;
}
export const rateFactor=r=>1+r.combo*.08;
// Whole units freed at once, always bounded by the deposit and the free hold.
export function fractureYield(result,laser,combo,ore,free){
 if(result!=='good'&&result!=='perfect')return 0;
 return Math.max(0,Math.min((result==='perfect'?12:6)+laser*2+Math.floor(combo/2),ore,free));
}
