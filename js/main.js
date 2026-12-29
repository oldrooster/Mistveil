// Boot, game state, world loop.
import * as T from 'three';
import {G,clamp,lerp,damp,dampAng,angDiff,smooth,TAU,PI} from './util.js';
import * as gfx from './gfx.js';
import {loadIsland,terrainH,groundY,toPx,px,flushScatter,baseH} from './world.js';
import {initTerrain,updateTerrain} from './terrain.js';
import {initFoliage,updateFoliage} from './foliage.js';
import {planWorld,streamSites,SITES,live,reloadSite} from './landmarks.js';
import {buildDungeon,PLANS} from './dungeon.js';
import {ITEMS,SPELLS,REGIONS,regionAt,moorLvl,needXp,dmgAt} from './data.js';
import {story,NPCS,npcDef} from './story.js';
import './narration.js';
import {Player} from './player.js';
import {foes,planCamps} from './foes.js';
import {Rig,animHuman} from './rig.js';
import {FX} from './fx.js';
import {audio} from './audio.js';
import {ui} from './ui.js';
import {initInput,pollInput,clearInput,lockPointer,I} from './input.js';
const $=q=>document.querySelector(q),SAVE='mistveil.save',SET='mistveil.settings';
G.env=gfx.env;G.stones={};G.fps=60;
const phone=/iPhone|iPod|Android.*Mobile/.test(navigator.userAgent),tablet=/iPad|Android/.test(navigator.userAgent)||(navigator.maxTouchPoints>1&&/Mac/.test(navigator.platform)),qp=new URLSearchParams(location.search);
G.settings={diff:'normal',music:.6,sfx:.8,sens:1,bright:1,inv:false,fps:false,...JSON.parse(localStorage.getItem(SET)||'{}')};G.settings.q=qp.get('q')||localStorage.getItem('mistveil.q')||(phone?'med':tablet?'med':'high');if(!gfx.PRESETS[G.settings.q])G.settings.q='med';
const newState=(name,look)=>({v:1,name,look,lvl:1,xp:0,pts:0,attr:{might:0,vigor:0,grace:0,spirit:0},gold:15,inv:{cutlass:1,coat:1},up:{},eq:{weapon:'cutlass',body:'coat',head:null,charm:null},hp:100,mp:50,sta:100,flask:3,flaskMax:3,spells:{},slots:[null,null,null,null],main:0,oaths:0,bosses:{},opened:{},notes:{},names:{},lights:{},lamps:0,flags:{},stones:{},dead:{},tod:.72,seen:{},pos:[0,0,0],yaw:0,time:0,kills:0,last:null,out:null});
let npcs=[],regT=0,saveT=30,cur=null,want=null,loop=false,smokeT=0,vigT=0;
G.sites=()=>G.zone?[G.zone.site]:live.values();
G.sitePos=id=>{const e=SITES.find(s=>s.id===id);return{x:e.x,z:e.z}};
const fadeTo=async f=>{G.cine=true;ui.fade(1);await ui.wait(720);await f();await ui.wait(260);ui.fade(0);G.cine=false;clearInput()};
class NPC{constructor(d,site){this.d=d;this.site=site;const N=NPCS[d.id];this.N=N;this.p=new T.Vector3(d.x,d.y,d.z);this.yaw=this.y0=d.ry;this.rig=new Rig(npcDef(d.id),'npc_'+d.id,{scale:N.scale||(N.look.fem?.95:1),shadow:!!N.shadow});gfx.scene.add(this.rig.g);this.st={speed:0,sit:d.sit,work:d.work};if(d.walk){this.path=d.walk.map(q=>site.w(q[0],q[1]));this.wi=0;this.wt=3+Math.random()*5}}
  update(dt){const p=G.player.p,dx=p.x-this.p.x,dz=p.z-this.p.z,ds=Math.hypot(dx,dz);if(ds>75){this.rig.g.visible=false;return}this.rig.g.visible=true;let sp=0;const talk=ds<3.2&&Math.abs(p.y-this.p.y)<2;
    if(this.path&&!talk){this.wt-=dt;if(this.wt<0){const t=this.path[this.wi],ax=t[0]-this.p.x,az=t[1]-this.p.z,m=Math.hypot(ax,az);if(m<.4){this.wi=(this.wi+1)%this.path.length;this.wt=4+Math.random()*9}else{sp=1.25;this.p.x+=ax/m*sp*dt;this.p.z+=az/m*sp*dt;this.p.y=groundY(this.p.x,this.p.z,this.p.y+.4);this.yaw=dampAng(this.yaw,Math.atan2(ax,az),5,dt)}}}
    if(talk&&!this.d.sit)this.yaw=dampAng(this.yaw,Math.atan2(dx,dz),4,dt);else if(!sp)this.yaw=dampAng(this.yaw,this.path?this.yaw:this.y0,2,dt);this.st.speed=sp;this.st.work=talk?null:this.d.work;animHuman(this.rig,this.st,dt);this.rig.g.position.copy(this.p);this.rig.g.rotation.y=this.yaw}
  dispose(){this.rig.dispose()}}
