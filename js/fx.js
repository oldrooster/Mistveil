// Particles, telegraphs, projectiles, blade trails, floating numbers.
import * as T from 'three';
import {G,TAU,clamp,lerp} from './util.js';
import {scene,camera,lampList} from './gfx.js';
import {groundY,solidAt} from './world.js';
const N=900;class Sys{constructor(add){this.i=0;this.d=Array.from({length:N},()=>({l:0,m:1,v:[0,0,0],g:0,s0:0,s1:0,a:1,dr:1}));const g=this.geo=new T.BufferGeometry();this.p=new Float32Array(N*3);this.c=new Float32Array(N*4);this.s=new Float32Array(N);g.setAttribute('position',new T.BufferAttribute(this.p,3));g.setAttribute('col',new T.BufferAttribute(this.c,4));g.setAttribute('size',new T.BufferAttribute(this.s,1));
  this.m=new T.Points(g,new T.ShaderMaterial({transparent:true,depthWrite:false,blending:add?T.AdditiveBlending:T.NormalBlending,uniforms:{h:{value:800}},vertexShader:'attribute vec4 col;attribute float size;varying vec4 c;uniform float h;void main(){c=col;vec4 m=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*m;gl_PointSize=clamp(size*h/-m.z,0.,400.);if(col.a<=0.)gl_Position=vec4(2.,2.,2.,1.);}',fragmentShader:`varying vec4 c;void main(){float d=length(gl_PointCoord-.5)*2.;float a=${add?'pow(max(1.-d,0.),1.8)':'smoothstep(1.,.2,d)'};gl_FragColor=vec4(c.rgb,c.a*a);}`}));this.m.frustumCulled=false;this.m.renderOrder=5;scene.add(this.m)}
  add(x,y,z,o){const i=this.i=(this.i+1)%N,d=this.d[i];d.l=d.m=o.l||.6;d.v[0]=o.vx||0;d.v[1]=o.vy||0;d.v[2]=o.vz||0;d.g=o.g||0;d.s0=o.s||.2;d.s1=o.s1??0;d.a=o.a??1;d.dr=o.dr??1.5;this.p[i*3]=x;this.p[i*3+1]=y;this.p[i*3+2]=z;const c=o.c;this.c[i*4]=c[0];this.c[i*4+1]=c[1];this.c[i*4+2]=c[2]}
  up(dt){for(let i=0;i<N;i++){const d=this.d[i];if(d.l<=0){this.c[i*4+3]=0;continue}d.l-=dt;const k=Math.exp(-d.dr*dt);for(let j=0;j<3;j++){d.v[j]*=k;this.p[i*3+j]+=d.v[j]*dt}d.v[1]-=d.g*dt;const t=clamp(d.l/d.m);this.c[i*4+3]=d.a*Math.min(1,t*2.2)*Math.min(1,(1-t)*8+.2);this.s[i]=lerp(d.s1,d.s0,t)}this.m.material.uniforms.h.value=innerHeight*.9*(G.dprNow||1);for(const a in this.geo.attributes)this.geo.attributes[a].needsUpdate=true}}
