// Island data: height / biome sampling, collision world, ground queries.
import {G,clamp,hash2,noise2,RNG} from './util.js';
export const MW=1344,MH=756,CELL=3.2,HW=MW>>1,HH=MH>>1;
export const px=(x,y)=>[(x-HW)*CELL,(y-HH)*CELL];
export const toPx=(x,z)=>[x/CELL+HW,z/CELL+HH];
export const D={h:null,a:null,b:null};
export async function loadIsland(){
  const r=await fetch('assets/data/island.bin');
  const buf=await new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  const u=new Uint8Array(buf),N=MW*MH,M=HW*HH,h=new Float32Array(N);
  for(let y=0,i=0;y<MH;y++){let v=0;for(let x=0;x<MW;x++,i++){v=(v+u[i]+(u[i+N]<<8))&65535;h[i]=v/200-40}}
  const rd=o=>{const t=new Uint8Array(M*4);for(let c=0;c<4;c++)for(let i=0;i<M;i++)t[i*4+c]=u[o+c*M+i];return t};
  D.h=h;D.a=rd(N*2);D.b=rd(N*2+M*4);
}
export const hAt=(ix,iy)=>D.h[clamp(iy,0,MH-1)*MW+clamp(ix,0,MW-1)];
// exact match of the LOD0 triangulation (diagonal from +x to +z)
export function terrainH(x,z){
  const gx=x/CELL+HW,gz=z/CELL+HH,ix=Math.floor(gx),iz=Math.floor(gz),u=gx-ix,v=gz-iz;
  const a=hAt(ix,iz),b=hAt(ix+1,iz),c=hAt(ix,iz+1),d=hAt(ix+1,iz+1);
  return u+v<=1?a+(b-a)*u+(c-a)*v:d+(c-d)*(1-u)+(b-d)*(1-v);
}
export function terrainN(x,z,e=2){const l=terrainH(x-e,z),r=terrainH(x+e,z),t=terrainH(x,z-e),b=terrainH(x,z+e);const nx=(l-r)/(2*e),nz=(t-b)/(2*e),m=1/Math.hypot(nx,1,nz);return[nx*m,m,nz*m]}
export function splat(x,z){ // {dirt,forest,ash,mud,cob,pine,dead,lava} 0..1
  const i=clamp((z/CELL+HH)>>1,0,HH-1)*HW+clamp((x/CELL+HW)>>1,0,HW-1),a=D.a,b=D.b,k=i*4;
  return{dirt:a[k]/255,forest:a[k+1]/255,ash:a[k+2]/255,mud:a[k+3]/255,cob:b[k]/255,pine:b[k+1]/255,dead:b[k+2]/255,lava:b[k+3]/255};
}
// ---- Colliders: oriented boxes and cylinders with vertical extents, in a spatial hash
const HS=6;
export class Colliders{
  constructor(){this.m=new Map();this.q=0}
  key(x,z){return (Math.floor(x)+4096)*8192+Math.floor(z)+4096}
  add(c){ // {x,z,y0,y1, r} or {x,z,hx,hz,rot,y0,y1}
    if(c.r===undefined){c.c=Math.cos(c.rot||0);c.s=Math.sin(c.rot||0);c.br=Math.hypot(c.hx,c.hz)}else c.br=c.r;
    c.cells=[];c.k=0;
    const ex=c.r===undefined?Math.abs(c.hx*c.c)+Math.abs(c.hz*c.s):c.r,ez=c.r===undefined?Math.abs(c.hx*c.s)+Math.abs(c.hz*c.c):c.r;
    for(let i=Math.floor((c.x-ex)/HS);i<=Math.floor((c.x+ex)/HS);i++)for(let j=Math.floor((c.z-ez)/HS);j<=Math.floor((c.z+ez)/HS);j++){
      const k=this.key(i,j);let a=this.m.get(k);if(!a)this.m.set(k,a=[]);a.push(c);c.cells.push(k)}
    return c}
  remove(c){for(const k of c.cells||[]){const a=this.m.get(k);if(a){const i=a.indexOf(c);if(i>=0)a.splice(i,1);if(!a.length)this.m.delete(k)}}c.cells=[]}
  near(x,z,r,fn){const q=++this.q;for(let i=Math.floor((x-r)/HS);i<=Math.floor((x+r)/HS);i++)for(let j=Math.floor((z-r)/HS);j<=Math.floor((z+r)/HS);j++){
    const a=this.m.get(this.key(i,j));if(a)for(let n=0;n<a.length;n++){const c=a[n];if(c.k!==q){c.k=q;fn(c)}}}}
}
export const overworld=new Colliders();
export const cols=()=>G.zone?G.zone.cols:overworld;
export const baseH=(x,z)=>G.zone?G.zone.floor(x,z):terrainH(x,z);
// ---- Scatter: deterministic trees & rocks, generated per 25.6m cell on demand
export const SC=25.6,SPA=5.12;
const cells=new Map();
const TREE_R=[.42,.38,.4,1];
export function scatter(ci,cj){
  const k=(ci+512)*1024+cj+512;let a=cells.get(k);if(a)return a;a=[];
  if(cells.size>1500)cells.clear();
  for(let i=0;i<5;i++)for(let j=0;j<5;j++){
    const gx=ci*5+i,gz=cj*5+j,r=hash2(gx*3+11,gz*7+5),r2=hash2(gx*5+71,gz*3+19),r3=hash2(gx+931,gz+177);
    const x=(gx+.12+r*.76)*SPA,z=(gz+.12+r2*.76)*SPA,s=splat(x,z);
    let t=-1,sc=1;
    if(r3<s.dead*.92){t=1;sc=.75+r*.8}
    else if(r3<s.pine*.95){t=(s.pine>.4?r2<.8:r<.45)?0:2;sc=.75+r2*.65}
    else if(r3>.975-s.ash*.04){t=3;sc=.35+r*r*1.5}
    if(t<0)continue;
    const y=terrainH(x,z);if(y<(t===1?.15:.9))continue;
    const n=terrainN(x,z)[1];if(t<3?n<.8:n<.6)continue;
    if(t===3&&(s.dirt>.2||s.cob>.05))continue;
    if(blocked(x,z,t===3?1.2:.6))continue;
    a.push({x,y:y-(t===3?.25*sc:.12),z,s:sc,rot:r3*40,t,r:TREE_R[t]*sc,tilt:(r-.5)*.09});
  }
  cells.set(k,a);return a}
