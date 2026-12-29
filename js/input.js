// Keyboard + mouse, gamepad and touch, merged into one state object.
import {G,clamp} from './util.js';
export const I=G.input={mx:0,my:0,lx:0,ly:0,sprint:false,block:false,held:{},q:{},touch:false};
const press=n=>{I.q[n]=.18};export const take=n=>{if(I.q[n]>0){I.q[n]=0;return true}return false};export const clearInput=()=>{for(const k in I.held)I.held[k]=false;I.q={};I.block=false;I.sprint=false;I.mx=I.my=0;tv.x=tv.y=0;heavyT=0};
const keys={};let heavyT=0,shiftT=0;const tv={x:0,y:0};
const MAP={KeyE:'use',KeyR:'flask',KeyF:'oil',Digit1:'s0',Digit2:'s1',Digit3:'s2',Digit4:'s3',Space:'jump',KeyQ:'lock',KeyC:'dodge',Tab:'inv',KeyI:'inv',KeyM:'map',KeyJ:'journal',KeyK:'magic',Escape:'esc',KeyP:'esc'};
export const locked=()=>document.pointerLockElement;
export function lockPointer(){if(!I.touch&&!locked())document.querySelector('#view canvas')?.requestPointerLock?.()?.catch?.(()=>{})}
export function initInput(){
  addEventListener('keydown',e=>{if(e.target.tagName==='INPUT')return;if(['Tab','Space','ArrowUp','ArrowDown'].includes(e.code))e.preventDefault();if(e.repeat)return;keys[e.code]=1;const m=MAP[e.code];if(m){press(m);if('inv map journal magic esc'.includes(m)&&m!=='')G.ui?.key(m);if(m==='use')G.ui?.key('use')}if(e.code.startsWith('Shift'))shiftT=G.time});
  addEventListener('keyup',e=>{keys[e.code]=0;if(e.code.startsWith('Shift')&&G.time-shiftT<.22)press('dodge')});addEventListener('blur',()=>{for(const k in keys)keys[k]=0});
  const v=document.getElementById('view');let drag=0;
  v.addEventListener('mousedown',e=>{if(I.touch)return;if(!locked()){lockPointer();drag=1;return}if(e.button===0){heavyT=G.time;I.held.atk=true}if(e.button===2)I.block=true,press('parry');if(e.button===1){e.preventDefault();press('lock')}});
  addEventListener('mouseup',e=>{drag=0;if(I.touch)return;if(e.button===0&&I.held.atk){I.held.atk=false;if(G.time-heavyT<.28)press('atk')}if(e.button===2)I.block=false});addEventListener('contextmenu',e=>e.preventDefault());
  addEventListener('mousemove',e=>{if(locked()||drag){const s=.0023*(G.settings.sens||1);I.lx-=e.movementX*s;I.ly+=e.movementY*s*(G.settings.inv?-1:1)}});
  addEventListener('wheel',e=>{if(!G.paused)G.camDist=clamp((G.camDist||4.2)+Math.sign(e.deltaY)*.4,2.4,7)},{passive:true});
  const touchOn=()=>{if(!I.touch){I.touch=true;document.body.classList.add('touch')}};if(matchMedia('(pointer:coarse)').matches)touchOn();addEventListener('touchstart',touchOn,{passive:true,once:true});
  // left half = floating stick, right half = look
  let st=null,lk=null;const base=document.getElementById('stick'),nub=document.getElementById('nub');
  v.addEventListener('touchstart',e=>{e.preventDefault();for(const t of e.changedTouches){if(t.clientX<innerWidth*.42&&!st){st={id:t.identifier,x:t.clientX,y:t.clientY};base.style.cssText=`display:block;left:${t.clientX}px;top:${t.clientY}px`;nub.style.transform=''}else if(!lk)lk={id:t.identifier,x:t.clientX,y:t.clientY,t:performance.now(),m:0}}},{passive:false});
  v.addEventListener('touchmove',e=>{e.preventDefault();for(const t of e.changedTouches){if(st&&t.identifier===st.id){let x=t.clientX-st.x,y=t.clientY-st.y;const d=Math.hypot(x,y),R=52;if(d>R){x*=R/d;y*=R/d}nub.style.transform=`translate(${x}px,${y}px)`;const q=Math.min(1,d/R);tv.x=x/R;tv.y=y/R;I.sprintT=d>R*1.55;if(q<.16)tv.x=tv.y=0}else if(lk&&t.identifier===lk.id){const s=.0052*(G.settings.sens||1);const dx=t.clientX-lk.x,dy=t.clientY-lk.y;I.lx-=dx*s;I.ly+=dy*s*.8*(G.settings.inv?-1:1);lk.m+=Math.abs(dx)+Math.abs(dy);lk.x=t.clientX;lk.y=t.clientY}}},{passive:false});
  const end=e=>{for(const t of e.changedTouches){if(st&&t.identifier===st.id){st=null;tv.x=tv.y=0;I.sprintT=false;base.style.display='none'}if(lk&&t.identifier===lk.id)lk=null}};v.addEventListener('touchend',end);v.addEventListener('touchcancel',end);
  for(const b of document.querySelectorAll('[data-b]')){const n=b.dataset.b;b.addEventListener('touchstart',e=>{e.preventDefault();e.stopPropagation();b.classList.add('on');if(n==='atk'){heavyT=G.time;I.held.atk=true}else if(n==='block'){I.block=true;press('parry')}else{press(n);if(n==='use'||'inv map journal esc'.includes(n))G.ui.key(n)}},{passive:false});const up=e=>{e.preventDefault();b.classList.remove('on');if(n==='atk'&&I.held.atk){I.held.atk=false;if(G.time-heavyT<.28)press('atk')}if(n==='block')I.block=false};b.addEventListener('touchend',up);b.addEventListener('touchcancel',up);b.addEventListener('click',()=>{if(!I.touch){press(n);G.ui.key(n)}})}
  document.addEventListener('gesturestart',e=>e.preventDefault());document.addEventListener('dblclick',e=>e.preventDefault());
}
const gb={};const GP={0:'jump',1:'dodge',2:'use',3:'flask',4:'s0',5:'atk',7:'heavy',9:'esc',8:'map',11:'lock',12:'s1',15:'s2',13:'s3',14:'inv'};
export function pollInput(dt){for(const k in I.q)I.q[k]-=dt;
  let x=(keys.KeyD||keys.ArrowRight?1:0)-(keys.KeyA||keys.ArrowLeft?1:0),y=(keys.KeyS||keys.ArrowDown?1:0)-(keys.KeyW||keys.ArrowUp?1:0);I.sprint=!!(((keys.ShiftLeft||keys.ShiftRight)&&G.time-shiftT>.15)||I.sprintT);
  if(I.held.atk&&G.time-heavyT>.28){I.held.atk=false;press('heavy')}
  const p=navigator.getGamepads?.()[0];if(p){const dz=v=>Math.abs(v)<.16?0:v;x+=dz(p.axes[0]);y+=dz(p.axes[1]);I.lx-=dz(p.axes[2]||0)*dt*2.8;I.ly+=dz(p.axes[3]||0)*dt*2;p.buttons.forEach((b,i)=>{const d=b.pressed||b.value>.4;if(d&&!gb[i]){if(i===6){I.block=true;press('parry')}const n=GP[i];if(n){press(n);G.ui?.key(n)}}if(!d&&gb[i]&&i===6)I.block=false;gb[i]=d});if(p.buttons[10]?.pressed)I.sprint=true}
  x+=tv.x;y+=tv.y;const m=Math.hypot(x,y);if(m>1){x/=m;y/=m}I.mx=x;I.my=y}
