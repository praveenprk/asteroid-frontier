// Timed refits use prototype material units and active simulation seconds.
export const REFITS=Object.freeze({
 cargo:Object.freeze({metal:24,credits:120,seconds:15}),
 thrust:Object.freeze({metal:36,credits:250,seconds:20})
});
export function newShipyard(){return {thrustTier:1,job:null,installedMetal:0}}
export function validShipyard(s){return !!s&&Number.isSafeInteger(s.thrustTier)&&s.thrustTier>=1&&Number.isSafeInteger(s.installedMetal)&&s.installedMetal>=0&&(s.job===null||(s.job&&Object.hasOwn(REFITS,s.job.kind)&&Number.isFinite(s.job.remaining)&&s.job.remaining>0&&s.job.remaining<=REFITS[s.job.kind].seconds))}
export function startRefit(s,p,industry,kind){
 if(s.job||!Object.hasOwn(REFITS,kind))return false;
 const r=REFITS[kind];if(industry.metal<r.metal||p.credits<r.credits)return false;
 industry.metal-=r.metal;p.credits-=r.credits;s.job={kind,remaining:r.seconds};return true;
}
export function advanceRefit(s,p,dt){
 if(!s.job||!Number.isFinite(dt)||dt<=0)return false;
 s.job.remaining-=dt;if(s.job.remaining>0)return false;
 const kind=s.job.kind;s.installedMetal+=REFITS[kind].metal;
 if(kind==='cargo')p.cap+=30;else s.thrustTier++;
 s.job=null;return true;
}
export function shipScale(p){return Math.min(2.8,1+Math.log2(Math.max(1,p.cap/40))*.25)}
export function thrustFactor(s,p){return (1+(s.thrustTier-1)*.18)/(1+Math.max(0,p.cap-40)*.0008+Math.max(0,p.cargo)*.0012)}
