// Renderer, post-processing, mist, sky, sun/moon, water, shared materials and light pool.
import * as T from 'three';
import {G,clamp,lerp,smooth,damp} from './util.js';
import {D,MW,MH,HW,HH,CELL} from './world.js';
export const PRESETS={
  low:{dpr:1,view:270,grass:0,shadow:0,lights:2,bloom:0,msaa:0,near:34,far:210,tex:256,bump:0,cell:.034},
  med:{dpr:1.5,view:420,grass:26,shadow:1024,lights:4,bloom:1,msaa:2,near:58,far:360,tex:512,bump:0,cell:.028},
  high:{dpr:2,view:650,grass:46,shadow:2048,lights:6,bloom:1,msaa:4,near:95,far:560,tex:512,bump:1,cell:.023}};
// The mist: distance haze plus a low-lying layer that thickens near sea level.
// We re-purpose THREE.Fog: near = haze density, far = low mist density.
T.ShaderChunk.fog_pars_vertex='#ifdef USE_FOG\nvarying vec3 vFW;\n#endif';
T.ShaderChunk.fog_vertex='#ifdef USE_FOG\nvFW=cameraPosition+transpose(mat3(viewMatrix))*mvPosition.xyz;\n#endif';
T.ShaderChunk.fog_pars_fragment='#ifdef USE_FOG\nuniform vec3 fogColor;uniform float fogNear;uniform float fogFar;varying vec3 vFW;\n#endif';
T.ShaderChunk.fog_fragment=`#ifdef USE_FOG
{float fd=distance(vFW,cameraPosition);float hz=1.-exp(-pow(fd*fogNear,1.35));
float yy=max(0.,mix(vFW.y,cameraPosition.y,.35)-1.);float lm=1.-exp(-fd*fogFar*exp(-yy*.09));
gl_FragColor.rgb=mix(gl_FragColor.rgb,fogColor,clamp(1.-(1.-hz)*(1.-lm),0.,1.));}
#endif`;
export let renderer,scene,camera,Q=PRESETS.med,texArr,atlas;
export const sun=new T.DirectionalLight(0xffffff,1),hemi=new T.HemisphereLight(0x8899aa,0x222018,1);
export const U={time:{value:0},arr:{value:null},sA:{value:null},sB:{value:null},wind:{value:1},bump:{value:0}};
const LAYERS=['00_grass','01_forest','02_rock','03_sand','04_ash','05_mud','06_dirt','07_cobble','08_plaster','09_planks','10_stonewall','11_slate','12_bark','13_flag','14_snow','15_cloth'];
export const LAY={grass:0,forest:1,rock:2,sand:3,ash:4,mud:5,dirt:6,cobble:7,plaster:8,plank:9,stone:10,slate:11,bark:12,flag:13,snow:14,cloth:15,glow:16};
const img=src=>new Promise((ok,no)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=no;i.src=src});
let rt,bA,bB,bC,bD,quad,qScene,qCam,mComp,mPre,mBlur,resScale=1,frameAcc=0,frameN=0;
export function initRenderer(){
  renderer=new T.WebGLRenderer({antialias:false,powerPreference:'high-performance'});
  renderer.shadowMap.type=T.PCFShadowMap;document.getElementById('view').append(renderer.domElement);
  scene=new T.Scene();camera=new T.PerspectiveCamera(62,1,.12,2600);scene.add(camera);
  scene.fog=new T.Fog(0x8899a0,.004,.004);scene.add(sun,sun.target,hemi);
  qScene=new T.Scene();qCam=new T.OrthographicCamera(-1,1,1,-1,0,1);
  quad=new T.Mesh(new T.BufferGeometry(),null);quad.frustumCulled=false;
  quad.geometry.setAttribute('position',new T.BufferAttribute(new Float32Array([-1,-1,0,3,-1,0,-1,3,0]),3));qScene.add(quad);
  const vs='varying vec2 v;void main(){v=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}';
  const mk=(fs,u)=>new T.ShaderMaterial({vertexShader:vs,fragmentShader:'varying vec2 v;'+fs,uniforms:u,depthTest:false,depthWrite:false});
  mPre=mk('uniform sampler2D t;uniform vec2 px;void main(){vec3 c=vec3(0.);for(int i=0;i<4;i++){vec2 o=vec2(i%2,i/2)*2.-1.;c+=min(texture2D(t,v+o*px).rgb,vec3(7.));}c*=.25;float l=max(c.r,max(c.g,c.b));gl_FragColor=vec4(c*smoothstep(.75,1.8,l),1.);}',{t:{value:null},px:{value:new T.Vector2()}});
  mBlur=mk('uniform sampler2D t;uniform vec2 d;void main(){vec3 c=texture2D(t,v).rgb*.227;c+=(texture2D(t,v+d*1.385).rgb+texture2D(t,v-d*1.385).rgb)*.316;c+=(texture2D(t,v+d*3.23).rgb+texture2D(t,v-d*3.23).rgb)*.0703;gl_FragColor=vec4(c,1.);}',{t:{value:null},d:{value:new T.Vector2()}});
  mComp=mk(`uniform sampler2D t,b1,b2;uniform float bl,ex,vg,tm,sat,hurt,fade;uniform vec3 tint;
  vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
  void main(){vec3 c=texture2D(t,v).rgb;if(bl>0.)c+=(texture2D(b1,v).rgb*.55+texture2D(b2,v).rgb*.75)*bl;
  c=aces(c*ex*tint);float l=dot(c,vec3(.3,.59,.11));c=mix(vec3(l),c,sat);c=mix(c,c*vec3(.93,1.02,1.06),1.-smoothstep(0.,.45,l));
  vec2 q=v-.5;float r=dot(q,q);c*=1.-r*vg;c=mix(c,vec3(.35,.02,.02),hurt*smoothstep(.08,.5,r));
  c=mix(c*12.92,1.055*pow(c,vec3(1./2.4))-.055,step(.0031308,c));
  c+=(fract(sin(dot(v*vec2(913.,717.)+tm,vec2(12.9898,78.233)))*43758.5)-.5)*.022;gl_FragColor=vec4(c*fade,1.);}`,
  {t:{value:null},b1:{value:null},b2:{value:null},bl:{value:.8},ex:{value:1},vg:{value:.75},tm:{value:0},sat:{value:.95},hurt:{value:0},fade:{value:1},tint:{value:new T.Color(1,1,1)}});
  addEventListener('resize',resize);
}
export const comp=()=>mComp.uniforms;
export async function loadTextures(){
  const n=Q.tex,data=new Uint8Array(n*n*4*16),cv=document.createElement('canvas');cv.width=cv.height=n;const cx=cv.getContext('2d',{willReadFrequently:true});
  const ims=await Promise.all(LAYERS.map(l=>img('assets/tex/'+l+'.webp')));
  ims.forEach((im,i)=>{cx.drawImage(im,0,0,n,n);data.set(cx.getImageData(0,0,n,n).data,i*n*n*4)});
  texArr=new T.DataArrayTexture(data,n,n,16);texArr.wrapS=texArr.wrapT=T.RepeatWrapping;texArr.magFilter=T.LinearFilter;texArr.minFilter=T.LinearMipmapLinearFilter;
  texArr.generateMipmaps=true;texArr.colorSpace=T.SRGBColorSpace;texArr.anisotropy=Q===PRESETS.low?2:4;texArr.needsUpdate=true;U.arr.value=texArr;
  atlas=new T.Texture(await img('assets/tex/foliage.png'));atlas.colorSpace=T.SRGBColorSpace;atlas.needsUpdate=true;atlas.anisotropy=2;
  const sp=a=>{const t=new T.DataTexture(a,HW,HH);t.magFilter=t.minFilter=T.LinearFilter;t.needsUpdate=true;return t};
  U.sA.value=sp(D.a);U.sB.value=sp(D.b);
}
// ---- Materials
const BUMP=`vec3 bmp(vec3 P,vec3 N,vec2 dH,float fd){vec3 sx=dFdx(P),sy=dFdy(P),r1=cross(sy,N),r2=cross(N,sx);float d=dot(sx,r1)*fd;vec3 g=sign(d)*(dH.x*r1+dH.y*r2);return normalize(abs(d)*N-g);}`;
export let matWorld,matTerrain,matChar,matMetal,matPlant,matBark,matGhost;
const extend=(m,fn,key)=>{m.onBeforeCompile=s=>{Object.assign(s.uniforms,{uT:U.time,tArr:U.arr,sA:U.sA,sB:U.sB,uW:U.wind,uB:U.bump});fn(s)};m.customProgramCacheKey=()=>key;return m};
const rep=(s,k,pairs)=>{for(const[a,b]of pairs)s[k]=s[k].replace(a,b)};
export const matWorldOpts={};
export function makeMaterials(){
  const Std=T.MeshStandardMaterial;U.bump.value=Q.bump;const B=Q.bump?'#define BMP\n':'';
  matWorld=extend(new Std({vertexColors:true,roughness:.92,metalness:0}),s=>{
    rep(s,'vertexShader',[['#include <common>','#include <common>\nattribute float lay;attribute vec2 uvw;varying float vL;varying vec2 vU;'],['#include <begin_vertex>','#include <begin_vertex>\nvL=lay;vU=uvw;']]);
    rep(s,'fragmentShader',[['#include <common>','#include <common>\n'+B+'precision highp sampler2DArray;uniform sampler2DArray tArr;uniform float uT;varying float vL;varying vec2 vU;vec2 gDH;'+BUMP],
      ['#include <map_fragment>',`float ly=floor(vL+.5);vec4 tx=ly>15.5?vec4(1.):texture(tArr,vec3(vU,ly));diffuseColor.rgb*=tx.rgb*(ly>15.5?.2:1.);
      #ifdef BMP
      if(ly<15.5){float b0=dot(tx.rgb,vec3(.4));gDH=vec2(dot(texture(tArr,vec3(vU+dFdx(vU),ly)).rgb,vec3(.4))-b0,dot(texture(tArr,vec3(vU+dFdy(vU),ly)).rgb,vec3(.4))-b0)*.09;}
      #endif`],
      ['#include <normal_fragment_maps>','#ifdef BMP\nif(ly<15.5)normal=bmp(-vViewPosition,normal,gDH,faceDirection);\n#endif'],
      ['#include <roughnessmap_fragment>','float roughnessFactor=roughness-(1.-tx.g)*.18;'],
      ['#include <emissivemap_fragment>','if(ly>15.5)totalEmissiveRadiance+=vColor.rgb*(2.6+.35*sin(uT*7.+vU.x*9.)+.2*sin(uT*17.3+vU.y*5.));']]);
  },'world'+Q.bump);
  matTerrain=extend(new Std({roughness:.96,metalness:0}),s=>{
    rep(s,'vertexShader',[['#include <common>','#include <common>\nvarying vec3 vWp;varying float vNy;'],['#include <begin_vertex>','#include <begin_vertex>\nvWp=(modelMatrix*vec4(position,1.)).xyz;vNy=normal.y;']]);
    rep(s,'fragmentShader',[['#include <common>','#include <common>\n'+B+`precision highp sampler2DArray;uniform sampler2DArray tArr;uniform sampler2D sA,sB;uniform float uT;varying vec3 vWp;varying float vNy;vec2 gDH;float gLava;float gWet;vec2 dX,dY;`+BUMP+`
      vec3 L(float i,vec2 u){return textureGrad(tArr,vec3(u,i),dX,dY).rgb;}
      vec3 mx(vec3 c,float w,float i,vec2 u,inout float n){if(w<.03)return c;vec3 t=L(i,u);float q=clamp((w-.5)*2.6+.5+(dot(t,vec3(.6))-.3)*.9+(n-.5)*.7,0.,1.)*smoothstep(.03,.15,w);return mix(c,t,q);}`],
      ['#include <map_fragment>',`vec2 wp=vWp.xz;vec2 u=wp*.21;dX=dFdx(u);dY=dFdy(u);
      vec2 su=(wp/3.2+vec2(672.5,378.5))/vec2(1344.,756.);float n=texture(tArr,vec3(wp*.043,14.)).g;su+=(vec2(n,texture(tArr,vec3(wp.yx*.051,14.)).g)-.35)*vec2(.0022,.0038);
      vec4 a=texture2D(sA,su),b=texture2D(sB,su);n=clamp(n*1.5,0.,1.);
      vec3 c=L(0.,u);vec3 far=texture(tArr,vec3(u*.17,0.)).rgb;c=mix(c,far,.35)*mix(vec3(.72,.8,.7),vec3(1.16,1.06,.86),n);
      float ro=1.-smoothstep(.70,.86,vNy+(n-.5)*.09);float y=vWp.y+n*1.2;
      c=mx(c,a.g,1.,u,n);c=mx(c,a.b,4.,u,n);c=mx(c,a.a,5.,u,n);c=mx(c,(1.-smoothstep(1.,2.6,y))*(1.-a.a),3.,u,n);
      c=mx(c,a.r,6.,u,n);c=mx(c,b.r,7.,u*1.7,n);
      if(ro>.03){vec2 v2=abs(dFdx(vWp.x))+abs(dFdy(vWp.x))>abs(dFdx(vWp.z))+abs(dFdy(vWp.z))?vec2(vWp.x,vWp.y):vec2(vWp.z,vWp.y);vec3 rk=mix(texture(tArr,vec3(wp*.12,2.)).rgb,texture(tArr,vec3(v2*.12,2.)).rgb,clamp((1.-vNy)*2.,0.,1.));c=mix(c,rk*mix(1.,.45,a.b),ro);}
      c=mx(c,smoothstep(78.,112.,y)*smoothstep(.5,.75,vNy)*(1.-a.b),14.,u,n);
      gWet=(1.-smoothstep(.1,1.1,vWp.y));c*=1.-.45*gWet;gLava=b.a*smoothstep(.25,.7,texture(tArr,vec3(wp*.05+uT*.004,4.)).r*2.2+b.a*.4);
      diffuseColor.rgb=c;float h0=dot(c,vec3(.5));
      #ifdef BMP
      gDH=vec2(dFdx(h0),dFdy(h0))*.22;
      #endif`],
      ['#include <normal_fragment_maps>','#ifdef BMP\nnormal=bmp(-vViewPosition,normal,gDH,faceDirection);\n#endif'],
      ['#include <roughnessmap_fragment>','float roughnessFactor=roughness-gWet*.5;'],
      ['#include <emissivemap_fragment>','totalEmissiveRadiance+=vec3(3.4,.75,.08)*gLava*(.8+.2*sin(uT*.9+vWp.x*.2));']]);
  },'terrain'+Q.bump);
  const charFn=ghost=>s=>{
    rep(s,'vertexShader',[['#include <common>','#include <common>\nattribute vec3 mrg;varying vec3 vM;varying vec3 vB;varying vec3 vBn;uniform float uT;'],['#include <begin_vertex>',`#include <begin_vertex>\nvM=mrg;vB=position;vBn=normal;${ghost?'transformed.x+=sin(uT*2.+position.y*4.)*.03*smoothstep(1.2,0.,position.y);':''}`]]);
    rep(s,'fragmentShader',[['#include <common>','#include <common>\nprecision highp sampler2DArray;uniform sampler2DArray tArr;uniform float uT;varying vec3 vM;varying vec3 vB;varying vec3 vBn;uniform float uFlash;uniform vec3 uGlow;uniform float uDis;'],
      ['#include <map_fragment>',`vec3 an=abs(vBn);vec2 cu=an.z>an.x&&an.z>an.y?vB.xy:an.x>an.y?vB.zy:vB.xz;float cl=texture(tArr,vec3(cu*2.6,15.)).g*2.;float gr=texture(tArr,vec3(cu*.9,14.)).g;
      diffuseColor.rgb*=mix(cl,.72+gr*.75,.45+vM.x*.4);float dn=texture(tArr,vec3(cu*.7,14.)).g;if(uDis>0.&&dn<uDis*.75)discard;`],
      ['#include <roughnessmap_fragment>','float roughnessFactor=clamp(vM.y+(.4-gr)*.35,.08,1.);'],['#include <metalnessmap_fragment>','float metalnessFactor=vM.x;'],
      ['#include <emissivemap_fragment>',`totalEmissiveRadiance+=diffuseColor.rgb*(.05+.12*pow(1.-abs(dot(normalize(vViewPosition),normal)),2.));totalEmissiveRadiance+=vColor.rgb*vM.z*4.+uFlash*vec3(.9,.75,.6)+uGlow*pow(1.-abs(dot(normalize(vViewPosition),normal)),2.)*1.6;if(uDis>0.&&dn<uDis*.75+.05)totalEmissiveRadiance+=vec3(.3,1.2,1.3)*2.;${ghost?'diffuseColor.a*=.45+.5*pow(1.-abs(dot(normalize(vViewPosition),normal)),1.5);diffuseColor.a*=smoothstep(-.1,.9,vB.y);':''}`]]);
  };
  // each creature clones its material so hit-flash / dissolve are individual
  matChar=()=>charMat(new Std({vertexColors:true}),charFn(0),'char');
  matGhost=()=>charMat(new Std({vertexColors:true,transparent:true,depthWrite:true}),charFn(1),'ghost');
  matMetal=new Std({vertexColors:true,metalness:.8,roughness:.36});
  const wind=k=>s=>{s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nuniform float uT,uW;'+k[0]).replace('#include <project_vertex>',k[1]+'\n#include <project_vertex>')};
  matPlant=extend(new T.MeshLambertMaterial({map:atlas,alphaTest:.42,side:T.DoubleSide,vertexColors:true}),s=>{wind(['','float wA=color.a;vec3 ip=vec3(instanceMatrix[3].xyz);transformed.xz+=wA*uW*vec2(sin(uT*1.4+ip.x*.35+position.y),cos(uT*1.1+ip.z*.3))*.09;'])(s);
    s.fragmentShader=s.fragmentShader.replace('#include <color_fragment>','diffuseColor.rgb*=vColor.rgb;').replace('#include <normal_fragment_begin>','vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;')},'plant');
  matBark=extend(new T.MeshLambertMaterial({vertexColors:true}),s=>{
    rep(s,'vertexShader',[['#include <common>','#include <common>\nattribute float lay;attribute vec2 uvw;varying float vL;varying vec2 vU;'],['#include <begin_vertex>','#include <begin_vertex>\nvL=lay;vU=uvw;']]);
    rep(s,'fragmentShader',[['#include <common>','#include <common>\nprecision highp sampler2DArray;uniform sampler2DArray tArr;varying float vL;varying vec2 vU;'],['#include <map_fragment>','diffuseColor.rgb*=texture(tArr,vec3(vU,floor(vL+.5))).rgb;']]);},'bark');
}
function charMat(m,fn,key){const u={uFlash:{value:0},uGlow:{value:new T.Color(0,0,0)},uDis:{value:0}};extend(m,s=>{Object.assign(s.uniforms,u);fn(s)},key);m.u=u;return m}
// ---- Sky, mood and time of day
let dome,water;
const sky={top:new T.Color(),hor:new T.Color(),sunD:new T.Vector3(0,1,0),stars:{value:0},glow:new T.Color(),clear:{value:0}};
export function makeSky(){
  dome=new T.Mesh(new T.SphereGeometry(1,24,16),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,depthTest:false,uniforms:{top:{value:sky.top},hor:{value:sky.hor},sd:{value:sky.sunD},st:sky.stars,gl:{value:sky.glow},t:U.time,clr:sky.clear,tArr:U.arr},
    vertexShader:'varying vec3 d;void main(){d=position;vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.);gl_Position=p.xyww;}',
    fragmentShader:`precision highp sampler2DArray;uniform sampler2DArray tArr;varying vec3 d;uniform vec3 top,hor,sd,gl;uniform float st,t,clr;float N(vec2 p){return texture(tArr,vec3(p,14.)).g;}
    float h3(vec3 p){return fract(sin(dot(p,vec3(12.99,78.2,37.7)))*43758.5);}
    void main(){vec3 n=normalize(d);float y=max(n.y,0.);vec3 c=mix(hor,top,pow(smoothstep(0.,.75,y),.7));
    float s=max(dot(n,sd),0.);vec2 q=n.xz/(n.y+.18);float cl=N(q*.045+t*.0011)*.6+N(q*.11-t*.0017)*.4;cl=smoothstep(.28,.62,cl)*smoothstep(0.,.25,n.y);
    float disc=smoothstep(.9994,.99965,s);c+=gl*(pow(s,350.)*.6+pow(s,28.)*.28+pow(s,5.)*.13);
    vec3 g=floor(n*190.);float sr=h3(g);c+=st*step(.9975,sr)*smoothstep(.45,.0,length(fract(n*190.)-.5))*(.5+.5*sin(t*2.+sr*900.))*(1.-cl)*smoothstep(.05,.4,y)*.8;
    c+=gl*disc*(4.+st*1.)*(1.-cl*.85*(1.-clr*.7));c=mix(c,mix(hor,top,.25)*(1.05+.5*pow(s,6.))+gl*pow(s,12.)*.25,cl*.75);gl_FragColor=vec4(c,1.);}`}));
  dome.frustumCulled=false;dome.renderOrder=-10;scene.add(dome);
  // depth texture for shoreline blending
  const dt=new Uint8Array(HW*HH);for(let y=0;y<HH;y++)for(let x=0;x<HW;x++)dt[y*HW+x]=clamp((6-D.h[y*2*MW+x*2])/12)*255;
  const dtx=new T.DataTexture(dt,HW,HH,T.RedFormat);dtx.magFilter=dtx.minFilter=T.LinearFilter;dtx.needsUpdate=true;
  const wm=new T.ShaderMaterial({transparent:true,fog:true,uniforms:T.UniformsUtils.merge([T.UniformsLib.fog,{t:{value:0},dt:{value:null},hor:{value:new T.Color()},top:{value:new T.Color()},sd:{value:new T.Vector3()},gl:{value:new T.Color()},tArr:{value:null}}]),
    vertexShader:'#include <fog_pars_vertex>\nvarying vec3 w;void main(){vec4 mvPosition=modelViewMatrix*vec4(position,1.);w=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*mvPosition;\n#include <fog_vertex>\n}',
    fragmentShader:`precision highp sampler2DArray;uniform sampler2DArray tArr;uniform sampler2D dt;uniform float t;uniform vec3 hor,top,sd,gl;varying vec3 w;\n#include <fog_pars_fragment>\n
    float h(vec2 p){return texture(tArr,vec3(p*.035+t*vec2(.006,.004),14.)).g+.6*texture(tArr,vec3(p.yx*.09-t*vec2(.009,.007),14.)).g+.3*texture(tArr,vec3(p*.31+t*vec2(-.012,.02),14.)).g;}
    void main(){vec2 p=w.xz;float dd=distance(w,cameraPosition);float e=.12+dd*.004;float a=h(p);float k=2.2/(1.+dd*.012);vec3 n=normalize(vec3((a-h(p+vec2(e,0.)))*k*.28/e*.12,1.,(a-h(p+vec2(0.,e)))*k*.28/e*.12));
    vec3 V=normalize(cameraPosition-w);float f=.03+.97*pow(1.-max(dot(n,V),0.),5.);vec3 R=reflect(-V,n);vec3 sk=mix(hor,top,pow(max(R.y,0.),.6));
    float dep=(texture2D(dt,(p/3.2+vec2(672.5,378.5))/vec2(1344.,756.)).r*12.-6.);float q=smoothstep(-.1,2.2,dep);
    vec3 deep=top*.16+vec3(.004,.016,.018);vec3 c=mix(deep*1.6,deep,q);c=mix(c,sk,clamp(f,0.,1.)*.85);c+=gl*pow(max(dot(R,sd),0.),220.)*1.6;
    float fo=smoothstep(.75,.0,abs(dep-.25-.25*sin(t*.7+a*5.)))*smoothstep(.75,1.05,a);c=mix(c,hor*1.15+.03,fo*.55);
    gl_FragColor=vec4(c,mix(.35,.97,q)*smoothstep(-.35,.15,dep)+fo*.3);\n#include <fog_fragment>\n}`});
  Object.assign(wm.uniforms,{t:U.time,tArr:U.arr,hor:{value:sky.hor},top:{value:sky.top},sd:{value:sky.sunD},gl:{value:sky.glow},dt:{value:dtx}});
  water=new T.Mesh(new T.PlaneGeometry(6000,6000,24,24).rotateX(-Math.PI/2),wm);water.position.y=0;water.renderOrder=2;scene.add(water);
  // soft environment for metal reflections
  const es=new T.Scene();es.add(new T.Mesh(new T.SphereGeometry(5,16,12),new T.ShaderMaterial({side:T.BackSide,vertexShader:'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec3 p;void main(){vec3 n=normalize(p);vec3 c=mix(vec3(.05,.05,.045),vec3(.42,.5,.55),smoothstep(-.2,.7,n.y));c+=vec3(1.6,1.5,1.3)*pow(max(dot(n,normalize(vec3(.6,.6,.3))),0.),30.);gl_FragColor=vec4(c,1.);}'})));
  const pm=new T.PMREMGenerator(renderer);scene.environment=pm.fromScene(es,.03).texture;pm.dispose();
}
const C=h=>new T.Color(h);
// keyframes over the day (0..1, 0 = midnight): top, horizon/mist, sun colour, sun strength, ambient, exposure
const KEY=[[0,'#0a1420','#1b2a33','#9fb8d8',.75,.5,1.25],[.2,'#0c1722','#22323a','#9fb8d8',.7,.5,1.25],[.27,'#33404c','#6b6660','#ffb27a',.8,.75,1.05],[.36,'#5a6d74','#8b9a98','#ffe6c0',1.7,1.0,1],[.5,'#5f737a','#93a3a1','#fff0d8',2.0,1.1,1],[.66,'#586a70','#8d9893','#ffe0b0',1.7,1.0,1],[.76,'#333f50','#66646a','#ff9a5a',1.2,.75,1.05],[.84,'#141f2c','#2b3a42','#9fb8d8',.55,.55,1.2],[1,'#0a1420','#1b2a33','#9fb8d8',.75,.5,1.25]].map(k=>[k[0],C(k[1]),C(k[2]),C(k[3]),k[4],k[5],k[6]]);
export const mood={tint:new T.Color(1,1,1),haze:1,mist:1,dark:0,cur:{haze:1,mist:1}}; // targets set by region logic
export const env={night:0};
const _c=new T.Color(),_v=new T.Vector3();
export function updateSky(dt,p){
  const t=G.zone?0:G.S?.dawn?.31+.12*((G.S.tod||0)):G.S?.tod??.8;let i=0;while(i<KEY.length-2&&KEY[i+1][0]<t)i++;const a=KEY[i],b=KEY[i+1],k=clamp((t-a[0])/(b[0]-a[0]));
  const dawn=G.S?.dawn&&!G.zone;
  sky.top.copy(a[1]).lerp(b[1],k);sky.hor.copy(a[2]).lerp(b[2],k);sky.glow.copy(a[3]).lerp(b[3],k);
  const night=t<.24||t>.8;env.night=clamp(night?1:t<.32?1-(t-.24)/.08:t>.74?(t-.74)/.06:0);sky.stars.value=env.night;sky.clear.value=dawn?1:0;
  const cu=mood.cur;cu.haze=damp(cu.haze,mood.haze,.6,dt);cu.mist=damp(cu.mist,mood.mist,.6,dt);mood.curT??=new T.Color(1,1,1);mood.curT.lerp(mood.tint,1-Math.exp(-dt*.6));
  sky.top.multiply(mood.curT);sky.hor.multiply(mood.curT);
  let ang=night?((t+.5)%1-.3)/.4*Math.PI*.8+.3:(t-.24)/.56*Math.PI;sky.sunD.set(Math.cos(ang)*.85,Math.max(.16,Math.sin(ang)*.75+.05),.42).normalize();
  let str=lerp(a[4],b[4],k),amb=lerp(a[5],b[5],k),ex=lerp(a[6],b[6],k);
  if(dawn){sky.top.set('#3f78ad');sky.hor.set('#e8c9a4').lerp(_c.set('#b5cfdc'),smooth(.33,.42,t));sky.glow.set('#ffdca8');str=3.2;amb=1.25}
  if(G.zone){sky.hor.set(G.zone.fog||'#0b1012');sky.top.copy(sky.hor);str=0;amb=G.zone.amb??.42;ex=1.25}
  if(mood.dark){sky.hor.multiplyScalar(1-mood.dark*.6);sky.top.multiplyScalar(1-mood.dark*.7);amb*=1-mood.dark*.35}
  scene.fog.color.copy(sky.hor);
  const lights=G.S?.flags?Math.min(3,G.S.lamps||0):0,clearK=dawn?.16:1-lights*.12;
  scene.fog.near=(G.zone?.03:lerp(.0034,.0058,env.night)*cu.haze)*clearK*(G.settings.q==='low'?1.25:1);scene.fog.far=(G.zone?.0:.0085*cu.mist)*(dawn?.12:1);
  sun.color.copy(sky.glow);sun.intensity=str*(1-mood.dark*.7);hemi.color.copy(sky.top).lerp(sky.hor,.5).multiplyScalar(1.6);hemi.groundColor.set('#2a261d').multiplyScalar(env.night?.6:1);hemi.intensity=amb*(G.zone?3.2:env.night?2.5:1.5);
  scene.environmentIntensity=G.zone?.16:lerp(.5,.17,env.night);
  dome.position.copy(p);dome.visible=!G.zone;water.visible=!G.zone;water.position.x=Math.round(p.x/60)*60;water.position.z=Math.round(p.z/60)*60;
  mComp.uniforms.ex.value=damp(mComp.uniforms.ex.value,ex*(G.settings.bright||1),2,dt);mComp.uniforms.sat.value=dawn?1.12:.94;
  if(Q.shadow){const e=sun.shadow.camera.right,tx=e*2/Q.shadow;_v.copy(p);_v.x=Math.round(_v.x/tx)*tx;_v.z=Math.round(_v.z/tx)*tx;sun.target.position.copy(_v);sun.position.copy(_v).addScaledVector(sky.sunD,90)}
  else{sun.target.position.copy(p);sun.position.copy(p).addScaledVector(sky.sunD,90)}
}
// ---- Point light pool: many lamps in the world, only the nearest few are real lights
export const lampList=new Set();const pool=[];
export function setupLights(){for(let i=0;i<Q.lights;i++){const l=new T.PointLight(0xffa050,0,14,1.6);scene.add(l);pool.push({l,src:null})}}
let lampT=0;
export function updateLamps(dt,p){
  lampT-=dt;if(lampT<0){lampT=.25;const a=[];for(const s of lampList){if(s.off)continue;const d=(s.x-p.x)**2+(s.y-p.y)**2*2+(s.z-p.z)**2;if(d<48*48)a.push([d-(s.pri||0)*200,s])}
    a.sort((m,n)=>m[0]-n[0]);const want=a.slice(0,pool.length).map(m=>m[1]);for(const o of pool)if(!want.includes(o.src))o.src=null;for(const s of want)if(!pool.some(o=>o.src===s)){const f=pool.find(o=>!o.src);if(f){f.src=s;f.l.intensity=0;f.l.position.set(s.x,s.y,s.z)}}}
  for(const o of pool){const s=o.src;if(!s){o.l.intensity=0;continue}
    o.l.position.set(s.x,s.y,s.z);o.l.color.set(s.c||'#ff9a48');o.l.distance=s.d||13;const f=s.steady?1:.86+.1*Math.sin(G.time*9+s.x*3)+.06*Math.sin(G.time*23+s.z*5);
    const day=s.day||G.zone||s.inside?1:.35+.65*env.night;o.l.intensity=damp(o.l.intensity,(s.i||9)*f*day,6,dt)}
}
// ---- Sizing, quality, frame
export function applyQuality(name){Q=PRESETS[name];G.settings.q=name;
  renderer.shadowMap.enabled=!!Q.shadow;sun.castShadow=!!Q.shadow;
  if(Q.shadow){sun.shadow.mapSize.set(Q.shadow,Q.shadow);const s=sun.shadow.camera,e=Q.shadow>1500?52:34;s.left=s.bottom=-e;s.right=s.top=e;s.near=1;s.far=220;s.updateProjectionMatrix();sun.shadow.bias=-.0006;sun.shadow.normalBias=.06;sun.shadow.intensity=.85}
  resize()}
