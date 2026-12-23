"use strict";
/* ================= 🗺 ADVENTURE LEVELS =================
   Six hand-built worlds. Every one has its own terrain, creatures, gimmick, puzzles and boss.
   Heights (h) are measured UP from the ground line (y=442); x grows to the right.
   Loaded before the main script, so nothing here may touch its globals at load time. */
const CHAPTERS = [null,
  { name:'Grump King',    title:'Sprout Meadow',   icon:'🌱', boss:'king',    goal:9000, hp:36, scene:'meadow',
    tip:'shoot seed buds — they grow into stairs!' },
  { name:'Storm Queen',   title:'Thunder Peaks',   icon:'⛈', boss:'storm',   goal:9600, hp:40, scene:'tempest', glide:true,
    tip:'hold jump to glide · ride the updrafts!' },
  { name:'Crystal Golem', title:'Glow Grotto',     icon:'🔮', boss:'golem',   goal:9400, hp:52, scene:'grotto',  dark:true,
    tip:'light the lamps — the dark hides a path' },
  { name:'Inky the Kraken', title:'Coral Abyss',   icon:'🌊', boss:'kraken',  goal:8600, hp:54, scene:'ocean',   swim:true,
    tip:'tap jump to swim · breathe at the bubbles!' },
  { name:'Baron Gumball', title:'Candy Factory',   icon:'🍭', boss:'baron',   goal:9000, hp:60, scene:'candy',
    tip:'hit the swirl to swap pink and blue blocks' },
  { name:'Eclipse Cat',   title:'Moon Citadel',    icon:'🌙', boss:'eclipse', goal:9600, hp:70, scene:'space',   gravity:1500, jump:[-640,-540],
    tip:'arrow beams flip gravity — walk on the ceiling!' },
];

/* builder handed to every level */
function levelKit(A){
  const Y=h=>442-h;
  const K={
    /* solids */
    g(x0,x1,h=0){ A.solids.push({x:x0,y:Y(h),w:x1-x0,h:A.y1+260-Y(h),k:'g'}); },          /* ground down to the abyss */
    s(x,h,w,t=30,k='b'){ A.solids.push({x,y:Y(h),w,h:t,k}); },                              /* block, h = its top */
    c(x0,x1,h,t=90){ A.solids.push({x:x0,y:Y(h)-t,w:x1-x0,h:t,k:'c'}); },                   /* ceiling, h = its underside */
    belt(x0,x1,h,v,t=34){ A.solids.push({x:x0,y:Y(h),w:x1-x0,h:t,k:'belt',v}); },
    /* thin platforms you can jump up through */
    p(x,h,w,o){ const p=Object.assign({x,y:Y(h),w,dx:0,dy:0},o||{}); p.ox=p.x; p.oy=p.y; p.oy0=p.y; if(p.crumble) p.shakeT=0; A.plats.push(p); return p; },
    m(key,x,h=0,o){ return advMob(key,x,Y(h),o); },
    o(type,x,h,o){ const q=Object.assign({type,x,y:Y(h)},o||{}); A.objs.push(q); return q; },
    t(x,h,n,dx=45,dh=0){ for(let i=0;i<n;i++) A.items.push({t:'treat',x:x+i*dx,y:Y(h+i*dh)}); },
    arc(x,h,n,dx,up){ for(let i=0;i<n;i++) A.items.push({t:'treat',x:x+i*dx,y:Y(h+Math.sin(Math.PI*i/(n-1))*up)}); },
    heart(x,h){ A.items.push({t:'heart',x,y:Y(h)}); },
    buff(kind,x,h){ A.items.push({t:'buff',kind,x,y:Y(h)}); },
    star(x,h){ A.coins.push({x,y:Y(h),got:false}); },
    flag(x,h=0,r=260){ A.flags.push({x,y:Y(h),r}); },
    cage(x,h=0){ A.cageAt=[x,Y(h)]; },
    sign(x,h,text){ K.o('sign',x,h,{text}); },
    Y,
  };
  return K;
}