let glow,smoke;const colC=new Map();export const rgb=h=>{let c=colC.get(h);if(!c){const t=new T.Color(h);colC.set(h,c=[t.r,t.g,t.b])}return c};
const R=(a=1)=>(Math.random()-.5)*2*a;
export const FX=G.fx={
  init(){smoke=new Sys(false);glow=new Sys(true);trailInit()},
  spark(x,y,z,c='#ffc070',n=10,sp=4,s=.09){c=rgb(c).map(v=>v*2.5);for(let i=0;i<n;i++)glow.add(x,y,z,{vx:R(sp),vy:R(sp)+1.5,vz:R(sp),g:7,l:.25+Math.random()*.4,s:s*(.6+Math.random()),c})},
  puff(x,y,z,c='#8a9498',n=6,s=.8,sp=1,a=.3){c=rgb(c);for(let i=0;i<n;i++)smoke.add(x+R(.3),y+R(.2),z+R(.3),{vx:R(sp),vy:Math.random()*sp*.8,vz:R(sp),l:.7+Math.random()*.9,s:s*.4,s1:s*1.5,a,c})},
  mote(x,y,z,c,o={}){glow.add(x,y,z,{l:1,s:.12,c:rgb(c).map(v=>v*(o.k||1.6)),...o})},
  burst(x,y,z,c,r=2,n=26){const q=rgb(c).map(v=>v*2);for(let i=0;i<n;i++){const a=Math.random()*TAU,b=Math.random();glow.add(x,y+.2,z,{vx:Math.sin(a)*r*3*b,vy:Math.random()*r*2,vz:Math.cos(a)*r*3*b,dr:3,l:.4+Math.random()*.5,s:.35,c:q})}},
  ringP(x,y,z,c,r,n=30){const q=rgb(c).map(v=>v*1.6);for(let i=0;i<n;i++){const a=i/n*TAU;glow.add(x+Math.sin(a)*r,y+.15,z+Math.cos(a)*r,{vy:1.2+Math.random(),l:.4,s:.4,c:q})}},
  smokeCol(x,y,z){smoke.add(x,y,z,{vx:R(.2)+.3,vy:.9,vz:R(.2),l:4.5,s:.5,s1:2.6,a:.16,dr:.1,c:rgb('#8a8f90')})},
  // telegraph disc that hugs the ground and fills over its duration
  tele(x,z,r,dur,c='#ff5030',y){const n=28,p=[],u=[],ix=[];const Y=y??groundY(x,z,(G.player?.p.y??0)+1.4);for(let j=0;j<=3;j++)for(let i=0;i<=n;i++){const a=i/n*TAU,q=j/3,X=x+Math.sin(a)*r*q,Z=z+Math.cos(a)*r*q;p.push(X,Math.max(groundY(X,Z,Y+.6,0),Y-1.5)+.07,Z);u.push(q,a);if(j&&i){const k=j*(n+1)+i;ix.push(k-n-2,k-1,k-n-1,k-1,k,k-n-1)}}
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(u,2));g.setIndex(ix);const m=new T.Mesh(g,new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-4,blending:T.AdditiveBlending,uniforms:{c:{value:new T.Color(c)},t:{value:0}},vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec2 v;uniform vec3 c;uniform float t;void main(){float e=smoothstep(.9,1.,v.x)*.9+smoothstep(t,t-.12,v.x)*.32*step(v.x,t)+.07;gl_FragColor=vec4(c*e*1.6,e);}'}));m.frustumCulled=false;m.renderOrder=4;scene.add(m);tl.push({m,t:0,dur})},
  num(x,y,z,txt,cls=''){G.ui?.num(x,y,z,txt,cls)},
  proj(o){ // {x,y,z,vx,vy,vz,own:'p'|'e',dmg,c,r,life,home,hit()}
    const l={x:o.x,y:o.y,z:o.z,c:o.c,i:7,d:9,steady:1,pri:o.own==='p'?1:0};lampList.add(l);pr.push({life:3,r:.35,...o,l});return pr[pr.length-1]},
  clear(){for(const p of pr)lampList.delete(p.l);pr.length=0;for(const t of tl)scene.remove(t.m);tl.length=0;dl.length=0},
  after(t,f){dl.push([t,f])},
  update(dt){smoke.up(dt);glow.up(dt);
    for(let i=dl.length-1;i>=0;i--){dl[i][0]-=dt;if(dl[i][0]<=0){const f=dl[i][1];dl.splice(i,1);f()}}
    for(let i=tl.length-1;i>=0;i--){const t=tl[i];t.t+=dt;t.m.material.uniforms.t.value=clamp(t.t/t.dur);if(t.t>t.dur+.05){scene.remove(t.m);t.m.geometry.dispose();t.m.material.dispose();tl.splice(i,1)}}
    for(let i=pr.length-1;i>=0;i--){const p=pr[i];p.life-=dt;const tg=p.home&&p.home();if(tg){const dx=tg.x-p.x,dy=tg.y-p.y,dz=tg.z-p.z,d=Math.hypot(dx,dy,dz)||1,s=Math.hypot(p.vx,p.vy,p.vz),k=clamp((p.turn||2)*dt);p.vx=lerp(p.vx,dx/d*s,k);p.vy=lerp(p.vy,dy/d*s,k);p.vz=lerp(p.vz,dz/d*s,k)}
      if(p.grav)p.vy-=p.grav*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt;p.l.x=p.x;p.l.y=p.y;p.l.z=p.z;for(let k=0;k<2;k++)glow.add(p.x+R(.08),p.y+R(.08),p.z+R(.08),{l:.35,s:p.r*(k?1.1:.7),vx:p.vx*.15,vy:p.vy*.15,vz:p.vz*.15,c:rgb(p.c).map(v=>v*(k?1:2))});
      if(p.life<=0||p.check(p)||solidAt(p.x,p.y,p.z,.05)){p.end?.(p);FX.spark(p.x,p.y,p.z,p.c,8,3);lampList.delete(p.l);pr.splice(i,1)}}
    trailUp(dt)},
};
const pr=[],tl=[],dl=[];
// blade ribbon
const TN=14;let tm,hist=[],ton=0,tcol=[1,1,1];
function trailInit(){const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(new Float32Array(TN*6),3));g.setAttribute('a',new T.BufferAttribute(new Float32Array(TN*2),1));const ix=[];for(let i=0;i<TN-1;i++)ix.push(i*2,i*2+1,i*2+2,i*2+1,i*2+3,i*2+2);g.setIndex(ix);tm=new T.Mesh(g,new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,uniforms:{c:{value:new T.Color(1,1,1)}},vertexShader:'attribute float a;varying float v;void main(){v=a;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying float v;uniform vec3 c;void main(){gl_FragColor=vec4(c*v,v*.5);}'}));tm.frustumCulled=false;tm.renderOrder=5;scene.add(tm)}
export const trail=(a,b,on,c)=>{ton=on;if(on){hist.unshift([a.x,a.y,a.z,b.x,b.y,b.z,1]);if(c)tm.material.uniforms.c.value.set(c).multiplyScalar(.55)}};
function trailUp(dt){for(const h of hist)h[6]-=dt*6;hist=hist.filter(h=>h[6]>0).slice(0,TN);const p=tm.geometry.attributes.position,a=tm.geometry.attributes.a;for(let i=0;i<TN;i++){const h=hist[Math.min(i,hist.length-1)];for(let k=0;k<2;k++){const j=i*2+k;if(h){p.setXYZ(j,h[k*3],h[k*3+1],h[k*3+2]);a.array[j]=i<hist.length?h[6]*(k?1:.1):0}else a.array[j]=0}}p.needsUpdate=a.needsUpdate=true;tm.visible=hist.length>1}
