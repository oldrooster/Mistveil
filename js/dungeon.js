// Interior zones built from ASCII floor plans.
import * as T from 'three';
import {G,PI,TAU,RNG,clamp} from './util.js';
import {Colliders} from './world.js';
import {Site,torch,barrel,crate,pillar,candle,shelf} from './kit.js';
import {addChest,addNote,addName,wardstone,addLever,illusion,bossSpot} from './landmarks.js';
// # solid  . floor  T torch  c chest  S illusory wall  P pillar  b barrel  g tomb  G gate  L lever  E exit  B boss  N name  n note  W wardstone  ~ water  s a m k d w p foes
export const PLANS={
 crypt:{n:'The Drowned Crypt',lvl:2,mus:'dungeon',fog:'#0c1413',amb:.5,wall:'stone',from:'chapel',map:[
  '########################','#E..####g..g####..n#####','#.T......d...TS..c.#####','#..#####g..g############','##.########.####.#######','##.####g.......s.g.#####','#...###..T..P....T.#####','#.d.L##.....s......#####','#.T.###g...P...g..g#####','#######.....########.###','#########G##############','#####T.........T########','#####..P..~~..P..S.c.###','#####.....~~.....#######','#####..P.....P...#######','#####T....B....T.#######','#######c.....#########  ','######################  '],
  notes:[['Sexton\'s ledger','Row 9: Fenn, Aldous. Row 9: Fenn, Aldous\' wife. Row 10: Quill, Nettie. Row 10: Tam, called Old.\n\nThe ink is a hundred years dry. You spoke to some of these people an hour ago.']],loot:[[['tonic',1],['ore',2],60],[['hood',1],40],[['ironsword',1],['ore',1],50]]},
 tunnels:{n:"Smuggler's Tunnels",lvl:4,mus:'dungeon',fog:'#0d110f',amb:.5,wall:'rock',from:'smug',map:[
  '######################','#E.T..#####..c########','#.....d..b#.T.########','###.#####....t..######','###.######.##.#..n####','#T...t####.##T#.b.####','#..b...~~~~~#.###.####','#.c##..~~d~~..T##.####','######.~~~~~#####t####','######T......#T....T##','########S#####.b.t..##','######.....###....c.##','######.N.T.#####b.####','######..c..###########','######################'],
  notes:[['Silas\' tally','Forty casks landed. Forty casks sold. Forty casks landed. Forty casks sold.\n\nIt is the same forty casks. I have marked them. God help me, it is the same forty.']],loot:[[['lead',1],80],[['leather',1],['oil',3],60],[['knife',1],['ore',3],90],[['ore',2],['tonic',2],120]],name:1},
 barrow:{n:'Barrow of the First Oath',lvl:12,mus:'dungeon',fog:'#0c0f14',amb:.45,wall:'rock',from:'barrow',map:[
  '######################','#E..####.....#########','#.T.....s.P..#..c#####','##.####....a.S.T.#####','##.####T....g#########','##s######.############','##....T##.####T....###','#####....s.......a.###','#####.####.####.g..###','#####.####c####....###','##T......########G####','##.g.s.g.####T.....T##','##.......####..k.s..##','##.g...g.T##....c...##','##...L...####.n....###','######################'],
  notes:[['Scratched into the wall','WE WERE SEVEN AT THE DOOR\nAND ONE WHO WALKED AWAY\n\nBelow it, the outline of a hand. You raise yours. It fits.']],loot:[[['spear',1],['ore',4],140],[['tonic',2],110],[['steelsword',1],['greathelm',1],160]]},
 weepcave:{n:"Weeper's Cave",lvl:13,mus:'dungeon',fog:'#0a1210',amb:.42,wall:'rock',from:'weepcave',map:[
  '####################','#E..#####....w######','#.T....w..T..#######','#..####.....####c.##','##.######.####....##','##.#####....#.w.T###','##w.T....w....######','####.####..#.#######','###...###S##..w#####','##..w..##.##T...####','##T....#c..#....####','###..c.#...##n.#####','########.#.#########','####################'],
  notes:[['A child\'s drawing','A house. A woman. A man. A small person with a very large lantern, standing apart from the others.\n\nUnderneath: "The keeper let me hold the light."']],loot:[[['bonedagger',1],['silk',1],150],[['shell',1],130],[['mail',1],['ore',4],100]]},
 undercroft:{n:'The Sunken Undercroft',lvl:21,mus:'dungeon',fog:'#0b1016',amb:.48,wall:'stone',from:'monastery',map:[
  '##########################','#E.T.#####.....#####c..###','#......m...P...T.S.....###','#..P.####...m..###########','##.######.....####g..g####','##.##########.####......##','##.T..k..~~..~.....m..T.##','##....P..~~~~~..P.......##','###G######~~#####g..g.L.##','###..####T..n#############','##.T.#####################','##.k......T.....T......###','####......P..~~..P.....###','####T........~~......T.###','####......P......P..B..###','####...................###','####T.....P..~~..P...T.###','########c....~~.....######','##########################'],
  notes:[['The Book of Names','Four hundred and eleven names in a careful hand. Fenn. Quill. Tam. Brannoc. Maud, and Maud\'s mother, and Maud\'s sons.\n\nThe last line is water-stained. You can only read the occupation: Keeper, Blackwater Light.']],loot:[[['warden',0],['star',3],['ore',6],300],[['star',2],['tonic',3],260]]},
 citadel:{n:'The Forgotten Citadel',lvl:25,mus:'dungeon',fog:'#0c1519',amb:.55,wall:'stone',from:'citadel',map:[
  '############################','#E..T####c..####T.....T#####','#.......k...####.P...P.#####','#.P.P.####.#####...k...#####','#...T.#####.a...........T.##','##.######T......P...P..#..##','##.#####..k..P..###G####..##','##...T.k........###.###..k##','####.######S#######.###.T.##','###T..W####..c#####.###...##','###....############.###..L##','#######T..........T.T#######','###T..........~~.......T####','###...P..P....~~...P..P.####','###..........~~~~.......####','###T......n..~~~~.......####','###...P..P...~~~~..P..P.####','###..........~~B~.......####','###T...................T####','######T...........T#########','############################'],
  notes:[['The last page of a log','Lamp lit at dusk. Wind south, rising.\n\nThe child has a fever. I sat with her only an hour. I closed my eyes only a moment.\n\nThe lamp']],loot:[[['star',3],['tonic',3],400],[['greatsword',1],['star',2],300]]}};
