// Turns creature definitions into skinned meshes (sculpted in a worker, cached) and animates them procedurally.
import * as T from 'three';
import {G,damp,lerp,clamp,smooth,TAU,PI} from './util.js';
import {matChar,matGhost,Q} from './gfx.js';
import {sculpt} from './sdf.js';
let worker,wid=0;const pend=new Map(),cache=new Map();
try{worker=new Worker(new URL('./sdf.js',import.meta.url),{type:'module'});worker.onmessage=e=>{pend.get(e.data.id)?.(e.data.r);pend.delete(e.data.id)};worker.onerror=()=>{worker=null;for(const[k,f]of pend)f(null);pend.clear()}}catch(e){worker=null}
const run=(def,cs)=>new Promise(ok=>{if(!worker)return ok(sculpt(def,cs));const id=++wid;pend.set(id,r=>ok(r||sculpt(def,cs)));worker.postMessage({id,def,cs})});
export function getGeo(key,def){let c=cache.get(key);if(!c){const cs=(def.scaleCell||1)*(G.settings.q==='high'?1:G.settings.q==='med'?1.15:1.4);c=run(def,cs).then(r=>{const g=new T.BufferGeometry(),A=(a,n,z)=>new T.BufferAttribute(a,n,z);g.setAttribute('position',A(r.p,3));g.setAttribute('normal',A(r.n,3));g.setAttribute('color',A(r.c,3));g.setAttribute('mrg',A(r.m,3));g.setAttribute('skinIndex',A(r.si,4));g.setAttribute('skinWeight',A(r.sw,4));g.setIndex(A(r.i,1));g.computeBoundingSphere();g.boundingSphere.radius*=1.5;return g});cache.set(key,c)}return c}
export class Rig{ // group > skinned mesh with named bones; geometry swaps in when ready
  constructor(def,key,{scale=1,ghost=false,shadow=true}={}){this.g=new T.Group();this.def=def;this.b={};this.t={};const bs=def.bones.map(d=>{const b=new T.Bone();b.name=d[0];this.b[d[0]]=b;return b});
    def.bones.forEach((d,i)=>{const p=def.bones[d[1]];if(p){bs[d[1]].add(bs[i]);bs[i].position.set(d[2]-p[2],d[3]-p[3],d[4]-p[4])}bs[i].userData.p0=bs[i].position.clone()});
    this.bones=bs;this.inner=new T.Group();this.g.add(this.inner);this.inner.scale.setScalar(scale);this.scale=scale;this.mat=(ghost?matGhost:matChar)();this.ghost=ghost;this.shadow=shadow;this.phase=Math.random()*9;this.ready=this.set(def,key);for(const n in this.b)this.t[n]=[0,0,0]}
  async set(def,key){this.key=key;const g=await getGeo(key,def);if(this.key!==key||this.dead)return;if(this.mesh){this.mesh.geometry=g;return}
    const m=this.mesh=new T.SkinnedMesh(g,this.mat);m.castShadow=this.shadow;m.receiveShadow=true;m.add(this.bones[0]);this.inner.updateMatrixWorld(true);
    const inv=this.def.bones.map(d=>new T.Matrix4().makeTranslation(-d[2],-d[3],-d[4]));m.bind(new T.Skeleton(this.bones,inv),new T.Matrix4());this.inner.add(m);if(this.ghost)m.renderOrder=3}
  hold(o,bone='haR'){this.b[bone].add(o)}
  pose(p,k,dt){for(const n in this.t){const c=this.t[n],q=p[n]||Z,b=this.b[n];for(let i=0;i<3;i++)c[i]=damp(c[i],q[i]||0,k,dt);b.rotation.set(c[0],c[1],c[2])}}
  dispose(){this.dead=true;this.g.parent?.remove(this.g);this.mat.dispose();this.mesh?.skeleton.dispose()}
}
const Z=[0,0,0];
const add=(p,q,w=1)=>{for(const n in q){const a=p[n]||(p[n]=[0,0,0]);for(let i=0;i<3;i++)a[i]+=(q[n][i]||0)*w}};
const ov=(p,q,w=1)=>{for(const n in q){const a=p[n]||(p[n]=[0,0,0]);for(let i=0;i<3;i++)a[i]=lerp(a[i],q[n][i]||0,w)}};
// swing keyframes: windup (at hit*.75), strike (hit), follow through
export const SW={
 r:[{chest:[0,-.75,0],spine:[0,-.3,0],uaR:[-1.35,0,-1.15],faR:[-1.1,0,0],haR:[.1,0,0],uaL:[-.5,0,.5],faL:[-.9,0,0],thL:[-.45,0,0],shL:[.35,0,0],thR:[.25,0,0]},{chest:[.12,.75,0],spine:[.1,.35,0],uaR:[-1.35,0,.75],faR:[-.15,0,0],haR:[1.05,0,.2],uaL:[.4,0,.5],faL:[-.5,0,0],thR:[-.35,0,0],shR:[.3,0,0],thL:[.35,0,0]}],
 l:[{chest:[0,.75,0],spine:[0,.3,0],uaR:[-1.5,0,.95],faR:[-1.2,0,0],haR:[.4,0,0],uaL:[.3,0,.4],faL:[-.7,0,0],thR:[-.45,0,0],shR:[.35,0,0],thL:[.25,0,0]},{chest:[.1,-.75,0],spine:[.1,-.35,0],uaR:[-1.35,0,-.85],faR:[-.15,0,0],haR:[1.05,0,-.2],uaL:[-.3,0,.6],faL:[-.8,0,0],thL:[-.35,0,0],shL:[.3,0,0],thR:[.35,0,0]}],
 o:[{chest:[-.28,-.2,0],spine:[-.2,0,0],uaR:[-2.9,0,-.2],faR:[-1.1,0,0],haR:[-.2,0,0],uaL:[-2.7,0,.1],faL:[-1.2,0,0],thL:[-.5,0,0],shL:[.5,0,0]},{chest:[.45,.15,0],spine:[.4,0,0],uaR:[-1.0,0,.15],faR:[-.1,0,0],haR:[1.1,0,0],uaL:[-1.0,0,-.15],faL:[-.2,0,0],thR:[-.7,0,0],shR:[.7,0,0],thL:[.4,0,0]}],
 t:[{chest:[0,-.6,0],uaR:[.55,0,-.3],faR:[-1.9,0,0],haR:[.5,0,0],uaL:[-.9,0,.2],faL:[-.6,0,0],thL:[-.4,0,0],shL:[.4,0,0]},{chest:[.15,.55,0],spine:[.2,.1,0],uaR:[-1.5,0,.15],faR:[-.05,0,0],haR:[1.35,0,0],uaL:[.5,0,.4],faL:[-.6,0,0],thR:[-.8,0,0],shR:[.6,0,0],thL:[.55,0,0]}],
 c:[{chest:[-.15,-.2,0],uaR:[-.9,0,-.5],faR:[-1.9,0,0],uaL:[-1.7,0,.3],faL:[-1.3,0,0],haL:[-.5,0,0]},{chest:[.15,.35,0],uaL:[-1.65,0,-.1],faL:[-.1,0,0],haL:[-1.1,0,0],uaR:[-.4,0,-.5],faR:[-1.2,0,0],thL:[-.4,0,0],shL:[.3,0,0]}],
 s:[{chest:[-.35,0,0],spine:[-.2,0,0],uaR:[-2.8,0,-.4],faR:[-.6,0,0],uaL:[-2.8,0,.4],faL:[-.6,0,0]},{chest:[.55,0,0],spine:[.5,0,0],uaR:[-.8,0,-.1],faR:[-.2,0,0],uaL:[-.8,0,.1],faL:[-.2,0,0],thR:[-.7,0,0],shR:[.9,0,0],thL:[-.7,0,0],shL:[.9,0,0]}]};
