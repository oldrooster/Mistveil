// Small maths + randomness helpers shared by every module.
export const TAU=Math.PI*2, PI=Math.PI;
export const clamp=(v,a=0,b=1)=>v<a?a:v>b?b:v;
export const lerp=(a,b,t)=>a+(b-a)*t;
export const smooth=(a,b,v)=>{const t=clamp((v-a)/(b-a));return t*t*(3-2*t)};
export const damp=(a,b,k,dt)=>a+(b-a)*(1-Math.exp(-k*dt));
export const angDiff=(a,b)=>{let d=(b-a)%TAU;if(d>PI)d-=TAU;if(d<-PI)d+=TAU;return d};
export const dampAng=(a,b,k,dt)=>a+angDiff(a,b)*(1-Math.exp(-k*dt));
export const dist2=(ax,az,bx,bz)=>Math.hypot(ax-bx,az-bz);
export function RNG(seed){let s=(seed*2654435761)>>>0||1;const f=()=>{s=(s+0x6D2B79F5)>>>0;let t=s;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return((t^(t>>>14))>>>0)/4294967296};
  f.r=(a,b)=>a+(b-a)*f();f.i=(a,b)=>Math.floor(f.r(a,b+1));f.pick=a=>a[Math.floor(f()*a.length)];return f}
export const hash2=(x,y)=>{let h=Math.imul(x|0,374761393)+Math.imul(y|0,668265263);h=Math.imul(h^(h>>>13),1274126177);return((h^(h>>>16))>>>0)/4294967296};
export function noise2(x,y){const xi=Math.floor(x),yi=Math.floor(y),u=x-xi,v=y-yi,a=u*u*(3-2*u),b=v*v*(3-2*v);
  return lerp(lerp(hash2(xi,yi),hash2(xi+1,yi),a),lerp(hash2(xi,yi+1),hash2(xi+1,yi+1),a),b)}
export const strHash=s=>{let h=7;for(let i=0;i<s.length;i++)h=Math.imul(h,31)+s.charCodeAt(i)|0;return h>>>0};
// Shared mutable game context; modules hang their singletons here.
export const G=globalThis.G={time:0,dt:0,settings:{},zone:null,paused:false};
