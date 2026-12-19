import {settlementStatus} from './civilization.mjs';
import {stationOnline} from './stations.mjs';
export const WORKSHOP={metal:300,ceramic:100,credits:3000,work:240};
export const DROID={metal:30,kits:1,credits:200};
export const MUSEUM={metal:2500,ceramic:500,credits:15000,work:43200};
export const SOLAR={metal:300,ceramic:80,credits:2500,work:480};
export const COMMONS={metal:200,ceramic:100,credits:2000,work:600};
export const projectSpecs={workshop:WORKSHOP,museum:MUSEUM,solar:SOLAR,commons:COMMONS};
// Abstract civic power only: legacy industrial and habitat equipment remain independent.
export function civicPower(o){const c=o.civilWorks??{},generation=c.solar?24:8,demand=(o.habitation?.residents??0)+(c.commons?4:0);return {generation,demand,available:Math.max(0,generation-demand),commonsOnline:!!c.commons&&generation>=demand&&settlementStatus(o).supplied}}

export function constructionStatus(o){const c=o.civilWorks??{},workers=settlementStatus(o).workers,droids=c.droids??0;return {workers,droids,rate:workers+droids*2,workshop:!!c.workshop,job:c.job??null}}
export function projectReason(o,p,kind){const s=constructionStatus(o),cost=projectSpecs[kind];if(!cost||!stationOnline(o))return 'Station unavailable';if(s.job)return 'Construction already underway';if(o.civilWorks?.[kind])return 'Already built';if(kind!=='workshop'&&!s.workshop)return 'Build a construction workshop first';if(!s.workers)return 'Need supplied residents';if(kind==='commons'&&(s.workers<8||civicPower(o).available<4))return 'Need 8 supplied residents and 4 spare civic power';if(o.metal<cost.metal||(o.ceramic??0)<cost.ceramic||p.credits<cost.credits)return 'Need '+cost.metal+' metal, '+cost.ceramic+' ceramic, '+cost.credits+' CR';return ''}
export function startProject(o,p,kind){if(projectReason(o,p,kind))return false;const cost=projectSpecs[kind],c=o.civilWorks??={droids:0};o.metal-=cost.metal;o.ceramic-=cost.ceramic;p.credits-=cost.credits;c.job={kind,remaining:cost.work};return true}
export function buildDroid(o,p){const s=constructionStatus(o);if(!s.workshop||s.droids>=16||!s.workers||o.metal<DROID.metal||(o.local?.droneKits??0)<1||p.credits<DROID.credits)return false;o.metal-=DROID.metal;o.local.droneKits--;p.credits-=DROID.credits;o.civilWorks.droids++;return true}
export function advanceProjects(o,dt,event=()=>{}){const s=constructionStatus(o);if(!s.job||!s.workers||!Number.isFinite(dt)||dt<=0)return;if(s.job.kind==='commons'&&(s.workers<8||civicPower(o).available<4))return;s.job.remaining=Math.max(0,s.job.remaining-dt*s.rate);if(s.job.remaining===0){o.civilWorks[s.job.kind]=true;const kind=s.job.kind;delete o.civilWorks.job;event(o,kind)}}
export function validProjects(o){const c=o.civilWorks;if(c===undefined)return true;return stationOnline(o)&&c&&Number.isInteger(c.droids)&&c.droids>=0&&c.droids<=16&&(!c.droids||c.workshop===true)&&Object.keys(projectSpecs).every(k=>c[k]===undefined||c[k]===true)&&(c.job===undefined||c.job&&Object.hasOwn(projectSpecs,c.job.kind)&&!c[c.job.kind]&&(c.job.kind==='workshop'||c.workshop===true)&&Number.isFinite(c.job.remaining)&&c.job.remaining>0&&c.job.remaining<=projectSpecs[c.job.kind].work)}