const game=G.game={
  siteReady(s){if(!s.npcs)return;const e=G.S.flags.ending;for(const d of s.npcs){if((e==='A'||e==='C')&&d.id!=='wrenend')continue;if(d.id==='wren'&&e)continue;npcs.push(new NPC(d,s))}},
  siteGone(s){npcs=npcs.filter(n=>{if(n.site!==s)return true;n.dispose();return false})},
  give(id,n=1){if(!ITEMS[id]||!n)return;const s=G.S,I_=ITEMS[id];if(!I_.stack&&I_.slot!=='key'&&s.inv[id]){const v=Math.floor((I_.v||60)*.4);s.gold+=v;ui.toast(`${I_.n} (already owned, worth ${v} gold)`);return}s.inv[id]=(s.inv[id]||0)+n;ui.toast(`${I_.n}${n>1?' ×'+n:''}`);
    if(['weapon','body','head','charm'].includes(I_.slot)){const c=s.eq[I_.slot];if(!c){s.eq[I_.slot]=id;G.player?.gear();ui.toast('<i>Equipped.</i>',1800)}else if((I_.dmg||I_.arm||0)>(ITEMS[c].dmg||ITEMS[c].arm||0)*(1+.09*(s.up[c]||0)))ui.hint('Stronger than what you carry. Open your pack to equip it.')}},
  gold(n,at){n=Math.round(n*(G.player?.st_.gold||1));G.S.gold+=n;if(at)FX.num(at.x,at.y+1.2,at.z,'+'+n+' gold','crit');else ui.toast(n+' gold');audio.sfx('coin')},
  loot(l){for(const x of l)if(typeof x==='number')this.gold(x);else this.give(x[0],x[1])},
  gainXp(n){const s=G.S;s.xp+=n;while(s.xp>=needXp(s.lvl)){s.xp-=needXp(s.lvl);s.lvl++;s.pts+=3;G.player.gear();s.hp=G.player.st_.hp;s.mp=G.player.st_.mp;audio.sfx('level');ui.pop('Level '+s.lvl);ui.toast(`Level ${s.lvl}. 3 attribute points to spend.`,4500);const p=G.player.p;for(let i=0;i<40;i++)FX.mote(p.x+Math.random()-.5,p.y+Math.random()*2,p.z+Math.random()-.5,'#ffd890',{vy:1.6,l:1.2,s:.2});if(s.lvl===2)ui.hint(I.touch?'Tap your level badge (top left) to spend points.':'Press Tab to spend attribute points.')}},
  drink(){const s=G.S,st=G.player.st_;if(!s.flask){ui.pop('No flasks left. Rest at a Wardstone.');audio.sfx('no');return}if(s.hp>=st.hp-1)return;s.flask--;const h=st.hp*(.42+.06*(s.flags.flask||0));s.hp=Math.min(st.hp,s.hp+h);audio.sfx('drink');FX.num(G.player.p.x,G.player.p.y+2,G.player.p.z,'+'+Math.round(h),'heal');G.player.castT=G.player.castD=.55;G.player.castK='c'},
  tonic(){const s=G.S;if(!s.inv.tonic)return;s.inv.tonic--;s.mp=G.player.st_.mp;s.sta=G.player.st_.sta;G.player.buff=30;audio.sfx('drink');ui.toast('The world sharpens.')},
  throwOil(){const s=G.S,P=G.player,p=P.p;if(!s.inv.oil)return;s.inv.oil--;P.castT=P.castD=.4;P.castK='o';const t=P.lock||foes.aim(p,G.camYaw+PI,18),a=t?Math.atan2(t.p.x-p.x,t.p.z-p.z):G.camYaw+PI,d=t?Math.hypot(t.p.x-p.x,t.p.z-p.z):9,v=13;P.yaw=a;FX.after(.16,()=>FX.proj({own:'p',x:p.x+Math.sin(a)*.5,y:p.y+1.6,z:p.z+Math.cos(a)*.5,vx:Math.sin(a)*v,vy:d/v*7-1,vz:Math.cos(a)*v,grav:14,c:'#ffa040',r:.3,check:q=>foes.touch(q,.3)||q.y<baseH(q.x,q.z)+.1,end:q=>{audio.at(q,'fire');FX.burst(q.x,q.y+.2,q.z,'#ff8030',2.4,40);FX.puff(q.x,q.y+.5,q.z,'#3a3430',8,1.6,2,.5);G.shake=.4;foes.area(q,3.4,28+dmgAt(s.lvl)*3.2,{fire:1,poise:1.6})}}))},
  use(){if(want&&!G.cine&&!G.player.dead){const w=want;want=null;ui.prompt(null);w.fn()}},
  talk(n){n.rig;audio.sfx('ui');ui.dialog(story.talk(n.d.id))},
  async enterZone(id){await fadeTo(async()=>{const p=G.player;G.S.out=[p.p.x,p.p.y,p.p.z,p.yaw+PI];this.save();foes.reset();FX.clear();const z=buildDungeon(id);G.zone=z;for(const L of live.values()){L.mesh.visible=false;for(const o of L.objs)o.visible=false;for(const l of L.lamps)l.offZ=l.off,l.off=true}for(const n of npcs)n.rig.g.visible=false;p.tp(z.start[0],0,z.start[1]);const m=z.map;p.yaw=Math.abs(z.start[0])>0?PI/2:0;G.camYaw=p.yaw+PI;await ui.wait(80)});ui.region(G.zone.n,`Recommended level ${G.zone.lvl}`);this.remusic()},
  clearZone(){if(!G.zone)return;foes.reset();FX.clear();G.zone.site.dispose();G.zone=null;for(const L of live.values()){L.mesh.visible=true;for(const o of L.objs)o.visible=true;for(const l of L.lamps)l.off=l.offZ}},
  async leaveZone(){await fadeTo(async()=>{const o=G.S.out;this.clearZone();G.player.tp(o[0],o[1],o[2],o[3]);this.settle()});cur=null;this.remusic()},
  settle(){const p=G.player.p;updateTerrain(p,true);streamSites(p,gfx.Q,true);updateFoliage(p,true);p.y=groundY(p.x,p.z,p.y+.5);G.player.vis=p.y},
  async travel(X,Y,face,msg){await fadeTo(async()=>{const[x,z]=px(X,Y);foes.reset();G.player.tp(x,terrainH(x,z)+.5,z);this.settle()});if(msg)ui.toast(msg)},
  async toStone(w){await fadeTo(async()=>{this.clearZone();foes.reset();G.player.tp(w.x,w.y+.4,w.z,PI);if(w.zone){const z=G.zone=buildDungeon(w.zone);G.S.out=G.S.out||[...G.S.pos,0];for(const L of live.values()){L.mesh.visible=false;for(const o of L.objs)o.visible=false}void z}else this.settle()});cur=null;this.remusic();this.save()},
  rest(id,name){const s=G.S,w=G.stones[id],first=!s.stones[id];s.stones[id]={...w};s.last=id;s.hp=G.player.st_.hp;s.mp=G.player.st_.mp;s.sta=G.player.st_.sta;s.flask=s.flaskMax;s.dead={};audio.sfx('rest');const p=G.player.p;for(let i=0;i<40;i++)FX.mote(w.x+Math.random()*3-1.5,p.y+Math.random()*2,w.z-1.6+Math.random()*3-1.5,'#70e8e0',{vy:1,l:1.4,s:.18});this.save();if(first){ui.toast(`Wardstone awakened: ${name}`,4500);this.gainXp(25+s.lvl*6);if(Object.keys(s.stones).length===1)ui.hint('Rest at Wardstones to heal, refill flasks and travel. The dead rise again when you do.')}else ui.rest(name)},
  async sleep(){await fadeTo(async()=>{const s=G.S;s.tod=G.env.night>.5?.33:.86;s.hp=G.player.st_.hp;s.flask=s.flaskMax;s.dead={};foes.reset();audio.sfx('rest')});this.save()},
  async drown(){const s=G.S;audio.sfx('splash');s.hp=Math.max(1,s.hp-G.player.st_.hp*.12);await fadeTo(async()=>{G.player.tp(...G.player.safe)});G.player.drown=0;ui.toast('The sea returns you. It has never once kept you.')},
  unstick(){const s=G.S,w=s.last&&s.stones[s.last];if(w)this.toStone(w);else{const e=SITES.find(q=>q.id==='plaza');this.toStone({x:e.x+2,y:e.y,z:e.z+2})}},
  die(){audio.sfx('death');audio.music(null);const s=G.S;G.player.lock=null;FX.after(2.2,()=>ui.death(async()=>{const l=Math.floor(s.gold*.1);s.gold-=l;await fadeTo(async()=>{this.clearZone();foes.reset();FX.clear();const w=s.last&&s.stones[s.last];const inn=innStart();G.player.dead=false;G.player.rig.inner.rotation.x=0;s.dead={};s.hp=G.player.st_.hp;s.mp=G.player.st_.mp;s.flask=s.flaskMax;if(w&&!w.zone)G.player.tp(w.x,w.y+.4,w.z,PI);else if(w){G.zone=buildDungeon(w.zone);G.player.tp(w.x,.1,w.z,PI);for(const L of live.values()){L.mesh.visible=false;for(const o of L.objs)o.visible=false}}else G.player.tp(...inn);if(!G.zone)this.settle()});cur=null;this.remusic();if(l)ui.toast(`The mist kept ${l} gold.`);this.save()}))},
  remusic(){if(foes.boss)return;const d=G.S.dawn;if(G.zone)audio.music(G.zone.mus);else if(cur)audio.music(d?'dawn':cur.mus)},
  save(){const s=G.S,p=G.player;if(!s||!p)return;if(!G.zone&&!p.dead){s.pos=[...p.safe];s.yaw=p.yaw}else if(s.out)s.pos=s.out.slice(0,3);try{localStorage.setItem(SAVE,JSON.stringify(s))}catch{}},
  saveSettings(){const{q,q0,...r}=G.settings;localStorage.setItem(SET,JSON.stringify(r))},
  async ended(v){ui.fade(1);this.clearZone();for(const id of[...live.keys()]){const L=live.get(id);L.dispose();live.delete(id);this.siteGone(L)}const s=G.S;const[x,z]=px(388,601);s.hp=G.player.st_.hp;G.player.tp(x,3,z,0);this.settle();cur=null;await ui.wait(400);ui.fade(0);this.save();if(v!=='B')ui.hint('Walk to the end of the pier. Someone is waiting.')}
};
const innStart=()=>{const e=SITES.find(s=>s.id==='inn'),c=Math.cos(e.yaw),s=Math.sin(e.yaw),lx=2.3,lz=-1.4;return[e.x+lx*c+lz*s,e.y+3.1,e.z-lx*s+lz*c,e.yaw+PI*.0]};
function findAct(){let b=null,bs=1e9;const p=G.player.p,f=G.camYaw+PI;const ev=(x,y,z,r,o,low)=>{const dx=x-p.x,dz=z-p.z,d=Math.hypot(dx,dz);if(d>r||Math.abs(y-p.y-1)>2)return;const a=d<.6?0:Math.abs(angDiff(f,Math.atan2(dx,dz)));if(a>1.9&&d>1)return;const q=d+a*.8+(low?.6:0);if(q<bs){bs=q;b=o}};
  for(const L of G.sites())for(const a of L.acts){const l=typeof a.label==='function'?a.label():a.label;if(l)ev(a.x,a.y,a.z,a.r,{l,fn:a.fn},a.low)}if(!G.zone)for(const n of npcs)ev(n.p.x,n.p.y+1,n.p.z,2.7,{l:n.d.id.startsWith('v_')?'Talk':'Talk to '+n.N.n,fn:()=>game.talk(n)});return b}
