// Prototype engineering progression: research and installation are distinct.
export const DESIGNS=Object.freeze([
 {name:'Standard',factor:1,metal:0,credits:0,seconds:0},
 {name:'Industrial',factor:1.8,metal:80,credits:800,seconds:45},
 {name:'Heavy carrier',factor:3,metal:160,credits:1600,seconds:90},
 {name:'Advanced carrier',factor:4.5,metal:320,credits:3200,seconds:150}
].map(Object.freeze));
export function newResearch(){return {lab:false,unlocked:0,installed:0,job:null}}
export function buildLab(s,p,i){if(s.lab||i.metal<100||p.credits<1000)return false;i.metal-=100;p.credits-=1000;s.lab=true;return true}
export function startResearch(s,p,i){const d=DESIGNS[s.unlocked+1];if(!s.lab||s.job||!d||i.metal<d.metal||p.credits<d.credits)return false;i.metal-=d.metal;p.credits-=d.credits;s.job={kind:'research',target:s.unlocked+1,remaining:d.seconds};return true}
export function startEngineInstall(s,p,i){const target=s.unlocked;if(s.job||target<=s.installed||i.metal<60*target||p.credits<500*target)return false;i.metal-=60*target;p.credits-=500*target;s.job={kind:'install',target,remaining:30};return true}
export function advanceResearch(s,dt,docked){if(!s.job||!Number.isFinite(dt)||dt<=0||(s.job.kind==='install'&&!docked))return null;s.job.remaining-=dt;if(s.job.remaining>0)return null;const j=s.job;if(j.kind==='research')s.unlocked=j.target;else s.installed=j.target;s.job=null;return j.kind}
export function validResearch(s){const tier=n=>Number.isInteger(n)&&n>=0&&n<DESIGNS.length;return !!s&&typeof s.lab==='boolean'&&tier(s.unlocked)&&tier(s.installed)&&s.installed<=s.unlocked&&(s.lab||(!s.unlocked&&!s.job))&&(s.job===null||(s.job&&Number.isFinite(s.job.remaining)&&s.job.remaining>0&&tier(s.job.target)&&((s.job.kind==='research'&&s.job.target===s.unlocked+1&&s.job.remaining<=DESIGNS[s.job.target].seconds)||(s.job.kind==='install'&&s.job.target===s.unlocked&&s.job.target>s.installed&&s.job.remaining<=30))))}