const LEVELS = [null,

/* ───────── 1 · 🌱 SPROUT MEADOW — plants are your tools: bounce, grow, push ───────── */
function(K){
  const {g,s,p,m,o,t,arc,heart,buff,star,flag,cage,sign}=K;
  g(-300,1150); sign(230,0,'← → move · jump twice · ✦ throws snacks');
  t(330,40,5); m('snail',660); arc(780,60,5,45,70); m('hog',960,0,{range:70});
  /* first cliff + mushroom trampoline up to a tree ledge */
  arc(1165,70,4,40,60);
  g(1300,2100); flag(1340);
  o('spring',1450,0,{pow:1080,skin:'shroom'}); s(1530,225,280,26,'wood'); t(1570,265,4,60); star(1770,300);
  m('bee',1720,120); m('mush',1900);
  /* hills to the first big cliff — grow a beanstalk across it */
  g(2100,2300,60); g(2300,2500,120); t(2140,100,3);
  sign(2350,120,'a sleepy seed… wake it with a snack! ✦');
  o('bud',2440,185,{grow:[[2545,150,96],[2675,195,96],[2805,150,96]]});
  arc(2560,200,6,60,40);
  s(2852,-50,100,40,'b'); star(2900,-10);
  /* log-roll slope */
  g(2960,4200); flag(3010); sign(3090,0,'rolling logs! jump them, or stomp for points');
  o('logs',4215,0,{x2:2980,v:175,every:2.7}); t(3250,40,4); m('hog',3520,0,{range:90}); arc(3640,60,6,45,80);
  m('cater',3950,0,{range:110});
  g(4200,4700,70); cage(4470,70); heart(4600,110); flag(4270,70);
  /* falling leaves */
  p(4760,75,86,{crumble:true,skin:'leaf'}); p(4892,105,86,{crumble:true,skin:'leaf'}); p(5012,70,86,{crumble:true,skin:'leaf'});
  arc(4790,130,6,55,40); m('bee',4930,210);
  /* pumpkin & pressure plate */
  g(5150,6300); s(5230,100,150,100,'b'); o('box',5296,100,{s:46,skin:'pumpkin',minX:5412});
  sign(5185,0,'the gate wants something heavy… 🎃');
  o('plate',5650,0,{w:70,sig:'pump'}); o('door',5900,0,{w:36,ht:330,sig:'pump',need:1,skin:'wood'});
  t(5980,40,4); flag(5960); heart(6200,40);
  /* bouncing over the great ravine */
  for(const [x,h] of [[6440,-30],[6700,-10],[6960,-30]]){ g(x,x+84,h); o('spring',x+42,h,{pow:1000,skin:'shroom'}); }
  arc(6330,90,4,40,60); arc(6500,150,5,50,90); star(6742,330); m('bee',6850,190); arc(6780,150,5,50,90);
  /* climb the giant tree stump: the seed is on its near side */
  g(7200,9400); flag(7260); m('cater',7430,0,{range:90,el:1});
  s(7700,330,130,330,'wood'); o('bud',7655,70,{grow:[[7530,95,90],[7400,185,90],[7540,265,110]]});
  sign(7330,0,'too tall! is there another seed?');
  t(7715,370,3,50); m('hog',7765,330,{range:36}); buff('dmg',7765,420);
  o('spring',7850,0,{pow:1150,skin:'shroom'});
},

/* ───────── 2 · ⛈ THUNDER PEAKS — an umbrella, updrafts and lightning ───────── */
function(K){
  const {g,s,p,m,o,t,arc,heart,buff,star,flag,cage,sign}=K;
  g(-300,900); sign(230,0,'your umbrella is open: hold jump in the air to glide ☂');
  arc(330,60,6,50,60); m('crow',720,130);
  /* stone needles under scheduled lightning */
  g(1030,1220,40); g(1370,1510,90); g(1660,1900,140);
  o('bolt',1125,40,{every:3,ph:0}); o('bolt',1440,90,{every:3,ph:1.5});
  arc(900,90,4,45,40); m('goat',1780,140,{range:90}); t(1690,185,3); flag(1700,140);
  /* first updraft: ride to the vanishing clouds */
  o('updraft',2010,-90,{w:120,top:470,v:430}); for(let i=0;i<5;i++) t(2010,150+i*60,1); star(2010,540);
  sign(1870,140,'wind blows UP here — step in!');
  p(2130,420,150,{skin:'cloud'});
  p(2340,430,120,{skin:'cloud',blink:3.2,ph:0}); p(2520,400,120,{skin:'cloud',blink:3.2,ph:1.6}); p(2700,370,130,{skin:'cloud',blink:3.2,ph:0});
  m('puff',2600,540); arc(2350,480,7,60,20);
  /* gusty needles: wait for the calm */
  g(2900,3400,300); flag(2950,300); sign(3090,300,'a headwind! cross while it rests');
  m('goat',3240,300,{range:80});
  o('gust',3400,130,{w:520,ht:420,v:-190,on:1.7,off:1.9}); g(3530,3610,260); g(3740,3820,220); arc(3420,340,4,40,30); m('crow',3700,430);
  /* 🔌 the storm gate: wake three lightning rods */
  g(3920,4850,100); flag(3980,100); sign(4090,100,'3 rods wake the storm gate — hit one, then stand clear! ⚡');
  o('rod',4280,100,{sig:'rod'});
  o('updraft',4500,100,{w:84,top:470,v:420}); s(4590,400,150,26,'b'); o('rod',4690,400,{sig:'rod'}); t(4500,200,1); t(4500,300,1);
  m('puff',4330,330);
  s(4910,-20,130,40,'b'); o('rod',5000,-20,{sig:'rod'}); heart(4930,20);
  g(5110,5470,100); o('door',5300,100,{w:40,ht:340,sig:'rod',need:3,skin:'storm'}); flag(5380,100);
  /* kites & strikes */
  p(5560,110,110,{skin:'kite',mx:75,spd:1.1,ph:0}); p(5880,170,110,{skin:'kite',my:60,spd:1.3,ph:1}); p(6210,130,110,{skin:'kite',mx:90,spd:1.1,ph:2});
  o('bolt',5795,-200,{every:2.8,ph:0.4}); o('bolt',6110,-200,{every:2.8,ph:1.8}); star(6110,330); arc(5560,170,8,90,40);
  g(6560,7000,60); flag(6610,60); cage(6800,60); m('crow',6900,220,{el:1});
  /* the long glide: hop from wind to wind */
  for(const [x,top] of [[7110,420],[7400,430],[7690,420]]) o('updraft',x,-120,{w:100,top,v:430});
  arc(7130,330,5,60,40); arc(7420,330,5,60,40); star(7555,60); m('puff',7540,470); m('crow',7840,360);
  g(7920,9950); flag(7980); buff('shield',8060,150); m('goat',8260,0,{range:120});
},

/* ───────── 3 · 🔮 GLOW GROTTO — darkness, hidden paths, a mine-cart ride ───────── */
function(K){
  const {g,s,c,p,m,o,t,arc,heart,buff,star,flag,cage,sign}=K;
  g(-300,1300); c(-300,3060,340,420);
  sign(230,0,'watch the ceiling — and look for lamps 🔮');
  for(const x of [470,610,930]) o('stal',x,340,{floor:0});
  t(330,40,6); m('spider',780,340); m('slime',1080);
  for(const x of [120,700,1180]) o('glow',x,0);
  /* invisible bridge, only solid in lamplight */
  sign(1130,0,'light shows what the dark hides');
  o('lamp',1250,85,{dur:9,grp:'a'});
  p(1350,30,110,{lamp:'a',skin:'crystal'}); p(1530,75,110,{lamp:'a',skin:'crystal'}); p(1715,40,110,{lamp:'a',skin:'crystal'});
  arc(1370,90,8,60,40); m('bat',1620,210);
  /* 🎵 singing crystals */
  g(1900,3060); flag(1950); o('glow',1990,0);
  sign(2060,0,'the wall hums a tune — play it back! 🎵');
  o('chimes',2180,240,{pts:[[2270,70],[2440,135],[2610,70],[2780,135]],order:[2,0,3,1],sig:'song'});
  o('door',2960,0,{w:40,ht:340,sig:'song',need:1,skin:'stone'}); m('bat',2560,280);
  /* 🚃 mine cart over the chasm */
  flag(3010); p(3065,8,96,{cart:true,skin:'cart',x2:5330,v:335}); sign(3035,0,'all aboard! jump the beams 🚃');
  for(const x of [3620,4060,4420,4860]) o('beam',x,8,{ht:44});
  o('beam',4640,250,{ht:150,hang:true}); arc(3500,60,6,48,90); arc(3930,60,6,48,90); arc(4300,60,6,48,90); arc(4740,60,6,48,90); star(4180,215);
  m('bat',3900,240); m('bat',4600,300);
  g(5400,6300); flag(5450); cage(5620); o('glow',5520,0);
  m('slime',5820,0,{el:1}); m('spider',5900,380,{len:250});
  /* climb the dark wall */
  sign(6000,0,'up there! but the steps are shy…');
  o('lamp',6120,85,{dur:12,grp:'b'}); p(6180,95,100,{lamp:'b',skin:'crystal'}); p(6010,185,100,{lamp:'b',skin:'crystal'}); p(6170,280,100,{lamp:'b',skin:'crystal'});
  g(6300,6620,370); m('crys',6540,370); heart(6360,410); t(6400,410,3); o('glow',6350,370); star(6460,560);
  g(6620,6820,180); g(6820,7300); flag(6880); o('glow',6860,0);
  o('lamp',6990,80,{dur:9,grp:'c'}); p(7040,120,90,{lamp:'c',skin:'crystal'}); p(7150,225,90,{lamp:'c',skin:'crystal'}); star(7195,290);
  /* everything falls down */
  c(7300,8240,340,300);
  for(let i=0;i<7;i++) p(7335+i*122,[0,30,55,20,50,30,0][i],92,{crumble:true,skin:'slab'});
  for(let i=0;i<4;i++) o('stal',7440+i*210,340,{floor:-260});
  arc(7360,90,9,95,20); m('bat',7800,260);
  g(8200,9750); flag(8250); o('glow',8320,0); buff('shield',8330,130);
},

/* ───────── 4 · 🌊 CORAL ABYSS — you swim now: air, currents, pearls ───────── */
function(K){
  const {g,s,c,p,m,o,t,arc,heart,buff,star,flag,cage,sign}=K;
  g(-300,900); sign(230,0,'tap jump to swim up · bubbles refill your air 🫧');
  t(330,60,5); m('crab',640); o('vent',820,0);
  /* the drop-off */
  g(900,2720,-560); for(let i=0;i<6;i++) t(980+(i%2)*40,-60-i*75,1);
  sign(1010,-560,'jellies sting — slip between them'); flag(1080,-560,700);
  for(const [x,h,ph] of [[1280,-300,0],[1460,-420,1.6],[1640,-260,3.1],[1820,-400,4.6]]) m('jelly',x,h,{ph});
  s(1330,-130,230,40,'b'); s(1700,-90,260,40,'b'); star(1830,-50); t(1370,-90,3); o('vent',1560,-560); m('crab',1700,-560);
  o('spikes',1880,-560,{w:140}); m('puffer',2060,-340); o('vent',2220,-560);
  /* 💣 blast the rock plug */
  sign(2330,-560,'poke the mine, then swim away! 💣');
  s(2620,700,100,1080,'b'); o('mine',2555,-470); o('door',2620,-560,{w:100,ht:180,sig:'boom',need:1,skin:'rock',rock:true});
  /* current tunnel */
  g(2720,5700,-560); s(2720,-310,1000,60,'b'); flag(2770,-560); o('vent',2830,-560);
  sign(2900,-560,'the current is too strong… turn the valve ⚙');
  o('valve',3020,-430,{sig:'valve'}); o('current',3130,-560,{w:480,ht:250,vx:-300,valve:'valve'});
  o('spikes',3230,-560,{w:90}); o('spikes',3440,-560,{w:90}); arc(3170,-420,7,60,30);
  /* 🦪 pearl cavern */
  flag(3820,-560); sign(3900,-560,'3 pearls open the giant clam 🦪'); o('vent',3980,-560); o('vent',4900,-560); o('vent',5440,-560);
  s(4060,60,300,40,'b'); o('pearl',4200,110,{sig:'pearl'}); m('jelly',4090,180,{ph:0}); m('jelly',4330,150,{ph:2});
  s(4460,-330,330,40,'b'); s(4750,-370,40,120,'b'); o('pearl',4690,-420,{sig:'pearl'}); m('angler',4560,-450,{el:0});
  s(4880,-60,260,40,'b'); s(4880,60,40,120,'b'); o('eel',4920,0,{len:210,every:2.6,ph:0}); o('pearl',4965,-25,{sig:'pearl'}); star(4350,-240);
  m('puffer',5260,-200); t(5000,-420,5); heart(5360,-500); o('vent',4600,60); s(4530,60,140,30,'b');
  s(5600,700,100,760-0,'b'); o('door',5600,-240,{w:100,ht:180,sig:'pearl',need:3,skin:'clam'});
  g(5600,6260,-240); flag(5760,-240); o('vent',5840,-240); cage(6000,-240);
  /* minefield up the slope */
  g(6260,6720,-170); g(6720,7000,-80); g(7000,8950,0);
  for(const [x,h] of [[6230,-60],[6400,40],[6520,-90],[6680,60],[6840,60]]) o('mine',x,h);
  m('jelly',6330,190,{ph:1}); m('angler',6620,-20,{el:1}); o('vent',6480,-170); star(6440,290); arc(6300,120,8,60,60);
  o('current',6880,-60,{w:90,ht:330,vx:0,vy:-420}); flag(7060); o('vent',7120,0); m('puffer',7300,140); m('crab',7420); buff('dmg',7500,170);
  o('vent',8030,0); o('vent',8500,0);
},

/* ───────── 5 · 🍭 CANDY FACTORY — belts, presses, colour blocks, a chocolate flood ───────── */
function(K){
  const {g,s,c,p,m,o,t,arc,heart,buff,star,flag,cage,sign}=K;
  g(-300,700); sign(230,0,'mind the presses — belts move you too!'); t(330,40,5); m('ginger',540,0,{range:90});
  K.belt(700,1300,0,-130,120); o('press',860,300,{w:86,len:300,every:2.6,ph:0}); o('press',1040,300,{w:86,len:300,every:2.6,ph:1.3}); o('press',1210,300,{w:86,len:300,every:2.6,ph:0.5});
  t(760,40,2); t(950,40,1); star(1128,215);
  arc(1310,70,4,45,50); K.belt(1490,1880,60,170,60); m('gum',1700,60);
  g(1980,2720,60); flag(2030,60); m('cannon',2420,60); m('gum',2230,60,{el:1}); heart(2560,100);
  /* 🌀 colour-swap bridge */
  sign(2600,60,'swirls swap pink ↔ blue. hit one in mid-air! 🌀');
  o('cb',2770,60,{w:112,ht:34,c:0}); o('cb',2960,60,{w:112,ht:34,c:1}); o('cb',3150,60,{w:112,ht:34,c:0}); o('cb',3335,60,{w:112,ht:34,c:1});
  o('swirl',2930,175); o('swirl',3120,175); o('swirl',3300,175); arc(2800,120,9,75,20);
  g(3500,4210,60); flag(3560,60); cage(3740,60); m('ginger',3980,60,{range:100}); o('press',4110,330,{w:86,len:270,every:2.4,ph:0});
  /* ⚙ ferris gears */
  sign(4180,60,'hop on the gears ⚙');
  o('gear',4430,70,{r:125,n:4,spd:0.75}); o('gear',4860,100,{r:135,n:4,spd:-0.7}); star(4645,310); arc(4320,250,8,90,30);
  g(5130,6560,60); flag(5190,60); m('cannon',5420,60); buff('shield',5540,130);
  /* 🍫 the chocolate shaft */
  sign(5600,60,'chocolate is rising! climb! 🍫');
  s(5650,1650,60,1330,'b'); s(6310,1400,250,1340,'b');
  o('flood',5710,60,{x2:6310,from:150,v:46,top:1290});
  p(5740,190,140,{skin:'biscuit'}); p(5970,305,120,{skin:'biscuit'}); p(6150,420,120,{skin:'biscuit'});
  o('swirl',6100,505); o('cb',5905,535,{w:130,ht:30,c:0}); o('swirl',5880,655); o('cb',5725,655,{w:125,ht:30,c:1});
  p(5925,775,130,{skin:'biscuit'}); flag(5990,775,120); p(6150,890,110,{skin:'biscuit',crumble:true}); p(5960,1005,110,{skin:'biscuit',mx:90,spd:1.2,ph:0});
  p(5735,1120,120,{skin:'biscuit'}); p(5930,1235,120,{skin:'biscuit'}); p(6140,1330,120,{skin:'biscuit',my:20,spd:1.4,ph:1});
  for(const [x,h] of [[5800,235],[6030,350],[6210,465],[5970,585],[5790,705],[5990,820],[6205,935],[5795,1165],[5990,1280]]) t(x,h,2,30);
  /* the big sugary drop */
  t(6610,1440,1); for(let i=0;i<12;i++) t(6620+Math.sin(i*0.8)*50,1330-i*100,1); star(6720,690);
  g(6560,9350); flag(6800,0); heart(6860,40);
  K.belt(7100,7700,46,190,46); m('ginger',7300,46,{range:110}); o('press',7520,330,{w:86,len:284,every:2.2,ph:0}); o('press',7650,330,{w:86,len:284,every:2.2,ph:1.1});
  m('ginger',7880,0,{range:80,el:1}); m('gum',7980);
},

/* ───────── 6 · 🌙 MOON CITADEL — low gravity, flips, portals, mirror lasers ───────── */
function(K){
  const {g,s,c,p,m,o,t,arc,heart,buff,star,flag,cage,sign}=K;
  g(-300,800); sign(230,0,'low gravity! arrow beams turn you upside-down'); arc(330,60,6,55,90); m('ufo',600,190);
  /* first ceiling walk */
  c(690,1510,330); o('flip',765,0,{ht:330,g:-1}); o('flip',1450,0,{ht:330,g:1});
  o('spikes',1050,330,{w:70,up:true}); m('cling',1240,330,{range:70}); t(880,290,3); t(1130,240,2); t(1300,290,2);
  g(1370,3340); flag(1530);
  o('laser',1720,0,{ht:300,on:1.3,off:1.5,ph:0}); o('laser',1880,0,{ht:300,on:1.3,off:1.5,ph:1.4}); o('laser',2040,0,{ht:300,on:1.3,off:1.5,ph:0.7});
  t(1790,40,2); t(1950,40,2); m('orb',2180,110);
  /* 🔦 mirror room */
  c(2300,3340,330); flag(2340); sign(2400,0,'turn the mirrors: guide the light to the star-lock 🔦');
  o('mirrors',2500,80,{dir:[1,0],sig:'light',ms:[{x:2700,y:K.Y(80),a:1},{x:2700,y:K.Y(215),a:1},{x:3000,y:K.Y(215),a:0}],rx:3000,ry:K.Y(45)});
  o('door',3200,0,{w:40,ht:330,sig:'light',need:1,skin:'moon'}); flag(3280);
  /* 🌀 portal islands: one door is a detour (with treasure) */
  sign(3310,0,'two portals… only one leads on');
  s(3440,0,280,50,'b'); o('portal',3500,0,{to:[3960,262],col:'#7fd8e8'}); o('portal',3670,0,{to:[4270,2],col:'#ff9ec6'});
  s(3880,260,240,40,'b'); t(3910,300,4); star(4000,350); o('portal',4080,260,{to:[3570,2],col:'#7fd8e8'});
  s(4210,0,330,50,'b'); m('cling',4380,0,{range:60,down:true}); o('portal',4500,0,{to:[4960,2],col:'#ffd166'}); m('orb',4340,190);
  g(4900,5560); flag(5010); cage(5160); m('ufo',5320,200,{el:1});
  /* weave between floor and ceiling */
  c(5440,5980,330); o('flip',5500,0,{ht:330,g:-1}); o('spikes',5680,330,{w:60,up:true}); o('flip',5920,0,{ht:330,g:1});
  g(5840,6330); m('orb',6060,60); c(6180,6720,330); o('flip',6270,0,{ht:330,g:-1}); o('laser',6450,0,{ht:330,on:1.2,off:1.6,ph:0}); o('flip',6660,0,{ht:330,g:1});
  t(5560,290,2); t(5780,290,2); t(5980,40,5); t(6350,290,5); star(6090,180);
  g(6580,7420); flag(6760); heart(6830,40); m('ufo',7050,190); m('cling',7240,0,{range:80,down:true});
  /* drifting asteroids */
  p(7500,40,110,{skin:'rock',my:60,spd:1,ph:0}); p(7720,90,110,{skin:'rock',mx:80,spd:0.9,ph:1}); p(7960,60,110,{skin:'rock',my:80,spd:1.1,ph:2});
  o('laser',7665,-200,{ht:640,on:1.2,off:1.8,ph:0}); o('laser',7905,-200,{ht:640,on:1.2,off:1.8,ph:1.5}); arc(7520,150,8,75,60); star(7790,290);
  g(8130,9950); flag(8190); buff('dmg',8280,120); m('orb',8400,90,{el:1});
  c(8960,9950,330);
},
];
