// Sculpts smooth skinned meshes from simple primitives (signed distance fields + surface nets). No THREE dependency: runs in a worker.
function local(p,x,y,z){let X=x-p.a[0],Y=y-p.a[1],Z=z-p.a[2];const R=p.R;return R?[R[0]*X+R[3]*Y+R[6]*Z,R[1]*X+R[4]*Y+R[7]*Z,R[2]*X+R[5]*Y+R[8]*Z]:[X,Y,Z]}
function dist(p,x,y,z){
  if(p.t==='cap'){const a=p.a,b=p.b2,bx=b[0]-a[0],by=b[1]-a[1],bz=b[2]-a[2],px=x-a[0],py=y-a[1],pz=z-a[2];let h=(px*bx+py*by+pz*bz)/(bx*bx+by*by+bz*bz||1);h=h<0?0:h>1?1:h;const dx=px-bx*h,dy=py-by*h,dz=pz-bz*h;return Math.sqrt(dx*dx+dy*dy+dz*dz)-(p.r0+(p.r1-p.r0)*h)}
  const q=local(p,x,y,z),s=p.s;
  if(p.t==='ell'){const a=q[0]/s[0],b=q[1]/s[1],c=q[2]/s[2],k0=Math.sqrt(a*a+b*b+c*c);if(k0<1e-4)return-Math.min(...s);const e=a/s[0],f=b/s[1],g=c/s[2];return k0*(k0-1)/Math.sqrt(e*e+f*f+g*g)}
  const r=p.rd,a=Math.abs(q[0])-s[0]+r,b=Math.abs(q[1])-s[1]+r,c=Math.abs(q[2])-s[2]+r;return Math.hypot(Math.max(a,0),Math.max(b,0),Math.max(c,0))+Math.min(Math.max(a,b,c),0)-r}
function rotM(r){const[a,b,c]=r.map(Math.cos),[d,e,f]=r.map(Math.sin);// XYZ euler, row-major
  return[b*c,-b*f,e,a*f+d*e*c,a*c-d*e*f,-d*b,d*f-a*e*c,d*c+a*e*f,a*b]}
function bounds(p){if(p.t==='cap'){const r=Math.max(p.r0,p.r1);return[0,1,2].map(i=>Math.min(p.a[i],p.b2[i])-r).concat([0,1,2].map(i=>Math.max(p.a[i],p.b2[i])+r))}
  const m=p.R?Math.hypot(...p.s):0,s=p.R?[m,m,m]:p.s;return[0,1,2].map(i=>p.a[i]-s[i]).concat([0,1,2].map(i=>p.a[i]+s[i]))}
