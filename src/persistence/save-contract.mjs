export function validateSave(s,rockMax){
 const fail=()=>{throw new Error("Invalid or unsupported save")};
 const finite=(v)=>typeof v==="number"&&Number.isFinite(v);
 const range=(v,min,max)=>finite(v)&&v>=min&&v<=max;
 const integer=(v,min,max)=>Number.isSafeInteger(v)&&v>=min&&v<=max;
 if(!s||s.schema!==1||!s.player||!Array.isArray(s.rocks)||!Array.isArray(s.fleet)||typeof s.docked!=="boolean")fail();
 const p=s.player;
 if(!["x","y","vx","vy","a"].every(k=>finite(p[k]))||!range(p.hull,0,100)||!integer(p.cap,40,Number.MAX_SAFE_INTEGER)||!integer(p.cargo,0,p.cap)||!integer(p.credits,0,Number.MAX_SAFE_INTEGER)||!integer(p.laser,1,Number.MAX_SAFE_INTEGER)||p.drones!==s.fleet.length)fail();
 if(!integer(s.stage,0,3)||!integer(s.delivered,0,Number.MAX_SAFE_INTEGER)||!integer(s.seed,0,4294967295)||!range(s.time,0,Number.MAX_VALUE)||!range(s.mineClock,0,Number.MAX_VALUE)||s.rocks.length!==rockMax.length)fail();
 for(let i=0;i<s.rocks.length;i++){const a=s.rocks[i];if(!a||!integer(a.ore,0,rockMax[i])||!finite(a.a))fail();}
 for(const d of s.fleet){if(!d||!["x","y","a"].every(k=>finite(d[k]))||!["IDLE","OUTBOUND","MINING","RETURN","UNLOAD","RECHARGE"].includes(d.state)||!integer(d.cargo,0,6)||!range(d.energy,0,100)||!range(d.clock,0,Number.MAX_VALUE)||!(d.target===null||integer(d.target,0,rockMax.length-1))||(["OUTBOUND","MINING"].includes(d.state)&&d.target===null))fail();}
 return s;
}
