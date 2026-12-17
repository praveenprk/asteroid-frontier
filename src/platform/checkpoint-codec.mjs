// Lossless compact encoding. Legacy object checkpoints remain readable.
export async function encodeCheckpoint(snapshot){
 const plain=new TextEncoder().encode(JSON.stringify(snapshot));
 if(typeof CompressionStream!=='function'||typeof DecompressionStream!=='function')return {snapshot,bytes:plain.byteLength};
 const data=new Uint8Array(await new Response(new Blob([plain]).stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer());
 return data.byteLength<plain.byteLength?{codec:'gzip-json-v1',data,bytes:data.byteLength}:{snapshot,bytes:plain.byteLength};
}
export async function decodeCheckpoint(record){
 if(record===null||record===undefined)return null;
 if(!record.codec)return record;
 if(record.codec!=='gzip-json-v1')throw new Error('Unknown checkpoint encoding');
 if(typeof DecompressionStream!=='function')throw new Error('Browser cannot decode compressed checkpoint');
 const plain=await new Response(new Blob([record.data]).stream().pipeThrough(new DecompressionStream('gzip'))).text();
 return {revision:record.revision,snapshot:JSON.parse(plain),bytes:record.bytes};
}
