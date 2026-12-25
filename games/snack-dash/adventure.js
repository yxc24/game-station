"use strict";
/* ================= 🗡 ADVENTURE ENGINE =================
   Physics, gadgets, creatures and bosses. Levels: adventure-levels.js · drawing: adventure-art.js
   Everything lives in world coordinates (y down); A.cam / A.camY is the top-left of the view.
   Loaded before the main script: only function bodies may use its globals. */
const ADV = {
  keyL:false, keyR:false, keyF:false, autoRun:false, px:120, py:442, vx:0, vy:0, face:1, grav:1, cam:0, camY:0, goal:9000,
  shots:[], ents:[], plats:[], solids:[], objs:[], items:[], flags:[], coins:[], eshots:[], boss:null, sig:{}, cont:null,
};
/* character attack classes: melee=close slash · spread=3-way fan · pierce=through-shots */
const ATK_CLASS={
  melee:['luna','twinkle','vampire','stitchy','frog','ghost','owl'],
  spread:['duck','hamster','pirate','corgi','boba','axolotl','nimbus'],
  pierce:['robot','penguin','nailong','durian','zombie','capy'],
};
function atkClass(){ for(const k in ATK_CLASS) if(ATK_CLASS[k].includes(charKey)) return k; return 'straight'; }
/* vertical extent of each world */
const ADV_Y=[null,[-280,540],[-440,540],[-280,540],[0,1090],[-1520,540],[0,540]];

function startAdv(resume){
  const cont = resume && ADV.cont && ADV.cont.ch===advCh ? ADV.cont : null;
  resetRun();
  G.state='adv';
  G.scene=CHAPTERS[advCh].scene;                   /* each chapter has its own world */
  menuEl.classList.add('hidden'); overEl.classList.add('hidden');
  homeBtn.classList.remove('hidden');
  if(AC && AC.state==='suspended') AC.resume();
  startSceneMusic(G.scene);
  buildLevel(cont);
}
function buildLevel(cont){
  const A=ADV, C=CHAPTERS[advCh];
  Object.assign(A,{ C, ch:advCh, goal:C.goal, y0:ADV_Y[advCh][0], y1:ADV_Y[advCh][1],
    px:120, py:GROUND, vx:0, vy:0, jumps:0, grounded:true, face:1, grav:1, cam:0, camY:0, look:0, t:0, time:0,
    shootCd:0, dashT:0, dashCd:0, jumpBuf:0, coyote:0, jumpCut:false, doneT:0, bossOn:false, standPlat:null, ride:null,
    shots:[], ents:[], plats:[], solids:[], objs:[], items:[], flags:[], coins:[], eshots:[], sig:{}, color:0,
    dmg:1, tripleJump:false, lungs:false, shield:false, holdF:0, strokeCd:0, gliding:false, stompCombo:0, oxy:100, push:0, pushY:0, slip:false, hop:0,
    buddy:null, cage:null, cageAt:null, shop:null, flagI:-1, intro:4.2, flipCd:0, portCd:0, lightK:0, col:[] });
  LEVELS[advCh](levelKit(A));
  A.items.forEach((it,i)=>{ it.id=i; });
  A.flags.sort((a,b)=>a.x-b.x);
  if(C.swim) for(const f of A.flags) f.r=Math.max(f.r,700);
  for(const o of A.objs) if(OBJ[o.type] && OBJ[o.type].init) OBJ[o.type].init(o,A);
  if(A.cageAt){
    const pool=Object.keys(CHARS).filter(k=> k!==charKey && isUnlocked(k));
    A.cage={x:A.cageAt[0], y:A.cageAt[1], hp:3, open:false, who:pool[Math.floor(Math.random()*pool.length)]||'bunny'};
  }
  A.shop={x:A.goal-880, open:false, items:[
    {ic:'❤️', name:'full heal',   cost:15}, {ic:'🗡️', name:'+1 damage',   cost:20},
    {ic:'👟', name:'triple jump', cost:25}, {ic:'🛡️', name:'shield',      cost:12} ]};
  if(C.swim) A.shop.items[2]={ic:'🫧', name:'big lungs', cost:20};
  /* arena dodge ledges */
  if(C.boss!=='kraken'){
    A.plats.push({x:A.goal-585,y:GROUND-88,w:110,dx:0,dy:0,ox:A.goal-585,oy:GROUND-88,skin:C.boss==='eclipse'?'rock':'plank'});
    A.plats.push({x:A.goal-300,y:GROUND-96,w:110,dx:0,dy:0,ox:A.goal-300,oy:GROUND-96,skin:C.boss==='eclipse'?'rock':'plank'});
  }
  const fly={storm:175,kraken:70,eclipse:150}[C.boss]||0;
  A.boss={type:C.boss, x:A.goal-140, y:GROUND-fly, vy:0, hvx:0, hp:C.hp, maxHp:C.hp, flash:0, atkT:2.2, shots:[], bolts:[], falls:[],
          tents:[], roll:0, stun:0, swoop:0, wasAir:false, slamTo:null, summoned:false, n:0};
  A.spawn={x:120,y:GROUND};
  if(cont && A.flags[cont.i]){ A.flagI=cont.i; const f=A.flags[cont.i]; A.spawn={x:f.x+8,y:f.y}; A.px=A.spawn.x; A.py=f.y; A.intro=0;
    /* everything you had when you touched the flag comes back with you */
    G.score=cont.score; G.treats=cont.treats; A.time=cont.time; A.dmg=cont.dmg; A.tripleJump=cont.tripleJump; A.lungs=cont.lungs; A.shield=cont.shield;
    A.coins.forEach((c,i)=>{ c.got=cont.coins[i]; }); A.items=A.items.filter(it=>cont.items.has(it.id));
    if(cont.buddy && A.cage){ A.cage.open=true; A.buddy={x:A.px-40, y:A.py, who:cont.buddy, cd:1.2}; } }
  A.cam=Math.max(0,A.px-330); A.camY=Math.max(A.y0,Math.min(A.y1-H,A.py-400));
}

function saveFlag(i){
  const A=ADV;
  A.cont={ch:A.ch, i, score:G.score, treats:G.treats, time:A.time, dmg:A.dmg, tripleJump:A.tripleJump, lungs:A.lungs, shield:A.shield,
    coins:A.coins.map(c=>c.got), items:new Set(A.items.map(it=>it.id)), buddy:A.buddy && A.buddy.who};
}

/* ───────── helpers ───────── */
function emit(sig){ ADV.sig[sig]=(ADV.sig[sig]||0)+1; }
function bodyBox(){ const A=ADV; return A.grav>0? {x:A.px-18,y:A.py-50,w:36,h:50} : {x:A.px-18,y:A.py,w:36,h:50}; }
function inBody(x,y,m=0){ const b=bodyBox(); return x>b.x-m && x<b.x+b.w+m && y>b.y-m && y<b.y+b.h+m; }
function hurtRect(x,y,w,h,dmg){
  if(G.inv>0) return false;
  if(overlap(bodyBox(),{x,y,w,h})) return advHurt(dmg, ADV.px<x+w/2? -1:1);
  return false;
}
function advHurt(dmg,knockDir){
  const A=ADV;
  if(G.inv>0 || DEV.god) return false;
  if(A.shield){                            /* 🛡️ buff absorbs one hit */
    A.shield=false; G.inv=1.2; sfx.smash(); pop(A.px,A.py-30,'#7fd8e8',16); return false;
  }
  G.hp-=dmg*(perk()==='tough'? 0.7 : 1); G.combo=0; G.inv=1.3; G.hurtT=0.5; sfx.hit(); G.shake=Math.max(G.shake,0.15);
  if(knockDir!==undefined){ if(!A.ride) A.vx=knockDir*280; if(!A.ride) A.vy=-330*A.grav; }
  pop(A.px,A.py-30*A.grav,'#ff8fa8',14);
  if(G.hp<=0){ G.hp=0; gameOver(); return G.state!=='adv'; }
  return false;
}
function respawn(){                         /* fell into the abyss / swallowed by chocolate */
  const A=ADV;
  if(!DEV.god) G.hp-=20*(perk()==='tough'? 0.7 : 1);
  G.inv=1.8; G.hurtT=0.6; G.combo=0; sfx.hit(); G.shake=0.3;
  A.px=A.spawn.x; A.py=A.spawn.y-40; A.vx=A.vy=0; A.grav=1; A.ride=null; A.standPlat=null; A.oxy=100; A.dashT=0; A.color=0;
  for(const p of A.plats) if(p.cart){ p.x=p.ox; p.run=false; }
  for(const o of A.objs) if(o.type==='flood') o.lv=Math.min(o.y+200, A.spawn.y+330);
  if(G.hp<=0){ G.hp=0; gameOver(); }
}
function maxJumps(){ return ADV.tripleJump?3:2; }
function advJump(){
  const A=ADV, C=A.C;
  if(G.state!=='adv' || G.paused) return;
  if(C.swim){                              /* 🌊 a swim stroke, any time */
    if(A.strokeCd>0) return;
    A.vy=-315; A.strokeCd=0.13; A.grounded=false; A.standPlat=null; sfx.jump(); pop(A.px,A.py-4,'rgba(255,255,255,.8)',4); return;
  }
  const J=C.jump||[-780,-660];
  if(A.grounded || A.coyote>0 || A.jumps<maxJumps()){
    if(A.grounded || A.coyote>0) A.jumps=0; else if(A.jumps===0) A.jumps=1;   /* walked off a ledge: only the air jump is left */
    A.vy=(A.jumps===0? J[0] : J[1])*(perk()==='hop'? 1.04 : 1)*A.grav;
    A.jumps++; A.grounded=false; A.coyote=0; A.standPlat=null; A.jumpCut=true; A.jumpBuf=0; sfx.jump();
    pop(A.px, A.py-4*A.grav, '#fff', 6);
  } else A.jumpBuf=0.13;
}
function advJumpCut(){ const A=ADV; if(A.jumpCut && A.vy*A.grav<-320 && !(A.C&&A.C.swim)){ A.vy*=0.55; A.jumpCut=false; } }
function pShots(){ let n=0; for(const sh of ADV.shots) if(!sh.buddy) n++; return n; }
function advShoot(){
  const A=ADV;
  if(G.state!=='adv' || G.paused || A.shootCd>0) return;
  const cls=atkClass(), bx=A.px+22*A.face, by=A.py-30*A.grav;
  if(cls==='spread'){                      /* 3-way fan, short range */
    if(pShots()>=6) return;
    for(const vy of [-135,0,135]) A.shots.push({x:bx,y:by,vx:520*A.face,vy,spin:0,life:0.42,cls});
    A.shootCd=0.5;
  } else if(cls==='melee'){                /* 🗡 close-range slash: risky, hits hard */
    if(A.shots.some(s=>s.cls==='melee')) return;
    A.shots.push({cls,x:bx,y:by,vx:0,vy:0,spin:0,life:0.16,face:A.face,hitSet:new Set(),hitBoss:false});
    A.shootCd=0.34; sfx.slash(); return;
  } else if(cls==='pierce'){               /* punches through the line */
    if(pShots()>=3) return;
    A.shots.push({x:bx,y:by,vx:640*A.face,vy:0,spin:0,life:1.2,cls,hitSet:new Set(),hitBoss:false});
    A.shootCd=0.5;
  } else {                                 /* straight & speedy */
    if(pShots()>=3) return;
    A.shots.push({x:bx,y:by,vx:560*A.face,vy:0,spin:0,life:1.3,cls});
    A.shootCd=0.3;
  }
  sfx.shoot();
}
function advDash(){                                  /* dodge roll: brief burst + i-frames */
  const A=ADV;
  if(G.state!=='adv' || G.paused || A.dashCd>0) return;
  A.dashT=0.22; A.dashCd=0.9; G.inv=Math.max(G.inv,0.32); if(A.vy*A.grav>0) A.vy*=0.3; sfx.dash();
}
function advOwned(i){ const A=ADV; return (i===1&&A.dmg>=3)||(i===2&&(A.C.swim? A.lungs : A.tripleJump))||(i===3&&A.shield); }
function advBuy(i){
  const A=ADV;
  if(G.state!=='adv' || !A.shop || !A.shop.open) return;
  const it=A.shop.items[i]; if(!it) return;
  if(advOwned(i) || G.treats<it.cost){ sfx.hit(); return; }
  G.treats-=it.cost; sfx.power();
  if(i===0) G.hp=100;
  else if(i===1) A.dmg=Math.min(3,A.dmg+1);
  else if(i===2){ if(A.C.swim) A.lungs=true; else A.tripleJump=true; }
  else A.shield=true;
  pop(A.px,A.py-44,'#ffd166',14);
}
function freeBuddy(){
  const A=ADV, c=A.cage; c.open=true;
  A.buddy={x:c.x, y:c.y, who:c.who, cd:1.2};
  G.score+=200; G.shake=0.25; winJingle();
  for(let k=0;k<3;k++) pop(c.x,c.y-40,['#ffd166','#ff9ec6','#7fd8e8'][k],12);
  addText(c.x,c.y-112,CHARS[c.who].name+' joins you!','#e0679a',18);
}
function updateBuddy(dt){
  const A=ADV, b=A.buddy; if(!b) return;
  b.x+=((A.px-A.face*62)-b.x)*Math.min(1,3.2*dt); b.y+=(A.py-b.y)*Math.min(1,5*dt);
  b.cd-=dt; if(b.cd>0) return;
  let tx=null, ty=0, best=430;
  for(const e of A.ents){ const d=Math.abs(e.x-b.x); if(d<best && Math.abs(e.y-(b.y-30))<170){ best=d; tx=e.x; ty=e.y; } }
  if(tx===null && A.bossOn && A.boss.hp>0){ tx=A.boss.x; ty=A.boss.y-60; }
  if(tx===null){ b.cd=0.3; return; }
  const dx=tx-b.x, dy=ty-(b.y-30), m=Math.hypot(dx,dy)||1;
  A.shots.push({x:b.x,y:b.y-30,vx:dx/m*540,vy:dy/m*540,spin:0,life:0.95,cls:'straight',buddy:true});
  b.cd=1.5; sfx.shoot();
}

