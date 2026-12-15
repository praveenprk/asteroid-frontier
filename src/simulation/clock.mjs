// Fixed simulation time; browser callbacks are only wake-up signals.
export const STEP=1/30;
export class SimulationClock {
 constructor(now=0){this.last=now;this.debt=0;this.dropped=0;}
 reset(now){this.last=now;this.debt=0;}
 advance(now,tick,budget=120){
  if(!Number.isFinite(now)||now<this.last)return 0;
  const elapsed=(now-this.last)/1000;this.last=now;
  const total=this.debt+elapsed;
  this.dropped+=Math.max(0,total-300);this.debt=Math.min(300,total);
  let steps=0;
  while(this.debt+1e-9>=STEP&&steps<budget){this.debt=Math.max(0,this.debt-STEP);tick(STEP);steps++;}
  return steps;
 }
}
