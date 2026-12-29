// Trees, rocks and ground plants. Near trees are instanced meshes, distant ones baked impostors.
import * as T from 'three';
import {G,RNG,hash2,noise2,clamp,TAU} from './util.js';
import {SC,scatter,terrainH,terrainN,splat,clearings} from './world.js';
import {scene,renderer,matPlant,matBark,matWorld,Q,atlas} from './gfx.js';
import {Geo} from './geo.js';
const CELLUV=i=>[(i%3)/3,1-(Math.floor(i/3)+1)/2,1/3,1/2];
class Cards{constructor(){this.p=[];this.n=[];this.u=[];this.c=[];this.i=[]}
  card(cell,o,ax,ay,w,h,c,sway=.6,nrm){ // o = base centre, ax = right dir, ay = up dir
    const[u,v,du,dv]=CELLUV(cell),b=this.p.length/3;for(let k=0;k<4;k++){const s=(k===1||k===2)?.5:-.5,t=k>1?1:0;const P=[0,1,2].map(q=>o[q]+ax[q]*s*w+ay[q]*t*h);this.p.push(...P);const N=nrm||[P[0]*.5,1.2,P[2]*.5],m=Math.hypot(...N);this.n.push(N[0]/m,N[1]/m,N[2]/m);this.u.push(u+(s+.5)*du,v+t*dv);const q=t?1:.7;this.c.push(c[0]*q,c[1]*q,c[2]*q,t*sway)}
    this.i.push(b,b+1,b+2,b,b+2,b+3)}
  build(){const g=new T.BufferGeometry(),F=(a,n)=>new T.Float32BufferAttribute(a,n);g.setAttribute('position',F(this.p,3));g.setAttribute('normal',F(this.n,3));g.setAttribute('uv',F(this.u,2));g.setAttribute('color',F(this.c,4));g.setIndex(this.i);return g}}
function pine(){const g=new Geo(),c=new Cards(),R=RNG(3);g.tube([[0,-.4,0],[.05,3,.03],[0,7.5,.05],[.05,11.5,0]],[.42,.3,.17,.03],{n:7,ur:2,c:'#8a7a6a'});
  for(let k=0;k<11;k++){const t=k/10,y=1.7+t*9.3,L=(1-t)*3.1+.75,n=k>8?4:6;for(let i=0;i<n;i++){const a=i/n*TAU+k*1.1+R()*.4,dr=-.28-R()*.2+t*.55,ca=Math.cos(a),sa=Math.sin(a),l=L*(.8+R()*.35),b=.62+t*.5;c.card(0,[0,y,0],[-sa,.12*(R()-.5),ca],[ca*Math.cos(dr),Math.sin(dr),sa*Math.cos(dr)],l*.95,l,[b,b*1.02,b*1.05],.7,[ca*.55,.9,sa*.55])}}
  c.card(0,[0,10.2,0],[1,0,0],[0,1,0],1.4,2.4,[1,1,1],.8);c.card(0,[0,10.2,0],[0,0,1],[0,1,0],1.4,2.4,[1,1,1],.8);return[g,c]}
function dead(){const g=new Geo(),R=RNG(12),o={n:5,ur:1.5,c:'#6d6660'};const br=(p,d,L,r,lv)=>{const pts=[p],rad=[r];let q=p.slice(),e=d.slice();const n=lv?(lv>1&&!Q.bump?2:3):5;for(let i=1;i<=n;i++){e=e.map((v,k)=>v+(R()-.5)*(lv?.55:.42)+(k===1?.08:0));const m=Math.hypot(...e);e=e.map(v=>v/m);q=q.map((v,k)=>v+e[k]*L/n);pts.push(q);rad.push(r*(1-i/n*.75));if(lv<2&&i>=(lv?1:2)&&!(lv&&i===3&&!Q.bump))for(let b=0;b<(lv?1:2);b++){const a=R()*TAU;br(q,[Math.cos(a)*.9,.35+R()*.5,Math.sin(a)*.9],L*(.42+R()*.2),r*(1-i/n*.75)*.62,lv+1)}}g.tube(pts,rad,{...o,n:lv?(lv>1?3:4):7})};
  for(let i=0;i<4;i++){const a=i*1.6+.4;g.tube([[Math.cos(a)*1.1,-.25,Math.sin(a)*1.1],[Math.cos(a)*.5,.18,Math.sin(a)*.5],[0,.9,0]],[.05,.17,.22],{...o,n:4})}
  br([0,-.3,0],[.1,1,.05],8.2,.42,0);return[g,null]}