export function sculpt(def,cellScale=1){
  const P=[],N=[],C=[],M=[],SI=[],SW=[],I=[];
  for(const g of def.groups){const ps=g.prims,h=g.cell*cellScale,lo=[1e9,1e9,1e9],hi=[-1e9,-1e9,-1e9];if(!ps.length)continue;
    for(const p of ps){if(p.rot)p.R=rotM(p.rot);p.bb=bounds(p);if(!p.neg)for(let i=0;i<3;i++){lo[i]=Math.min(lo[i],p.bb[i]);hi[i]=Math.max(hi[i],p.bb[i+3])}}
    const pad=h*2.5+(g.noise?g.noise[0]:0),o=lo.map(v=>v-pad),n=hi.map((v,i)=>Math.ceil((v+pad-o[i])/h)+1),[nx,ny,nz]=n,F=new Float32Array(nx*ny*nz).fill(9);
    for(const p of ps){const k=p.k??.05,e=k+h*2.2,a=[0,1,2].map(i=>Math.max(0,Math.floor((p.bb[i]-e-o[i])/h))),b=[0,1,2].map(i=>Math.min(n[i]-1,Math.ceil((p.bb[i+3]+e-o[i])/h)));
      for(let z=a[2];z<=b[2];z++)for(let y=a[1];y<=b[1];y++){let q=(z*ny+y)*nx+a[0];for(let x=a[0];x<=b[0];x++,q++){let d=dist(p,o[0]+x*h,o[1]+y*h,o[2]+z*h),f=F[q];
        if(p.neg){d=-d;const t=Math.max(k-Math.abs(f-d),0);F[q]=Math.max(f,d)+(k?t*t/(4*k):0)}else{const t=Math.max(k-Math.abs(f-d),0);F[q]=Math.min(f,d)-(k?t*t/(4*k):0)}}}}
    if(g.noise){const[am,fr]=g.noise;for(let z=0,q=0;z<nz;z++)for(let y=0;y<ny;y++)for(let x=0;x<nx;x++,q++)if(F[q]<1){const X=(o[0]+x*h)*fr,Y=(o[1]+y*h)*fr,Z=(o[2]+z*h)*fr;F[q]+=am*(Math.sin(X+1.3*Math.sin(Z*.7))*Math.cos(Y*1.1+Math.sin(X*.8))+.5*Math.sin(Z*2.1+Y*1.7)*Math.cos(X*2.3))}}
    if(!(nx*ny*nz<4e6))continue;const vid=new Int32Array(nx*ny*nz).fill(-1),sx=1,sy=nx,sz=nx*ny;
    for(let z=0;z<nz-1;z++)for(let y=0;y<ny-1;y++)for(let x=0;x<nx-1;x++){const q=(z*ny+y)*nx+x;const f=[F[q],F[q+1],F[q+sy],F[q+sy+1],F[q+sz],F[q+sz+1],F[q+sz+sy],F[q+sz+sy+1]];let m=0;for(let i=0;i<8;i++)if(f[i]<0)m|=1<<i;if(m===0||m===255)continue;
      let X=0,Y=0,Z=0,c=0;for(let i=0;i<8;i++)for(let b=0;b<3;b++){const j=i|(1<<b);if(j===i)continue;if((f[i]<0)!==(f[j]<0)){const t=f[i]/(f[i]-f[j]);X+=(i&1)+(b===0?t:0);Y+=((i>>1)&1)+(b===1?t:0);Z+=(i>>2)+(b===2?t:0);c++}}
      X=o[0]+(x+X/c)*h;Y=o[1]+(y+Y/c)*h;Z=o[2]+(z+Z/c)*h;
      let gx=f[1]+f[3]+f[5]+f[7]-f[0]-f[2]-f[4]-f[6],gy=f[2]+f[3]+f[6]+f[7]-f[0]-f[1]-f[4]-f[5],gz=f[4]+f[5]+f[6]+f[7]-f[0]-f[1]-f[2]-f[3];const l=Math.hypot(gx,gy,gz)||1;
      vid[q]=P.length/3;P.push(X,Y,Z);N.push(gx/l,gy/l,gz/l);
      let cr=0,cg=0,cb=0,cm=0,co=0,ce=0,cw=0;const bw={};
      for(const p of ps){const bb=p.bb;if(X<bb[0]-.12||Y<bb[1]-.12||Z<bb[2]-.12||X>bb[3]+.12||Y>bb[4]+.12||Z>bb[5]+.12)continue;let d=dist(p,X,Y,Z);if(p.neg){if(p.c&&Math.abs(d)<h){const w=8e6;cr+=p.c[0]*w;cg+=p.c[1]*w;cb+=p.c[2]*w;co+=.95*w;cw+=w}continue}d=Math.max(d,0);
        const w=1/Math.pow(d+.0025,4);cr+=p.c[0]*w;cg+=p.c[1]*w;cb+=p.c[2]*w;cm+=(p.m||0)*w;co+=(p.ro??.85)*w;ce+=(p.gl||0)*w;cw+=w;const s=1/Math.pow(d+.02,2.6);bw[p.b]=(bw[p.b]||0)+s}
      if(!cw){cw=1;cr=cg=cb=.3;co=.9;bw[ps[0].b]=1}
      if(!Object.keys(bw).length)bw[ps[0].b]=1;
      C.push(cr/cw,cg/cw,cb/cw);M.push(cm/cw,co/cw,ce/cw);const e=Object.entries(bw).sort((a,b)=>b[1]-a[1]).slice(0,4),t=e.reduce((s,v)=>s+v[1],0);for(let i=0;i<4;i++){SI.push(e[i]?+e[i][0]:0);SW.push(e[i]?e[i][1]/t:0)}}
    for(let z=1;z<nz-1;z++)for(let y=1;y<ny-1;y++)for(let x=1;x<nx-1;x++){const q=(z*ny+y)*nx+x,s=F[q]<0;
      const qd=(a,b,c,d,fl)=>{if(a<0||b<0||c<0||d<0)return;fl?I.push(a,b,c,a,c,d):I.push(a,c,b,a,d,c)};
      if(s!==F[q+1]<0)qd(vid[q-sy-sz],vid[q-sz],vid[q],vid[q-sy],s);
      if(s!==F[q+sy]<0)qd(vid[q-sx-sz],vid[q-sx],vid[q],vid[q-sz],s);
      if(s!==F[q+sz]<0)qd(vid[q-sx-sy],vid[q-sy],vid[q],vid[q-sx],s)}
  }
  return{p:new Float32Array(P),n:new Float32Array(N),c:new Float32Array(C),m:new Float32Array(M),si:new Uint8Array(SI),sw:new Float32Array(SW),i:P.length/3>65535?new Uint32Array(I):new Uint16Array(I)}}
if(typeof WorkerGlobalScope!=='undefined'&&self instanceof WorkerGlobalScope)self.onmessage=e=>{const r=sculpt(e.data.def,e.data.cs);self.postMessage({id:e.data.id,r},[r.p.buffer,r.n.buffer,r.c.buffer,r.m.buffer,r.si.buffer,r.sw.buffer,r.i.buffer])};
