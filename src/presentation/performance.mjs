export class TimingWindow {
 constructor(capacity=240){if(!Number.isInteger(capacity)||capacity<1)throw Error('Invalid capacity');this.values=new Float64Array(capacity);this.count=0;this.cursor=0}
 add(ms){if(!Number.isFinite(ms)||ms<0)return;this.values[this.cursor]=ms;this.cursor=(this.cursor+1)%this.values.length;this.count=Math.min(this.count+1,this.values.length)}
 report(){if(!this.count)return null;const a=Array.from(this.values.subarray(0,this.count)).sort((x,y)=>x-y);return {mean:a.reduce((x,y)=>x+y,0)/a.length,p95:a[Math.ceil(a.length*.95)-1],samples:a.length}}
}
