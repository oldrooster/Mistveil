// Streaming terrain: LOD chunks near the player, one cheap silhouette mesh for the far island.
import * as T from 'three';
import {G,clamp} from './util.js';
import {CELL,HW,HH,MW,MH,hAt} from './world.js';
import {scene,matTerrain,Q} from './gfx.js';
const S=32,CW=S*CELL,NX=MW/S,NZ=Math.ceil(MH/S),chunks=new Map(),idx={};let far,group;
function indices(n){if(idx[n])return idx[n];const w=n+1,a=[];for(let j=0;j<n;j++)for(let i=0;i<n;i++){const p=j*w+i;a.push(p,p+w,p+1,p+1,p+w,p+w+1)}
  const skirt=(get,flip)=>{for(let i=0;i<n;i++){const a0=get(i),b0=get(i+1),o=w*w+cnt+i;if(flip)a.push(a0,b0,o,b0,o+1,o);else a.push(a0,o,b0,b0,o,o+1)}cnt+=w};let cnt=0;
  skirt(i=>i,false);skirt(i=>n*w+i,true);skirt(i=>i*w,true);skirt(i=>i*w+n,false);
  // double-side the skirt winding cheaply by emitting both
  const m=n*n*6,k=a.slice(m);for(let i=0;i<k.length;i+=3)a.push(k[i],k[i+2],k[i+1]);
  return idx[n]=new T.BufferAttribute(new Uint16Array(a),1)}
function geom(ci,cj,st){const n=S/st,w=n+1,tot=w*w+4*w,p=new Float32Array(tot*3),nn=new Float32Array(tot*3);let lo=1e9,hi=-1e9;
  const put=(k,ix,iz,drop)=>{const h=hAt(ix,iz);p[k*3]=(ix-HW)*CELL;p[k*3+1]=h-drop;p[k*3+2]=(iz-HH)*CELL;const e=st>2?2:1,dx=(hAt(ix-e,iz)-hAt(ix+e,iz))/(2*CELL*e),dz=(hAt(ix,iz-e)-hAt(ix,iz+e))/(2*CELL*e),m=1/Math.hypot(dx,1,dz);nn[k*3]=dx*m;nn[k*3+1]=m;nn[k*3+2]=dz*m;lo=Math.min(lo,h-drop);hi=Math.max(hi,h)};
  const X=ci*S,Z=cj*S;for(let j=0;j<w;j++)for(let i=0;i<w;i++)put(j*w+i,X+i*st,Z+j*st,0);const d=st*1.6+1;let o=w*w;
  for(let i=0;i<w;i++)put(o++,X+i*st,Z,d);for(let i=0;i<w;i++)put(o++,X+i*st,Z+S,d);for(let i=0;i<w;i++)put(o++,X,Z+i*st,d);for(let i=0;i<w;i++)put(o++,X+S,Z+i*st,d);
  const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(p,3));g.setAttribute('normal',new T.BufferAttribute(nn,3));g.setIndex(indices(n));
  const cx=(X+S/2-HW)*CELL,cz=(Z+S/2-HH)*CELL;g.boundingSphere=new T.Sphere(new T.Vector3(cx,(lo+hi)/2,cz),Math.hypot(CW*.71,(hi-lo)/2));g.hi=hi;return g}
export function initTerrain(){group=new T.Group();scene.add(group);
  const st=8,nx=MW/st,nz=Math.floor(MH/st),p=[],n=[],ix=[];for(let j=0;j<=nz;j++)for(let i=0;i<=nx;i++){const X=i*st,Z=j*st;let h=hAt(X,Z);p.push((X-HW)*CELL,h-3.5,(Z-HH)*CELL);const dx=(hAt(X-4,Z)-hAt(X+4,Z))/(8*CELL),dz=(hAt(X,Z-4)-hAt(X,Z+4))/(8*CELL),m=1/Math.hypot(dx,1,dz);n.push(dx*m,m,dz*m)}
  for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){const a=j*(nx+1)+i;ix.push(a,a+nx+1,a+1,a+1,a+nx+1,a+nx+2)}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('normal',new T.Float32BufferAttribute(n,3));g.setIndex(ix);far=new T.Mesh(g,matTerrain);far.frustumCulled=false;far.renderOrder=1;group.add(far)}
let tick=0;
export function updateTerrain(p,all=false){group.visible=!G.zone;if(G.zone)return;
  if(!all&&(++tick&3))return;let budget=all?999:1;const V=Q.view,ci=Math.floor(p.x/CW+NX/2),cj=Math.floor((p.z/CELL+HH)/S),R=Math.ceil(V/CW)+1,want=[];
  for(let i=ci-R;i<=ci+R;i++)for(let j=cj-R;j<=cj+R;j++){if(i<0||j<0||i>=NX||j>=NZ)continue;const dx=Math.max(0,Math.abs((i+.5)*CW-MW/2*CELL-p.x)-CW/2),dz=Math.max(0,Math.abs((j+.5)*CW-HH*CELL-p.z)-CW/2),d=Math.hypot(dx,dz);if(d<V)want.push([d,i,j])}
  want.sort((a,b)=>a[0]-b[0]);const keep=new Set();const base=Q.view>600?130:Q.view>300?85:50;
  for(const[d,i,j]of want){const k=i*100+j,st=d<base?1:d<base*2.6?2:4;keep.add(k);let c=chunks.get(k);if(c&&(c.st===st||budget<=0))continue;if(budget<=0)continue;budget--;if(c){c.m.geometry.dispose();group.remove(c.m)}
    const m=new T.Mesh(geom(i,j,st),matTerrain);m.receiveShadow=true;m.visible=m.geometry.hi>-6;m.matrixAutoUpdate=false;group.add(m);chunks.set(k,{m,st})}
  for(const[k,c]of chunks)if(!keep.has(k)){group.remove(c.m);c.m.geometry.dispose();chunks.delete(k)}
}
export const resetTerrain=()=>{for(const[k,c]of chunks){group.remove(c.m);c.m.geometry.dispose()}chunks.clear()};
