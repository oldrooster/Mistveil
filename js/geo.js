// Geometry accumulator: everything static is merged into one buffer per landmark and drawn with one material.
import * as T from 'three';
import {RNG} from './util.js';
import {LAY,matWorld} from './gfx.js';
const V=new T.Vector3(),N=new T.Vector3(),M=new T.Matrix4(),E=new T.Euler(),NM=new T.Matrix3(),Cc=new T.Color();
export class Geo{
  constructor(){this.p=[];this.n=[];this.u=[];this.c=[];this.l=[];this.i=[];this.st=[new T.Matrix4()]}
  get m(){return this.st[this.st.length-1]}
  push(x=0,y=0,z=0,ry=0,rx=0,rz=0,s=1){E.set(rx,ry,rz,'YXZ');M.makeRotationFromEuler(E).scale(V.set(s,s,s)).setPosition(x,y,z);this.st.push(this.m.clone().multiply(M));return this}
  pop(){this.st.pop();return this}
  vert(x,y,z,nx,ny,nz,u,v,c,l){V.set(x,y,z).applyMatrix4(this.m);N.set(nx,ny,nz).transformDirection(this.m);this.p.push(V.x,V.y,V.z);this.n.push(N.x,N.y,N.z);this.u.push(u,v);this.c.push(c[0],c[1],c[2]);this.l.push(l);return this.p.length/3-1}
  quad(a,b,c,d,col,l,us=.5,uv){ // ccw corners
    const ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2],vx=d[0]-a[0],vy=d[1]-a[1],vz=d[2]-a[2];let nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx;const m=Math.hypot(nx,ny,nz)||1;nx/=m;ny/=m;nz/=m;
    const U=Math.hypot(ux,uy,uz)*us,W=Math.hypot(vx,vy,vz)*us,q=uv||[[0,0],[U,0],[U,W],[0,W]],o=[a,b,c,d].map((p,i)=>this.vert(p[0],p[1],p[2],nx,ny,nz,q[i][0],q[i][1],col,l));this.i.push(o[0],o[1],o[2],o[0],o[2],o[3])}
  tri(a,b,c,col,l,us=.5){const ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2],vx=c[0]-a[0],vy=c[1]-a[1],vz=c[2]-a[2];let nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx;const m=Math.hypot(nx,ny,nz)||1;const h=Math.abs(ux)>Math.abs(uz)?0:2;
    const o=[a,b,c].map(p=>this.vert(p[0],p[1],p[2],nx/m,ny/m,nz/m,p[h]*us,p[1]*us,col,l));this.i.push(o[0],o[1],o[2])}
  // centred on x/z, sitting on y. opt: {l:layer,c:color,us:uv scale,top:taper}
  box(x,y,z,sx,sy,sz,o={}){const l=LAY[o.l||'stone'],c=col(o.c),us=o.us||.5,a=sx/2,b=sz/2,t=o.top??1,A=a*t,B=b*t,Y=y+sy;if(o.r)this.push(x,0,z,o.r),x=z=0;
    const k=o.ao?c.map(v=>v*.62):c,ox=(x*.37+z*.71+y*.13)*us;
    const f=(p,W,H)=>{const s=p.length;const u=[[ox,y*us],[ox+W*us,y*us],[ox+W*us,(y+H)*us],[ox,(y+H)*us]];const q=o.rv?u.map(e=>[e[1],e[0]]):u;const ux=p[1][0]-p[0][0],uz=p[1][2]-p[0][2],vy=p[3][1]-p[0][1],vx=p[3][0]-p[0][0],vz=p[3][2]-p[0][2],uy=0;let nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy;const m=Math.hypot(nx,ny,nz)||1;
      const id=p.map((e,i)=>this.vert(e[0],e[1],e[2],nx/m,ny/m,nz/m,q[i][0],q[i][1],i<2?k:c,l));this.i.push(id[0],id[1],id[2],id[0],id[2],id[3])};
    f([[x-a,y,z+b],[x+a,y,z+b],[x+A,Y,z+B],[x-A,Y,z+B]],sx,sy);f([[x+a,y,z-b],[x-a,y,z-b],[x-A,Y,z-B],[x+A,Y,z-B]],sx,sy);
    f([[x+a,y,z+b],[x+a,y,z-b],[x+A,Y,z-B],[x+A,Y,z+B]],sz,sy);f([[x-a,y,z-b],[x-a,y,z+b],[x-A,Y,z+B],[x-A,Y,z-B]],sz,sy);
    if(t>0)this.quad([x-A,Y,z+B],[x+A,Y,z+B],[x+A,Y,z-B],[x-A,Y,z-B],c,l,us);if(!o.nb)this.quad([x-a,y,z-b],[x+a,y,z-b],[x+a,y,z+b],[x-a,y,z+b],k,l,us);if(o.r)this.pop()}
  // beam between two points
  beam(a,b,w,o={}){const d=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],L=Math.hypot(...d),ry=Math.atan2(d[0],d[2]),rx=Math.acos(Math.max(-1,Math.min(1,d[1]/L)));this.push(a[0],a[1],a[2],ry,rx);this.box(0,0,0,w,L,o.w2||w,{l:'plank',us:.7,...o});this.pop()}
  cyl(x,y,z,r0,r1,h,o={}){const n=o.n||10,l=LAY[o.l||'stone'],c=col(o.c),us=o.us||.5,k=o.ao?c.map(v=>v*.6):c;const ur=Math.max(1,Math.round(TAUr*Math.max(r0,r1)*us)),sl=(r0-r1)/h;let p0,p1;
    for(let i=0;i<=n;i++){const a=i/n*Math.PI*2+(o.ph||0),s=Math.sin(a),q=Math.cos(a);const v0=this.vert(x+s*r0,y,z+q*r0,s,sl,q,i/n*ur,y*us,k,l),v1=this.vert(x+s*r1,y+h,z+q*r1,s,sl,q,i/n*ur,(y+h)*us,c,l);if(i)this.i.push(p0,v0,v1,p0,v1,p1);p0=v0;p1=v1}
    if(r1>.01&&!o.nocap){const m=this.vert(x,y+h,z,0,1,0,0,0,c,l);let q;for(let i=0;i<=n;i++){const a=i/n*Math.PI*2+(o.ph||0),e=this.vert(x+Math.sin(a)*r1,y+h,z+Math.cos(a)*r1,0,1,0,Math.sin(a)*r1*us,Math.cos(a)*r1*us,c,l);if(i)this.i.push(m,q,e);q=e}}}
  // tube through points with radii: bones, branches, tentacles
  tube(pts,rad,o={}){const n=o.n||6,l=LAY[o.l||'bark'],c=col(o.c),us=o.us||.5;let prev=null,len=0;const up=new T.Vector3(),d=new T.Vector3(),s=new T.Vector3(),t=new T.Vector3();
    for(let i=0;i<pts.length;i++){const a=pts[Math.max(0,i-1)],b=pts[Math.min(pts.length-1,i+1)];d.set(b[0]-a[0],b[1]-a[1],b[2]-a[2]).normalize();if(i)len+=Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1],pts[i][2]-pts[i-1][2]);
      if(!i)up.set(Math.abs(d.y)>.9?1:0,Math.abs(d.y)>.9?0:1,0);s.crossVectors(d,up).normalize();up.crossVectors(s,d).normalize();const r=rad[i],ring=[];
      for(let k=0;k<=n;k++){const a=k/n*Math.PI*2,x=Math.cos(a),y=Math.sin(a);t.copy(s).multiplyScalar(x).addScaledVector(up,y);ring.push(this.vert(pts[i][0]+t.x*r,pts[i][1]+t.y*r,pts[i][2]+t.z*r,t.x,t.y,t.z,k/n*(o.ur||1),len*us,c,l))}
      if(prev)for(let k=0;k<n;k++)this.i.push(prev[k],ring[k+1],prev[k+1],prev[k],ring[k],ring[k+1]);prev=ring}}
  rock(x,y,z,r,o={}){const g=ico(o.d??1),l=LAY[o.l||'rock'],c=col(o.c),R=RNG(o.seed||Math.floor(x*91+z*37)+5),sy=o.sy||.8,a=R()*9,f=1.7;const off=[R()*50,R()*50,R()*50],base=this.p.length/3;
    for(let i=0;i<g.v.length;i++){const p=g.v[i],q=1+(Math.sin(p[0]*2.3*f+off[0])*Math.cos(p[1]*2.9+off[1])+Math.sin(p[2]*3.1*f+off[2]))*.17*(o.rough||1);this.vert(x+p[0]*r*q,y+p[1]*r*q*sy,z+p[2]*r*q,p[0],p[1]/sy,p[2],(p[0]+p[1]*.4)*r*.35+a,(p[2]+p[1]*.7)*r*.35,c,l)}
    for(const t of g.f)this.i.push(base+t[0],base+t[1],base+t[2])}
  glow(x,y,z,s,c='#ffb45a',sy){this.box(x,y,z,s,sy||s,s,{l:'glow',c})}
  build(){const g=new T.BufferGeometry(),F=(a,n)=>new T.Float32BufferAttribute(a,n);g.setAttribute('position',F(this.p,3));g.setAttribute('normal',F(this.n,3));g.setAttribute('uvw',F(this.u,2));g.setAttribute('color',F(this.c,3));g.setAttribute('lay',F(this.l,1));g.setIndex(this.i);g.computeBoundingSphere();return g}
  mesh(mat=matWorld){const m=new T.Mesh(this.build(),mat);m.castShadow=m.receiveShadow=true;m.matrixAutoUpdate=false;return m}
}
const TAUr=6.283;const cc=new Map();
export const col=c=>{if(!c)return[1,1,1];if(Array.isArray(c))return c;let a=cc.get(c);if(!a){Cc.set(c);cc.set(c,a=[Cc.r*2.2,Cc.g*2.2,Cc.b*2.2])}return a};
const icoC={};function ico(d){if(icoC[d])return icoC[d];const g=new T.IcosahedronGeometry(1,d),p=g.attributes.position,v=[],f=[],m=new Map();for(let i=0;i<p.count;i++){const k=[p.getX(i),p.getY(i),p.getZ(i)].map(e=>e.toFixed(3)).join();if(!m.has(k)){m.set(k,v.length);v.push([p.getX(i),p.getY(i),p.getZ(i)])}const id=m.get(k);if(i%3===0)f.push([]);f[f.length-1].push(id)}return icoC[d]={v,f}}
