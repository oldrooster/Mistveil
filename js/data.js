// All balance data: items, spells, creatures, bosses, regions.
import {human,golem,beast,spider,wyrm} from './creatures.js';
// ---- Items. slot: weapon|body|head|charm|use|mat|key
export const ITEMS={
  // weapons: dmg, spd (attack seconds), reach, kind, combo
  cutlass:{n:'Salt-Eaten Cutlass',slot:'weapon',dmg:13,spd:.56,reach:2.2,kind:'sword',d:'It washed ashore in your hand. You do not remember picking it up.'},
  knife:{n:"Fisher's Knife",slot:'weapon',dmg:9.5,spd:.36,reach:1.7,kind:'dagger',crit:.15,v:40,d:'Quick. Smells faintly of eels.'},
  hatchet:{n:'Woodcutter\'s Axe',slot:'weapon',dmg:19,spd:.7,reach:2.1,kind:'axe',v:70,d:'Honest iron. Heavy blows stagger.'},
  ironsword:{n:'Iron Longsword',slot:'weapon',dmg:20,spd:.55,reach:2.4,kind:'sword',v:120,d:'Forged by Brannoc, who insists he made it this morning.'},
  spear:{n:'Boar Spear',slot:'weapon',dmg:23,spd:.62,reach:3.2,kind:'spear',v:180,d:'Reach enough to keep a hound off your throat.'},
  bellhammer:{n:'Morrow\'s Bell-Hammer',slot:'weapon',dmg:38,spd:1.0,reach:2.7,kind:'hammer',two:1,v:300,d:'It still hums the hour. Always the same hour.'},
  steelsword:{n:'Steel Bastard Sword',slot:'weapon',dmg:33,spd:.56,reach:2.5,kind:'sword',v:420,d:'A soldier\'s blade from the old garrison.'},
  sabre:{n:'Vane\'s Sabre',slot:'weapon',dmg:36,spd:.44,reach:2.4,kind:'sword',crit:.12,v:500,d:'The captain\'s own. The basket hilt is full of tiny shells.'},
  bonedagger:{n:'Marrow Fang',slot:'weapon',dmg:28,spd:.33,reach:1.8,kind:'dagger',crit:.28,v:460,d:'Carved from something that was not quite a wolf.'},
  thornaxe:{n:'Thornheart Axe',slot:'weapon',dmg:52,spd:.72,reach:2.4,kind:'axe',v:700,d:'The haft has roots. They seek your wrist.'},
  fenstaff:{n:'Fenwood Staff',slot:'weapon',dmg:26,spd:.6,reach:2.5,kind:'staff',mag:.3,v:650,d:'+30% spell power. Whispers when it rains, which is always.'},
  widowfang:{n:'Widowfang',slot:'weapon',dmg:44,spd:.32,reach:1.9,kind:'dagger',crit:.32,v:900,d:'A brood-mother\'s fang, still wet.'},
  greatsword:{n:'Garrison Greatsword',slot:'weapon',dmg:54,spd:.95,reach:3.1,kind:'great',two:1,v:950,d:'Swing it once and mean it.'},
  maul:{n:'Ossuar\'s Knuckle',slot:'weapon',dmg:84,spd:1.08,reach:2.9,kind:'hammer',two:1,v:1200,d:'A single bone from the hand of a god.'},
  ashbrand:{n:'Ashbrand',slot:'weapon',dmg:70,spd:.55,reach:2.6,kind:'sword',fire:1,v:1500,d:'Ser Cadmus never let it go out. Burns those it strikes.'},
  crook:{n:'The Abbot\'s Crook',slot:'weapon',dmg:52,spd:.58,reach:2.6,kind:'staff',mag:.6,v:1600,d:'+60% spell power. Four hundred and twelve notches.'},
  wyrmspear:{n:'Wyrmspine',slot:'weapon',dmg:80,spd:.6,reach:3.5,kind:'spear',fire:1,v:1800,d:'A single vertebral spine, still hot.'},
  lamplight:{n:'The Keeper\'s Light',slot:'weapon',dmg:92,spd:.5,reach:2.7,kind:'sword',light:1,mag:.35,v:0,d:'Not a sword. A beam from Blackwater lamp, remembered as a sword.'},
  // armour
  coat:{n:'Drowned Man\'s Coat',slot:'body',arm:4,look:{armor:'cloth',cloth:'#3f4a4c',cloth2:'#2e2a28',pants:'#2b2a2a'},d:'Never quite dries.'},
  leather:{n:'Harbour Leathers',slot:'body',arm:11,v:110,look:{armor:'leather',cloth:'#46453b',leather:'#4a3222',cape:'#39332b'},d:'Boiled, stitched, oiled against the salt.'},
  shroud:{n:'Graveshroud Robes',slot:'body',arm:9,mp:30,v:280,look:{armor:'robe',cloth:'#33303a',leather:'#4a3a2a',cape:'#26232c'},d:'+30 mana. Folded neatly, as if someone meant to wear it again.'},
  mail:{n:'Garrison Mail',slot:'body',arm:21,v:380,look:{armor:'mail',cloth:'#38424a',metal:'#83888c',leather:'#3f2d20',cape:'#2d3a44'},d:'The garrison of Gallows Pass left in a hurry. They left this.'},
  thornmail:{n:'Huntsman\'s Hide',slot:'body',arm:27,sta:25,v:700,look:{armor:'leather',cloth:'#3b3d2c',leather:'#54452e',cape:'#39422f',bulk:1.08},d:'+25 stamina. Rook\'s. It fits you, and that is unsettling.'},
  fenrobe:{n:'Sallow\'s Mantle',slot:'body',arm:22,mp:70,v:900,look:{armor:'robe',cloth:'#2f3a30',leather:'#5a4a2a',cape:'#26302a',shawl:'#4a4a34'},d:'+70 mana. Embroidered with every weather that never came.'},
  plate:{n:'Keep Plate',slot:'body',arm:38,v:1100,look:{armor:'plate',metal:'#8b9095',cloth:'#2c3238',cape:'#3a2022',bulk:1.08},d:'Full harness, soot-black in the joints.'},
  ashplate:{n:'Cadmus\' Oathplate',slot:'body',arm:47,hp:40,v:1600,look:{armor:'plate',metal:'#5b5552',trim:'#b06a30',cloth:'#2a2220',cape:'#6a2418',bulk:1.12,pauld:1.15},d:'+40 health. He was the only one who told you the truth.'},
  warden:{n:'Mistwarden\'s Regalia',slot:'body',arm:52,mp:60,hp:30,v:2200,look:{armor:'plate',metal:'#a8b4b8',trim:'#c8b070',cloth:'#28404a',cape:'#2a4a54',bulk:1.05},d:'+30 health, +60 mana. Seven were made. This is the eighth.'},
  hood:{n:'Oilskin Hood',slot:'head',arm:2,v:30,look:{hood:'#35342c'},d:'Keeps the drip off.'},
  openhelm:{n:'Garrison Sallet',slot:'head',arm:7,v:160,look:{helm:'open'},d:'Dented, once, from the inside.'},
  greathelm:{n:'Great Helm',slot:'head',arm:14,v:520,look:{helm:'great'},d:'The world becomes a slit.'},
  antlers:{n:'Crown of the Hart',slot:'head',arm:12,sta:20,v:800,look:{antler:'#7a6a50',hood:'#2f3526'},d:'+20 stamina. The branches move when you are not looking.'},
  hornhelm:{n:'Ashen Warhelm',slot:'head',arm:19,v:1200,look:{helm:'great',horn:1,visor:'#ff7a28'},d:'Something behind the visor is still lit.'},
  // charms
  shell:{n:'Whispering Shell',slot:'charm',regen:1,v:200,d:'Slowly mends you. It says a name you almost know.'},
  lead:{n:'Smuggler\'s Lead',slot:'charm',gold:.5,v:300,d:'+50% gold found.'},
  bellcharm:{n:'Clapper Shard',slot:'charm',hp:45,v:300,d:'+45 health.'},
  crowfoot:{n:'Hesper\'s Crowfoot',slot:'charm',crit:.12,v:400,d:'+12% critical chance.'},
  silk:{n:'Weeping Silk',slot:'charm',sta:35,v:500,d:'+35 stamina.'},
  emberheart:{n:'Cinder Heart',slot:'charm',dmgK:.15,v:900,d:'+15% weapon damage.'},
  tear:{n:'The Bride\'s Tear',slot:'charm',mag:.25,mp:30,v:900,d:'+25% spell power, +30 mana.'},
  locket:{n:'Wren\'s Locket',slot:'charm',hp:30,sta:20,mp:20,regen:1,v:0,d:'A tiny portrait of a family. The paint is new. The clothes are strange.'},
  // consumables & materials
  oil:{n:'Lamp Oil',slot:'use',v:25,stack:1,use:'bomb',d:'Throw it. It burns.'},
  tonic:{n:'Widow\'s Tonic',slot:'use',v:45,stack:1,use:'tonic',d:'Restores all stamina and mana, and sharpens blows for 30 seconds.'},
  ore:{n:'Cold Iron',slot:'mat',v:20,stack:1,d:'Brannoc uses it to improve weapons and armour.'},
  star:{n:'Star-Iron',slot:'mat',v:120,stack:1,d:'Fell into the Caldera. Needed for the finest work.'},
  gloomcap:{n:'Gloomcap',slot:'mat',v:12,stack:1,d:'A pale mushroom from Weeping Hollow. Nettie wants these.'},
  bread:{n:'Heel of Bread',slot:'key',d:'Maud bakes every morning. Nobody eats it.'},
  lampoil:{n:'Whale-Oil Cask',slot:'key',d:'Enough to light one last lamp.'}};