/* ───────── creatures: every world has its own cast ─────────
   k = art kind shared with the runner · hb = hit box around (x,y) · oy = centre above the ground */
const MOBS={
  snail:{k:4,ai:'patrol',sp:46}, mush:{k:0,ai:'hop'}, hog:{k:16,ai:'patrol',sp:60,spiky:true}, bee:{k:2,ai:'swoop',fly:true},
  cater:{ai:'patrol',sp:70,hp:4,oy:16,hb:[-44,-20,88,36]},
  log:{k:9,ai:'log',hp:2},
  crow:{k:14,ai:'swoop',fly:true}, puff:{k:6,ai:'zap',fly:true}, goat:{ai:'charge',sp:40,hp:3,oy:22,hb:[-26,-22,52,44]},
  bat:{k:10,ai:'swoop',fly:true}, spider:{ai:'thread',fly:true,hb:[-17,-15,34,32]}, crys:{k:12,ai:'shoot',hp:3,fixed:true}, slime:{k:17,ai:'hop',split:true}, slimelet:{k:17,ai:'hop',hp:1,s:0.6},
  jelly:{ai:'pulse',fly:true,spiky:true,hb:[-22,-20,44,54]}, puffer:{k:18,ai:'inflate',fly:true,spiky:true}, crab:{k:5,ai:'patrol',sp:95}, angler:{ai:'lurk',fly:true,hp:4,spiky:true,hb:[-26,-20,52,40]},
  ginger:{ai:'patrol',sp:52,hp:3,oy:24,hb:[-16,-26,32,50],guard:true}, gum:{ai:'hop',jump:640,oy:16,hb:[-19,-18,38,34]}, cannon:{ai:'lob',hp:4,fixed:true,oy:22,hb:[-24,-22,48,44]},
  ufo:{k:11,ai:'tractor',fly:true,hp:3}, cling:{ai:'patrol',sp:64,oy:15,hb:[-20,-16,40,31]}, orb:{ai:'orbit',fly:true,spiky:true,hp:2,hb:[-15,-15,30,30]},
};
function advMob(key,x,y,opt){
  const A=ADV, M=MOBS[key]; let hb, oy=M.oy||0;
  if(M.k!==undefined){ const pr=createOb(0,M.k); hb=pr.hb; oy=GROUND-pr.y; } else hb={dx:M.hb[0],dy:M.hb[1],w:M.hb[2],h:M.hb[3]};
  const o=opt||{}, up=key==='cling' && !o.down;                     /* walks on ceilings */
  const e={key,k:M.k,x,y: M.fly? y : (up? y+oy : y-oy), hb, hp:M.hp||2, dir:-1, base:x, range:80, ph:(x*0.013)%6, ai:M.ai, sp:M.sp||46,
    fly:!!M.fly, spiky:!!M.spiky, fixed:!!M.fixed, up, flash:0};
  Object.assign(e,o); e.gy=e.y; e.by=e.y;
  if(o.el){ e.hp=Math.max(6,e.hp+3); e.elite=true; }               /* 👑 elites are tougher and drop a buff */
  A.ents.push(e); return e;
}
function advKill(e,idx,by){
  const A=ADV;
  A.ents.splice(idx,1); sfx.smash();
  G.score+=(by==='stomp'? 60 : 40)*(e.elite?3:1);
  pop(e.x,e.y,'#fff',12);
  if(e.elite){ const kinds=['heal','dmg','shield'];
    A.items.push({t:'buff',kind:kinds[Math.floor(Math.random()*3)],x:e.x,y:e.y-26}); pop(e.x,e.y,'#ffd166',16); }
  if(MOBS[e.key].split) for(const s of [-1,1]) advMob('slimelet',e.x+s*22,e.gy+(GROUND-createOb(0,17).y),{base:e.base,range:e.range});
}
function updateMobs(dt){
  const A=ADV, pcy=A.py-26*A.grav;
  for(let i=A.ents.length-1;i>=0;i--){
    const e=A.ents[i]; if(!e) continue;
    if(e.flash>0) e.flash-=dt;
    if(Math.abs(e.x-A.px)>1000) continue;                          /* asleep until you're near */
    const d=A.px-e.x, ad=Math.abs(d);
    switch(e.ai){
      case 'patrol': e.x+=e.dir*e.sp*dt; if(e.x<e.base-e.range) e.dir=1; if(e.x>e.base+e.range) e.dir=-1;
        if(MOBS[e.key].guard && ad<240 && ad>20) e.look=d<0?-1:1; else e.look=e.dir; break;
      case 'hop':
        e.vy=(e.vy||0)+1700*dt; e.y+=e.vy*dt; if(e.y>=e.gy){ e.y=e.gy; e.vy=0; e.hvx=0; }
        e.x+=(e.hvx||0)*dt; e.hopT=(e.hopT??0.9)-dt;
        if(e.hopT<=0 && e.y>=e.gy && ad<520){ e.vy=-(MOBS[e.key].jump||430); e.dir=d<0?-1:1; e.hvx=e.dir*95; e.hopT=1.1+Math.random()*0.8; }
        e.x=Math.max(e.base-e.range*1.6,Math.min(e.base+e.range*1.6,e.x)); break;
      case 'charge':                                                /* paws the ground, then rams */
        if(e.chg>0){ e.chg-=dt; e.x+=e.dir*330*dt; if(e.x<e.base-e.range||e.x>e.base+e.range){ e.x=Math.max(e.base-e.range,Math.min(e.base+e.range,e.x)); e.chg=0; e.rest=1.1; } }
        else if(e.wind>0){ e.wind-=dt; if(e.wind<=0) e.chg=1.4; }
        else if(e.rest>0) e.rest-=dt;
        else { e.x+=e.dir*e.sp*dt; if(Math.abs(e.x-e.base)>e.range) e.dir=e.x<e.base?1:-1;
          if(ad<290 && Math.abs(pcy-e.y)<80){ e.dir=d<0?-1:1; e.wind=0.55; } } break;
      case 'log': e.x+=e.dir*e.sp*dt; e.life-=dt; if(e.x<e.x2 || e.life<0){ pop(e.x,e.y,'#a8845c',10); A.ents.splice(i,1); continue; } break;
      case 'swoop':
        e.cd=(e.cd||0)-dt;
        if(!(e.dive>0) && e.cd<=0 && ad<270 && Math.abs(pcy-e.y)<330){ e.dive=0.85; const dy=pcy-e.y,m=Math.hypot(d,dy)||1; e.dvx=d/m*320; e.dvy=dy/m*320; e.dir=d<0?-1:1; }
        if(e.dive>0){ e.dive-=dt; e.x+=e.dvx*dt; e.y+=e.dvy*dt; if(e.dive<=0) e.cd=2.2+Math.random(); }
        else { e.y+=(e.by+Math.sin(A.t*2+e.ph)*16-e.y)*3*dt; e.x+=(e.base-e.x)*1.2*dt; } break;
      case 'zap':                                                   /* storm puff parks overhead, then lightning */
        e.zt=(e.zt??1.6)-dt;
        if(e.zt>0.75){ e.x+=(Math.max(e.base-190,Math.min(e.base+190,A.px))-e.x)*1.5*dt; e.y=e.by+Math.sin(A.t*2+e.ph)*10; }
        else if(e.zt<=0.16 && e.zt>0){ if(hurtRect(e.x-15,e.y+14,30,330,14)) return; if(!e.snd){ e.snd=true; if(ad<500) sfx.smash(); } }
        else if(e.zt<=0){ e.zt=2.5; e.snd=false; } break;
      case 'thread':{                                               /* spider drops on its silk */
        const L=e.len||230; e.dt2=(e.dt2||0);
        if(e.dt2<=0 && ad<85 && A.py>e.by) e.dt2=2.4;
        if(e.dt2>0){ e.dt2-=dt; const q=e.dt2>1.95? (2.4-e.dt2)/0.45 : (e.dt2>1.1? 1 : Math.max(0,e.dt2/1.1)); e.y=e.by+L*q; } break; }
      case 'shoot':
        e.shT=(e.shT??1.2)-dt; e.dir=d<0?-1:1;
        if(e.shT<=0 && ad<430){ A.eshots.push({x:e.x,y:e.y-24,vx:e.dir*250,vy:-150,life:2.5,col:'#d47df5'}); e.shT=2.1; } break;
      case 'lob':                                                   /* candy cannon: big arcs at you */
        e.shT=(e.shT??1)-dt; e.dir=d<0?-1:1;
        if(e.shT<=0 && ad<560 && ad>70){ A.eshots.push({x:e.x+e.dir*20,y:e.y-24,vx:Math.max(-330,Math.min(330,d/1.15)),vy:-330,life:2.6,ball:true}); e.shT=2.3; e.kick=0.2; sfx.shoot(); }
        if(e.kick>0) e.kick-=dt; break;
      case 'pulse':{ const q=(A.t*0.55+e.ph)%2; e.y=e.by+(q<1? -110*(1-Math.pow(1-q,2)) : -110*(1-(q-1))); break; }
      case 'inflate': e.big=Math.max(0,Math.min(1,(e.big||0)+(ad<170 && Math.abs(pcy-e.y)<150? 3 : -1.5)*dt));
        e.x=e.base+Math.sin(A.t*0.7+e.ph)*70; e.y=e.by+Math.sin(A.t*1.4+e.ph)*24; break;
      case 'lurk':{                                                 /* angler: only a light… until you follow it */
        const dy=pcy-e.y;
        if(ad<300 && Math.abs(dy)<190){ e.anger=Math.min(1,(e.anger||0)+dt*2); const m=Math.hypot(d,dy)||1; const v=95*e.anger; e.x+=d/m*v*dt; e.y+=dy/m*v*dt; e.dir=d<0?-1:1;
          e.x=Math.max(e.base-240,Math.min(e.base+240,e.x)); e.y=Math.max(e.by-120,Math.min(e.by+90,e.y)); }
        else { e.anger=Math.max(0,(e.anger||0)-dt); e.x+=(e.base-e.x)*0.6*dt; e.y+=(e.by+Math.sin(A.t+e.ph)*14-e.y)*0.8*dt; } break; }
      case 'tractor':{                                              /* ufo beams you up — keep moving */
        e.x+=(Math.max(e.base-230,Math.min(e.base+230,A.px))-e.x)*0.75*dt; e.y=e.by+Math.sin(A.t*1.7+e.ph)*8;
        e.beam=ad<46 && A.py>e.y && A.grav>0 && A.py-e.y<330;
        if(e.beam) A.vy-=1750*dt; break; }
      case 'orbit': e.x=e.base+Math.sin(A.t*0.8+e.ph)*60; e.y=e.by+Math.cos(A.t*1.1+e.ph)*30;
        for(let k=0;k<3;k++){ const a=A.t*2+k*2.094; if(hurtRect(e.x+Math.cos(a)*52-8,e.y+Math.sin(a)*52-8,16,16,14)) return; } break;
    }
    if(G.state!=='adv') return;
    if(ad>520) continue;
    const sc=e.key==='slimelet'? 0.6 : (e.big? 1+e.big*1.1 : 1), cxm=e.x+(e.hb.dx+e.hb.w/2)*sc, cym=e.y+(e.hb.dy+e.hb.h/2)*sc;
    const hb={x:cxm-e.hb.w*sc/2,y:cym-e.hb.h*sc/2,w:e.hb.w*sc,h:e.hb.h*sc}, pb=bodyBox();
    if(overlap(pb,hb)){
      const fall=A.vy*A.grav, above=A.grav>0? A.py<hb.y+hb.h*0.75 : A.py>hb.y+hb.h*0.25;
      if(fall>(A.C.swim?70:140) && above && !e.fixed && !e.spiky){  /* stomp! chains pay double */
        A.stompCombo++;
        G.score+=Math.min(480,60*Math.pow(2,A.stompCombo-1))*(e.elite?2:1);
        A.vy=(A.C.swim? -300 : -540)*A.grav; A.jumps=1; sfx.stomp(); pop(e.x,e.y,'#fff',14);
        if(A.stompCombo>=3 && A.stompCombo%3===0) A.items.push({t: G.hp>85?'buff':'heart', kind:'shield', x:e.x, y:e.y-40});
        e.hp-=2; e.flash=0.12; if(e.hp<=0) advKill(e,i,'stomp');
      } else if(advHurt(e.elite? 22 : 17,(A.px<e.x?-1:1))) return;
    }
  }
  for(let i=A.eshots.length-1;i>=0;i--){
    const s=A.eshots[i]; s.vy+=520*dt; s.x+=s.vx*dt; s.y+=s.vy*dt; s.life-=dt;
    if(s.life<=0 || A.solids.some(b=> s.x>b.x&&s.x<b.x+b.w&&s.y>b.y+3&&s.y<b.y+b.h)){ pop(s.x,s.y,s.col||'#ff9ec6',4); A.eshots.splice(i,1); continue; }
    if(G.inv<=0 && inBody(s.x,s.y,s.ball?9:7)){ A.eshots.splice(i,1); if(advHurt(12)) return; }
  }
}

