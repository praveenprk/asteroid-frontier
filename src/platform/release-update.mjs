export function compareVersions(a,b){
 const parse=v=>{if(typeof v!=='string'||!/^\d+\.\d+\.\d+$/.test(v))throw new Error('Invalid release version');const parts=v.split('.').map(Number);if(!parts.every(Number.isSafeInteger))throw new Error('Invalid release version');return parts};
 const x=parse(a),y=parse(b);for(let i=0;i<3;i++)if(x[i]!==y[i])return x[i]>y[i]?1:-1;return 0;
}
export async function checkRelease(current,fetcher=fetch){
 const r=await fetcher('./release.json?check='+Date.now(),{cache:'no-store'});
 if(!r.ok)throw new Error('Release check failed');
 const m=await r.json();if(!m||typeof m.title!=='string'||!Number.isSafeInteger(m.saveSchema)||m.saveSchema<1)throw new Error('Invalid release manifest');
 return compareVersions(m.version,current)>0?m:null;
}
export async function prepareUpdate({playing,save,waitForSave,freeze,unfreeze,reload}){
 freeze();
 try{await waitForSave();if(playing()&&!(await save()))throw new Error('Checkpoint not confirmed');reload();return true}
 catch(e){unfreeze();throw e}
}