let last=0,actT=0;
function step(dt){const s=G.S,P=G.player;G.time+=dt;G.dt=dt;gfx.U.time.value=G.time;s.time+=dt;if(!G.zone)s.tod=(s.tod+dt/1500)%1;if(s.dawn&&!G.zone)s.tod=clamp(s.tod,0,1);
  pollInput(dt);if(G.cine){I.mx=I.my=I.lx=I.ly=0;I.q={};I.block=false}
  if(G.hitstop>0){G.hitstop-=dt;dt*=.06}
  P.update(dt);foes.update(dt);FX.update(dt);
  for(const n of npcs)if(!G.zone)n.update(dt);for(const L of G.sites()){for(const a of L.anims)a(dt)}
  if(!G.zone){updateTerrain(P.p);streamSites(P.p,gfx.Q);updateFoliage(P.p);if((smokeT-=dt)<0){smokeT=.45;for(const L of live.values())if(L.smoke&&Math.hypot(L.x-P.p.x,L.z-P.p.z)<110)for(const q of L.smoke)FX.smokeCol(...q)}
    // drifting mist & motes
    if((vigT-=dt)<0){vigT=.16;const a=Math.random()*TAU,r=8+Math.random()*22,x=P.p.x+Math.sin(a)*r,z=P.p.z+Math.cos(a)*r,y=Math.max(0,terrainH(x,z));if(!s.dawn){const h='#'+gfx.scene.fog.color.getHexString();FX.puff(x,y+.8+Math.random(),z,h,1,5+Math.random()*4,.5,.11*gfx.mood.mist*.7);if(cur&&cur.mus==='ash')FX.mote(x,y+Math.random()*4,z,'#ff7030',{vx:.8,vy:.5,l:3,s:.05,dr:.1,k:2});else if(G.env.night>.6&&cur&&cur.mus==='forest')FX.mote(x,y+.5+Math.random()*2,z,'#90f0c0',{vx:Math.random()-.5,vy:.2,l:3,s:.07,dr:.1})}else FX.mote(x,y+1+Math.random()*2,z,'#ffe8b0',{vy:.2,l:3,s:.05,dr:.1})}
    // the mist will not let you leave until the bell is silent
    if(s.main<3&&!G.cine){const[X,Y]=toPx(P.p.x,P.p.z);const e=Math.hypot((X-400)/116,(Y-560)/88);if(e>1){fadeTo(async()=>{const a=Math.atan2(400-X,560-Y);P.tp(P.p.x+Math.sin(a)*26,P.p.y+1,P.p.z+Math.cos(a)*26,a);game.settle()});ui.toast('You walk into the mist, and walk back out where you began. The bell must stop first.',5500)}}
    if((regT-=dt)<0){regT=.6;const[X,Y]=toPx(P.p.x,P.p.z),r=regionAt(X,Y);if(r!==cur){cur=r;const m=gfx.mood;m.haze=r.haze||1;m.mist=r.mist??1;m.tint.setRGB(...(r.tint||[1,1,1]));m.dark=0;ui.region(r.n,r.id==='town'||s.dawn?'':`Level ${r.lvl||moorLvl(X)}`);if(!s.seen[r.id]){s.seen[r.id]=1;if(r.id!=='town')game.gainXp(20+(r.lvl||4)*7)}game.remusic()}}}
  if((actT-=dt)<0){actT=.1;want=G.cine||P.dead||ui.busy?null:findAct();ui.prompt(want?want.l:null)}
  if((saveT-=dt)<0){saveT=25;if(!foes.near(P.p,40))game.save()}
  G.hurt=damp(G.hurt||0,s.hp<P.st_.hp*.25?.45:0,3,dt);G.flash=damp(G.flash||0,0,3,dt);gfx.comp().hurt.value=G.hurt*.75;const fl=$('#flash');fl.style.opacity=G.flash>.01?G.flash:0;
  const Y=P.p.y;audio.ambience(dt,{zone:G.zone,high:clamp((Y-22)/50),sea:G.zone?0:seaNear(P.p),dawn:s.dawn,spook:cur?.mus==='forest'});ui.frame(dt)}