export function animHuman(r,s,dt){ // s: {speed,air,atk:{k,p,hit},block,cast,dead,sit,hurt,roll,style,two,aim}
  const p={},v=s.speed||0,run=clamp((v-2.2)/3.5),w=clamp(v/1.2),t=r.phase+=dt*(v>.1?(3.1+v*1.12)/Math.max(.7,r.scale**.6):0),S=Math.sin(t),C=Math.cos(t),it=G.time*1.5+r.def.bones.length;const b=Math.sin(it);
  add(p,{chest:[.02*b,0,0],uaR:[.02*b,0,.2],uaL:[.02*b,0,-.2],faR:[-.22,0,0],faL:[-.22,0,0],head:[-.02*b,.06*Math.sin(it*.31),0]},1);
  if(s.style==='zombie')add(p,{spine:[.28,0,.08*S],head:[.2,.2*Math.sin(it*.7),.25],uaR:[-.55-.1*b,0,-.1],faR:[-.5,0,0],uaL:[-.85+.1*b,0,.05],faL:[-.3,0,0]});
  if(s.style==='hunch')add(p,{spine:[.45,0,0],chest:[.25,0,0],neck:[-.35,0,0],head:[-.3,0,0],uaR:[-.35,0,-.25],faR:[-.8,0,0],uaL:[-.35,0,.25],faL:[-.8,0,0],thR:[-.5,0,0],shR:[.8,0,0],thL:[-.5,0,0],shL:[.8,0,0]});
  if(s.style==='float'){add(p,{spine:[.12+.14*w,0,0],uaR:[-.3+.08*b,0,-.35],uaL:[-.3-.08*b,0,.35],faR:[-.5,0,0],faL:[-.5,0,0],cp1:[.1*b+.2*w,0,.05*Math.sin(it*.8)],cp2:[.35*w+.12*Math.sin(it*1.3),0,.1*Math.cos(it)]})}
  else if(w>0){const L=lerp(.42,.85,run)*w,K=lerp(.55,1.45,run)*w;add(p,{thR:[-S*L-run*.18,0,0],thL:[S*L-run*.18,0,0],shR:[Math.max(0,C)*K+.12*w,0,0],shL:[Math.max(0,-C)*K+.12*w,0,0],ftR:[-S*.2*w,0,0],ftL:[S*.2*w,0,0],uaR:[S*lerp(.35,.75,run)*w,0,-.04],uaL:[-S*lerp(.35,.75,run)*w,0,.04],faR:[-run*1.05,0,0],faL:[-run*1.05,0,0],spine:[run*.2+.03,S*.08*w,0],chest:[run*.06,-S*.16*w,0],hips:[0,S*.09*w,C*.04*w],head:[-run*.18,S*.06,0]})}
  if(s.style!=='float'){const f=clamp(v/6);add(p,{cp1:[.1+f*.75+.05*Math.sin(t*2),0,.03*S],cp2:[f*.35+.09*Math.sin(t*2-1)+.05*b,0,.04*C]})}
  if(s.armed)add(p,{uaR:[-.12,0,-.08],faR:[-.45,0,0],haR:[.15,0,0]});if(s.two&&!s.atk)add(p,{uaR:[-.25,0,.12],faR:[-.55,0,0],uaL:[-.55,0,-.25],faL:[-1.05,0,0],haR:[-.1,0,0]});if(s.lantern&&!s.two&&!s.atk)ov(p,{uaL:[-.75,0,.25],faL:[-1.15,0,0]},.85);
  if(s.sit)ov(p,{thR:[-1.5,0,-.1],thL:[-1.5,0,.1],shR:[1.5,0,0],shL:[1.5,0,0],uaR:[-.5,0,-.1],uaL:[-.5,0,.1],faR:[-1,0,.3],faL:[-1,0,-.3]});
  if(s.work){const q=Math.sin(it*2.6);ov(p,s.work==='hammer'?{uaR:[-1.5-q*.8,0,-.1],faR:[-1.1+q*.4,0,0],haR:[.5,0,0],spine:[.2,0,0]}:s.work==='sweep'?{uaR:[-.8,q*.3,0],uaL:[-.9,q*.3,0],faR:[-.7,0,.3],faL:[-.7,0,-.3],chest:[.15,q*.25,0]}:s.work==='pray'?{uaR:[-.8,0,.25],uaL:[-.8,0,-.25],faR:[-1.5,0,.3],faL:[-1.5,0,-.3],head:[.35,0,0]}:{uaL:[-.9,0,.0],faL:[-1.3,0,-.3],uaR:[-.7+q*.1,0,.1],faR:[-1.2,0,.3],head:[.3,0,0]},.9)}
  if(s.air)ov(p,{thR:[-.75,0,0],shR:[1.05,0,0],thL:[.12,0,0],shL:[.6,0,0],uaR:[-.4,0,-.7],uaL:[-.4,0,.7],spine:[.1,0,0],cp1:[.7,0,0]},.8);
  if(s.block)ov(p,s.two?{chest:[0,.2,0],uaR:[-1.35,0,.4],faR:[-.9,0,0],haR:[-.4,0,.9],uaL:[-1.3,0,-.3],faL:[-1.1,0,0]}:{chest:[0,-.25,0],uaL:[-1.25,0,-.15],faL:[-1.0,0,-.5],uaR:[-1.05,0,.45],faR:[-1.1,0,0],haR:[-.3,0,.8],spine:[.1,0,0]},.9);
  let k=14;
  if(s.atk){const a=SW[s.atk.k]||SW.r,h=s.atk.hit,q=s.atk.p,wu=clamp(q/(h*.72)),st=clamp((q-h*.72)/(h*.4)),re=smooth(h+.18,1,q);if(q<h*.72)ov(p,a[0],smooth(0,.8,wu));else{ov(p,a[0],1-st);ov(p,a[1],st*(1-re))}k=q<h*.72?13:30;if(re>.1)k=10}
  if(s.hurt>0)ov(p,{chest:[-.35,.3,0],spine:[-.2,0,0],head:[-.3,0,.2],uaR:[.2,0,-.5],uaL:[-.2,0,.6]},s.hurt);
  if(s.stun)ov(p,{spine:[.5,0,0],head:[.5,0,0],uaR:[-.1,0,-.2],uaL:[-.1,0,.2],thR:[-1.1,0,0],shR:[1.9,0,0],thL:[-.5,0,0],shL:[1.1,0,0]},.9);
  let y=0,rx=0;if(s.sit)y=-.42;if(s.stun)y=-.3;if(s.style==='hunch')y-=.13;if(s.style==='float')y+=.12+.07*Math.sin(it*1.2);y+=-Math.abs(S)*.03*w*(1+run)-run*.03;
  if(s.roll>0){const q=1-s.roll;ov(p,{spine:[.9,0,0],chest:[.6,0,0],head:[.6,0,0],thR:[-1.9,0,0],thL:[-1.9,0,0],shR:[2,0,0],shL:[2,0,0],uaR:[-1.2,0,.2],uaL:[-1.2,0,-.2],faR:[-1.6,0,0],faL:[-1.6,0,0]},Math.sin(clamp(q*1.05)*PI)**.4);r.inner.rotation.x=q*TAU;const c=.62*r.scale,a=q*TAU;r.inner.position.set(0,c-Math.cos(a)*c-Math.sin(q*PI)*.42*r.scale,-Math.sin(a)*c);k=26}
  else{r.inner.rotation.x=damp(r.inner.rotation.x>PI?0:r.inner.rotation.x,s.dead?-PI/2*(s.style==='zombie'?-1:1):0,s.dead?5:30,dt);r.inner.position.set(0,damp(r.inner.position.y,(s.dead?.12:0)*r.scale,8,dt),0)}
  if(s.dead){ov(p,{uaR:[-.3,0,-1],uaL:[.2,0,1.2],thR:[-.1,0,-.2],thL:[-.4,0,.2],shL:[.7,0,0],head:[0,.6,0],spine:[0,0,0],chest:[0,0,0]},1);y=0}
  r.b.hips.position.y=damp(r.b.hips.position.y,r.b.hips.userData.p0.y+y,16,dt);r.pose(p,k,dt)}
