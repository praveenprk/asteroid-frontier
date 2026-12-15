// Stable integer ABI. JS remains the reference implementation until parity is proven.
export const ABI_VERSION=1;
export function extractAmount(requested,available,freeCapacity){
 if(![requested,available,freeCapacity].every(n=>Number.isInteger(n)&&n>=-2147483648&&n<=2147483647))throw new RangeError('Extraction requires signed 32-bit integer quantities');
 return Math.max(0,Math.min(requested,available,freeCapacity));
}
export function nativeKernel(module){
 if(module._frontier_abi_version()!==ABI_VERSION)throw new Error('Unsupported native ABI');
 return {extractAmount:(a,b,c)=>{extractAmount(a,b,c);return module._frontier_extract(a,b,c)}};
}
