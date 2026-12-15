// Prototype recipes in abstract mass units, not validated metallurgy.
export const RECIPES=Object.freeze({
 refine:Object.freeze({seconds:12,ore:20,metal:0,credits:0,output:'metal',amount:12,waste:8}),
 fabricate:Object.freeze({seconds:25,ore:0,metal:12,credits:80,output:'droneKits',amount:1,waste:0})
});
export function newIndustry(){return {ore:0,metal:0,waste:0,droneKits:0,kitImports:0,job:null,completed:0}}
export function validIndustry(s){
 const n=v=>Number.isSafeInteger(v)&&v>=0;
 return !!s&&['ore','metal','waste','droneKits','kitImports','completed'].every(k=>n(s[k]))&&(s.job===null||(
 s.job&&Object.hasOwn(RECIPES,s.job.kind)&&Number.isFinite(s.job.remaining)&&s.job.remaining>0&&s.job.remaining<=RECIPES[s.job.kind].seconds));
}
export function deposit(s,p){const amount=p.cargo;if(!Number.isSafeInteger(amount)||amount<0||!Number.isSafeInteger(s.ore+amount))return 0;s.ore+=amount;p.cargo=0;return amount}
export function queue(s,p,kind){
 if(!Object.hasOwn(RECIPES,kind)||s.job)return false;
 const r=RECIPES[kind];
 if(s.ore<r.ore||s.metal<r.metal||p.credits<r.credits)return false;
 s.ore-=r.ore;s.metal-=r.metal;p.credits-=r.credits;
 if(kind==='fabricate')s.kitImports++;
 s.job={kind,remaining:r.seconds};return true;
}
export function advanceIndustry(s,dt){
 if(!s.job||!Number.isFinite(dt)||dt<=0)return false;
 s.job.remaining-=dt;
 if(s.job.remaining>0)return false;
 const r=RECIPES[s.job.kind];s[r.output]+=r.amount;s.waste+=r.waste;s.completed++;s.job=null;return true;
}