export function animBeast(r,s,dt){const v=s.speed||0,w=clamp(v/1.5),run=clamp((v-2)/4),t=r.phase+=dt*(3+v*1.35)*(w>0?1:0),S=Math.sin(t),it=G.time*1.6+r.phase*.01,p={};const L=lerp(.5,.95,run)*w,g=(o)=>Math.sin(t+o),kn=(o)=>Math.max(0,Math.cos(t+o));
  const o=run>.5?[0,.6,PI,PI+.6]:[0,PI,PI,0];add(p,{fuR:[-g(o[0])*L,0,0],fsR:[kn(o[0])*L*1.2,0,0],fuL:[-g(o[1])*L,0,0],fsL:[kn(o[1])*L*1.2,0,0],buR:[-g(o[2])*L,0,0],bsR:[-kn(o[2])*L*.8,0,0],buL:[-g(o[3])*L,0,0],bsL:[-kn(o[3])*L*.8,0,0],hips:[run*.12*S,0,0],chest:[-run*.16*S,0,0],neck:[.1*Math.sin(it),.1*Math.sin(it*.5),0],tail:[.1+run*.4,.25*Math.sin(it*2),0],tail2:[0,.3*Math.sin(it*2-1),0],jaw:[.08,0,0]});
  let k=16;if(s.atk){const q=s.atk.p,h=s.atk.hit;if(q<h*.8)ov(p,{neck:[-.3,0,0],chest:[-.18,0,0],hips:[.15,0,0],buR:[-.5,0,0],buL:[-.5,0,0],bsR:[-.5,0,0],bsL:[-.5,0,0],jaw:[.5,0,0]},smooth(0,h*.6,q));else{ov(p,{neck:[.45,0,0],head:[-.2,0,0],chest:[.1,0,0],fuR:[-1.2,0,0],fuL:[-1.2,0,0],buR:[.8,0,0],buL:[.8,0,0],jaw:[q<h+.12?.75:0,0,0]},1-smooth(h+.1,1,q));k=28}}
  if(s.hurt>0)ov(p,{neck:[-.3,.5,0],chest:[-.1,.2,.1]},s.hurt);if(s.stun)add(p,{neck:[.5,0,0]});r.inner.rotation.z=damp(r.inner.rotation.z,s.dead?PI/2:0,6,dt);r.inner.position.y=damp(r.inner.position.y,s.dead?.14*r.scale:0,6,dt);r.b.hips.position.y=r.b.hips.userData.p0.y-(run?Math.abs(S)*.05:0);r.pose(p,k,dt)}