export const SPELLS={
  ember:{n:'Ember',ic:'🔥',mp:14,cd:.7,c:'#ff8030',d:'Hurl a bolt of lamp-fire.',pow:26},
  frost:{n:'Rime Ring',ic:'❄',mp:28,cd:5,c:'#9fe0ff',d:'A ring of cold bursts outward and slows everything it touches.',pow:30},
  mend:{n:'Mend',ic:'✚',mp:32,cd:8,c:'#ffe6a0',d:'Close your wounds.',pow:45},
  chain:{n:'Storm Thread',ic:'⚡',mp:26,cd:2.2,c:'#b0c8ff',d:'Lightning leaps between up to four foes.',pow:34},
  step:{n:'Mist Step',ic:'➤',mp:18,cd:3,c:'#a0fff0',d:'Become mist; reappear ahead. Passes through attacks.',pow:0},
  wisps:{n:'Corpse Candles',ic:'✺',mp:34,cd:7,c:'#80ffc0',d:'Four grave-lights orbit you, then hunt.',pow:20},
  root:{n:'Briar Grasp',ic:'❧',mp:30,cd:8,c:'#a0c060',d:'Thorns erupt in front of you, holding foes in place.',pow:38},
  dawn:{n:'Lamplight',ic:'☀',mp:55,cd:14,c:'#fff0c0',d:'The lamp of Blackwater turns its eye upon your enemies.',pow:110}};