function oak(){const g=new Geo(),c=new Cards(),R=RNG(8),o={n:6,ur:2,c:'#7d6e5c'};g.tube([[0,-.4,0],[.15,1.6,.1],[0,3.4,.2]],[.38,.27,.2],o);
  for(let i=0;i<5;i++){const a=i*1.26,r=1.6+R(),e=[Math.cos(a)*r,4.4+R()*1.6,Math.sin(a)*r];g.tube([[0,2.4+i*.2,.1],[e[0]*.5,3.6,e[2]*.5],e],[.14,.09,.03],{...o,n:4});for(let k=0;k<6;k++){const an=R()*TAU,t=(R()-.5)*1.2,s=2+R()*.9,b=.75+R()*.45;c.card(1,[e[0]+(R()-.5)*1.7,e[1]-1.2+(R()-.4)*1.4,e[2]+(R()-.5)*1.7],[Math.cos(an),0,Math.sin(an)],[Math.sin(t)*.5,1,Math.cos(an)*t*.4],s,s,[b*1.05,b,b*.85],.6)}}
  return[g,c]}
function rock(){const g=new Geo();g.rock(0,.3,0,1,{d:2,sy:.75,seed:4,c:'#8a8d8c'});return[g,null]}
let near=[],farM,plants,last=null,lastP=null;const NC=[950,900,420,260];
export function initFoliage(){
  const defs=[pine(),dead(),oak(),rock()];
  defs.forEach(([g,c],t)=>{const a=new T.InstancedMesh(g.build(),t===3?matWorld:matBark,NC[t]);const l=[a];if(c)l.push(new T.InstancedMesh(c.build(),matPlant,NC[t]));for(const m of l){m.count=0;m.frustumCulled=false;m.castShadow=!!Q.shadow;m.receiveShadow=t===3;scene.add(m)}near.push(l)});
  farM=bake(defs);
  const pc=new Cards();for(let k=0;k<2;k++){const a=k*1.57+.4;pc.card(2,[0,-.08,0],[Math.cos(a),0,Math.sin(a)],[0,1,0],1,1,[1,1,1],1,[0,1,0])}
  const pg=pc.build();plants=new T.InstancedMesh(pg,plantMat(),16000);plants.count=0;plants.frustumCulled=false;plants.receiveShadow=true;pg.setAttribute('cellO',new T.InstancedBufferAttribute(new Float32Array(32000),2));plants.instanceColor=new T.InstancedBufferAttribute(new Float32Array(48000),3);scene.add(plants)}