export function animSpider(r,s,dt){const v=s.speed||0,w=clamp(v/1),t=r.phase+=dt*(4+v*2.6)*(w>0?1:0),it=G.time*2,p={};for(let i=0;i<8;i++){const sd=i<4?-1:1,ph=(i%2?PI:0)+(i<4?0:PI),a=Math.sin(t+ph)*.35*w,l=Math.max(0,Math.cos(t+ph))*.4*w;p['u'+i]=[0,a*sd*1.1,sd*(l+.03*Math.sin(it+i))];p['l'+i]=[0,0,-sd*l*.8]}
  p.abd=[.06*Math.sin(it),0,0];p.head=[0,.1*Math.sin(it*.6),0];if(s.atk){const q=s.atk.p,h=s.atk.hit,m=q<h*.8?smooth(0,h*.7,q):1-smooth(h,1,q);p.body=[q<h*.8?-.5*m:.3*m,0,0];for(const i of[0,4]){const sd=i<4?-1:1;p['u'+i]=[0,0,sd*1.0*m];p['l'+i]=[0,0,sd*(q<h*.8?.5:-.2)*m]}}
  if(s.dead)for(let i=0;i<8;i++){const sd=i<4?-1:1;p['u'+i]=[0,0,sd*.7];p['l'+i]=[0,0,-sd*1.6]}r.inner.rotation.z=damp(r.inner.rotation.z,s.dead?PI:0,5,dt);r.inner.position.y=damp(r.inner.position.y,s.dead?.8*r.scale:-.06*r.scale*Math.abs(Math.sin(t))*w,5,dt);r.pose(p,s.atk?18:20,dt)}