/* ───────── gadgets ───────── init · up(o,dt) · hit(o) · sol(o)→solid rect · rx/ry = hit size */
const OBJ={
  sign:{}, glow:{},
  spring:{ up(o){ const A=ADV; o.sq=Math.max(0,(o.sq||0)-0.05);
    if(A.grav>0 && A.vy>=0 && Math.abs(A.px-o.x)<30 && A.py>o.y-24 && A.py<o.y+8){ A.vy=-o.pow; A.grounded=false; A.standPlat=null; A.jumpCut=false; A.jumps=1; o.sq=1; sfx.power(); pop(o.x,o.y-14,'#ff9ec6',10); } } },
  bud:{ hit(o){ if(o.on) return false; o.on=true; o.n=0; o.gt=0; sfx.power(); G.score+=100; pop(o.x,o.y,'#8fd47a',18); return true; },
    up(o,dt){ if(!o.on) return; o.age=(o.age||0)+dt; if(o.n<o.grow.length){ o.gt-=dt; if(o.gt<=0){ const [x,h,w]=o.grow[o.n++]; o.gt=0.32;
      const p={x:x-w/2,y:GROUND-h,w,dx:0,dy:0,skin:'leafy',born:ADV.t}; p.ox=p.x; p.oy=p.y; ADV.plats.push(p); sfx.letter(); pop(x,GROUND-h,'#8fd47a',10); } } } },
  logs:{ up(o,dt){ const A=ADV; o.tm=(o.tm??0.5)-dt; if(o.tm<=0 && Math.abs(A.px-(o.x+o.x2)/2)<1000){ o.tm=o.every; advMob('log',o.x-12,o.y,{sp:o.v,x2:o.x2,life:12}); } } },
  box:{ init(o){ o.vy=0; o.y-=o.s; o.ox=o.x; o.oy=o.y; }, sol(o){ return {x:o.x,y:o.y,w:o.s,h:o.s,box:o}; },
    up(o,dt){ const A=ADV; o.vy=Math.min(800,o.vy+2000*dt); o.y+=o.vy*dt; if(o.vy>120) o.x+=(o.vx||0)*dt;      /* tumbles clear of the ledge */
      for(const b of A.solids) if(o.x+o.s>b.x+2 && o.x<b.x+b.w-2 && o.y+o.s>=b.y && o.y+o.s<b.y+40){ if(o.vy>300) sfx.stomp(); o.y=b.y-o.s; o.vy=0; }
      if(o.x<o.minX && o.y>o.oy+20 && Math.abs(A.px-o.x-o.s/2)>70){ o.tr=(o.tr||0)+dt; if(o.tr>1.2){ pop(o.x+23,o.y+23,'#f39a3d',12); o.x=o.ox; o.y=o.oy; o.vy=0; o.tr=0; pop(o.x+23,o.y,'#ffd166',12); } } else o.tr=0;   /* wedged? the pumpkin hops back up */
      if(o.y>A.y1+60 || (o.x<o.ox-90)){ o.x=o.ox; o.y=o.oy; o.vy=0; } } },
  plate:{ up(o){ const A=ADV; if(o.on) return; if(A.objs.some(b=>b.type==='box' && b.x+b.s>o.x && b.x<o.x+o.w && b.y+b.s>o.y-12)){ o.on=true; emit(o.sig); sfx.power(); G.score+=150; G.shake=0.2; pop(o.x+o.w/2,o.y-10,'#ffd166',16); }
      o.dn=!o.on && A.grounded && Math.abs(A.px-o.x-o.w/2)<o.w/2 && Math.abs(A.py-o.y)<4; } },
  door:{ init(o){ o.op=0; }, up(o,dt){ const A=ADV; if(!o.open && (o.rock? o.broken : (A.sig[o.sig]||0)>=o.need)){ o.open=true; sfx.power(); G.shake=0.35; G.score+=150; for(let k=0;k<4;k++) pop(o.x+o.w/2,o.y-30-k*o.ht/5,['#ffd166','#ff9ec6','#7fd8e8','#fff'][k],12); }
      if(o.open && o.op<1) o.op=Math.min(1,o.op+dt*1.4); }, sol(o){ return o.op<0.6? {x:o.x,y:o.y-o.ht,w:o.w,h:o.ht} : null; } },
  gust:{ up(o,dt){ const A=ADV, q=A.t%(o.on+o.off); o.act=q<o.on; o.warn=!o.act && q>o.on+o.off-0.5; if(o.act && A.px>o.x&&A.px<o.x+o.w&&A.py<o.y+100&&A.py>o.y-o.ht-60) A.push+=o.v; } },
  updraft:{ up(o,dt){ const A=ADV, ty=GROUND-o.top; if(Math.abs(A.px-o.x)<o.w/2 && A.py<o.y+20 && A.py>ty-30){ const tg=A.py>ty+30? -o.v : -40; if(A.vy>tg) A.vy+=(tg-A.vy)*Math.min(1,7*dt)-A.gNow*dt*0.9; A.jumps=Math.min(A.jumps,1); A.grounded=false; A.standPlat=null; } } },
  bolt:{ up(o,dt){ const q=(ADV.t+o.ph)%o.every; o.q=q; o.hot=q<0.2; o.warn=q>o.every-0.9; if(o.hot){ if(!o.snd){ o.snd=true; if(Math.abs(ADV.px-o.x)<520) sfx.smash(); } hurtRect(o.x-17,o.y-1200,34,1200,16); } else o.snd=false; } },
  rod:{ oy:-42, ry:44, hit(o){ if(o.on||o.cd>0) return false; o.cd=1.1; sfx.letter(); return true; },
    up(o,dt){ if(o.cd>0 && !o.on){ o.cd-=dt; if(o.cd<=0){ o.on=true; o.fl=0.3; emit(o.sig); sfx.smash(); sfx.power(); G.shake=0.4; G.flash=0.25; G.score+=100; hurtRect(o.x-46,o.y-120,92,120,14); addText(o.x,o.y-110,(ADV.sig[o.sig])+' / 3 ⚡','#ffd166',18); } } if(o.fl>0) o.fl-=dt; } },
  stal:{ init(o){ o.cy=o.y; o.st=0; o.fy=GROUND-(o.floor||0); }, up(o,dt){ const A=ADV;
      if(o.st===0){ if(Math.abs(A.px-o.x)<62 && A.py>o.cy) { o.st=1; o.tm=0.42; } }
      else if(o.st===1){ o.tm-=dt; if(o.tm<=0){ o.st=2; o.v=0; } }
      else if(o.st===2){ o.v=Math.min(760,o.v+1700*dt); o.cy+=o.v*dt; if(hurtRect(o.x-13,o.cy,26,56,16)) return; if(o.cy+58>=o.fy){ o.st=3; o.tm=3.5; pop(o.x,Math.min(o.fy,ADV.y1)-6,'#9fd8d0',14); if(Math.abs(A.px-o.x)<500) sfx.smash(); } }
      else { o.tm-=dt; if(o.tm<=0){ o.st=0; o.cy=o.y; } } } },
  lamp:{ hit(o){ o.lit=o.dur; sfx.power(); pop(o.x,o.y,'#aef6e6',16); return true; }, up(o,dt){ if(o.lit>0){ const a=o.lit; o.lit-=dt; if(a>2 && o.lit<=2) sfx.near(); ADV.sig['lamp_'+o.grp]=Math.max(0,o.lit); } } },
  chimes:{ init(o){ o.prog=0; o.fl=o.pts.map(()=>0); o.show=0; }, up(o,dt){ for(let i=0;i<o.fl.length;i++) if(o.fl[i]>0) o.fl[i]-=dt; if(o.cd>0) o.cd-=dt; o.show+=dt; },
    test(o,s,mg){ if(o.done||o.cd>0) return false; for(let i=0;i<o.pts.length;i++){ const [x,h]=o.pts[i]; if(Math.abs(s.x-x)<24+mg && Math.abs(s.y-(GROUND-h))<28+mg){
        o.cd=0.4; o.fl[i]=0.5; const f=[392,494,587,784][i]; beep(f,f*1.01,0.5,'triangle',0.2);
        if(o.order[o.prog]===i){ o.prog++; pop(x,GROUND-h,['#ff8fb8','#ffd166','#7fe0c4','#8fb8ff'][i],14); if(o.prog>=o.order.length){ o.done=true; emit(o.sig); G.score+=200; winJingle(); } }
        else { o.prog= o.order[0]===i? 1 : 0; setTimeout(()=>beep(200,140,0.25,'sawtooth',0.1),120); addText(x,GROUND-h-40,'♪ ✗','#ff8fa8',18); }
        return true; } } return false; } },
  beam:{ up(o){ if(o.hang) hurtRect(o.x-9,o.y,18,o.ht,14); else hurtRect(o.x-9,o.y-o.ht,18,o.ht,14); } },
  vent:{ up(o,dt){ const A=ADV; if(Math.abs(A.px-o.x)<46 && A.py>o.y-210 && A.py<o.y+20){ if(A.oxy<96 && Math.random()<0.2) pop(A.px,A.py-40,'rgba(255,255,255,.8)',1); A.oxy=Math.min(100,A.oxy+130*dt); } } },
  current:{ up(o){ const A=ADV, r=o.valve && A.sig[o.valve]; o.rev=!!r; if(A.px>o.x&&A.px<o.x+o.w&&A.py<o.y+6&&A.py>o.y-o.ht){ A.push+=r? -o.vx*0.8 : o.vx; A.pushY+=o.vy||0; } } },
  valve:{ hit(o){ if(o.on) return false; o.on=true; emit(o.sig); sfx.power(); G.score+=100; addText(o.x,o.y-40,'the current turns!','#7fd8e8',17); return true; }, up(o,dt){ if(o.on && (o.r||0)<9) o.r=(o.r||0)+dt*7; } },
  mine:{ hit(o){ if(o.fuse||o.dead) return false; o.fuse=0.75; sfx.near(); return true; }, up(o,dt){ if(o.dead){ return; } const A=ADV;
      if(!o.fuse && Math.hypot(A.px-o.x,A.py-26-o.y)<58) o.fuse=0.75;
      if(o.fuse){ o.fuse-=dt; if(o.fuse<=0){ o.dead=true; o.bt=0.35; sfx.smash(); sfx.hit(); G.shake=0.4; for(const c of ['#ffd166','#ff8a3d','#fff']) pop(o.x,o.y,c,14);
        for(const m of A.objs){ if(m.type==='mine'&&!m.dead&&!m.fuse&&Math.hypot(m.x-o.x,m.y-o.y)<190) m.fuse=0.25; if(m.rock && Math.hypot(Math.max(m.x,Math.min(m.x+m.w,o.x))-o.x,m.y-m.ht/2-o.y)<150) m.broken=true; }
        for(let j=A.ents.length-1;j>=0;j--) if(Math.hypot(A.ents[j].x-o.x,A.ents[j].y-o.y)<125) advKill(A.ents[j],j,'shot');
        if(Math.hypot(A.px-o.x,A.py-26-o.y)<118) advHurt(20,A.px<o.x?-1:1); } } } },
  pearl:{ up(o){ if(!o.got && inBody(o.x,o.y,14)){ o.got=true; emit(o.sig); sfx.power(); G.score+=150; pop(o.x,o.y,'#fff',18); addText(o.x,o.y-30,ADV.sig[o.sig]+' / 3 🦪','#fff',18); } } },
  spikes:{ up(o){ if(o.up) hurtRect(o.x+4,o.y,o.w-8,20,15); else hurtRect(o.x+4,o.y-20,o.w-8,20,15); } },
  eel:{ up(o,dt){ const q=(ADV.t+o.ph)%o.every; o.warn=q>o.every-0.6; o.ex= q<0.18? q/0.18 : (q<0.75? 1 : Math.max(0,1-(q-0.75)/0.5)); if(o.ex>0.1) hurtRect(o.x,o.y-12,o.len*o.ex,24,15); } },
  press:{ up(o){ const q=((ADV.t+o.ph)%o.every)/o.every; o.sh=q>0.52&&q<0.64; o.ex= q<0.64? 34 : (q<0.70? 34+(o.len-34)*(q-0.64)/0.06 : (q<0.82? o.len : o.len-(o.len-34)*(q-0.82)/0.18));
      if(q>=0.64 && q<0.84){ if(!o.snd){ o.snd=true; if(Math.abs(ADV.px-o.x)<420){ sfx.stomp(); } } hurtRect(o.x-o.w/2+6,o.y,o.w-12,o.ex-4,20); } else o.snd=false; } },
  cb:{ sol(o){ return ADV.color===o.c? {x:o.x,y:o.y,w:o.w,h:o.ht} : null; } },
  swirl:{ hit(o){ if(o.cd>0) return false; const A=ADV; o.cd=0.35; A.color^=1; sfx.letter(); pop(o.x,o.y,A.color?'#7fc8ff':'#ff9ec6',14);
      for(const b of A.objs) if(b.type==='cb' && b.c===A.color && overlap(bodyBox(),{x:b.x,y:b.y,w:b.w,h:b.ht})){ A.py=b.y; A.vy=0; } return true; }, up(o,dt){ if(o.cd>0) o.cd-=dt; } },
  gear:{ init(o,A){ for(let i=0;i<o.n;i++){ const p={w:92,x:0,y:0,dx:0,dy:0,skin:'cookie',orb:{cx:o.x,cy:o.y,r:o.r,a:i*Math.PI*2/o.n,s:o.spd}}; A.plats.push(p); movePlat(p,0); p.dx=p.dy=0; } } },
  flood:{ init(o){ o.lv=o.y+200; }, up(o,dt){ const A=ADV; const inside=A.px>o.x&&A.px<o.x2; const top=GROUND-o.top;
      if(inside && A.py<GROUND-o.from) o.on=true; if(!inside){ if(A.px>o.x2) o.on=false; return; }
      if(o.on && o.lv>top) o.lv=Math.max(top,o.lv-(o.lv-A.py>430? 110 : o.v)*dt);
      if(A.py-8>o.lv){ pop(A.px,o.lv,'#6b3a22',20); respawn(); } } },
  flip:{ up(o){ const A=ADV; if(A.flipCd<=0 && A.grav!==o.g && Math.abs(A.px-o.x)<24 && A.py<=o.y+4 && A.py>=o.y-o.ht-4) flipGrav(o.g); } },
  portal:{ up(o){ const A=ADV; if(A.portCd<=0 && Math.abs(A.px-o.x)<22 && Math.abs(A.py-o.y)<60){ pop(A.px,A.py-26,o.col,20); A.px=o.to[0]; A.py=GROUND-o.to[1]; A.vx=0; A.vy=0; A.portCd=0.9; A.cam=A.px-330; sfx.dash(); G.flash=0.25; pop(A.px,A.py-26,o.col,20); } } },
  laser:{ up(o){ const q=(ADV.t+o.ph)%(o.on+o.off); o.act=q<o.on; o.warn=q>o.on+o.off-0.45; if(o.act) hurtRect(o.x-5,o.y-o.ht,10,o.ht,16); } },
  mirrors:{ init(o){ o.cdm=o.ms.map(()=>0); }, test(o,s,mg){ if(o.done) return false; for(let i=0;i<o.ms.length;i++){ const m=o.ms[i]; if(o.cdm[i]<=0 && Math.abs(s.x-m.x)<26+mg && Math.abs(s.y-m.y)<30+mg){ o.cdm[i]=0.45; m.a^=1; sfx.letter(); pop(m.x,m.y,'#aef6ff',10); return true; } } return false; },
    up(o,dt){ for(let i=0;i<o.cdm.length;i++) if(o.cdm[i]>0) o.cdm[i]-=dt;
      let x=o.x,y=o.y,[dx,dy]=o.dir; const pts=[[x,y]]; let ok=false;
      for(let n=0;n<8;n++){ let best=null,bd=900; for(const m of o.ms){ const d=(m.x-x)*dx+(m.y-y)*dy, off=Math.abs((m.x-x)*dy)+Math.abs((m.y-y)*dx); if(d>5&&off<4&&d<bd){ bd=d; best=m; } }
        const rd=(o.rx-x)*dx+(o.ry-y)*dy, ro=Math.abs((o.rx-x)*dy)+Math.abs((o.ry-y)*dx); if(rd>5&&ro<6&&rd<bd){ pts.push([o.rx,o.ry]); ok=true; break; }
        if(!best){ let L=900; for(const b of ADV.solids){ if(dx===0 && x>b.x&&x<b.x+b.w){ const t=dy>0? b.y-y : y-b.y-b.h; if(t>=0) L=Math.min(L,t); } } if(dx>0) L=Math.min(L,3200-x); pts.push([x+dx*L,y+dy*L]); break; }
        pts.push([best.x,best.y]); x=best.x; y=best.y; if(best.a===0) [dx,dy]=[-dy,-dx]; else [dx,dy]=[dy,dx]; }
      o.pts=pts; if(ok && !o.done){ o.done=true; emit(o.sig); winJingle(); G.score+=200; pop(o.rx,o.ry,'#ffd166',24); } } },
};
function flipGrav(g){ const A=ADV; if(A.grav===g) return; A.py+= g<0? -48 : 48; A.grav=g; A.vy=g*120; A.grounded=false; A.standPlat=null; A.jumps=1; A.flipCd=0.35; sfx.dash(); pop(A.px,A.py,'#b28dff',14); }