let seaV=0,seaT=0;const seaNear=p=>{if((seaT-=G.dt)<0){seaT=.7;let n=0;for(let i=0;i<8;i++)for(const r of[18,45])if(terrainH(p.x+Math.sin(i*.785)*r,p.z+Math.cos(i*.785)*r)<-1.2)n++;seaV=Math.min(1,n/6)}return seaV};
function frame(t){requestAnimationFrame(frame);let dt=(t-last)/1000;last=t;if(!(dt>0))return;G.fps=lerp(G.fps,1/dt,.05);dt=Math.min(dt,.05);if(!G.started){titleCam(dt);return}if(!G.paused)step(dt);if(document.hidden)return;const p=G.player.p;gfx.updateSky(G.paused?0:dt,p);gfx.updateLamps(dt,p);gfx.render(dt)}
let tc=0;function titleCam(dt){if(!loop)return}
// ---- Boot
const prog=(v,t)=>{$('#load i').style.width=v*100+'%';if(t)$('#ltxt').textContent=t;return new Promise(r=>setTimeout(r,16))};
async function boot(){
  try{const c=document.createElement('canvas');if(!c.getContext('webgl2'))throw Error('This browser has no WebGL 2.');if(!('DecompressionStream'in window))throw Error('This browser is too old. On iPhone and iPad, Mistveil needs iOS 16.4 or later.');
  const tis=loadIsland();gfx.initRenderer();gfx.applyQuality(G.settings.q);await prog(.15,'Sounding the harbour…');await tis;await prog(.35,'Raising the Spine of Bones…');await gfx.loadTextures();await prog(.6,'Planting dead forests…');gfx.makeMaterials();gfx.makeSky();gfx.setupLights();initTerrain();await prog(.72,'Lighting the lamps…');planWorld();flushScatter();planCamps();await prog(.82,'Hanging the mist…');initFoliage();FX.init();initInput();ui.init();await prog(1,'');G.ready=true;titleMenu()}catch(e){console.error(e);$('#tmenu').innerHTML=`<p>Mistveil could not start.</p><small>${e.message}</small>`}}