export const clearings=[]; // {x,z,r} registered by landmarks before play starts
const blocked=(x,z,m)=>{for(const c of clearings){const dx=x-c.x,dz=z-c.z,r=c.r+m;if(dx*dx+dz*dz<r*r)return true}return false};
export const flushScatter=()=>cells.clear();
// ---- Queries
const STEP=.55;
export function groundY(x,z,y,r=.25){ // highest standable surface at or below y+STEP
  let g=baseH(x,z);
  cols().near(x,z,r,c=>{if(c.y1<=y+STEP&&c.y1>g&&!c.nostand){
    if(c.r!==undefined){const dx=x-c.x,dz=z-c.z,q=c.r+r*.5;if(dx*dx+dz*dz<q*q)g=c.y1}
    else{const dx=x-c.x,dz=z-c.z,lx=dx*c.c-dz*c.s,lz=dx*c.s+dz*c.c;if(Math.abs(lx)<c.hx+r*.6&&Math.abs(lz)<c.hz+r*.6)g=c.y1}}});
  return g}
export function pushOut(p,r,h){ // moves p.x/p.z out of anything solid; p.y is feet
  let hit=false;
  for(let it=0;it<2;it++){
    cols().near(p.x,p.z,r+.1,c=>{
      if(c.y1<=p.y+STEP||c.y0>=p.y+h)return;
      const dx=p.x-c.x,dz=p.z-c.z;
      if(c.r!==undefined){const d=Math.hypot(dx,dz),q=c.r+r;if(d<q){const k=(q-d)/(d||1);p.x+=dx*k;p.z+=dz*k;hit=true}return}
      const lx=dx*c.c-dz*c.s,lz=dx*c.s+dz*c.c,cx=clamp(lx,-c.hx,c.hx),cz=clamp(lz,-c.hz,c.hz);
      let ox=lx-cx,oz=lz-cz,d=Math.hypot(ox,oz);if(d>=r)return;
      if(d<1e-5){const a=c.hx-Math.abs(lx),b=c.hz-Math.abs(lz);if(a<b){ox=Math.sign(lx)||1;oz=0;d=-a}else{ox=0;oz=Math.sign(lz)||1;d=-b}}else{ox/=d;oz/=d}
      const k=r-d;p.x+=(ox*c.c+oz*c.s)*k;p.z+=(-ox*c.s+oz*c.c)*k;hit=true});
    if(!G.zone)treesNear(p.x,p.z,2.5,t=>{const dx=p.x-t.x,dz=p.z-t.z,d=Math.hypot(dx,dz),q=t.r+r;if(d<q&&p.y<t.y+(t.t===3?t.s*1.1:9)){const k=(q-d)/(d||1);p.x+=dx*k;p.z+=dz*k;hit=true}});
  }
  return hit}
export function treesNear(x,z,r,fn){for(let i=Math.floor((x-r)/SC);i<=Math.floor((x+r)/SC);i++)for(let j=Math.floor((z-r)/SC);j<=Math.floor((z+r)/SC);j++)for(const t of scatter(i,j))if(Math.abs(t.x-x)<r+1&&Math.abs(t.z-z)<r+1)fn(t)}
export function solidAt(x,y,z,m=.12){let s=y<baseH(x,z)+m||(G.zone&&G.zone.ceil&&y>G.zone.ceil(x,z)-m);if(s)return true;
  cols().near(x,z,m,c=>{if(s||c.nocam||y>c.y1+m||y<c.y0-m)return;const dx=x-c.x,dz=z-c.z;if(c.r!==undefined){if(dx*dx+dz*dz<(c.r+m)**2)s=true}
    else if(Math.abs(dx*c.c-dz*c.s)<c.hx+m&&Math.abs(dx*c.s+dz*c.c)<c.hz+m)s=true});return s}
export function rayClear(ax,ay,az,bx,by,bz,step=.3,m=.15){ // returns fraction 0..1 reached before hitting something
  const L=Math.hypot(bx-ax,by-ay,bz-az),n=Math.max(1,Math.ceil(L/step));
  for(let i=1;i<=n;i++){const t=i/n;if(solidAt(ax+(bx-ax)*t,ay+(by-ay)*t,az+(bz-az)*t,m))return (i-1)/n}return 1}