function movePlat(p,dt){
  const A=ADV, ox=p.x, oy=p.y;
  if(p.orb){ const a=p.orb.a+A.t*p.orb.s; p.x=p.orb.cx+Math.cos(a)*p.orb.r-p.w/2; p.y=p.orb.cy+Math.sin(a)*p.orb.r; }
  else if(p.spd){ const s=Math.sin(A.t*p.spd+p.ph); p.x=p.ox+(p.mx||0)*s; p.y=p.oy+(p.my||0)*s; }
  else if(p.cart){
    if(A.standPlat===p && p.x<p.x2) p.run=true;
    if(p.run){ p.x=Math.min(p.x2,p.x+p.v*dt); if(p.x>=p.x2) p.run=false; }
    else if(A.ride!==p && p.x>=p.x2 && A.px<p.x2-500){ p.x=p.ox; p.y=p.oy; p.dx=p.dy=0; return; }
  }
  if(p.crumble){
    if(p.shakeT<0) p.shakeT=Math.min(0,p.shakeT+dt);
    if(A.standPlat===p && !p.falling) p.shakeT+=dt; else if(p.shakeT>0 && !p.falling) p.shakeT+=dt*0.5;
    if(p.shakeT>0.6 && !p.falling){ p.falling=true; if(A.standPlat===p) A.standPlat=null; }
    if(p.falling){ p.y+=430*dt; if(p.y>p.oy0+520){ p.y=p.oy0; p.falling=false; p.shakeT=0; p.born=A.t; } }
  }
  if(p.blink){ const q=(A.t+p.ph)%p.blink; p.gone=q>p.blink-1.05; p.fade=q>p.blink-1.75; }
  if(p.lamp) p.gone=!(A.sig['lamp_'+p.lamp]>0);
  p.dx=p.x-ox; p.dy=p.y-oy;
}
/* ───────── player vs. world ───────── */
function gatherCols(){
  const A=ADV, c=[];
  for(const s of A.solids) if(s.x<A.px+260 && s.x+s.w>A.px-260) c.push(s);
  for(const o of A.objs){ const f=OBJ[o.type].sol; if(!f || Math.abs(o.x-A.px)>400) continue; const r=f(o); if(r) c.push(r); }
  A.col=c;
}
function moveX(d){
  const A=ADV; if(!d) return; A.px+=d;
  for(const s of A.col){
    const top=A.grav>0? A.py-46 : A.py+3, bot=A.grav>0? A.py-3 : A.py+46;
    if(A.px+15<=s.x || A.px-15>=s.x+s.w || bot<=s.y || top>=s.y+s.h) continue;
    const step=A.grav>0? A.py-s.y : s.y+s.h-A.py;
    if(A.grounded && step<=20 && !s.box){ A.py=A.grav>0? s.y : s.y+s.h; continue; }       /* little steps are slopes */
    if(s.box && A.grounded){ const b=s.box, nx=b.x+Math.sign(d)*Math.min(Math.abs(d),1.9);
      if(!A.col.some(q=> q!==s && nx+b.s>q.x && nx<q.x+q.w && b.y+b.s-3>q.y && b.y<q.y+q.h)) { b.x=nx; s.x=nx; b.vx=Math.sign(d)*165; A.px= d>0? s.x-15.01 : s.x+s.w+15.01; A.vx=Math.sign(d)*115; continue; } }
    A.px= d>0? s.x-15.01 : s.x+s.w+15.01; if(!A.ride) A.vx=0;
  }
}
function moveY(d,prev){
  const A=ADV, g=A.grav; A.py+=d; const down=d*g>=0;
  for(const s of A.col){
    if(A.px+12<=s.x || A.px-12>=s.x+s.w) continue;
    const top=g>0? A.py-46 : A.py, bot=g>0? A.py : A.py+46;
    if(bot<s.y || top>s.y+s.h) continue;
    if(down){ const f=g>0? s.y : s.y+s.h; if((prev-f)*g<=14){ A.py=f; A.vy=0; A.jumps=0; A.grounded=true; A.floor=s; } }
    else if(g>0? (prev-46>=s.y+s.h-14) : (prev+46<=s.y+14)){ A.py= g>0? s.y+s.h+46.01 : s.y-46.01; A.vy=0; }
  }
  if(down && g>0 && !A.grounded) for(const p of A.plats){
    if(p.falling||p.gone) continue;
    if(A.px>p.x-9 && A.px<p.x+p.w+9 && prev<=p.y+5+Math.abs(p.dy) && A.py>=p.y-0.5){ A.py=p.y; A.vy=0; A.jumps=0; A.grounded=true; A.standPlat=p; A.floor=p; break; }
  }
}
function updateAdv(dt){
  const A=ADV, C=A.C;
  A.t+=dt;
  for(const k of ['inv','hurtT','shake','flash']) if(G[k]>0) G[k]-=dt;
  for(const k of ['shootCd','dashCd','coyote','flipCd','portCd','strokeCd','intro']) if(A[k]>0) A[k]-=dt;
  if(A.boss.hp>0) A.time+=dt;
  A.look+=((A.face>0? 0 : -190)-A.look)*Math.min(1,1.6*dt);          /* camera leans the way you face */
  if(G.banner){ G.banner.t-=dt; if(G.banner.t<=0) G.banner=null; }
  for(let i=G.texts.length-1;i>=0;i--){ const tx=G.texts[i]; tx.life-=dt; tx.y-=46*dt; if(tx.life<=0) G.texts.splice(i,1); }
  updateBuddy(dt);
  /* platforms carry you along */
  for(const p of A.plats) movePlat(p,dt);
  gatherCols();
  if(A.standPlat){ const p=A.standPlat; if(p.gone||p.falling) A.standPlat=null; else { A.py+=p.dy; moveX(p.dx); } }
  else if(A.ride && A.ride.run) moveX(A.ride.dx);
  if(A.ride && !A.ride.run && A.standPlat!==A.ride) A.ride=null;
  /* gadgets */
  A.push=0; A.pushY=0; A.gNow=C.swim? 520 : (C.gravity||2300);
  for(const o of A.objs){ const f=OBJ[o.type].up; if(f && Math.abs((o.x2? (o.x+o.x2)/2 : o.x+(o.w||0)/2)-A.px)<1500){ f(o,dt); if(G.state!=='adv') return; } }
  /* run */
  if(A.keyF){ A.holdF+=dt; if(A.holdF>0.28 && A.shootCd<=0) advShoot(); } else A.holdF=0;          /* hold to keep throwing */
  const dir=(A.keyR?1:0)-(A.keyL?1:0) || (A.autoRun?1:0), top=C.swim? 235 : 300;
  if(dir!==0){ A.vx+=dir*(C.swim?900:1500)*dt; A.face=dir; } else A.vx*=Math.max(0,1-(C.swim?4:9)*dt);
  if(A.dashT>0){ A.dashT-=dt; A.vx=A.face*(C.swim?480:640); if(Math.random()<0.6) pop(A.px,A.py-26*A.grav,'#7fd8e8',1); }
  else A.vx=Math.max(-top,Math.min(top,A.vx));
  if(A.grounded && A.floor && A.floor.v) A.push+=A.floor.v;
  gatherCols();
  moveX((A.vx+A.push)*dt);
  A.px=Math.max(A.bossOn? A.goal-W+86 : 40,Math.min(A.goal+34,A.px));          /* the arena is exactly what the screen shows */
  /* fall · swim · glide */
  A.vy+=A.gNow*A.grav*dt;
  if(C.swim) A.vy=Math.max(-340,Math.min(A.vy,190));
  else A.vy=Math.max(-1200,Math.min(1200,A.vy)), A.vy=A.grav>0? Math.min(A.vy,900) : Math.max(A.vy,-900);
  A.gliding=false;
  if((C.glide||perk()==='glide') && jumpHeld && !C.swim && A.vy*A.grav>(C.glide?135:240) && !A.grounded){ A.vy=(C.glide?135:240)*A.grav; A.gliding=!!C.glide; }
  const was=A.grounded, prev=A.py; A.grounded=false; A.standPlat=null; A.floor=null;
  moveY((A.vy+A.pushY)*dt,prev);
  if(was && !A.grounded && A.vy*A.grav>=0) A.coyote=0.09;
  if(A.grounded){ A.stompCombo=0; if(A.standPlat && A.standPlat.cart) A.ride=A.standPlat; else A.ride=null; }
  if(A.jumpBuf>0){ A.jumpBuf-=dt; if(A.grounded) advJump(); }
  if(C.swim && A.py<70){ A.py=70; if(A.vy<0) A.vy=0; A.oxy=100; }                          /* the surface */
  else if(!C.swim && A.grav>0 && A.py<A.y0-40){ A.py=A.y0-40; if(A.vy<0) A.vy=0; }
  if(A.py>A.y1+70 || (A.grav<0 && A.py<A.y0-90)){ respawn(); if(G.state!=='adv') return; }
  if(C.swim && !A.bossOn){                                                                   /* 🫧 air */
    A.oxy=Math.max(0,A.oxy-dt*(A.lungs? 1.8 : 3.6));
    if(A.oxy<=0 && !DEV.god){ G.hp-=9*dt; G.hurtT=0.1; if(G.hp<=0){ G.hp=0; gameOver(); if(G.state!=='adv') return; A.oxy=100; } }
  }
  /* checkpoints */
  for(let i=A.flagI+1;i<A.flags.length;i++){ const f=A.flags[i];
    if(A.px>f.x && A.px<f.x+900 && Math.abs(A.py-f.y)<f.r){ A.flagI=i; A.spawn={x:f.x+8,y:f.y}; saveFlag(i); sfx.heart(); pop(f.x,f.y-80,'#8fd47a',12); } }
  /* camera */
  if(!A.bossOn && A.px>A.goal-560){ A.bossOn=true; A.grav>0||flipGrav(1); setBanner('👑 '+C.name+'!'); sfx.roar(); }
  const tx=A.bossOn? A.goal-W+60 : Math.max(0,Math.min(A.px-330+A.look+(A.ride?-A.look+40:0),A.goal-W+60));
  A.cam+=(tx-A.cam)*Math.min(1,(A.ride?10:6)*dt);
  let ty=A.camY; if(A.py<ty+(C.swim?210:165)) ty=A.py-(C.swim?210:165); if(A.py>ty+(C.swim?330:402)) ty=A.py-(C.swim?330:402);
  if(A.px>A.goal-1120) ty=0;
  A.camY+=(Math.max(A.y0,Math.min(A.y1-H,ty))-A.camY)*Math.min(1,9*dt);
  G.dist=A.cam;
  /* pickups */
  for(const cn of A.coins) if(!cn.got && inBody(cn.x,cn.y,14)){ cn.got=true; G.score+=250; sfx.power(); pop(cn.x,cn.y,'#ffd166',18); pop(cn.x,cn.y,'#fff',8); }
  const nose=perk()==='nose';
  for(let i=A.items.length-1;i>=0;i--){
    const it=A.items[i];
    if(nose && it.t==='treat'){ const dx=A.px-it.x, dy=A.py-28*A.grav-it.y, m=Math.hypot(dx,dy); if(m<125){ it.x+=dx/m*260*dt; it.y+=dy/m*260*dt; } }
    if(inBody(it.x,it.y,12)){
      if(it.t==='heart'){ G.hp=Math.min(100,G.hp+22); sfx.heart(); }
      else if(it.t==='buff'){ if(it.kind==='heal') G.hp=Math.min(100,G.hp+40); else if(it.kind==='dmg') A.dmg=Math.min(3,A.dmg+1); else A.shield=true; sfx.power(); }
      else { G.score+=25; G.treats++; sfx.collect(); }
      pop(it.x,it.y,'#ffd166',6); A.items.splice(i,1);
    }
  }
  updateShots(dt); if(G.state!=='adv') return;
  A.shop.open=Math.abs(A.px-A.shop.x)<140 && !A.bossOn && Math.abs(A.py-GROUND)<150;
  if(A.doneT>0){ A.doneT-=dt; if(A.doneT<=0){ A.cont=null; G.advWin=true; winRun(); return; } }
  updateMobs(dt); if(G.state!=='adv') return;
  if(A.bossOn && A.boss.hp>0 && updateBoss(dt,bodyBox())) return;
  for(let i=G.parts.length-1;i>=0;i--){ const p=G.parts[i]; p.life-=dt; if(p.life<=0){ G.parts.splice(i,1); continue; } p.x+=p.vx*dt; p.y+=p.vy*dt; p.vy+=(C.swim? -160 : 500)*dt; }
}
function inWall(x,y){                       /* walls stop snacks everywhere, not just next to you */
  const A=ADV, hit=b=> x>b.x+2&&x<b.x+b.w-2&&y>b.y+2&&y<b.y+b.h-2;
  if(A.solids.some(hit)) return true;
  for(const o of A.objs){ if(Math.abs(o.x-x)>200) continue; const f=OBJ[o.type].sol, r=f&&f(o); if(r&&hit(r)) return true; }
  return false;
}
function updateShots(dt){
  const A=ADV;
  for(let i=A.shots.length-1;i>=0;i--){
    const s=A.shots[i]; s.life-=dt; s.spin+=12*dt;
    if(s.cls==='melee'){ s.x=A.px+52*s.face; s.y=A.py-30*A.grav; } else { s.x+=s.vx*dt; s.y+=(s.vy||0)*dt; }
    let dead=s.life<=0 || (s.cls!=='melee' && Math.abs(s.x-A.px)>760);
    const thru=s.cls==='pierce'||s.cls==='melee', mg=s.cls==='melee'? 46 : 8;
    if(!dead && !s.buddy){
      for(const o of A.objs){ const D=OBJ[o.type]; if(Math.abs(o.x-s.x)>900) continue;
        const h= D.test? D.test(o,s,mg-8) : (D.hit && Math.abs(s.x-o.x)<(D.rx||24)+mg-8 && Math.abs(s.y-o.y-(D.oy||0))<(D.ry||28)+mg-8 && D.hit(o));
        if(h){ if(s.cls!=='melee') dead=true; break; } }
      const c=A.cage;                              /* 🫶 the cage */
      if(!dead && c && !c.open && Math.abs(s.x-c.x)<34+(mg-8) && s.y>c.y-90 && s.y<c.y+10 && !(s.hitSet&&s.hitSet.has(c))){
        if(s.hitSet) s.hitSet.add(c); c.hp--; pop(s.x,s.y,'#ffd166',8); sfx.smash(); if(c.hp<=0) freeBuddy(); if(!thru) dead=true; }
    }
    if(!dead) for(let j=A.ents.length-1;j>=0;j--){
      const e=A.ents[j]; if(!e) continue; const hb={x:e.x+e.hb.dx,y:e.y+e.hb.dy,w:e.hb.w,h:e.hb.h};
      if(s.x>hb.x-mg&&s.x<hb.x+hb.w+mg&&s.y>hb.y-mg&&s.y<hb.y+hb.h+mg){
        if(thru){ if(s.hitSet.has(e)) continue; s.hitSet.add(e); } else dead=true;
        const sd=s.cls==='melee'? s.face : Math.sign(s.vx);
        if(MOBS[e.key].guard && e.look===-sd && !s.buddy){          /* 🛡 cookie shield: hop over, or stomp */
          sfx.near(); pop(s.x,s.y,'#fff',5); addText(e.x,e.y-40,'clonk!','#fff',14); if(s.cls==='pierce') dead=true; if(dead) break; continue; }
        const dm=s.buddy? 1 : (s.cls==='melee'? A.dmg+1 : A.dmg);
        e.hp-=dm; e.flash=0.12; addText(e.x,e.y-32,'-'+dm,'#ff6b6b',13); pop(s.x,s.y,'#ffd166',8);
        if(e.hp<=0) advKill(e,j,'shot'); if(!thru) break;
      }
    }
    if(!dead && A.bossOn && A.boss.hp>0 && !(thru&&s.hitBoss)){
      const b=A.boss;
      if(s.x>b.x-58-(mg-8)&&s.x<b.x+58+(mg-8)&&s.y>b.y-140&&s.y<b.y+10){
        if(thru) s.hitBoss=true; else dead=true;
        b.hp-=(b.type==='golem'&&b.roll>0)? 0 : (s.buddy? 1 : A.dmg)+(s.cls==='melee'? 2 : 0)+(b.stun>0? 1 : 0);   /* melee bravery pays triple */
        b.flash=0.18; G.score+=20; sfx.smash(); pop(s.x,s.y,'#ff8fa8',10);
        if(b.hp<=0) bossDown(b);
      }
    }
    if(!dead && s.cls!=='melee' && !s.buddy && inWall(s.x,s.y)){ dead=true; pop(s.x,s.y,'#fff',4); }
    if(dead) A.shots.splice(i,1);
  }
}
function bossDown(b){
  const A=ADV; b.hp=0; A.grav>0||flipGrav(1);
  G.score+=500; G.shake=0.5; sfx.power();
  for(let k=0;k<5;k++) pop(b.x-40+k*20,b.y-50-Math.random()*70,['#ff9ec6','#ffd166','#7fd8e8','#b28dff','#8fd47a'][k],16);
  A.doneT=1.2; A.ents.length=0; A.eshots.length=0;
  G.score+=Math.max(0,Math.round((300-A.time)*5))+A.coins.filter(c=>c.got).length*300+Math.round(G.hp*5);     /* speed, star-coin & health bonus */
  G.advCh=A.ch;
  if(advCh<CHAPTERS.length-1){ advMax=Math.max(advMax,advCh+1); advCh++; remember('snackdash_adv_max',advMax); remember('snackdash_adv_ch',advCh); }
}