export function resize(){
  const w=innerWidth,h=innerHeight,d=Math.min(devicePixelRatio||1,Q.dpr)*resScale;renderer.setPixelRatio(d);renderer.setSize(w,h);camera.aspect=w/h;camera.fov=w<h?74:58;camera.updateProjectionMatrix();
  const W=Math.max(2,Math.floor(w*d)),H=Math.max(2,Math.floor(h*d));for(const r of[rt,bA,bB,bC,bD])r?.dispose();
  rt=new T.WebGLRenderTarget(W,H,{type:T.HalfFloatType,samples:Q.msaa});const m=(k)=>new T.WebGLRenderTarget(Math.max(2,W>>k),Math.max(2,H>>k),{type:T.HalfFloatType,depthBuffer:false});
  bA=m(2);bB=m(2);bC=m(4);bD=m(4)}
const pass=(m,out)=>{quad.material=m;renderer.setRenderTarget(out);renderer.render(qScene,qCam)};
export function render(dt){
  renderer.setRenderTarget(rt);renderer.render(scene,camera);const sh=renderer.shadowMap.enabled;renderer.shadowMap.enabled=false;const u=mComp.uniforms;
  G.info={calls:renderer.info.render.calls,tris:renderer.info.render.triangles};
  if(Q.bloom){mPre.uniforms.t.value=rt.texture;mPre.uniforms.px.value.set(1/rt.width,1/rt.height);pass(mPre,bA);
    const bl=(s,o,x,y)=>{mBlur.uniforms.t.value=s.texture;mBlur.uniforms.d.value.set(x/s.width,y/s.height);pass(mBlur,o)};
    bl(bA,bB,1,0);bl(bB,bA,0,1);bl(bA,bC,1,0);bl(bC,bD,0,1);for(const q of[1.5,2.3,3.4]){bl(bD,bC,q,0);bl(bC,bD,0,q)}u.b1.value=bA.texture;u.b2.value=bD.texture;u.bl.value=.85}else u.bl.value=0;
  u.t.value=rt.texture;u.tm.value=(G.time*7)%10;pass(mComp,null);renderer.shadowMap.enabled=sh;
  // dynamic resolution keeps the frame rate steady on phones
  if(!G.noAdapt){frameAcc+=dt;frameN++;if(frameN>=70){const ms=frameAcc/frameN*1000;frameAcc=frameN=0;let s=resScale;if(ms>26&&s>.55)s-=.1;else if(ms<17.5&&s<1)s+=.05;s=clamp(s,.55,1);if(Math.abs(s-resScale)>.01){resScale=s;resize()}}}
}