function plantMat(){const m=matPlant.clone();const f=matPlant.onBeforeCompile;m.onBeforeCompile=s=>{f(s);s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute vec2 cellO;').replace('#include <uv_vertex>','#include <uv_vertex>\nvMapUv+=cellO;')};m.customProgramCacheKey=()=>'plantI';return m}
function bake(defs){const N=256,rt=new T.WebGLRenderTarget(N*4,N*2,{type:T.HalfFloatType,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter,colorSpace:T.NoColorSpace}),sc=new T.Scene();sc.add(new T.AmbientLight(0xffffff,Math.PI));const cam=new T.OrthographicCamera(-4,4,13,-.3,.1,40);cam.position.set(0,0,20);
  renderer.setRenderTarget(rt);renderer.setClearColor(0x2a2c26,0);renderer.clear();const ac=renderer.autoClear;renderer.autoClear=false;
  defs.slice(0,3).forEach(([g,c],t)=>{const o=new T.Group();o.add(new T.Mesh(g.build(),matBark));if(c)o.add(new T.Mesh(c.build(),flat()));sc.add(o);rt.viewport.set(t*N,0,N,N*2);rt.scissor.set(t*N,0,N,N*2);rt.scissorTest=true;renderer.setRenderTarget(rt);renderer.render(sc,cam);sc.remove(o)});renderer.autoClear=ac;renderer.setRenderTarget(null);renderer.setClearColor(0,1);
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute([-4,-.3,0,4,-.3,0,4,13,0,-4,13,0],3));g.setAttribute('normal',new T.Float32BufferAttribute([0,1,0,0,1,0,0,1,0,0,1,0],3));g.setAttribute('uv',new T.Float32BufferAttribute([0,0,.25,0,.25,1,0,1],2));g.setIndex([0,1,2,0,2,3]);
  g.setAttribute('ofs',new T.InstancedBufferAttribute(new Float32Array(9000),1));
  const m=new T.MeshLambertMaterial({map:rt.texture,alphaTest:.33,side:T.DoubleSide});m.onBeforeCompile=s=>{s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute float ofs;').replace('#include <uv_vertex>','#include <uv_vertex>\nvMapUv.x+=ofs;').replace('#include <begin_vertex>','vec3 ic=instanceMatrix[3].xyz;vec2 dd=normalize(cameraPosition.xz-ic.xz);vec3 transformed=vec3(dd.y*position.x,position.y,-dd.x*position.x);')};
  const im=new T.InstancedMesh(g,m,9000);im.count=0;im.frustumCulled=false;scene.add(im);return im}
const flat=()=>new T.MeshBasicMaterial({map:atlas,alphaTest:.4,side:T.DoubleSide});
const M=new T.Matrix4(),qt=new T.Quaternion(),P=new T.Vector3(),Sc=new T.Vector3(),Eu=new T.Euler();
export function updateFoliage(p,force){
  const vis=!G.zone;for(const l of near)for(const m of l)m.visible=vis;farM.visible=plants.visible=vis;if(!vis)return;
  if(force||!last||Math.hypot(p.x-last.x,p.z-last.z)>9){last={x:p.x,z:p.z};const n=[0,0,0,0];let f=0;const R=Math.ceil(Q.far/SC),ci=Math.floor(p.x/SC),cj=Math.floor(p.z/SC),of=farM.geometry.attributes.ofs;
    for(let i=ci-R;i<=ci+R;i++)for(let j=cj-R;j<=cj+R;j++){const cd=Math.hypot((i+.5)*SC-p.x,(j+.5)*SC-p.z);if(cd>Q.far+20)continue;for(const t of scatter(i,j)){const d=Math.hypot(t.x-p.x,t.z-p.z);
      if(d<Q.near*(t.t===3?1.6:1)&&n[t.t]<NC[t.t]){Eu.set(t.tilt,t.rot,t.tilt*.7);M.compose(P.set(t.x,t.y,t.z),qt.setFromEuler(Eu),Sc.setScalar(t.s));for(const m of near[t.t])m.setMatrixAt(n[t.t],M);n[t.t]++}
      else if(t.t<3&&f<9000){M.makeScale(t.s,t.s,t.s).setPosition(t.x,t.y,t.z);farM.setMatrixAt(f,M);of.array[f]=t.t*.25;f++}}}
    near.forEach((l,t)=>l.forEach(m=>{m.count=n[t];m.instanceMatrix.needsUpdate=true}));farM.count=f;farM.instanceMatrix.needsUpdate=true;of.needsUpdate=true}
  if(Q.grass&&(force||!lastP||Math.hypot(p.x-lastP.x,p.z-lastP.z)>4)){lastP={x:p.x,z:p.z};const sp=Q.bump?.72:.82,R=Q.grass,n=Math.ceil(R/sp),ci=Math.floor(p.x/sp),cj=Math.floor(p.z/sp),o=plants.geometry.attributes.cellO,co=plants.instanceColor;let k=0;
    for(let i=ci-n;i<=ci+n;i++)for(let j=cj-n;j<=cj+n;j++){const h=hash2(i,j),h2=hash2(i+77,j-31),x=(i+h)*sp,z=(j+h2)*sp,d=Math.hypot(x-p.x,z-p.z);if(d>R||k>=16000)continue;const nz=noise2(x*.09,z*.09);if(nz*.85+noise2(x*.31+9,z*.31)*.35+h2*.3<.62+d/R*.12)continue;
      const s=splat(x,z);if(s.dirt>.32||s.cob>.18||s.ash>.4||s.lava>.05)continue;const y=terrainH(x,z);if(y<.12)continue;const nn=terrainN(x,z,1)[1];if(nn<.8)continue;if(inClear(x,z))continue;
      let c=2,sz=(.26+h*h*.62)*(.75+nz*.6);if(s.mud>.4||y<1.3){if(h2<.45)continue;c=4;sz=.9+h*.8}else if(s.forest>.3){if(h<.42)continue;c=3;sz=.55+h2*.5}else if(h2>.93){c=3}
      const e=clamp((R-d)/6);M.compose(P.set(x,y-.03,z),qt.setFromAxisAngle(Sc.set(0,1,0),h*40),Sc.set(sz*1.2,sz*e,sz*1.2));plants.setMatrixAt(k,M);const a=CELLUV(c),b=CELLUV(2);o.setXY(k,a[0]-b[0],a[1]-b[1]);const g=.5+nz*.4;co.setXYZ(k,g*1.02,g*.98,g*.8);k++}
    plants.count=k;plants.instanceMatrix.needsUpdate=true;o.needsUpdate=true;co.needsUpdate=true}
}
export const grassClear=[];const inClear=(x,z)=>{for(const c of grassClear){const dx=x-c.x,dz=z-c.z;if(dx*dx+dz*dz<c.r*c.r)return true}return false};
export const refoliage=()=>{last=lastP=null};