function titleMenu(){const sv=localStorage.getItem(SAVE);const m=$('#tmenu');let s=null;try{s=sv&&JSON.parse(sv)}catch{}m.innerHTML=(s?`<button class="btn" id="c">Continue<br><small style="color:var(--dim)">${s.name.replace(/[<>&]/g,'')}, level ${s.lvl}</small></button>`:'')+'<button class="btn" id="n">New game</button><small style="color:var(--dim)">Headphones recommended. Best in the dark.</small>';if(s)$('#c').onclick=()=>{audio.init();start(s,false)};$('#n').onclick=()=>{audio.init();audio.music('title');create(!!s)}}
function create(has){const look={fem:0,hair:'#2e241c',beard:1};const m=$('#tmenu');const dr=()=>{const nv=$('#nm')?.value??'';m.innerHTML=`<label for="nm">What were you called?</label><input id="nm" maxlength="16" autocomplete="off" placeholder="Your name"><div class="seg">${[['0','Broad'],['1','Slight']].map(([v,t])=>`<button class="btn ${look.fem==v?'on':''}" data-f="${v}">${t}</button>`).join('')}${[[0,'Shaven'],[1,'Bearded']].map(([v,t])=>look.fem?'':`<button class="btn ${look.beard==v?'on':''}" data-d="${v}">${t}</button>`).join('')}</div><div class="seg">${[['#1c1713','Black'],['#3e2a1c','Brown'],['#7a3a1c','Red'],['#9a7a48','Fair'],['#8a8a88','Grey']].map(([v,t])=>`<button class="btn ${look.hair===v?'on':''}" data-h="${v}">${t}</button>`).join('')}</div><button class="btn" id="go">Wash ashore</button>${has?'<small>This replaces your saved game.</small>':''}`;$('#nm').value=nv;m.querySelectorAll('[data-f]').forEach(b=>b.onclick=()=>{look.fem=+b.dataset.f;dr()});m.querySelectorAll('[data-d]').forEach(b=>b.onclick=()=>{look.beard=+b.dataset.d;dr()});m.querySelectorAll('[data-h]').forEach(b=>b.onclick=()=>{look.hair=b.dataset.h;dr()});$('#go').onclick=()=>{const n=($('#nm').value.trim()||'Stranger').slice(0,16);start(newState(n,look),true)}};look.hair='#3e2a1c';dr()}
async function start(s,fresh){G.S=s;const t=$('#title');document.activeElement?.blur?.();if(fresh){const i=innStart();s.pos=i.slice(0,3);s.yaw=i[3];s.hp=100}
  $('#tmenu').innerHTML='<small>The tide is coming in…</small>';await ui.wait(60);G.player=new Player();const p=G.player;G.player.p.set(...s.pos);updateTerrain(p.p,true);await ui.wait(16);streamSites(p.p,gfx.Q,true);await ui.wait(16);updateFoliage(p.p,true);p.p.y=groundY(p.p.x,p.p.z,p.p.y+.3);p.vis=p.p.y;await Promise.race([p.rig.ready,ui.wait(6000)]);
  gfx.mood.haze=.9;for(let i=0;i<20;i++)gfx.updateSky(.2,p.p);gfx.renderer.compile(gfx.scene,gfx.camera);t.style.opacity=0;setTimeout(()=>t.remove(),1300);if(fresh)await ui.memory('intro','');G.started=true;last=performance.now();$('#hud').classList.remove('hide');ui.fade(0);lockPointer();
  if(fresh){ui.toast(story.objective().t,6000);ui.hint(I.touch?'Left thumb moves, right thumb looks. Tap prompts to interact.':'Click to capture the mouse. WASD to move, E to interact.');game.save()}}
document.addEventListener('visibilitychange',()=>{if(!G.S)return;if(document.hidden){game.save();audio.pauseAll(true)}else{audio.pauseAll(false);last=performance.now()}});addEventListener('pagehide',()=>game.save());addEventListener('pointerdown',()=>G.S&&audio.init(),{passive:true});addEventListener('touchend',()=>G.S&&audio.init(),{passive:true});
// combat difficulty scales incoming damage
const pd=Player.prototype.damage;Player.prototype.damage=function(n,src,o){return pd.call(this,n*({story:.5,normal:1,grim:1.5}[G.settings.diff]||1),src,o)};
G.dbg={gfx,foes,live,SITES,npcs:()=>npcs,step,start,newState,T,FX,story,PLANS};
boot();requestAnimationFrame(frame);