// ---- Creatures. atks: k swing, dur seconds, hit fraction, r range, arc, dmg multiplier, t type
const A=(k,dur,hit,r,dmg=1,o={})=>({k,dur,hit,r,dmg,arc:1.1,...o});
const H=o=>()=>human(o);
export const FOES={
  drowned:{n:'Drowned',def:H({skin:'#76857c',bare:1,barefoot:1,gaunt:.7,barn:1,cloth:'#39413f',pants:'#2c3231',hair:'#1a201d',eye:'#a8d8c8'}),anim:'human',style:'zombie',hp:1,dmg:1,spd:2.3,atks:[A('r',1.35,.55,2.1),A('o',1.6,.6,2.2,1.4,{lunge:3})],gold:4,snd:'moan'},
  cutthroat:{n:'Cutthroat',def:H({armor:'leather',cloth:'#3a3b38',leather:'#3a2a20',hood:'#2a2826',void:1,voidEye:'#d8e0d0',cape:'#24221f',torn:1}),anim:'human',wpn:'cutlass',hp:1,dmg:1.1,spd:4.2,atks:[A('r',.95,.5,2.4),A('l',.85,.5,2.4),A('t',1.1,.55,3,1.3,{lunge:6})],gold:12,block:.25,snd:'grunt'},
  skeleton:{n:'Bonewalker',def:H({skull:1,skel:1,ribs:1,eye:'#7ad8ff',skin:'#a59a80'}),anim:'human',wpn:'rust',hp:.8,dmg:1.1,spd:3.4,atks:[A('r',1.1,.52,2.4),A('o',1.3,.55,2.5,1.4)],gold:6,snd:'bone'},
  archer:{n:'Bone Archer',def:H({skull:1,skel:1,ribs:1,eye:'#ffb060',skin:'#a59a80',hood:null}),anim:'human',wpn:'staffw',hp:.7,dmg:.9,spd:3,keep:11,atks:[A('c',1.7,.6,22,.9,{t:'proj',p:'bone'})],gold:7,snd:'bone'},
  hound:{n:'Gravehound',def:()=>beast({spine:1}),anim:'beast',scale:1,hp:.75,dmg:.9,spd:7.2,atks:[A('b',.85,.5,2.5,1,{lunge:7}),A('b',1.05,.55,4,1.25,{lunge:11})],gold:2,snd:'growl',circle:1},
  bogling:{n:'Bogling',def:H({skin:'#5b6a45',bare:1,barefoot:1,gaunt:.5,cloth:'#3a4030',pants:'#30352a',hair:'#2c3520',eye:'#f0e060',bulk:1.15,beard:1}),anim:'human',style:'hunch',scale:.72,hp:.65,dmg:.85,spd:4.8,atks:[A('r',.8,.5,1.8),A('t',1,.55,2.6,1.2,{lunge:8}),A('c',1.5,.6,14,.7,{t:'proj',p:'mud'})],gold:5,snd:'chitter'},
  wraith:{n:'Mist-Wraith',def:H({ghostly:1,cloth:'#8fb0b4',skin:'#a8c8c8',hood:'#7d9a9e',void:1,gaunt:.6}),anim:'human',style:'float',ghost:1,glow:'#4a8a90',hp:.85,dmg:1.15,spd:3.8,atks:[A('r',1.2,.55,2.4,1,{lunge:4}),A('c',1.6,.6,18,.95,{t:'proj',p:'soul'})],gold:7,snd:'wail',tele:1},
  spider:{n:'Weaver',def:()=>spider(),anim:'spider',scale:.85,hp:.8,dmg:1,spd:5.2,atks:[A('b',.95,.5,2.4,1,{lunge:6}),A('b',1.5,.6,13,.7,{t:'proj',p:'web'})],gold:3,snd:'chitter'},
  barkwight:{n:'Bark-Wight',def:()=>golem({c:'#4a4136',c2:'#33301f',eye:'#a8e060',bone:'#5d503c',branch:1,spikes:1,noise:[.03,26]}),anim:'human',scale:1.35,hp:2.4,dmg:1.5,spd:2.7,atks:[A('r',1.6,.58,3.2),A('s',2,.6,4.2,1.5,{t:'slam',rad:3.6})],gold:10,snd:'groan',poise:3},
  golem:{n:'Ossuary Hulk',def:()=>golem({ribs:1,spikes:1,c:'#6a655a',c2:'#4a463c'}),anim:'human',scale:1.4,hp:2.6,dmg:1.6,spd:2.5,atks:[A('r',1.6,.58,3.3),A('s',2,.6,4.4,1.5,{t:'slam',rad:4})],gold:14,ore:.5,snd:'groan',poise:4},
  ghoul:{n:'Ash Ghoul',def:H({skin:'#3a3431',bare:1,barefoot:1,gaunt:1,cloth:'#2a2421',pants:'#241f1c',hair:0,eye:'#ff7a28'}),anim:'human',style:'hunch',glow:'#a03008',hp:.95,dmg:1.05,spd:5.4,atks:[A('r',.8,.5,2.1),A('l',.75,.5,2.1),A('t',1.05,.55,3,1.4,{lunge:9})],gold:6,snd:'moan'},
  knight:{n:'Hollow Knight',def:H({armor:'plate',helm:'great',metal:'#5d6164',cloth:'#23282c',cape:'#1f2529',torn:1,visor:'#8fe0ff'}),anim:'human',wpn:'steelsword',scale:1.08,hp:1.9,dmg:1.35,spd:3.5,atks:[A('r',1.1,.52,2.7),A('l',1,.52,2.7),A('o',1.5,.58,2.9,1.6),A('t',1.2,.55,3.4,1.3,{lunge:7})],block:.4,gold:16,snd:'armor',poise:2.5},
  ashknight:{n:'Cinder Knight',def:H({armor:'plate',helm:'great',horn:1,metal:'#3c3532',trim:'#8a4a20',cloth:'#2a1c18',cape:'#4a1a12',torn:1,visor:'#ff6a20'}),anim:'human',wpn:'greatsword',scale:1.12,hp:2.1,dmg:1.5,spd:3.3,atks:[A('r',1.35,.56,3.2),A('o',1.7,.6,3.4,1.6,{t:'slam',rad:2.6,fire:1}),A('l',1.25,.55,3.2)],block:.2,gold:18,snd:'armor',poise:3},
  monk:{n:'Drowned Brother',def:H({armor:'robe',cloth:'#3a372f',hood:'#322f29',void:1,voidEye:'#9fe8c0',leather:'#5a4a30'}),anim:'human',wpn:'staffw',hp:1,dmg:1.2,spd:2.6,keep:9,atks:[A('c',1.5,.6,20,1,{t:'proj',p:'soul',n:3}),A('o',1.3,.55,2.5,1.2)],gold:11,snd:'moan'},
};
export const BOSSES={
  morrow:{n:'Sexton Morrow',title:'The Bellringer Below',lvl:3,hp:7,dmg:1.25,spd:2.8,scale:1.35,anim:'human',style:'zombie',def:H({skin:'#6f7d78',armor:'robe',cloth:'#2e3334',leather:'#5a4a30',gaunt:.4,beard:2,hair:'#4a5450',barn:1,eye:'#ffe0a0',bulk:1.15}),wpn:'bellhammer',atks:[A('r',1.5,.56,3.4),A('o',1.9,.6,3.6,1.5,{t:'slam',rad:3.4}),A('s',2.4,.62,16,1.1,{t:'ring',rad:12,ph:1})],mem:'m1',drop:['bellhammer'],spell:'ember',oath:1},
  vane:{n:'Captain Isolde Vane',title:'She Who Went Back',lvl:7,hp:8.5,dmg:1.2,spd:5,scale:1.12,anim:'human',ghost:1,glow:'#3a8a98',def:H({fem:1,armor:'leather',cloth:'#6a8488',leather:'#4a5a5c',skin:'#9ababa',hat:'wide',hatc:'#3a4a4e',long:1,hair:'#4a5a5a',cape:'#4a6468',torn:1,eye:'#d0ffff'}),wpn:'sabre',atks:[A('r',.85,.5,2.8),A('l',.75,.5,2.8),A('t',1.1,.55,8,1.4,{lunge:15}),A('c',1.9,.6,30,.9,{t:'rain',n:5,rad:2.4,ph:1,c:'#6ad0e0'}),A('c',1.6,.6,24,.9,{t:'proj',p:'soul',n:5,ph:1})],mem:'m2',drop:['sabre'],spell:'step',oath:1},
  hart:{n:'Rook, the Hart of Thorns',title:'He Who Carried Them',lvl:11,hp:10,dmg:1.45,spd:5.6,scale:1.75,anim:'human',def:()=>human({skin:'#4a4236',bare:1,barefoot:1,bulk:1.35,cloth:'#3a3a28',pants:'#33301f',antler:'#7d6c50',antlerS:1.5,skull:1,eye:'#b8ff70',hair:0,cape:'#3d4028',torn:1,noise:[.012,40]}),atks:[A('r',1.2,.54,3.8),A('l',1.1,.54,3.8),A('t',1.6,.6,16,1.5,{t:'charge',lunge:17}),A('s',2,.6,5,1.4,{t:'slam',rad:5}),A('c',2.1,.6,30,1,{t:'rain',n:7,rad:2.2,ph:1,c:'#a0c050'})],mem:'m3',drop:['thornaxe','antlers'],spell:'root',oath:1},
  sallow:{n:'Mother Sallow',title:'She Who Knew the Price',lvl:14,hp:9.5,dmg:1.25,spd:3.2,scale:1.25,keep:10,anim:'human',style:'float',def:H({fem:1,armor:'robe',cloth:'#2e382c',skin:'#7a8468',hood:'#2a3228',shawl:'#4a4a30',gaunt:.8,eye:'#f0e878',cape:'#242c22',torn:1,antler:'#5a5040',antlerS:.55}),wpn:'fenstaff',atks:[A('c',1.3,.55,26,1,{t:'proj',p:'soul',n:5}),A('c',2,.6,30,1,{t:'rain',n:8,rad:2.4,c:'#80c060'}),A('s',2.2,.6,24,1,{t:'summon',s:'bogling',n:3,ph:1}),A('o',1.2,.55,3,1.3),A('s',2.2,.62,16,1.1,{t:'ring',rad:14,ph:1})],tele:1,mem:'m4',drop:['fenstaff','fenrobe'],spell:'wisps',oath:1},
  ossuar:{n:'Ossuar',title:'The Knuckle of God',lvl:17,hp:13,dmg:1.7,spd:3.4,scale:3.1,anim:'human',def:()=>golem({c:'#8d8470',c2:'#5f5846',ribs:1,spikes:1,eye:'#ffb850',bone:'#b8ac8c'}),atks:[A('r',1.9,.58,6.5),A('l',1.8,.58,6.5),A('s',2.4,.6,9,1.5,{t:'slam',rad:7}),A('s',2.8,.62,24,1.1,{t:'ring',rad:20}),A('c',2.2,.6,34,1,{t:'rain',n:9,rad:3,ph:1,c:'#e0c080'}),A('s',2.4,.6,30,1,{t:'summon',s:'skeleton',n:3,ph:1})],poise:99,mem:'m5',drop:['maul'],star:3,spell:'chain',oath:1},
  cadmus:{n:'Ser Cadmus',title:'The Honest Knight',lvl:20,hp:11.5,dmg:1.55,spd:4.6,scale:1.32,anim:'human',def:H({armor:'plate',helm:'great',horn:1,metal:'#4a423e',trim:'#b8652a',cloth:'#2a1c18',cape:'#6a1e12',torn:1,visor:'#ff8028',pauld:1.2,bulk:1.1}),wpn:'ashbrand',atks:[A('r',1.1,.53,3.6),A('l',1,.53,3.6),A('o',1.6,.58,4,1.6,{t:'slam',rad:4,fire:1}),A('t',1.2,.55,12,1.5,{lunge:18}),A('c',2.1,.6,30,1,{t:'rain',n:9,rad:2.4,ph:1,c:'#ff7020',fire:1}),A('s',2.2,.6,18,1.2,{t:'ring',rad:15,ph:1,fire:1})],block:.3,mem:'m6',drop:['ashbrand','ashplate','hornhelm'],oath:1},
  thule:{n:'Abbot Thule',title:'He Who Wrote the Names',lvl:23,hp:11,dmg:1.4,spd:3.4,scale:1.4,keep:9,anim:'human',style:'float',ghost:1,glow:'#6a7ac0',def:H({armor:'robe',cloth:'#8088a0',skin:'#aab0c8',beard:3,hair:'#c0c4d8',shawl:'#a0a4b8',cape:'#6a7090',torn:1,eye:'#e0e8ff',gaunt:.6}),wpn:'crook',atks:[A('c',1.3,.55,28,1,{t:'proj',p:'soul',n:7}),A('c',2,.6,32,1,{t:'rain',n:10,rad:2.4,c:'#a0b0ff'}),A('s',2.2,.62,20,1.1,{t:'ring',rad:17}),A('s',2.2,.6,30,1,{t:'summon',s:'monk',n:2,ph:1}),A('o',1.2,.55,3.4,1.4)],tele:1,mem:'m7',drop:['crook'],spell:'dawn',oath:1},
  keeper:{n:'The Keeper of Mistveil',title:'The Half of You That Stayed',lvl:26,hp:15,dmg:1.55,spd:5.4,scale:1.12,anim:'human',mirror:1,glow:'#4aa0a8',def:H({armor:'plate',metal:'#7a8a90',cloth:'#1c2a30',cape:'#20343a',torn:1,hood:'#1c2a30',void:1,crown:'#c0b898',crownGlow:.25}),wpn:'lamplight',atks:[A('r',.85,.5,3.1),A('l',.75,.5,3.1),A('t',1.1,.54,14,1.4,{lunge:20}),A('o',1.4,.57,4,1.6,{t:'slam',rad:4.2}),A('c',1.3,.55,30,1,{t:'proj',p:'soul',n:7}),A('c',2,.6,34,1,{t:'rain',n:11,rad:2.4,ph:1,c:'#80e0e8'}),A('s',2,.6,22,1.2,{t:'ring',rad:18,ph:1}),A('s',2,.6,34,1,{t:'beam',ph:2})],tele:1,drop:['warden'],final:1},
  bride:{n:'The Howling Bride',title:'She Waits at the Edge',lvl:12,hp:7.5,dmg:1.3,spd:4.4,scale:1.3,anim:'human',style:'float',ghost:1,glow:'#80a0b0',def:H({fem:1,ghostly:1,cloth:'#c0ccd0',skin:'#c8d8d8',long:1,hair:'#a8b8b8',cape:'#b8c8cc',torn:1,gaunt:.8,eye:'#ffffff'}),atks:[A('r',1,.52,3),A('s',2.1,.6,20,1.1,{t:'ring',rad:16}),A('c',1.4,.55,26,1,{t:'proj',p:'soul',n:5}),A('c',2,.6,30,1,{t:'rain',n:7,rad:2.4,ph:1,c:'#d0e8f0'})],tele:1,drop:['tear'],spell:'frost',flag:'bride'},
  brood:{n:'Old Nettlewidow',title:'Mother of Weavers',lvl:9,hp:8.5,dmg:1.35,spd:5.2,scale:2.5,anim:'spider',def:()=>spider({c:'#2c2420',c2:'#6a2a1c',eye:'#ff4020'}),atks:[A('b',1.1,.52,5,1,{lunge:7}),A('b',1.5,.58,16,1.3,{t:'charge',lunge:14}),A('b',1.4,.55,24,.8,{t:'proj',p:'web',n:5}),A('b',2.2,.6,24,1,{t:'summon',s:'spider',n:3,ph:1})],drop:['widowfang','silk'],flag:'brood'},
  wyrm:{n:'Cindermaw',title:'The Mountain\'s Tongue',lvl:21,hp:11,dmg:1.6,spd:4.2,scale:2.3,anim:'wyrm',def:()=>wyrm({hot:.0,belly:'#8a3410'}),atks:[A('b',1.6,.56,8,1.2),A('b',1.7,.56,30,1,{t:'proj',p:'fire',n:7}),A('b',2.3,.6,34,1,{t:'rain',n:10,rad:3,c:'#ff6018',fire:1}),A('b',1.9,.58,16,1.4,{t:'charge',lunge:13}),A('b',2.3,.6,20,1.1,{t:'ring',rad:17,ph:1,fire:1})],poise:99,drop:['wyrmspear','emberheart'],flag:'wyrm'},
};
// ---- Regions (ellipses in map pixels, first match wins)
const T1=[1,1,1];
export const REGIONS=[
  {id:'isle',n:'Isle of Whispers',e:[[215,200,55,45]],lvl:10,mus:'forest',haze:1.3,mist:1.6,tint:[.9,1,1.05],mix:['wraith'],camps:0},
  {id:'smug',n:"Smuggler's Crevice",e:[[300,488,46,34]],lvl:3,mus:'wilds',mix:['cutthroat','drowned'],camps:2},
  {id:'harbor',n:'The Drowned Harbor',e:[[412,425,52,42]],lvl:3,mus:'wilds',haze:1.2,mist:1.6,mix:['drowned','drowned','bogling'],camps:5},
  {id:'town',n:'Briarport',e:[[400,562,118,84]],lvl:1,mus:'town',haze:.85,mist:.7,tint:[1.04,1,.96],mix:[],camps:0},
  {id:'gallows',n:"Siren's Gallows",e:[[205,345,72,66]],lvl:5,mus:'wilds',haze:1.05,mix:['drowned','skeleton','cutthroat'],camps:6},
  {id:'mire',n:'Mistveil Mire',e:[[362,335,86,40]],lvl:4,mus:'forest',haze:1.25,mist:2.2,tint:[.94,1.03,.94],mix:['bogling','bogling','drowned'],camps:6},
  {id:'howl',n:'Howling Cliffs',e:[[420,195,78,70]],lvl:9,mus:'wilds',haze:.9,mist:.6,tint:[.96,1,1.06],mix:['hound','wraith','skeleton'],camps:5},
  {id:'bleak',n:'Bleakwood Forest',e:[[585,232,108,62]],lvl:9,mus:'forest',haze:1.7,mist:1.8,tint:[.88,.95,.98],mix:['hound','barkwight','wraith','hound'],camps:9},
  {id:'fen',n:'The Wailing Fen',e:[[800,245,112,92]],lvl:12,mus:'forest',haze:1.6,mist:2.6,tint:[.9,1.04,.96],mix:['bogling','wraith','drowned','wraith'],camps:10},
  {id:'caldera',n:'The Hollow Caldera',e:[[545,383,68,46]],lvl:15,mus:'ash',haze:1.4,mist:1.2,tint:[1.02,.99,.92],mix:['skeleton','archer','golem'],camps:5},
  {id:'pass',n:'Gallows Pass',e:[[510,480,72,48]],lvl:3,mus:'wilds',mix:['skeleton','hound','cutthroat'],camps:5},
  {id:'weep',n:'Weeping Hollow',e:[[690,500,92,72]],lvl:7,mus:'forest',haze:1.7,mist:2,tint:[.92,.96,1.02],mix:['spider','spider','skeleton','wraith'],camps:8},
  {id:'crag',n:'Cinder Crag',e:[[712,632,60,52]],lvl:19,mus:'ash',haze:1.3,tint:[1.25,.9,.75],mix:['ghoul','ashknight'],camps:3},
  {id:'keep',n:'Shattered Keep',e:[[900,612,42,34]],lvl:19,mus:'ash',haze:1.3,tint:[1.15,.95,.85],mix:['ashknight'],camps:0},
  {id:'widow',n:"Widow's Watch",e:[[980,612,34,34]],lvl:18,mus:'ash',haze:1.1,tint:[1.05,.98,.95],mix:['ghoul'],camps:1},
  {id:'ash',n:'The Ashlands',e:[[845,582,150,62]],lvl:17,mus:'ash',haze:1.45,mist:.8,tint:[1.18,.95,.84],mix:['ghoul','ghoul','ashknight'],camps:9},
  {id:'monas',n:'The Sunken Monastery',e:[[1105,552,46,48]],lvl:20,mus:'dungeon',haze:1.2,mist:1.6,mix:['monk','skeleton'],camps:3},
  {id:'light',n:'Blackwater Head',e:[[1150,420,34,46]],lvl:18,mus:'wilds',haze:.9,mist:1,mix:['wraith'],camps:0},
  {id:'gloom',n:'The Gloomwood',e:[[1010,500,150,68]],lvl:18,mus:'forest',haze:1.7,mist:1.5,tint:[.86,.98,.92],mix:['barkwight','spider','hound','knight'],camps:10},
  {id:'cove',n:"Wraith's Cove",e:[[1030,288,58,34]],lvl:16,mus:'forest',haze:1.3,mist:2,tint:[.9,1,1.05],mix:['wraith','drowned'],camps:3},
  {id:'whis',n:'Whispering Woods',e:[[975,338,120,52]],lvl:15,mus:'forest',haze:1.5,mist:1.5,tint:[.9,1.02,.94],mix:['wraith','barkwight','hound'],camps:8},
  {id:'cit',n:'The Forgotten Citadel',e:[[1000,185,84,64]],lvl:23,mus:'dungeon',haze:1.5,mist:1.5,tint:[.86,.98,1.08],mix:['knight','wraith','knight'],camps:5},
  {id:'spine',n:'The Spine of Bones',e:[[620,335,130,60],[770,420,100,80]],lvl:13,mus:'ash',haze:1,mist:.8,tint:[.95,.98,1.04],mix:['golem','archer','skeleton'],camps:6},
  {id:'moor',n:'Mistveil Moors',e:[[672,378,900,600]],lvl:0,mus:'wilds',mix:['skeleton','hound','drowned'],camps:12}];
export const regionAt=(X,Y)=>{for(const r of REGIONS)for(const e of r.e)if(((X-e[0])/e[2])**2+((Y-e[1])/e[3])**2<1)return r;return REGIONS[REGIONS.length-1]};
export const moorLvl=X=>X<460?4:X<700?8:X<900?13:16;
export const hpAt=l=>42*Math.pow(1.125,l-1),dmgAt=l=>9*Math.pow(1.085,l-1),xpAt=l=>13*Math.pow(1.13,l-1),needXp=l=>Math.floor(58*Math.pow(1.165,l-1));