export function animWyrm(r,s,dt){const t=r.phase+=dt*(1.4+(s.speed||0)*.5),p={},N=12;for(let i=0;i<N;i++){const f=i/(N-1);let y=Math.sin(t*1.6-i*.75)*.26*(1-f*.5),x=0;if(i===6)x=-.75;if(i===7)x=-.55;if(i===8)x=.25;if(i===9)x=.45;if(i>9)x=.35;x+=Math.sin(t+i)*.03;p['s'+i]=[x,i?y:0,0]}p.jaw=[.1+.05*Math.sin(t),0,0];let k=9;
  if(s.atk){const q=s.atk.p,h=s.atk.hit;if(q<h*.8)ov(p,{s6:[-1,0,0],s7:[-.8,0,0],s9:[.8,0,0],jaw:[.7,0,0]},smooth(0,h*.6,q));else{ov(p,{s6:[-.25,0,0],s7:[-.1,0,0],s8:[.1,0,0],s9:[.1,0,0],s10:[.1,0,0],jaw:[.9,0,0]},1-smooth(h+.15,1,q));k=20}}
  if(s.dead)for(let i=0;i<N;i++)p['s'+i]=[0,.25*Math.sin(i),0];r.pose(p,k,dt)}
export const ANIM={human:animHuman,beast:animBeast,spider:animSpider,wyrm:animWyrm};