const CS=3.6,H=4.6;
export function buildDungeon(id){
  const P=PLANS[id],cols=new Colliders(),s=new Site(0,0,0,0,cols),g=s.g,R=RNG(id.length*77),m=P.map,nr=m.length,nc=Math.max(...m.map(r=>r.length)),at=(i,j)=>(m[j]||'')[i]||'#',sol=c=>c==='#'||c===' ',W=(i,j)=>[(i-nc/2)*CS,(j-nr/2)*CS];
  const rock=P.wall==='rock',wl=rock?2:10,wc=rock?[.62,.6,.56]:[.62,.66,.66],fl=rock?6:13,fc=rock?[.5,.48,.44]:[.85,.88,.86];let ci=0,ni=0;const levers=[],gates=[];const HH=id==='citadel'||id==='undercroft'?6.2:H;
  const z={id,n:P.n,lvl:P.lvl,mus:P.mus,cols,site:s,floor:()=>0,ceil:()=>HH,fog:P.fog,amb:P.amb,from:P.from,spawns:s.spawns,map:m};
  for(let j=0;j<nr;j++)for(let i=0;i<nc;i++){const c=at(i,j),[x,q]=W(i,j),h=CS/2;
    if(sol(c)){let e=false;for(const[a,b]of[[1,0],[-1,0],[0,1],[0,-1],[1,1],[-1,1],[1,-1],[-1,-1]])if(!sol(at(i+a,j+b)))e=true;if(e)s.col(x,q,CS,CS,-1,HH+2);continue}
    g.quad([x-h,0,q+h],[x+h,0,q+h],[x+h,0,q-h],[x-h,0,q-h],fc,fl,.4);g.quad([x-h,HH,q-h],[x+h,HH,q-h],[x+h,HH,q+h],[x-h,HH,q+h],[.35,.36,.36],wl,.35);
    const wd=(ax,az,bx,bz)=>{g.quad([ax,0,az],[bx,0,bz],[bx,HH,bz],[ax,HH,az],wc,wl,.42);if(!rock){const mx=(ax+bx)/2,mz=(az+bz)/2;const alongX=Math.abs(ax-bx)>.1;g.box(mx,0,mz,alongX?CS:.24,.3,alongX?.24:CS,{l:'stone',c:'#6a6c6a'});g.box(mx,HH-.35,mz,alongX?CS:.3,.35,alongX?.3:CS,{l:'stone',c:'#5a5c5a'})}else if(R()<.7)g.rock(ax+(bx-ax)*R(),R()*1.2,az+(bz-az)*R(),.5+R()*.8,{c:'#7a766e',d:1,rough:1.4})};
    if(sol(at(i,j-1)))wd(x-h,q-h,x+h,q-h);if(sol(at(i,j+1)))wd(x+h,q+h,x-h,q+h);if(sol(at(i-1,j)))wd(x-h,q+h,x-h,q-h);if(sol(at(i+1,j)))wd(x+h,q-h,x+h,q+h);
    const wallDir=()=>{for(const[a,b]of[[0,-1],[-1,0],[1,0],[0,1]])if(sol(at(i+a,j+b)))return[a,b];return[0,-1]},[a,b]=wallDir(),wx=x+a*(h-.3),wz=q+b*(h-.3),face=Math.atan2(-a,-b);
    switch(c){
      case'E':z.start=[x,q+.3];s.act(x+a*1,1,q+b*1,{r:2.2,label:'Leave '+P.n,fn:()=>G.game.leaveZone()});g.box(x+a*(h-.1),0,q+b*(h-.1),a?.2:1.8,2.8,a?1.8:.2,{l:'glow',c:'#2a4a50'});s.lamp(x,2.4,q,{c:'#80b8c8',i:7,d:10,steady:1});break;
      case'T':torch(s,wx+a*.1,2.3,wz+b*.1);break;
      case'P':pillar(s,x,q,HH,1,0);break;
      case'b':barrel(s,x-.5,q-.4);barrel(s,x+.4,q-.6);crate(s,x-.2,q+.6,0,.7,.4);break;
      case'g':g.box(x,0,q,1.3,.75,2.5,{l:'stone',c:'#8a8c88'});g.box(x,.75,q,1.45,.18,2.65,{l:'stone',c:'#767874'});s.col(x,q,1.4,2.6,0,.93);if(R()<.5)candle(s,x+.3,.93,q-.8,{dim:R()<.6});break;
      case'c':addChest(s,id+ci,wx,wz,face,P.loot[ci]||[[ 'tonic',1],80]);ci++;break;
      case'n':g.box(wx,0,wz,.6,.95,.6,{l:'plank'});candle(s,wx+.2,.95,wz);addNote(s,id+'n'+ni,wx,1,wz,...P.notes[ni]);ni++;break;
      case'N':addName(s,P.name,x,0,q);break;
      case'W':wardstone(s,x,q,'cit_in','Citadel Undercroft',0);G.stones.cit_in.zone='citadel';break;
      case'S':illusion(s,id+i+'_'+j,x,q,CS,HH,rock?'rock':'stone',sol(at(i,j-1))&&sol(at(i,j+1))?PI/2:0);break;
      case'L':levers.push([wx,wz,face]);break;
      case'G':gates.push([x,q,sol(at(i-1,j))?0:PI/2]);break;
      case'~':g.quad([x-h,.04,q+h],[x+h,.04,q+h],[x+h,.04,q-h],[x-h,.04,q-h],[.12,.2,.2],15,.4);break;
      case'B':bossSpot(s,{crypt:'morrow',undercroft:'thule',citadel:'keeper'}[id],x,q,0);s.lamp(x,3.6,q,{c:id==='crypt'?'#8ab0a0':'#80c8d8',i:12,d:18,steady:1});break;
      default:{const f={s:'skeleton',a:'archer',m:'monk',k:'knight',d:'drowned',t:'cutthroat',w:'spider'}[c];if(f)s.spawn(f,x,q,{id:id+i+'_'+j,lvl:P.lvl});else if(R()<.05)g.rock(x+R()-.5,.05,q+R()-.5,.22+R()*.2,{c:'#8a8880',d:0})}}}
  gates.forEach((gt,k)=>{const l=levers[k]||levers[0];addLever(s,id+'L'+k,l[0],l[1],l[2],gt[0],gt[1],gt[2],CS,HH)});
  if(id==='citadel'){const[x,q]=W(15,19);g.box(x,0,q-1,3,.5,2.4,{l:'stone'});g.box(x,.5,q-1.8,1.6,3.6,.5,{l:'plaster',c:'#8a8674',top:.6});g.box(x,.5,q-1.1,1.4,.6,1,{l:'plaster',c:'#8a8674'});for(let i=0;i<9;i++){const a=(i-4)*.2;g.tube([[x+a*1.5,2.4,q-1.9],[x+a*3.5,4.2,q-2],[x+a*4.2,5.6+Math.abs(a),q-1.7]],[.12,.08,.02],{l:'plaster',c:'#8f8a78',n:5})}s.col(x,q-1.4,1.8,1.4,0,3)}
  s.finish();return z}