/* ───────── 👑 bosses ───────── */
function bossFalls(dt,b){
  const A=ADV;
    for(let i=b.falls.length-1;i>=0;i--){ const f=b.falls[i];
      if(f.y===undefined){ f.t-=dt; if(f.t<=0) f.y=-30; continue; }
      f.y+=640*dt;
      if(Math.abs(A.px-f.x)<26 && inBody(A.px,f.y,6)){ b.falls.splice(i,1); if(advHurt(15)) return true; continue; }
      if(f.y>=GROUND){ pop(f.x,GROUND-6,b.type==='baron'?'#ff9ec6':'#d47df5',10); b.falls.splice(i,1); } }
  return false;
}
function bossRing(b,y){
  for(let k=0;k<10;k++){ const ang=k*Math.PI*2/10;
    b.shots.push({x:b.x,y,vx:Math.cos(ang)*165,vy:Math.sin(ang)*165,r:true,life:2.6}); }
  sfx.power();
}
function bossWaves(b,v,life){
  b.shots.push({x:b.x-50,y:GROUND-12,vx:-v,vy:0,ground:true,life},{x:b.x+50,y:GROUND-12,vx:v,vy:0,ground:true,life});
}
/* 👑 three bosses: king (slams), storm (flies: lightning, rain, swoops), golem (armoured rolls → dizzy) */
function updateBoss(dt,pb){
  const A=ADV, b=A.boss, ph2=b.hp<=b.maxHp/2;
  const L=A.goal-W+110, R=A.goal+12, M=(L+R)/2;
  if(b.flash>0) b.flash-=dt;
  /* 💢 30% HP → ENRAGED (every boss) · the final golem goes fully BERSERK */
  const rage=b.hp<=b.maxHp*0.3, berserk=rage && b.type==='golem';
  const rs= rage? (berserk? 2.4 : 1.6) : 1;              /* how fast the attack clock runs */
  if(rage && !b.raged){
    b.raged=true; b.atkT=0.9; b.roll=0; b.stun=0; b.swoop=0;
    G.shake=0.7; G.flash=0.4; sfx.roar();
    setBanner(berserk? '💢 BERSERK!! 💢' : '💢 ENRAGED! 💢');
    for(let k=0;k<4;k++) pop(b.x,b.y-60-k*20,['#ff2d55','#ff8a3d','#ffd166','#ff2d55'][k],16);
    if(berserk){ for(let k=0;k<6;k++) b.falls.push({x:L+(k+0.5)*(R-L)/6, t:1.1+k*0.15}); }
    else bossRing(b,b.y-(b.type==='storm'? 40 : 70));
  }
  if(rage && Math.random()<0.25) G.parts.push({x:b.x+(Math.random()-0.5)*90, y:b.y-40-Math.random()*90,
    vx:(Math.random()-0.5)*40, vy:-90-Math.random()*60, life:0.6, col: berserk? '#ff2d55' : '#ff8a3d', r:2.5+Math.random()*2.5});
  if(berserk){                                       /* the cave itself comes down — crystals never stop */
    b.rainT=(b.rainT??0.4)-dt;
    if(b.rainT<=0){
      b.falls.push({x:Math.max(L-30,Math.min(R+30,A.px+(Math.random()-0.5)*170)), t:0.65});
      if(Math.random()<0.5) b.falls.push({x:L+Math.random()*(R-L), t:0.75});
      b.rainT=0.75;
    }
  }
  if(b.type==='storm'){
    b.t=(b.t||0)+dt;
    if(b.swoop>0){                                  /* dives across the arena — your chance up close */
      b.swoop-=dt;
      const q=1-Math.max(0,b.swoop)/(b.swDur||1.7);
      b.x=b.sx+(b.ex-b.sx)*q; b.y=GROUND-175+Math.sin(q*Math.PI)*158;
    } else {
      const tx=Math.max(L,Math.min(R,A.px+Math.sin(b.t*0.9)*170));
      b.x+=(tx-b.x)*Math.min(1,(rage? 2.8 : 1.4)*dt); b.y+=((GROUND-175+Math.sin(b.t*2)*14)-b.y)*Math.min(1,3*dt);
    }
    for(let i=b.bolts.length-1;i>=0;i--){ const bo=b.bolts[i]; bo.t-=dt;
      if(!bo.hit && bo.t<=0){ bo.hit=true; bo.fade=0.25; G.shake=Math.max(G.shake,0.25); sfx.smash();
        if(Math.abs(A.px-bo.x)<32 && advHurt(18)) return true; }
      else if(bo.hit){ bo.fade-=dt; if(bo.fade<=0) b.bolts.splice(i,1); } }
    b.atkT-=dt*rs;
    if(b.atkT<=0 && !(b.swoop>0)){
      const opts= ph2? ['bolt','bolt','rain','swoop','ring'] : ['bolt','rain','swoop','bolt'];
      const a=opts[Math.floor(Math.random()*opts.length)];
      if(a==='bolt'){ const n=rage? 5 : (ph2?3:2);
        for(let k=0;k<n;k++) b.bolts.push({x:Math.max(L-40,Math.min(R+20,A.px+(k-(n-1)/2)*125+Math.random()*40-20)), t:(rage? 0.62 : 0.85)+k*(rage? 0.11 : 0.2)}); }
      else if(a==='rain'){ const n=rage? 10 : (ph2?7:5);
        for(let k=0;k<n;k++) b.shots.push({x:b.x-130+k*(260/(n-1)), y:b.y-50, vx:(Math.random()-0.5)*40, vy:-120-Math.random()*160}); sfx.smash(); }
      else if(a==='ring') bossRing(b,b.y-55);
      else { b.swDur=rage? 1.05 : 1.7; b.swoop=b.swDur; b.sx=b.x; b.ex= b.x<(L+R)/2? R-20 : L+20; sfx.dash(); }
      b.atkT=(ph2?1.5:2.2)+Math.random()*0.7;
    }
  } else if(b.type==='golem'){
    b.vy+=1800*dt; b.y+=b.vy*dt;
    if(b.y>=GROUND){ b.y=GROUND; b.vy=0;
      if(b.wasAir){ b.wasAir=false; G.shake=Math.max(G.shake,0.4); sfx.smash(); bossWaves(b,berserk? 420 : 320,1.9);
        if(berserk) bossRing(b,b.y-50);
        pop(b.x,GROUND-10,'#8a90b8',18); } }
    if(b.roll>0){                                   /* armoured roll: shots bounce off, walls shake crystals loose */
      b.roll-=dt; b.x+=b.rdir*(berserk? 600 : (ph2?430:340))*dt; b.spin=(b.spin||0)+b.rdir*9*dt;
      if(b.x<L || b.x>R){
        b.x=Math.max(L,Math.min(R,b.x)); b.rdir*=-1; G.shake=Math.max(G.shake,0.3); sfx.smash();
        for(let k=0;k<(berserk? 6 : (ph2?4:2));k++) b.falls.push({x:L+Math.random()*(R-L), t:0.8+k*0.22});
      }
      if(b.roll<=0){ b.stun= berserk? 0.75 : 1.5; b.spin=0; }        /* dizzy: bonus damage window */
    } else if(b.stun>0){ b.stun-=dt; }
    else {
      if(b.y>=GROUND) b.x+=(A.px<b.x?-1:1)*(berserk? 110 : 45)*dt;
      b.atkT-=dt*rs;
      if(b.atkT<=0 && b.y>=GROUND){
        const opts= berserk? ['roll','quake','roll','shard','quake'] : (ph2? ['roll','shard','roll','quake'] : ['roll','shard','roll','shard']);
        const a=opts[Math.floor(Math.random()*opts.length)];
        if(a==='roll'){ b.roll= berserk? 3.6 : (ph2? 3.2 : 2.4); b.rdir= A.px<b.x? -1 : 1; sfx.dash(); }
        else if(a==='quake'){ b.vy= berserk? -880 : -760; b.wasAir=true; }
        else { const n=berserk? 6 : (ph2?4:3);
          for(let k=0;k<n;k++) b.shots.push({x:b.x,y:b.y-90,vx:(A.px<b.x?-1:1)*(140+Math.random()*130)+(k-(n-1)/2)*60,vy:-360-Math.random()*140});
          sfx.smash(); }
        b.atkT=(ph2?1.3:1.9)+Math.random()*0.6;
      }
    }
    b.x=Math.max(L,Math.min(R,b.x));
    if(bossFalls(dt,b)) return true;
  } else if(b.type==='kraken'){                      /* 🐙 lives in the water: tentacles, ink, a hungry vortex */
    b.t=(b.t||0)+dt; const side=Math.floor(b.t/11)%2? L+60 : R-50;
    if(b.stun>0) b.stun-=dt;
    else { b.x+=(side-b.x)*Math.min(1,(b.suck>0?0:1.1)*dt); b.y+=((GROUND-60-Math.max(0,Math.min(150,GROUND-A.py-40))+Math.sin(b.t*1.7)*16)-b.y)*Math.min(1,1.5*dt); }
    for(let i=b.tents.length-1;i>=0;i--){ const q=b.tents[i]; q.t-=dt;
      if(q.t<=0){ q.k=Math.min(1,-q.t/0.16)*Math.min(1,Math.max(0,(1.1+q.t)/0.3));
        if(q.arm){ if(Math.abs(A.py-25-q.y)<30 && q.k>0.5 && advHurt(17)) return true; }
        else if(Math.abs(A.px-q.x)<30 && A.py>GROUND-240*q.k && advHurt(17)) return true;
        if(q.t<-1.1) b.tents.splice(i,1); } }
    if(b.suck>0){ b.suck-=dt; const d=b.x-A.px; A.px+=Math.sign(d)*150*dt; A.py+=Math.sign(b.y-40-A.py)*60*dt;
      if(Math.random()<0.5) G.parts.push({x:A.px-Math.sign(d)*(60+Math.random()*120),y:A.py-60+Math.random()*80,vx:Math.sign(d)*260,vy:0,life:0.5,col:'rgba(255,255,255,.7)',r:3});
      if(b.suck<=0){ b.stun=1.5; if(Math.abs(d)<105 && advHurt(24,-Math.sign(d))) return true; } }
    else if(b.stun<=0){ b.atkT-=dt*rs;
      if(b.atkT<=0){ const opts=ph2? ['tent','ink','arm','suck','tent','arm'] : ['tent','ink','tent','suck'], a=opts[(b.n++)%opts.length];
        if(a==='tent'){ const n=rage?5:(ph2?4:3); for(let k=0;k<n;k++) b.tents.push({x:Math.max(L,Math.min(R,A.px+(k-(n-1)/2)*118)),t:0.85+k*0.13}); }
        else if(a==='arm'){ b.tents.push({arm:true,y:A.py-25,t:0.9}); if(rage) b.tents.push({arm:true,y:A.py>GROUND-150? A.py-150 : A.py+110,t:1.25}); }
        else if(a==='ink'){ const n=rage?9:(ph2?7:5), a0=Math.atan2(A.py-30-(b.y-60),A.px-b.x); for(let k=0;k<n;k++){ const an=a0+(k-(n-1)/2)*0.3; b.shots.push({x:b.x,y:b.y-60,vx:Math.cos(an)*170,vy:Math.sin(an)*170,r:true,ink:true,life:3.4}); } sfx.power(); }
        else { b.suck=1.7; sfx.dash(); }
        b.atkT=(ph2?1.5:2.1)+Math.random()*0.5; } }
    b.x=Math.max(L,Math.min(R,b.x));
  } else if(b.type==='baron'){                       /* 🍬 gumball machine: bouncing balls, hijacks the floor belt, jams */
    b.vy+=1800*dt; b.y+=b.vy*dt;
    if(b.y>=GROUND){ b.y=GROUND; b.vy=0; b.hvx=0; if(b.wasAir){ b.wasAir=false; G.shake=0.4; sfx.smash(); bossWaves(b,rage?390:310,1.8); if(ph2) for(let k=0;k<3;k++) b.falls.push({x:L+Math.random()*(R-L),t:0.6+k*0.2}); } }
    b.x+=(b.hvx||0)*dt;
    if(b.belt>0){ b.belt-=dt; if(A.grounded && A.py>GROUND-4) moveX(b.beltV*dt); }
    if(b.stun>0) b.stun-=dt;
    else { if(b.y>=GROUND) b.x+=(A.px<b.x?-1:1)*(rage?90:50)*dt; b.atkT-=dt*rs;
      if(b.atkT<=0 && b.y>=GROUND){
        if(b.n>=(rage?5:4)){ b.n=0; b.stun=2.1; addText(b.x,b.y-160,'jammed!','#ffd166',22); sfx.hit(); }        /* out of gumballs: hit it now */
        else { const opts=ph2? ['balls','belt','hop','rain'] : ['balls','hop','belt','balls'], a=opts[b.n%4]; b.n++;
          if(a==='balls'){ const n=rage?6:(ph2?5:3); for(let k=0;k<n;k++) b.shots.push({x:b.x,y:b.y-95,vx:(A.px<b.x?-1:1)*(110+k*52),vy:-240-Math.random()*160,bnc:true,c:k,life:5}); sfx.shoot(); }
          else if(a==='hop'){ b.vy=-800; b.hvx=Math.max(-420,Math.min(420,(A.px-b.x)/0.9)); b.wasAir=true; }
          else if(a==='belt'){ b.belt=3.4; b.beltV=(b.x>A.px?1:-1)*(rage?215:165); sfx.dash(); }
          else for(let k=0;k<(rage?9:6);k++) b.falls.push({x:L+(k+0.5)*(R-L)/(rage?9:6)+(Math.random()-0.5)*50,t:0.8+(k%3)*0.35}); }
        b.atkT=(ph2?1.2:1.7)+Math.random()*0.5; } }
    b.x=Math.max(L,Math.min(R,b.x));
    if(bossFalls(dt,b)) return true;
  } else if(b.type==='eclipse'){                     /* 🌑 bends gravity; burns the floor or the ceiling */
    b.t=(b.t||0)+dt;
    if(b.swoop>0){ b.swoop-=dt; const q=1-Math.max(0,b.swoop)/0.9; b.x=b.sx+(b.ex-b.sx)*q; if(b.swoop<=0) b.stun=1.1; }
    else if(b.stun>0) b.stun-=dt;
    else { b.x+=((A.px<M? R-40 : L+40)-b.x)*Math.min(1,0.9*dt);
      b.y+=(Math.max(GROUND-190,Math.min(GROUND-20,A.py-30*A.grav+68+Math.sin(b.t*2)*18))-b.y)*Math.min(1,2.6*dt); }
    if(b.flipT>0){ b.flipT-=dt; if(b.flipT<=0){ flipGrav(-A.grav); G.shake=0.3; } }
    if(b.burn){ b.burn.t-=dt; if(b.burn.t<0){ const y=b.burn.top? GROUND-330 : GROUND-74; if(hurtRect(A.goal-W+60,y,W,b.burn.top?92:74,18)) return true; if(b.burn.t<-0.42) b.burn=null; } }
    if(b.stun<=0 && !(b.swoop>0)) b.atkT-=dt*rs;
    if(b.atkT<=0 && !(b.flipT>0)){ const opts=ph2? ['burn','flip','burn','swoop','ring','rain'] : ['ring','flip','burn','rain','flip'], a=opts[(b.n++)%opts.length];
      if(a==='flip'){ b.flipT=0.9; sfx.near(); }
      else if(a==='burn'){ b.burn={top:A.grav<0,t:rage?0.75:1.0}; sfx.near(); }
      else if(a==='ring'){ bossRing(b,b.y-60); if(rage) for(let k=0;k<8;k++){ const an=k*Math.PI/4+0.3; b.shots.push({x:b.x,y:b.y-60,vx:Math.cos(an)*250,vy:Math.sin(an)*250,r:true,life:2.4}); } }
      else if(a==='swoop'){ b.swoop=0.9; b.sx=b.x; b.ex=b.x>M? L+10 : R-10; sfx.dash(); }
      else for(let k=0;k<(ph2?6:4);k++) b.falls.push({x:Math.max(L-20,Math.min(R+20,A.px+(k-2)*110)),t:0.7+k*0.16});
      b.atkT=(ph2?1.35:1.9)+Math.random()*0.5; }
    if(bossFalls(dt,b)) return true;
  } else {                                          /* the Grump King */
    b.vy+=1800*dt; b.y+=b.vy*dt;
    if(b.y>=GROUND){
      b.y=GROUND; b.vy=0; b.hvx=0;
      if(b.wasAir){
        b.wasAir=false;
        if(b.slamTo!==null){                        /* full slam → big twin shockwaves */
          b.slamTo=null; G.shake=Math.max(G.shake,0.4); sfx.smash(); sfx.hit();
          bossWaves(b,rage? 400 : 330,2.0);
          if(rage) bossRing(b,b.y-60);
          pop(b.x,GROUND-10,'#8a90b8',18);
          for(const p of A.plats)                   /* slams shatter nearby dodge platforms */
            if(p.y>GROUND-140 && Math.abs(p.x+p.w/2-b.x)<120 && !p.falling){
              p.crumble=true; p.shakeT=1; p.oy0=p.oy;
            }
        } else if(ph2){ G.shake=Math.max(G.shake,0.22); sfx.smash(); bossWaves(b,270,1.4); }
      }
    }
    b.x+=b.hvx*dt;
    if(b.y>=GROUND && b.atkT>0.35) b.x+=(A.px<b.x?-1:1)*(rage? 115 : 60)*dt;
    b.x=Math.max(L,Math.min(R,b.x));
    if(ph2 && !b.summoned){
      b.summoned=true;
      for(const ex of [A.goal-520,A.goal-250]){
        advMob('bee',ex,GROUND-150,{hp:1});
      }
      pop(b.x,b.y-100,'#b28dff',20);
    }
    b.atkT-=dt*rs;
    if(b.atkT<=0 && b.y>=GROUND){
      const opts= ph2? ['slam','ring','hop','slam','spit'] : ['slam','hop','spit','hop','slam'];
      const a=opts[Math.floor(Math.random()*opts.length)];
      if(a==='hop'){ b.vy=-620; b.hvx=(A.px<b.x?-1:1)*170; b.wasAir=true; }
      else if(a==='slam'){
        b.slamTo=Math.max(L,Math.min(R,A.px));
        b.vy=-960; b.hvx=(b.slamTo-b.x)/1.05; b.wasAir=true;
      }
      else if(a==='ring') bossRing(b,b.y-80);
      else {
        const n=rage? 5 : (ph2?3:2);
        for(let k=0;k<n;k++)
          b.shots.push({x:b.x,y:b.y-95,vx:(A.px<b.x?-1:1)*(150+Math.random()*120)+(k-(n-1)/2)*55,vy:-380-Math.random()*120});
        sfx.smash();
      }
      b.atkT=(ph2?1.5:2.1)+Math.random()*0.7;
    }
  }
  for(let i=b.shots.length-1;i>=0;i--){
    const s=b.shots[i];
    if(s.ground){ s.life-=dt; s.x+=s.vx*dt; if(s.life<=0){ b.shots.splice(i,1); continue; } }
    else if(s.r){ s.life-=dt; s.x+=s.vx*dt; s.y+=s.vy*dt; if(s.life<=0 || s.y>GROUND+6){ b.shots.splice(i,1); continue; } }
    else if(s.bnc){ s.vy+=900*dt; s.x+=s.vx*dt; s.y+=s.vy*dt; s.life-=dt; if(s.y>GROUND-11){ s.y=GROUND-11; s.vy=-360; } if(s.x<L-60||s.x>R+50) s.vx*=-1; if(s.life<=0){ pop(s.x,s.y,'#ff9ec6',6); b.shots.splice(i,1); continue; } }
    else { s.vy+=900*dt; s.x+=s.vx*dt; s.y+=s.vy*dt;
      if(s.y>GROUND+8){ pop(s.x,GROUND,'#8a90b8',5); b.shots.splice(i,1); continue; } }
    if(G.inv<=0 && s.x>pb.x-7&&s.x<pb.x+pb.w+7&&s.y>pb.y-7&&s.y<pb.y+pb.h+7){
      b.shots.splice(i,1);
      if(advHurt(15)) return true;
    }
  }
  const bb= b.type==='king'? {x:b.x-58,y:b.y-135,w:116,h:135} : {x:b.x-50,y:b.y-104,w:100,h:104};
  if(G.inv<=0 && overlap(pb,bb)){
    if(advHurt(b.type==='golem' && b.roll>0? 28 : 25,(A.px<b.x? -1:1))) return true;
  }
  return false;
}

