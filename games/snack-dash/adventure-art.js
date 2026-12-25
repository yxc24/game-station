"use strict";
/* ================= 🎨 ADVENTURE ART =================
   Backdrops, terrain skins, gadgets, creatures, bosses and HUD for the six worlds. */
const TH=[null,
  {top:'#8ed06a',top2:'#6db552',body:'#c08a5a',body2:'#a87446',spot:'#d6a676',fog:'#274a5c',plat:'#8ed06a'},
  {top:'#e8eef8',top2:'#c3cfe2',body:'#5b6480',body2:'#49516b',spot:'#6f7996',fog:'#141a30',plat:'#ffffff'},
  {top:'#3fd6c2',top2:'#279a8e',body:'#2b3a52',body2:'#212d42',spot:'#3b4d6a',fog:'#0a1420',plat:'#7de5f5'},
  {top:'#f3dfa8',top2:'#dcc383',body:'#4f7f93',body2:'#3e687c',spot:'#6797a9',fog:'#0b2447',plat:'#ff9e8a'},
  {top:'#ff9ec6',top2:'#ffffff',body:'#8a5236',body2:'#6f3f28',spot:'#a4694a',fog:'#4a2416',plat:'#f0c48a'},
  {top:'#cfd3ff',top2:'#8f95d8',body:'#4a4a86',body2:'#3a3a6e',spot:'#5c5ca0',fog:'#080720',plat:'#b9b4e8'},
];
function onView(x,w=0){ return x+w>ADV.cam-70 && x<ADV.cam+W+70; }
function txt(s,x,y,size,col,out){ cx.font='bold '+size+'px "Trebuchet MS",sans-serif'; cx.textAlign='center'; if(out){ cx.lineJoin='round'; cx.lineWidth=4; cx.strokeStyle=out; cx.strokeText(s,x,y); } cx.fillStyle=col; cx.fillText(s,x,y); cx.textAlign='left'; }
function poly(pts,col){ cx.fillStyle=col; cx.beginPath(); pts.forEach(([x,y],i)=> i? cx.lineTo(x,y) : cx.moveTo(x,y)); cx.closePath(); cx.fill(); }
function vgrad(y0,y1,...cols){ const g=cx.createLinearGradient(0,y0,0,y1); cols.forEach((c,i)=>g.addColorStop(i/(cols.length-1),c)); return g; }
function skyFill(...cols){ cx.fillStyle=vgrad(0,H,...cols); cx.fillRect(-12,-12,W+24,H+24); }
/* call fn(screenX, index) for a strip repeating every `gap` at the given parallax */
function strip(par,gap,fn){ const sc=ADV.cam*par, b=Math.floor(sc/gap); for(let i=-1;i<W/gap+2;i++) fn((b+i)*gap-sc,b+i); }
const rnd=n=>{ const v=Math.sin(n*127.1+3.7)*43758.5; return v-Math.floor(v); };

/* ───────── backdrops (screen space) ───────── */
const BG=[null,
/* 🌱 morning meadow: windmills, giant flowers, mushroom cottages */
function(t,vy){
  skyFill('#9fdcff','#d9f3ff','#fff3d2');
  cx.save(); cx.translate(780,95); cx.rotate(t*0.05); const rg=cx.createRadialGradient(0,0,40,0,0,250); rg.addColorStop(0,'rgba(255,236,150,.4)'); rg.addColorStop(1,'rgba(255,236,150,0)'); cx.fillStyle=rg; for(let i=0;i<12;i++){ cx.rotate(Math.PI/6); cx.beginPath(); cx.moveTo(0,0); cx.lineTo(-24,-255); cx.lineTo(24,-255); cx.fill(); } cx.restore();
  circ(cx,780,95,54,'rgba(255,226,120,.4)'); circ(cx,780,95,42,'#ffe27a');
  strip(0.06,330,(x,n)=>cloud(cx,x+(t*7)%330,70+rnd(n)*90-vy*0.05,1+rnd(n+9)*0.9));
  strip(0.12,420,(x,n)=>ell(cx,x+200,430-vy*0.1,300,150+rnd(n)*50,'#bfe6c4'));
  strip(0.22,560,(x,n)=>{ const y=330-vy*0.2; ell(cx,x+250,y+130,330,150,'#a4dba0');
    if(n%2){ poly([[x+225,y+10],[x+275,y+10],[x+265,y-90],[x+235,y-90]],'#fff4e2'); poly([[x+228,y-90],[x+272,y-90],[x+250,y-118]],'#ff8f7a'); rr(cx,x+243,y-20,14,30,6,'#c98a5a');
      cx.save(); cx.translate(x+250,y-88); cx.rotate(t*0.7+n); for(let k=0;k<4;k++){ cx.rotate(Math.PI/2); rr(cx,-7,-78,14,66,3,'#fff'); rr(cx,-1.5,-80,3,80,1,'#c98a5a'); } cx.restore(); circ(cx,x+250,y-88,6,'#c98a5a'); }
    else { rr(cx,x+225,y-28,50,42,10,'#fff0da'); cx.fillStyle='#ff7f8f'; cx.beginPath(); cx.ellipse(x+250,y-26,54,40,0,Math.PI,0); cx.fill(); for(const [a,b,r] of [[-28,-36,7],[2,-50,9],[28,-36,6]]) circ(cx,x+250+a,y+b,r,'#fff'); rr(cx,x+242,y-10,16,24,8,'#b97a5a'); } });
  strip(0.42,210,(x,n)=>{ const h=120+rnd(n)*130, y=460-vy*0.4, sw=Math.sin(t*1.2+n)*7, col=['#ff9ec6','#ffd166','#b79cff','#ff8f7a'][((n%4)+4)%4];
    cx.strokeStyle='#5fae5a'; cx.lineWidth=9; cx.lineCap='round'; cx.beginPath(); cx.moveTo(x+90,y); cx.quadraticCurveTo(x+80,y-h*0.5,x+90+sw,y-h); cx.stroke(); ell(cx,x+66,y-h*0.4,26,9,'#74c46a');
    for(let k=0;k<7;k++){ const a=k*Math.PI*2/7+sw*0.02; ell(cx,x+90+sw+Math.cos(a)*24,y-h+Math.sin(a)*24,16,16,col); } circ(cx,x+90+sw,y-h,15,'#fff2b8'); });
  strip(0.6,300,(x,n)=>ell(cx,x+150,475-vy*0.6,210,80,'#86cc78'));
},
/* ⛈ mountain temple above a sea of clouds */
function(t,vy){
  skyFill('#1d2340','#434c74','#8d86a8');
  const fl=(t%5.3)<0.13||((t+1.7)%7.1)<0.09; if(fl){ cx.fillStyle='rgba(225,230,255,.35)'; cx.fillRect(-12,-12,W+24,H+24); }
  strip(0.05,520,(x,n)=>{ const y=430-vy*0.05,h=230+rnd(n)*130; poly([[x-60,y+150],[x+180,y-h],[x+250,y-h+70],[x+330,y-h*0.7],[x+600,y+150]],'#3a4268'); poly([[x+180,y-h],[x+138,y-h+62],[x+170,y-h+50],[x+196,y-h+78],[x+214,y-h+36]],'#cfd8ee'); });
  strip(0.16,640,(x,n)=>{ const y=250+rnd(n)*70-vy*0.16+Math.sin(t*0.5+n)*8;             /* floating islands with pagodas */
    poly([[x+100,y],[x+290,y],[x+240,y+64],[x+190,y+100],[x+140,y+58]],'#2c3352'); ell(cx,x+195,y,97,14,'#51607a');
    if(n%2) for(let k=0;k<3;k++){ const w=74-k*18,yy=y-16-k*34; rr(cx,x+195-w*0.32,yy-14,w*0.64,28,2,'#6b3f52'); poly([[x+195-w*0.72,yy-10],[x+195+w*0.72,yy-10],[x+195+w*0.4,yy-26],[x+195-w*0.4,yy-26]],'#a34f5e'); circ(cx,x+195,yy+4,3.5,'#ffd98a'); }
    else drawDecoAt('pine',x+170,y,0.7,'#22334a','#6f86a8'); });
  if(fl){ const lx=200+((t*37)%600); cx.strokeStyle='#fff7c2'; cx.lineWidth=3; cx.beginPath(); cx.moveTo(lx,0); cx.lineTo(lx-24,90); cx.lineTo(lx+12,130); cx.lineTo(lx-16,240); cx.stroke(); }
  for(let r=0;r<3;r++) strip(0.2+r*0.17,170,(x,n)=>{ const y=470+r*28-vy*(0.3+r*0.2)+Math.sin(t*0.6+n+r)*6; circ(cx,x+(t*(8+r*6))%170,y,72-r*6,['#5a638c','#717aa3','#8e97bd'][r]); });
  cx.strokeStyle='rgba(205,220,255,.38)'; cx.lineWidth=1.6; cx.lineCap='round'; cx.beginPath();
  for(let i=0;i<80;i++){ const x=((((i*97.3-t*260-ADV.cam*0.5)%(W+80))+(W+80))%(W+80))-40, y=(i*53.9+t*700)%(H+40)-20; cx.moveTo(x,y); cx.lineTo(x-9,y+20); } cx.stroke();
},
/* 🔮 cave cathedral: glowing falls, giant crystals, fireflies */
function(t,vy){
  skyFill('#0b1626','#15324a','#1c4a55');
  strip(0.08,460,(x,n)=>{ const g=cx.createLinearGradient(x+200,0,x+250,0); g.addColorStop(0,'rgba(90,240,225,0)'); g.addColorStop(.5,'rgba(120,250,235,.30)'); g.addColorStop(1,'rgba(90,240,225,0)'); cx.fillStyle=g; cx.fillRect(x+190,0,70,H);
    for(let k=0;k<5;k++) ell(cx,x+214+k*6,((t*150+k*120+n*50)%(H+60))-30,2,18,'rgba(220,255,250,.45)'); });
  strip(0.14,300,(x,n)=>{ const w=60+rnd(n)*60; poly([[x,-10],[x+w*2,-10],[x+w*1.25,150],[x+w*1.1,H],[x+w*0.8,H],[x+w*0.7,170]],'#12263a'); });
  strip(0.26,350,(x,n)=>{ const y=470-vy*0.25,c=['#7de5f5','#c78bff','#ff8fd0'][((n%3)+3)%3], gl=0.10+0.05*Math.sin(t*1.5+n); circ(cx,x+120,y-90,130,'rgba(140,220,255,'+gl.toFixed(3)+')');
    for(const [dx,h,w] of [[-46,110,24],[0,190,34],[46,130,26],[80,70,18]]){ cx.globalAlpha=0.55; poly([[x+120+dx-w,y+30],[x+120+dx-w*0.5,y-h+30],[x+120+dx,y-h],[x+120+dx+w*0.6,y-h+34],[x+120+dx+w,y+30]],c); poly([[x+120+dx-w*0.5,y-h+30],[x+120+dx,y-h],[x+120+dx,y+30],[x+120+dx-w*0.7,y+30]],'rgba(255,255,255,.35)'); cx.globalAlpha=1; } });
  strip(0.45,260,(x,n)=>{ poly([[x,-10],[x+90,-10],[x+48,90+rnd(n)*70]],'#0e1f30'); poly([[x+120,-10],[x+180,-10],[x+150,60]],'#0e1f30'); });
  for(let i=0;i<26;i++){ const x=(((i*137-ADV.cam*0.3+Math.sin(t*0.7+i)*30)%W)+W)%W, y=90+(i*71)%360+Math.sin(t+i*2)*16; circ(cx,x,y,5,'rgba(170,255,200,.12)'); circ(cx,x,y,1.8,'rgba(210,255,190,'+(0.5+0.4*Math.sin(t*3+i)).toFixed(2)+')'); }
},
/* 🌊 sunlit reef down to the midnight zone — a whale and a wreck drift by */
function(t){
  const d=Math.min(1,Math.max(0,ADV.camY/550)), mix=(a,b)=>a.map((v,i)=>Math.round(v+(b[i]-v)*d)), c=a=>'rgb('+a.join(',')+')';
  skyFill(c(mix([126,220,240],[24,70,130])),c(mix([58,150,205],[12,40,92])),c(mix([32,104,170],[6,20,58])));
  cx.globalAlpha=1-d*0.75; for(let i=0;i<5;i++){ const x=60+i*220+Math.sin(t*0.4+i)*40; poly([[x,-10],[x+90+i*8,-10],[x-40,H],[x-190,H]],'rgba(255,255,255,.075)'); }
  if(ADV.camY<70){ cx.fillStyle='rgba(255,255,255,.5)'; cx.beginPath(); cx.moveTo(0,0); for(let x=0;x<=W;x+=24) cx.lineTo(x,40-ADV.camY+Math.sin(x*0.02+t*2)*5); cx.lineTo(W,0); cx.fill(); } cx.globalAlpha=1;
  { const x=W+300-((t*22+ADV.cam*0.12)%1900), y=170+Math.sin(t*0.5)*18; cx.globalAlpha=0.38; ell(cx,x,y,150,52,'#12406e'); poly([[x+130,y],[x+205,y-46],[x+190,y],[x+208,y+34]],'#12406e'); ell(cx,x-40,y+24,96,24,'#4f87b0'); poly([[x-20,y+30],[x+40,y+92],[x+24,y+26]],'#12406e'); circ(cx,x-104,y-4,5,'#dff4ff'); cx.globalAlpha=1; }
  strip(0.18,900,(x,n)=>{ const y=500; cx.globalAlpha=0.5; if(n%2){ cx.save(); cx.translate(x+420,y); cx.rotate(-0.14); poly([[-190,-60],[180,-60],[130,30],[-140,30]],'#17375c'); rr(cx,-8,-230,12,180,3,'#17375c'); rr(cx,80,-180,10,130,3,'#17375c'); poly([[4,-220],[90,-150],[4,-110]],'rgba(120,160,190,.5)'); for(let k=0;k<5;k++) circ(cx,-120+k*52,-28,9,'#ffd98a55'); cx.restore(); } else for(let k=0;k<4;k++){ const w=40-k*4; ell(cx,x+300+k*90,y-30,w*1.6,90+rnd(n+k)*90,'#153a63'); } cx.globalAlpha=1; });
  strip(0.4,130,(x,n)=>{ const h=150+rnd(n)*230; cx.strokeStyle=n%2?'rgba(20,90,90,.55)':'rgba(30,120,100,.5)'; cx.lineWidth=11; cx.lineCap='round'; cx.beginPath(); cx.moveTo(x+60,H+10); for(let k=1;k<=6;k++) cx.lineTo(x+60+Math.sin(t*1.1+k*0.8+n)*k*4,H-h*k/6); cx.stroke(); });
  for(let i=0;i<22;i++){ const col=['#ffb14b','#ff8fa8','#ffe27a'][i%3], sp=34+(i%4)*10, x=W+40-((t*sp+i*47+ADV.cam*0.3)%(W+120)), y=80+(Math.floor(i/6)*110)+Math.sin(t*2+i)*8+(i%6)*9; cx.globalAlpha=0.7; ell(cx,x,y,7,4,col); poly([[x+6,y],[x+12,y-4],[x+12,y+4]],col); cx.globalAlpha=1; }
  for(let i=0;i<18;i++){ const x=(((i*83-ADV.cam*0.5)%W)+W)%W+Math.sin(t*2+i)*6, y=H-((t*(40+i*4)+i*97)%(H+30)); cx.strokeStyle='rgba(255,255,255,.4)'; cx.lineWidth=1.4; cx.beginPath(); cx.arc(x,y,2+i%4,0,7); cx.stroke(); }
},
/* 🍭 inside the factory: turning gears, chocolate pipes, candy windows */
function(t,vy){
  skyFill('#ffd9ec','#ffc2dc','#f7a6c4');
  strip(0.08,240,(x,n)=>{ cx.fillStyle=n%2?'rgba(255,255,255,.16)':'rgba(255,140,190,.10)'; cx.fillRect(x,-10,120,H+20); });
  for(let row=-1;row<3;row++) strip(0.14,340,(x,n)=>{ const y=70+row*300+((-vy*0.14)%300); rr(cx,x+120,y,110,150,55,'#fff6fb'); rr(cx,x+130,y+10,90,132,45,['#9fe3ff','#c8b8ff','#ffe39a'][(((n+row)%3)+3)%3]); rr(cx,x+172,y+6,6,140,2,'#fff6fb'); rr(cx,x+126,y+74,98,6,2,'#fff6fb'); });
  for(let row=-1;row<3;row++) strip(0.26,430,(x,n)=>{ const y=250+row*340+((-vy*0.26)%340), r=74+rnd(n+row)*34; cx.save(); cx.translate(x+200,y); cx.rotate((n%2?1:-1)*t*0.5); cx.fillStyle=n%2?'#e889b2':'#d97ba6'; for(let k=0;k<10;k++){ cx.rotate(Math.PI/5); cx.fillRect(-12,-r-13,24,26); } circ(cx,0,0,r,n%2?'#e889b2':'#d97ba6'); circ(cx,0,0,r*0.68,'#ffc2dc'); for(let k=0;k<4;k++){ cx.rotate(Math.PI/2); cx.fillStyle='#e889b2'; cx.fillRect(-7,0,14,r*0.8); } circ(cx,0,0,17,'#fff0f7'); cx.restore(); });
  strip(0.42,520,(x,n)=>{ rr(cx,x+60,-10,34,H+20,4,'#9a5b3c'); rr(cx,x+67,-10,8,H+20,3,'#b9785a'); for(let k=0;k<4;k++) rr(cx,x+53,60+k*150,48,16,5,'#7d452c'); ell(cx,x+77,((t*130+n*90)%(H+80))-40,8,26,'#c58a68');
    const px=x+300; for(let k=-1;k<13;k++) poly([[px,k*46],[px+30,k*46-22],[px+30,k*46+1],[px,k*46+23]],'#ff6f9d'); cx.globalAlpha=0.35; cx.fillStyle='#fff'; cx.fillRect(px,-10,30,H+20); cx.globalAlpha=1; });
  for(let i=0;i<16;i++){ const x=(((i*127-ADV.cam*0.5)%W)+W)%W, y=H-((t*(26+i*3)+i*71)%(H+40)); circ(cx,x,y,3+(i%3),'rgba(255,255,255,.55)'); }
},
/* 🌙 above the moon: a huge home planet, citadel spires, meteors */
function(t){
  skyFill('#0b0a26','#241a52','#55387e');
  for(const [x,y,r,c] of [[210,150,170,'rgba(224,80,251,.10)'],[330,90,110,'rgba(0,229,255,.09)'],[700,250,190,'rgba(255,90,150,.08)'],[560,120,120,'rgba(120,120,255,.12)']]) circ(cx,x-ADV.cam*0.01%40,y,r,c);
  for(let i=0;i<90;i++){ const x=(((i*137.3-ADV.cam*0.03)%W)+W)%W, y=(i*89.7)%430; circ(cx,x,y,0.8+(i%4)*0.5,'rgba('+['255,255,255','255,214,250','190,240,255'][i%3]+','+(0.4+0.4*Math.sin(t*2+i*1.7)).toFixed(2)+')'); }
  { const x=720-ADV.cam*0.012, y=150; circ(cx,x,y,128,'rgba(120,200,255,.14)'); circ(cx,x,y,112,'#3f8fd8'); cx.save(); cx.beginPath(); cx.arc(x,y,112,0,7); cx.clip(); const s=(t*4)%260; for(const [a,b,w,h] of [[-150,-40,60,34],[-40,10,74,44],[70,-50,56,30],[-10,-84,40,16],[60,60,50,24]]) for(const k of [0,260]) ell(cx,x+a+s-k+60,y+b,w,h,'#7fce7a'); for(let k=0;k<4;k++) ell(cx,x-80+k*60+s*0.4,y-60+k*42,60,8,'rgba(255,255,255,.5)'); circ(cx,x+46,y+34,130,'rgba(8,8,40,.30)'); cx.restore(); }
  strip(0.06,310,(x,n)=>{ const y=90+rnd(n)*180, r=6+rnd(n+3)*12; cx.save(); cx.translate(x+(t*9)%310,y); cx.rotate(t*0.3+n); poly([[-r,0],[-r*0.4,-r],[r*0.7,-r*0.7],[r,r*0.2],[r*0.2,r]],'#6d6799'); cx.restore(); });
  { const q=(t%3.6)/3.6; if(q<0.25){ const x=900-q*3400,y=30+q*900; cx.strokeStyle='rgba(255,255,255,'+(1-q*4).toFixed(2)+')'; cx.lineWidth=2.5; cx.beginPath(); cx.moveTo(x,y); cx.lineTo(x+70,y-18); cx.stroke(); } }
  strip(0.2,360,(x,n)=>{ const h=130+rnd(n)*150,y=H; for(const [dx,w,k] of [[90,46,1],[150,30,0.7],[40,28,0.6]]){ const hh=h*k; rr(cx,x+dx,y-hh,w,hh+20,5,'#2f2a66'); poly([[x+dx-5,y-hh],[x+dx+w+5,y-hh],[x+dx+w/2,y-hh-46]],'#40388a'); circ(cx,x+dx+w/2,y-hh-50,3.5,Math.sin(t*3+n+dx)>0?'#ffd166':'#ff8fd0'); for(let r=0;r<hh/34-1;r++) rr(cx,x+dx+w/2-4,y-hh+14+r*34,8,13,4,(r+n)%3?'#ffd98a':'#6b62c0'); } });
  strip(0.45,420,(x,n)=>{ ell(cx,x+200,H+8,260,70,'#3d3777'); ell(cx,x+130+rnd(n)*90,H-34,30,7,'#2c2760'); });
},
];
function drawDecoAt(type,x,y,s,a,b){ cx.save(); cx.translate(0,y-GROUND-4); drawDeco(type,x,s,a,b,ADV.t,1); cx.restore(); }

/* ───────── terrain (world space) ───────── */
function drawSolid(s){
  const A=ADV, T=TH[A.ch]; if(!onView(s.x,s.w)) return;
  const x0=Math.max(s.x,A.cam-30), x1=Math.min(s.x+s.w,A.cam+W+30), y0=Math.max(s.y,A.camY-30), y1=Math.min(s.y+s.h,A.camY+H+30);
  if(y1<=y0) return;
  if(s.k==='belt'){ drawBelt(s,x0,x1); return; }
  const wood=s.k==='wood';
  cx.fillStyle=wood?'#a06d45':T.body; cx.fillRect(x0,y0,x1-x0,y1-y0);
  /* texture, fixed to the world grid */
  const step=A.ch===5?46:A.ch===6?64:54;
  for(let gx=Math.floor(x0/step)*step;gx<x1;gx+=step) for(let gy=Math.floor(y0/step)*step;gy<y1;gy+=step){
    const r=rnd(gx*0.37+gy*1.71), px=gx+r*30, py=gy+rnd(gx+gy*3)*30;
    if(A.ch===5&&!wood){ if(gx+2>=s.x&&gx+step-2<=s.x+s.w&&gy+2>s.y&&gy+step<s.y+s.h){ rr(cx,gx+3,gy+3,step-6,step-6,7,T.body2); rr(cx,gx+6,gy+6,step-14,8,4,T.spot); } continue; }
    if(A.ch===6){ cx.strokeStyle='rgba(20,16,60,.35)'; cx.lineWidth=2; if(gx>s.x&&gx<s.x+s.w){ cx.beginPath(); cx.moveTo(gx,y0); cx.lineTo(gx,Math.min(y1,gy+step)); cx.stroke(); } if(gy>s.y&&gy<s.y+s.h){ cx.beginPath(); cx.moveTo(x0,gy); cx.lineTo(x1,gy); cx.stroke(); } if(r>0.72&&gx+20>s.x&&gx+44<s.x+s.w&&gy+30<s.y+s.h&&gy+18>s.y) rr(cx,gx+20,gy+20,24,8,4,Math.sin(A.t*2+gx)>0?'#7fd8e8':'#5a5aa8'); continue; }
    if(px<s.x+10||px>s.x+s.w-10||py<s.y+24||py>s.y+s.h-8) continue;
    if(wood){ cx.fillStyle='rgba(90,50,25,.35)'; cx.fillRect(px-8,py,22,3); continue; }
    if(A.ch===3&&r>0.75){ poly([[px-6,py+6],[px,py-12],[px+6,py+6]],r>0.87?'#c78bff':'#7de5f5'); continue; }
    if(A.ch===4&&r>0.7){ circ(cx,px,py,6,'#ff9e8a'); circ(cx,px,py,2.5,'#ffd2c4'); continue; }
    ell(cx,px,py,5+r*7,4+r*4,r>0.5?T.spot:T.body2);
  }
  if(s.x>A.cam-30){ cx.fillStyle='rgba(0,0,0,.16)'; cx.fillRect(s.x,y0,6,y1-y0); } if(s.x+s.w<A.cam+W+30){ cx.fillStyle='rgba(0,0,0,.16)'; cx.fillRect(s.x+s.w-6,y0,6,y1-y0); }
  if(s.k==='c'||(A.ch===6&&s.k!=='g')){ const by=s.y+s.h;                                    /* undersides */
    if(A.ch===6){ rr(cx,x0,by-10,x1-x0,10,3,T.top); for(let x=Math.ceil(x0/80)*80;x<x1;x+=80) circ(cx,x,by-5,3,'#7fd8e8'); }
    else for(let x=Math.ceil(x0/34)*34;x<x1-10;x+=34){ const L=10+rnd(x)*26; poly([[x-13,by-2],[x+13,by-2],[x,by+L]],T.body); circ(cx,x,by+L-3,1.8,T.top); }
    if(s.k==='c'&&A.ch!==6) return; }
  if(s.y<A.camY-40) return;
  /* walkable top */
  cx.fillStyle=wood?'#c98f5c':T.top; cx.fillRect(x0,s.y,x1-x0,wood?9:15); if(wood) return;
  if(A.ch===1){ for(let x=Math.ceil(x0/18)*18;x<x1-6;x+=18){ circ(cx,x+5,s.y+14,8,T.top); const h=6+rnd(x)*8, sw=Math.sin(A.t*2+x*0.05)*2; cx.strokeStyle=T.top2; cx.lineWidth=2.4; cx.lineCap='round'; cx.beginPath(); cx.moveTo(x+6,s.y+2); cx.lineTo(x+6+sw,s.y-h); cx.stroke(); if(rnd(x+1)>0.86){ circ(cx,x+6+sw,s.y-h-3,4.5,['#ff9ec6','#fff','#ffd166'][Math.floor(rnd(x+2)*3)]); circ(cx,x+6+sw,s.y-h-3,1.8,'#ffb14b'); } } }
  else if(A.ch===2){ for(let x=Math.ceil(x0/22)*22;x<x1-8;x+=22) circ(cx,x+8,s.y+13,9+rnd(x)*4,T.top); cx.fillStyle='rgba(120,140,180,.35)'; cx.fillRect(x0,s.y+1,x1-x0,2); }
  else if(A.ch===3){ for(let x=Math.ceil(x0/20)*20;x<x1-6;x+=20){ ell(cx,x+6,s.y+13,8,4+rnd(x)*9,T.top2); if(rnd(x+4)>0.84){ rr(cx,x+2,s.y-9,4,10,2,'#dff'); ell(cx,x+4,s.y-9,8,5,'#9cf5e4'); circ(cx,x+4,s.y-9,14,'rgba(120,255,230,.15)'); } } }
  else if(A.ch===4){ for(let x=Math.ceil(x0/70)*70;x<x1-14;x+=70){ const r=rnd(x), c=['#ff8fa8','#ffb14b','#c78bff'][Math.floor(r*3)]; if(r>0.35){ cx.strokeStyle=c; cx.lineWidth=5; cx.lineCap='round'; for(const a of [-0.5,0,0.5]){ cx.beginPath(); cx.moveTo(x+20,s.y+3); cx.lineTo(x+20+Math.sin(a)*22,s.y-14-r*10); cx.stroke(); circ(cx,x+20+Math.sin(a)*22,s.y-14-r*10,3.6,c); } } else ell(cx,x+20,s.y+4,8,5,'#fff2cf'); } cx.fillStyle=T.top2; cx.fillRect(x0,s.y+13,x1-x0,3); }
  else if(A.ch===5){ for(let x=Math.ceil(x0/26)*26;x<x1-12;x+=26){ const L=8+rnd(x)*20; rr(cx,x,s.y+6,17,L+8,8,T.top); } for(let x=Math.ceil(x0/17)*17;x<x1-5;x+=17){ cx.save(); cx.translate(x+4,s.y+7); cx.rotate(rnd(x)*3); rr(cx,-4,-1.4,8,2.8,1.4,['#fff','#7fd8e8','#ffd166','#b28dff'][Math.floor(rnd(x+2)*4)]); cx.restore(); } }
  else { cx.fillStyle=T.top2; cx.fillRect(x0,s.y+11,x1-x0,4); for(let x=Math.ceil(x0/90)*90;x<x1-20;x+=90) if(rnd(x)>0.4) ell(cx,x+18,s.y+7,13,3.5,'#9ea3e0'); }
}
function drawBelt(s,x0,x1){
  rr(cx,s.x,s.y,s.w,s.h,12,'#6f3f28'); cx.save(); cx.beginPath(); cx.rect(x0,s.y-2,x1-x0,22); cx.clip(); rr(cx,s.x,s.y,s.w,18,9,'#4d4358');
  const off=((ADV.t*s.v)%36+36)%36; for(let x=Math.floor(s.x/36)*36+off-36;x<x1+36;x+=36){ if(x<x0-36) continue; const d=s.v>0?6:-6; poly([[x,s.y+3],[x+d,s.y+9],[x,s.y+15],[x+5*Math.sign(d),s.y+15],[x+d+5*Math.sign(d),s.y+9],[x+5*Math.sign(d),s.y+3]],'#ffd166'); } cx.restore();
  for(let x=s.x+22;x<s.x+s.w-10;x+=52){ if(!onView(x)) continue; circ(cx,x,s.y+29,9,'#ff9ec6'); cx.save(); cx.translate(x,s.y+29); cx.rotate(ADV.t*s.v/10); cx.fillStyle='#fff'; cx.fillRect(-8,-1.5,16,3); cx.fillRect(-1.5,-8,3,16); cx.restore(); }
}
function drawPlat(p){
  const A=ADV; if(!onView(p.x,p.w)||(p.orb&&false)) return; let x=p.x,y=p.y; const w=p.w,t=A.t;
  if(p.crumble&&p.shakeT>0&&!p.falling) x+=Math.sin(t*55)*Math.min(3,p.shakeT*7);
  cx.save();
  if(p.gone){ if(p.lamp){ cx.globalAlpha=A.dark?0.10:0.2; } else cx.globalAlpha=0.12; }
  else if(p.fade) cx.globalAlpha=0.45+0.35*Math.sin(t*22);
  if(p.born!==undefined){ const k=Math.min(1,(t-p.born)/0.25); cx.translate(x+w/2,y); cx.scale(k,k); cx.translate(-x-w/2,-y); }
  const sk=p.skin;
  if(sk==='leaf'||sk==='leafy'){ if(sk==='leafy'){ cx.strokeStyle='#5fae5a'; cx.lineWidth=8; cx.lineCap='round'; cx.beginPath(); cx.moveTo(x+w/2,y+8); cx.quadraticCurveTo(x+w/2-24,y+60,x+w/2+6,y+120); cx.stroke(); circ(cx,x+w/2+6,y+120,5,'#5fae5a'); }
    ell(cx,x+w/2,y+7,w/2+6,11,sk==='leaf'?'#e9b84e':'#6fc45f'); ell(cx,x+w/2,y+4,w/2+2,7,sk==='leaf'?'#f7d274':'#96dd7c'); cx.strokeStyle=sk==='leaf'?'#c98f35':'#4f9e4a'; cx.lineWidth=2; cx.beginPath(); cx.moveTo(x-2,y+6); cx.lineTo(x+w+2,y+6); for(let i=16;i<w;i+=18){ cx.moveTo(x+i,y+6); cx.lineTo(x+i+7,y+1); cx.moveTo(x+i,y+6); cx.lineTo(x+i+7,y+12); } cx.stroke(); }
  else if(sk==='cloud'){ for(let i=0;i<=5;i++) circ(cx,x+12+i*(w-24)/5,y+12+(i%2)*3,15,p.blink?'#dfe6ff':'#fff'); rr(cx,x,y-1,w,16,8,p.blink?'#eef2ff':'#fff'); }
  else if(sk==='kite'){ poly([[x-6,y],[x+w+6,y],[x+w/2+18,y+34],[x+w/2-18,y+34]],'#e0565b'); poly([[x+w/2,y],[x+w+6,y],[x+w/2+18,y+34],[x+w/2,y+34]],'#ffb14b'); rr(cx,x-8,y-3,w+16,8,4,'#fff3d6'); cx.strokeStyle='#ffd166'; cx.lineWidth=3; cx.beginPath(); cx.moveTo(x+w/2,y+34); for(let k=1;k<6;k++) cx.lineTo(x+w/2+Math.sin(t*4+k)*9,y+34+k*11); cx.stroke(); }
  else if(sk==='crystal'){ if(!p.gone) circ(cx,x+w/2,y+6,w*0.62,'rgba(125,240,245,.14)'); poly([[x,y],[x+w,y],[x+w-14,y+15],[x+w*0.6,y+26],[x+w*0.35,y+18],[x+12,y+13]],'#5fcfe6'); poly([[x,y],[x+w,y],[x+w-10,y+7],[x+10,y+7]],'#dcfbff'); }
  else if(sk==='slab'){ poly([[x,y],[x+w,y],[x+w-8,y+20],[x+w*0.5,y+27],[x+8,y+18]],'#4a5a78'); rr(cx,x,y,w,8,3,'#6f86ac'); cx.strokeStyle='#24304a'; cx.lineWidth=2; cx.beginPath(); cx.moveTo(x+w*0.4,y+2); cx.lineTo(x+w*0.5,y+11); cx.lineTo(x+w*0.44,y+20); cx.stroke(); }
  else if(sk==='cart'){ rr(cx,x+4,y-4,w-8,8,4,'#d9b06a'); poly([[x,y],[x+w,y],[x+w-12,y+27],[x+12,y+27]],'#8a5a3a'); poly([[x+4,y+5],[x+w-4,y+5],[x+w-8,y+14],[x+8,y+14]],'#a87448'); for(const dx of [24,w-24]){ circ(cx,x+dx,y+30,10,'#39405a'); cx.save(); cx.translate(x+dx,y+30); cx.rotate(p.x/10); cx.fillStyle='#9aa6c8'; cx.fillRect(-8,-1.5,16,3); cx.fillRect(-1.5,-8,3,16); cx.restore(); } circ(cx,x+w-2,y+9,6,'#fff3b0'); }
  else if(sk==='cookie'||sk==='biscuit'){ rr(cx,x,y,w,18,8,'#c98a4e'); rr(cx,x+2,y,w-4,11,6,'#e8b473'); for(let i=12;i<w-6;i+=19) circ(cx,x+i,y+6+((i*7)%5),3.4,sk==='cookie'?'#6b3a22':'#fff0d0'); }
  else if(sk==='rock'){ poly([[x,y],[x+w,y],[x+w-6,y+16],[x+w*0.6,y+30],[x+w*0.3,y+24],[x+6,y+14]],'#6d6799'); rr(cx,x,y-1,w,9,4,'#b9b4e8'); ell(cx,x+w*0.35,y+15,8,4,'#575188'); ell(cx,x+w*0.7,y+14,6,3,'#575188'); }
  else { rr(cx,x,y,w,14,4,'#8a5a3a'); rr(cx,x,y,w,6,3,'#c08a5a'); }
  cx.restore();
}

/* ───────── gadgets ───────── */
const COL2=['#ff8fc0','#7fc0ff'], CHC=['#ff8fb8','#ffd166','#7fe0c4','#8fb8ff'];
const ODR={
  sign(o,t){ rr(cx,o.x-3,o.y-34,6,34,2,'#8a5f3a'); rr(cx,o.x-22,o.y-54,44,26,5,'#c9966a'); rr(cx,o.x-19,o.y-51,38,20,4,'#e2b78a'); txt('?',o.x,o.y-35,16,'#7a4f2a'); },
  glow(o,t){ circ(cx,o.x,o.y-40,60+Math.sin(t*2+o.x)*5,'rgba(120,255,230,.12)'); for(const [dx,h,r,c] of [[-14,28,15,'#7de5f5'],[4,48,21,'#4fe0c8'],[22,22,12,'#c78bff']]){ rr(cx,o.x+dx-3,o.y-h,6,h,3,'#e6fff8'); cx.fillStyle=c; cx.beginPath(); cx.ellipse(o.x+dx,o.y-h,r,r*0.72,0,Math.PI,0); cx.fill(); circ(cx,o.x+dx-r*0.3,o.y-h-r*0.3,2.4,'#fff'); } },
  spring(o,t){ const q=1-(o.sq||0)*0.45; cx.save(); cx.translate(o.x,o.y); cx.scale(2-q,q); rr(cx,-9,-20,18,22,6,'#fff3df'); cx.fillStyle='#ff6f8f'; cx.beginPath(); cx.ellipse(0,-18,32,20,0,Math.PI,0); cx.fill(); ell(cx,0,-18,32,5,'#e2577a'); for(const [a,b,r] of [[-17,-25,4.5],[2,-31,6],[18,-25,4]]) circ(cx,a,b,r,'#fff'); cx.restore(); },
  bud(o,t){ if(o.on){ const k=Math.min(1,(o.age||0)*2); cx.strokeStyle='#4f9e4a'; cx.lineWidth=7; cx.beginPath(); cx.moveTo(o.x,o.y+30); cx.quadraticCurveTo(o.x+10,o.y,o.x,o.y-26*k); cx.stroke(); for(let i=0;i<6;i++){ const a=i*Math.PI/3+t*0.4; ell(cx,o.x+Math.cos(a)*13*k,o.y-26+Math.sin(a)*13*k,10*k,10*k,'#ff9ec6'); } circ(cx,o.x,o.y-26,8*k,'#ffd166'); return; }
    const b=Math.sin(t*4)*2; circ(cx,o.x,o.y,26+b,'rgba(255,240,150,.28)'); cx.strokeStyle='#4f9e4a'; cx.lineWidth=5; cx.beginPath(); cx.moveTo(o.x,o.y+66); cx.quadraticCurveTo(o.x-9,o.y+36,o.x,o.y+12); cx.stroke(); ell(cx,o.x,o.y,14,18+b*0.4,'#8fd47a'); ell(cx,o.x-5,o.y-3,5,11,'#b6eb9c'); circ(cx,o.x,o.y-17,5,'#ff9ec6'); txt('z',o.x+20,o.y-14-b*2,13,'#fff','#6db552'); },
  logs(o,t){ ell(cx,o.x+4,o.y-26,30,34,'#7a4c2c'); ell(cx,o.x+2,o.y-24,21,26,'#2e1c12'); circ(cx,o.x-7,o.y-29,3,'#ffd166'); circ(cx,o.x+8,o.y-29,3,'#ffd166'); },
  box(o,t){ const c=o.x+o.s/2,m=o.y+o.s/2; for(const dx of [-14,14,-7,7,0]) ell(cx,c+dx,m+2,13,21,dx? (Math.abs(dx)>10?'#e8842e':'#f39a3d'):'#ffb04f'); rr(cx,c-4,o.y-7,8,12,3,'#5f8f3f'); circ(cx,c-8,m,3,'#5a2c10'); circ(cx,c+8,m,3,'#5a2c10'); cx.strokeStyle='#5a2c10'; cx.lineWidth=2.4; cx.beginPath(); cx.arc(c,m+4,6,0.2,Math.PI-0.2); cx.stroke(); },
  plate(o,t){ const d=o.on?9:(o.dn?5:0); rr(cx,o.x-6,o.y-5,o.w+12,8,3,'#7a6a5a'); rr(cx,o.x,o.y-13+d,o.w,11,4,o.on?'#8fd47a':'#ffb14b'); if(!o.on) txt('🎃',o.x+o.w/2,o.y-30-Math.sin(t*3)*4,17,'#fff'); },
  door(o,t){ if(o.op>=1&&!o.rock&&o.skin!=='clam') { rr(cx,o.x-4,o.y-o.ht-8,o.w+8,12,4,'#8a7a9a'); return; } if(o.op>=1) return;
    const n=ADV.sig[o.sig]||0; cx.save(); cx.beginPath(); cx.rect(o.x-14,o.y-o.ht-14,o.w+28,o.ht+14); cx.clip(); const y=o.y-o.ht-o.op*o.ht;
    if(o.rock){ cx.globalAlpha=1-o.op; for(let i=0;i<9;i++) circ(cx,o.x+18+(i%3)*32,o.y-20-Math.floor(i/3)*62-(i%2)*8,37,i%2?'#75909c':'#5f7a88'); cx.strokeStyle='#3c5360'; cx.lineWidth=4; cx.beginPath(); cx.moveTo(o.x+20,o.y-o.ht+20); cx.lineTo(o.x+46,o.y-110); cx.lineTo(o.x+30,o.y-70); cx.lineTo(o.x+66,o.y-20); cx.stroke(); cx.restore(); return; }
    if(o.skin==='clam'){ cx.globalAlpha=1-o.op; ell(cx,o.x+50,o.y-90,56,92,'#b98ae0'); for(let i=-3;i<=3;i++) ell(cx,o.x+50+i*14,o.y-90,6,88-Math.abs(i)*11,i%2?'#d9b3f5':'#c79cec'); for(let i=0;i<3;i++){ circ(cx,o.x-2,o.y-140+i*48,13,'#6b4a8c'); if(i<n) circ(cx,o.x-2,o.y-140+i*48,10,'#fff'); } cx.restore(); return; }
    const c={wood:['#8a5a34','#b07c4e'],storm:['#444f78','#6c7cb0'],stone:['#33506a','#4f7a96'],moon:['#5a55a8','#8c86e0']}[o.skin]||['#7a5a9a','#9a7aba'];
    rr(cx,o.x-6,y,o.w+12,o.ht,8,c[0]); for(let i=0;i<Math.floor(o.ht/44);i++) rr(cx,o.x,y+8+i*44,o.w,34,5,c[1]); 
    if(o.skin==='storm') for(let i=0;i<3;i++){ circ(cx,o.x+o.w/2,o.y-190+i*44-o.op*o.ht,12,'#2c3352'); txt('⚡',o.x+o.w/2,o.y-185+i*44-o.op*o.ht,15,i<n?'#ffd166':'#56608a'); }
    else { circ(cx,o.x+o.w/2,o.y-120-o.op*o.ht,13,'#ffd166'); txt({wood:'🎃',stone:'♪',moon:'★'}[o.skin]||'?',o.x+o.w/2,o.y-114-o.op*o.ht,15,'#5a3a2a'); } cx.restore(); },
  gust(o,t){ if(!o.act&&!o.warn) return; const a=o.act?0.6:0.22; cx.strokeStyle='rgba(235,242,255,'+a+')'; cx.lineWidth=3; cx.lineCap='round'; for(let i=0;i<13;i++){ const x=o.x+o.w-((t*(o.act?620:150)+i*113)%o.w), y=o.y-o.ht+((i*67)%o.ht); cx.beginPath(); cx.moveTo(x,y); cx.quadraticCurveTo(x-30,y-7,x-64,y+2); cx.stroke(); } if(o.warn) txt('💨',ADV.cam+W-70,ADV.camY+150,30,'#fff'); },
  updraft(o,t){ const ty=GROUND-o.top, h=o.y-ty; cx.fillStyle=vgrad(ty,o.y,'rgba(200,230,255,0)','rgba(200,230,255,.24)'); cx.fillRect(o.x-o.w/2,ty,o.w,h); cx.strokeStyle='rgba(255,255,255,.65)'; cx.lineWidth=3; cx.lineCap='round'; for(let i=0;i<9;i++){ const y=o.y-((t*230+i*h/9)%h), x=o.x-o.w/2+14+((i*37)%(o.w-28)); cx.globalAlpha=Math.min(1,(y-ty)/80); cx.beginPath(); cx.moveTo(x-8,y+9); cx.lineTo(x,y); cx.lineTo(x+8,y+9); cx.stroke(); } cx.globalAlpha=1; },
  bolt(o,t){ if(o.warn){ cx.fillStyle='rgba(255,236,130,'+(0.10+0.10*Math.sin(t*30)).toFixed(2)+')'; cx.fillRect(o.x-19,ADV.camY-10,38,o.y-ADV.camY+10); txt('⚡',o.x,Math.min(o.y,ADV.y1-20)-14,20,'#ffd166','#5a4a1a'); } if(o.hot) zigzag(o.x,ADV.camY-10,o.y); },
  rod(o,t){ rr(cx,o.x-13,o.y-12,26,12,3,'#4a5270'); rr(cx,o.x-3,o.y-76,6,66,2,'#c9d2ea'); for(let i=0;i<3;i++) rr(cx,o.x-10,o.y-32-i*15,20,6,3,o.on?'#ffd166':'#8a94b8'); circ(cx,o.x,o.y-80,9,o.on?'#fff3a8':'#e0565b'); if(o.on) circ(cx,o.x,o.y-80,20+Math.sin(t*9)*3,'rgba(255,230,120,.3)'); else txt('✦',o.x,o.y-98-Math.sin(t*4)*3,17,'#fff','#5a638c'); if(!o.on&&o.cd>0){ cx.fillStyle='rgba(255,236,130,.25)'; cx.fillRect(o.x-46,o.y-140,92,140); txt('⚠️',o.x,o.y-112,22,'#fff'); } if(o.fl>0) zigzag(o.x,ADV.camY-10,o.y-80); },
  stal(o,t){ if(o.st===3){ if(o.tm<0.8) poly([[o.x-15*(1-o.tm),o.y-4],[o.x+15*(1-o.tm),o.y-4],[o.x,o.y+40*(1-o.tm)]],'#7fb8c8'); return; } const x=o.x+(o.st===1?Math.sin(t*70)*3:0); poly([[x-17,o.cy-4],[x+17,o.cy-4],[x,o.cy+58]],'#5f8fa8'); poly([[x-17,o.cy-4],[x-3,o.cy-4],[x,o.cy+58]],'#a9e2ea'); if(o.st===1) txt('!',x,o.cy+80,22,'#ff8fa8','#fff'); },
  lamp(o,t){ const l=o.lit>0; rr(cx,o.x-16,o.y+30,32,56,5,'#33425e'); circ(cx,o.x,o.y,l?46:30,l?'rgba(255,240,160,.35)':'rgba(125,229,245,'+(0.12+0.07*Math.sin(t*3)).toFixed(2)+')'); poly([[o.x-17,o.y+2],[o.x,o.y-27],[o.x+17,o.y+2],[o.x,o.y+31]],l?'#ffe27a':'#5f86b8'); poly([[o.x-17,o.y+2],[o.x,o.y-27],[o.x,o.y+31]],l?'#fff7cf':'#8fb8e0'); if(l){ cx.strokeStyle='#ffd166'; cx.lineWidth=4; cx.beginPath(); cx.arc(o.x,o.y,38,-Math.PI/2,-Math.PI/2+Math.PI*2*o.lit/o.dur); cx.stroke(); } else txt('✦',o.x,o.y-38-Math.sin(t*4)*3,16,'#fff'); },
  chimes(o,t){ rr(cx,o.x-92,o.y-34,184,62,12,'#1c3148'); rr(cx,o.x-88,o.y-30,176,54,10,'#2c4a66'); const beat=Math.floor(o.show/0.55)%(o.order.length+2);
    o.order.forEach((c,i)=>{ const on=o.done||beat===i; circ(cx,o.x-63+i*42,o.y-3,on?18:13,on?CHC[c]:CHC[c]+'88'); if(on) circ(cx,o.x-63+i*42,o.y-3,26,CHC[c]+'44'); if(i<o.prog||o.done) txt('✓',o.x-63+i*42,o.y+3,16,'#fff'); });
    o.pts.forEach(([x,h],i)=>{ const y=GROUND-h,on=o.fl[i]>0||o.done; cx.strokeStyle='#4f7a96'; cx.lineWidth=3; cx.beginPath(); cx.moveTo(x,y-22); cx.lineTo(x,GROUND-340); cx.stroke(); circ(cx,x,y,on?38:25,CHC[i]+(on?'66':'30')); poly([[x-13,y-20],[x+13,y-20],[x+19,y+12],[x,y+26],[x-19,y+12]],CHC[i]); poly([[x-13,y-20],[x-2,y-20],[x-4,y+20],[x-19,y+12]],'rgba(255,255,255,.45)'); }); },
  beam(o,t){ if(o.hang){ rr(cx,o.x-9,o.y,18,o.ht,4,'#7a5236'); rr(cx,o.x-28,o.y+o.ht-14,56,16,5,'#a87448'); } else { rr(cx,o.x-9,o.y-o.ht,18,o.ht,4,'#7a5236'); rr(cx,o.x-24,o.y-o.ht-2,48,14,5,'#e0a24a'); for(let k=0;k<3;k++) poly([[o.x-20+k*16,o.y-o.ht],[o.x-12+k*16,o.y-o.ht],[o.x-18+k*16,o.y-o.ht+12],[o.x-24+k*16,o.y-o.ht+12]],'#3a2a1c'); } },
  vent(o,t){ ell(cx,o.x,o.y,30,10,'#3e687c'); ell(cx,o.x,o.y-4,18,6,'#1c3c50'); for(let i=0;i<11;i++){ const q=((t*0.55+i/11)%1), y=o.y-q*200, x=o.x+Math.sin(t*3+i*1.7)*16; cx.globalAlpha=1-q; cx.strokeStyle='#fff'; cx.lineWidth=2; cx.beginPath(); cx.arc(x,y,4+(i%4)*2.5,0,7); cx.stroke(); circ(cx,x-2,y-2,1.6,'#fff'); } cx.globalAlpha=1; },
  current(o,t){ const v=o.vy? 0 : (o.rev?-o.vx:o.vx), a=o.rev?'rgba(140,255,210,.55)':'rgba(255,255,255,.42)'; cx.fillStyle=o.rev?'rgba(120,255,200,.07)':'rgba(255,255,255,.07)'; cx.fillRect(o.x,o.y-o.ht,o.w,o.ht); cx.strokeStyle=a; cx.lineWidth=3; cx.lineCap='round';
    for(let i=0;i<14;i++){ if(o.vy){ const y=o.y-((t*360+i*41)%o.ht),x=o.x+10+(i*31)%(o.w-20); cx.beginPath(); cx.moveTo(x-7,y+8); cx.lineTo(x,y); cx.lineTo(x+7,y+8); cx.stroke(); continue; }
      const x=o.x+((((t*v+i*71)%o.w)+o.w)%o.w), y=o.y-14-(i*47)%(o.ht-24), s=Math.sign(v); cx.beginPath(); cx.moveTo(x-34*s,y); cx.quadraticCurveTo(x-16*s,y-8,x,y); cx.lineTo(x-8*s,y-6); cx.moveTo(x,y); cx.lineTo(x-8*s,y+6); cx.stroke(); } },
  valve(o,t){ rr(cx,o.x-7,o.y,14,136,4,'#8a94a8'); cx.save(); cx.translate(o.x,o.y); cx.rotate(o.r||0); cx.strokeStyle=o.on?'#8fd47a':'#ff6b6b'; cx.lineWidth=8; cx.beginPath(); cx.arc(0,0,21,0,7); cx.stroke(); cx.lineWidth=5; for(let i=0;i<3;i++){ cx.rotate(Math.PI/3); cx.beginPath(); cx.moveTo(-20,0); cx.lineTo(20,0); cx.stroke(); } cx.restore(); circ(cx,o.x,o.y,7,'#ffd166'); if(!o.on) txt('✦',o.x,o.y-34-Math.sin(t*4)*3,17,'#fff'); },
  mine(o,t){ if(o.dead){ if(o.bt>0){ o.bt-=0.016; const k=1-o.bt/0.35; circ(cx,o.x,o.y,118*k,'rgba(255,210,120,'+(0.7-k*0.6).toFixed(2)+')'); circ(cx,o.x,o.y,70*k,'rgba(255,255,255,'+(0.8-k*0.8).toFixed(2)+')'); } return; }
    const y=o.y+Math.sin(t*1.6+o.x)*4, hot=o.fuse&&Math.floor(t*14)%2; cx.strokeStyle='#33506a'; cx.lineWidth=3; cx.setLineDash([6,5]); cx.beginPath(); cx.moveTo(o.x,y+20); cx.lineTo(o.x,y+130); cx.stroke(); cx.setLineDash([]); if(o.fuse) circ(cx,o.x,y,110,'rgba(255,90,90,.13)');
    for(let i=0;i<8;i++){ const a=i*Math.PI/4; circ(cx,o.x+Math.cos(a)*24,y+Math.sin(a)*24,4.5,'#5a6480'); } circ(cx,o.x,y,20,hot?'#ff6b6b':'#39435e'); circ(cx,o.x-6,y-7,5,'rgba(255,255,255,.35)'); circ(cx,o.x,y+2,6,hot?'#fff':'#ff6b6b'); },
  pearl(o,t){ if(o.got) return; const y=o.y+Math.sin(t*2)*3; ell(cx,o.x,o.y+18,30,12,'#ff9eb8'); ell(cx,o.x,o.y+12,25,8,'#ffd2de'); circ(cx,o.x,y,24,'rgba(255,255,255,.25)'); circ(cx,o.x,y,13,'#fff6fb'); circ(cx,o.x-4,y-4,4,'#fff'); circ(cx,o.x+3,y+4,5,'rgba(200,170,230,.35)'); },
  spikes(o,t){ const n=Math.max(2,Math.round(o.w/18)), w=o.w/n; for(let i=0;i<n;i++){ const x=o.x+i*w; if(ADV.ch===4){ circ(cx,x+w/2,o.y-7,8,'#4a2c6b'); for(let k=0;k<7;k++){ const a=Math.PI+k*Math.PI/6; cx.strokeStyle='#8a5ac0'; cx.lineWidth=2.4; cx.beginPath(); cx.moveTo(x+w/2,o.y-7); cx.lineTo(x+w/2+Math.cos(a)*19,o.y-7+Math.sin(a)*19); cx.stroke(); } } else { const d=o.up?1:-1; poly([[x+1,o.y],[x+w-1,o.y],[x+w/2,o.y+24*d]],'#ff8fd0'); poly([[x+1,o.y],[x+w/2,o.y],[x+w/2,o.y+24*d]],'#ffd2ec'); } } },
  eel(o,t){ circ(cx,o.x,o.y,20,'#22384a'); circ(cx,o.x,o.y,14,'#0d1c28'); if(o.warn) txt('!',o.x+30,o.y+7,22,'#ff8fa8','#fff'); if(o.ex>0.02){ const L=o.len*o.ex; cx.strokeStyle='#5fc48a'; cx.lineWidth=20; cx.lineCap='round'; cx.beginPath(); cx.moveTo(o.x,o.y); for(let i=1;i<=8;i++) cx.lineTo(o.x+(L-12)*i/8,o.y+Math.sin(t*14+i)*4); cx.stroke(); cx.strokeStyle='#b6f0c4'; cx.lineWidth=5; cx.stroke(); const hx=o.x+L-8; circ(cx,hx,o.y,14,'#5fc48a'); circ(cx,hx+2,o.y-5,4,'#fff'); circ(cx,hx+3,o.y-5,2,'#222'); poly([[hx+4,o.y+2],[hx+17,o.y+4],[hx+5,o.y+9]],'#fff'); } else { circ(cx,o.x-4,o.y-2,2.4,'#ffe27a'); circ(cx,o.x+5,o.y-2,2.4,'#ffe27a'); } },
  press(o,t){ const x=o.x+(o.sh?Math.sin(t*70)*2.5:0), h=o.ex||34; rr(cx,o.x-o.w/2-10,o.y-26,o.w+20,30,6,'#7a4a6a'); rr(cx,x-11,o.y,22,Math.max(0,h-30),3,'#d8d2e6'); rr(cx,x-5,o.y,6,Math.max(0,h-30),2,'#fff'); rr(cx,x-o.w/2,o.y+h-40,o.w,40,7,'#ff6f9d'); for(let i=0;i<4;i++) poly([[x-o.w/2+6+i*21,o.y+h-14],[x-o.w/2+16+i*21,o.y+h-14],[x-o.w/2+8+i*21,o.y+h-2],[x-o.w/2-1+i*21,o.y+h-2]],'#ffe27a'); rr(cx,x-o.w/2,o.y+h-40,o.w,8,4,'#ffb0cb'); if(o.sh) txt('⚠️',o.x,o.y+h+26,17,'#fff'); },
  cb(o,t){ const on=ADV.color===o.c, c=COL2[o.c]; if(on){ rr(cx,o.x,o.y,o.w,o.ht,9,c); rr(cx,o.x+5,o.y+4,o.w-10,8,4,'rgba(255,255,255,.6)'); for(let i=16;i<o.w-8;i+=24) circ(cx,o.x+i,o.y+21,5,'rgba(255,255,255,.4)'); } else { cx.setLineDash([9,7]); cx.strokeStyle=c; cx.lineWidth=3.5; cx.beginPath(); cx.roundRect(o.x+2,o.y+2,o.w-4,o.ht-4,8); cx.stroke(); cx.setLineDash([]); cx.globalAlpha=0.15; rr(cx,o.x,o.y,o.w,o.ht,9,c); cx.globalAlpha=1; } },
  swirl(o,t){ const c=ADV.color; circ(cx,o.x,o.y,30,'rgba(255,255,255,.35)'); circ(cx,o.x,o.y,23,'#fff'); cx.save(); cx.translate(o.x,o.y); cx.rotate(t*1.6); for(let i=0;i<6;i++){ cx.fillStyle=i%2?COL2[c]:'#fff'; cx.beginPath(); cx.moveTo(0,0); cx.arc(0,0,20,i*Math.PI/3,(i+1)*Math.PI/3); cx.fill(); } cx.restore(); circ(cx,o.x,o.y,6,COL2[c^1]); },
  gear(o,t){ cx.save(); cx.translate(o.x,o.y); cx.rotate(t*o.spd); cx.strokeStyle='#d97ba6'; cx.lineWidth=10; for(let i=0;i<o.n;i++){ cx.beginPath(); cx.moveTo(0,0); cx.lineTo(Math.cos(i*Math.PI*2/o.n)*o.r,Math.sin(i*Math.PI*2/o.n)*o.r); cx.stroke(); } cx.fillStyle='#ff9ec6'; for(let i=0;i<12;i++){ cx.rotate(Math.PI/6); cx.fillRect(-7,-51,14,16); } circ(cx,0,0,42,'#ff9ec6'); circ(cx,0,0,26,'#fff0f7'); circ(cx,0,0,10,'#d97ba6'); cx.restore(); },
  flip(o,t){ const up=o.g<0, c=up?'#b28dff':'#7fe0c4', ty=o.y-o.ht; cx.globalAlpha=0.24; cx.fillStyle=c; cx.fillRect(o.x-22,ty,44,o.ht); cx.globalAlpha=1; rr(cx,o.x-28,up?o.y-7:ty,56,8,4,c); cx.strokeStyle='#fff'; cx.lineWidth=4; cx.lineCap='round'; for(let i=0;i<6;i++){ const q=(t*1.1+i/6)%1, y=up? o.y-q*o.ht : ty+q*o.ht, d=up?9:-9; cx.globalAlpha=Math.sin(q*Math.PI); cx.beginPath(); cx.moveTo(o.x-11,y+d); cx.lineTo(o.x,y); cx.lineTo(o.x+11,y+d); cx.stroke(); } cx.globalAlpha=1; },
  portal(o,t){ const y=o.y-42; cx.save(); cx.translate(o.x,y); circ(cx,0,0,50,o.col+'33'); cx.fillStyle='#1a1440'; cx.beginPath(); cx.ellipse(0,0,25,40,0,0,7); cx.fill(); for(let i=0;i<3;i++){ cx.strokeStyle=i%2?'#fff':o.col; cx.lineWidth=5-i; cx.beginPath(); cx.ellipse(0,0,28-i*8,43-i*12,0,t*(2+i)+i,t*(2+i)+i+4.6); cx.stroke(); } cx.restore(); },
  laser(o,t){ const ty=o.y-o.ht; rr(cx,o.x-14,ty-4,28,14,4,'#3a3a6e'); if(o.y<GROUND+20) rr(cx,o.x-14,o.y-10,28,12,4,'#3a3a6e'); if(o.act){ cx.fillStyle='rgba(255,70,120,.28)'; cx.fillRect(o.x-12,ty,24,o.ht); cx.fillStyle='#ff4d7a'; cx.fillRect(o.x-5,ty,10,o.ht); cx.fillStyle='#fff'; cx.fillRect(o.x-1.5,ty,3,o.ht); } else { cx.fillStyle=o.warn?'rgba(255,90,130,'+(0.4+0.3*Math.sin(t*40)).toFixed(2)+')':'rgba(255,90,130,.14)'; cx.fillRect(o.x-1,ty,2,o.ht); } },
  mirrors(o,t){ rr(cx,o.x-30,o.y-15,34,30,6,'#5a5aa8'); circ(cx,o.x+4,o.y,8,'#aef6ff'); if(o.pts){ for(const [lw,c] of [[12,'rgba(120,240,255,.25)'],[5,'#7ff0ff'],[2,'#fff']]){ cx.strokeStyle=c; cx.lineWidth=lw; cx.lineJoin='round'; cx.beginPath(); o.pts.forEach(([x,y],i)=>i?cx.lineTo(x,y):cx.moveTo(x,y)); cx.stroke(); } }
    for(const m of o.ms){ circ(cx,m.x,m.y,30,'rgba(190,180,255,.22)'); cx.save(); cx.translate(m.x,m.y); cx.rotate(m.a===0? -Math.PI/4 : Math.PI/4); rr(cx,-27,-6,54,12,5,'#8f95d8'); rr(cx,-25,-4,50,5,2,'#fff'); cx.restore(); circ(cx,m.x,m.y,4,'#ffd166'); }
    circ(cx,o.rx,o.ry,24,o.done?'rgba(255,220,120,.5)':'rgba(255,255,255,.12)'); txt('★',o.rx,o.ry+11,32,o.done?'#ffd166':'#6d6dae'); },
};
function zigzag(x,y0,y1){ cx.lineCap='round'; cx.lineJoin='round'; for(const [w,c] of [[13,'rgba(255,247,194,.5)'],[7,'#fff7c2'],[3,'#ffd166']]){ cx.strokeStyle=c; cx.lineWidth=w; cx.beginPath(); cx.moveTo(x,y0); for(let i=1;i<6;i++) cx.lineTo(x+(i%2?12:-12),y0+(y1-y0)*i/6); cx.lineTo(x,y1); cx.stroke(); } }

/* ───────── creatures drawn only here (origin = centre, facing left) ───────── */
const MDR={
  cater(e,t){ for(let i=4;i>=0;i--){ const x=-30+i*17,y=2-Math.abs(Math.sin(t*6-i*0.8))*7; for(const d of [-4,4]) rr(cx,x+d-2,y+10,4,8,2,'#5a8f3f'); circ(cx,x,y,i?13:15,i%2?'#a6de6f':'#8ccc58'); if(i) circ(cx,x,y-9,3,'#ff9ec6'); else { circ(cx,x-6,y-3,3,'#2b3320'); circ(cx,x+3,y-3,3,'#2b3320'); circ(cx,x-9,y+4,3,'#ffb0c0'); cx.strokeStyle='#5a8f3f'; cx.lineWidth=2.5; cx.beginPath(); cx.moveTo(x-5,y-13); cx.lineTo(x-10,y-23); cx.moveTo(x+4,y-13); cx.lineTo(x+7,y-23); cx.stroke(); circ(cx,x-10,y-23,3,'#ffd166'); circ(cx,x+7,y-23,3,'#ffd166'); cx.strokeStyle='#2b3320'; cx.lineWidth=2; cx.beginPath(); cx.moveTo(x-10,y-9); cx.lineTo(x-4,y-6); cx.stroke(); } } },
  goat(e,t){ const sh=e.wind>0?Math.sin(t*50)*2:0; cx.translate(sh,0); for(const x of [-13,-5,9,16]) rr(cx,x-3,8,6,15+(e.chg>0?Math.sin(t*30+x)*4:0),2,'#8a94a8'); ell(cx,3,0,24,16,'#f4f6fb'); for(let i=0;i<5;i++) circ(cx,-12+i*8,-9,7,'#fff'); ell(cx,-22,-8,11,12,'#e2e7f2'); cx.strokeStyle='#8a7a5a'; cx.lineWidth=5; cx.lineCap='round'; cx.beginPath(); cx.arc(-15,-20,10,Math.PI*0.9,Math.PI*1.9); cx.stroke(); circ(cx,-26,-9,2.5,e.wind>0||e.chg>0?'#ff3b4e':'#333'); cx.strokeStyle='#333'; cx.lineWidth=2; cx.beginPath(); cx.moveTo(-31,-15); cx.lineTo(-23,-13); cx.stroke(); poly([[-26,2],[-20,2],[-24,14]],'#cfd6e6'); if(e.wind>0) txt('!',-10,-36,20,'#ff3b4e','#fff'); },
  spider(e,t){ cx.strokeStyle='rgba(230,240,255,.6)'; cx.lineWidth=2; cx.beginPath(); cx.moveTo(0,-12); cx.lineTo(0,e.by-e.y-60); cx.stroke(); cx.strokeStyle='#3b2b5a'; cx.lineWidth=3; cx.lineCap='round'; for(const s of [-1,1]) for(let i=0;i<4;i++){ const a=-0.7+i*0.45+Math.sin(t*6+i)*0.1; cx.beginPath(); cx.moveTo(s*10,0); cx.lineTo(s*(20+i),Math.sin(a)*16-7); cx.lineTo(s*(26-i),Math.sin(a)*26+6); cx.stroke(); } circ(cx,0,-4,15,'#5b3f8c'); circ(cx,0,8,10,'#7a57b8'); circ(cx,0,-6,8,'#7de5f5'); circ(cx,0,-6,4,'#d8fbff'); for(const [a,b,r] of [[-5,8,3],[5,8,3],[-2,13,1.6],[2,13,1.6]]) circ(cx,a,b,r,'#ff6b8f'); },
  jelly(e,t){ const q=Math.sin(t*4+e.ph)*0.12; circ(cx,0,6,40,'rgba(255,150,240,.14)'); cx.strokeStyle='rgba(255,190,245,.85)'; cx.lineWidth=3; cx.lineCap='round'; for(let i=-2;i<=2;i++){ cx.beginPath(); cx.moveTo(i*8,2); for(let k=1;k<5;k++) cx.lineTo(i*8+Math.sin(t*5+k+i)*4,2+k*9); cx.stroke(); } cx.save(); cx.scale(1+q,1-q); cx.fillStyle='rgba(240,130,225,.92)'; cx.beginPath(); cx.ellipse(0,3,24,24,0,Math.PI,0); cx.fill(); ell(cx,0,3,24,6,'#d868c8'); ell(cx,-8,-10,6,4,'rgba(255,255,255,.6)'); cx.restore(); circ(cx,-7,-4,2.6,'#5a2058'); circ(cx,7,-4,2.6,'#5a2058'); if(Math.floor(t*3+e.ph)%3===0){ cx.strokeStyle='#fff7a0'; cx.lineWidth=2; cx.beginPath(); cx.moveTo(-28,10); cx.lineTo(-22,16); cx.lineTo(-28,20); cx.moveTo(28,8); cx.lineTo(22,14); cx.lineTo(28,20); cx.stroke(); } },
  angler(e,t){ const m=(e.anger||0); circ(cx,-34,-24,20,'rgba(255,240,150,.25)'); cx.strokeStyle='#6a86b0'; cx.lineWidth=3; cx.beginPath(); cx.moveTo(-6,-18); cx.quadraticCurveTo(-22,-42,-34,-26); cx.stroke(); circ(cx,-34,-24,6,'#fff3a0'); poly([[22,0],[42,-15],[38,0],[42,15]],'#33507c'); ell(cx,0,0,28,22,'#3f628f'); ell(cx,2,9,22,11,'#6d90b8'); circ(cx,-9,-7,7,'#fff'); circ(cx,-11,-7,3.4,m>0.4?'#ff3b4e':'#222'); const op=3+m*9; ell(cx,-19,7,11,op,'#1c2436'); for(let i=0;i<4;i++){ poly([[-28+i*5,7-op],[-24+i*5,7-op],[-26+i*5,13-op]],'#fff'); poly([[-28+i*5,7+op],[-24+i*5,7+op],[-26+i*5,1+op]],'#fff'); } poly([[4,-20],[14,-33],[19,-15]],'#33507c'); },
  ginger(e,t){ const s=Math.sin(t*8)*3; rr(cx,-11,8,9,17+s*0.4,4,'#b8743c'); rr(cx,3,8,9,17-s*0.4,4,'#b8743c'); rr(cx,-13,-8,26,22,9,'#c98448'); rr(cx,8,-6,12,8,4,'#c98448'); circ(cx,0,-17,14,'#d2915a'); circ(cx,-6,-18,2.4,'#3a2010'); circ(cx,4,-18,2.4,'#3a2010'); cx.strokeStyle='#fff'; cx.lineWidth=2.4; cx.lineCap='round'; cx.beginPath(); cx.moveTo(-6,-10); cx.lineTo(4,-10); cx.moveTo(-10,-23); cx.lineTo(-3,-21); cx.moveTo(-10,17); cx.lineTo(-3,17); cx.moveTo(4,17); cx.lineTo(11,17); cx.stroke(); circ(cx,0,-1,2.4,'#ff5b7a'); circ(cx,0,7,2.4,'#7fd8e8'); ell(cx,-21,0,7,20,'#e8b473'); ell(cx,-22,0,5,16,'#ff9ec6'); circ(cx,-23,0,4,'#fff'); },
  gum(e,t){ const q=e.y<e.gy-3?0.12:-0.05-Math.sin(t*5)*0.04; cx.translate(0,16); cx.scale(1-q,1+q); cx.fillStyle='#8fd47a'; cx.beginPath(); cx.moveTo(-21,0); cx.quadraticCurveTo(-17,-37,0,-37); cx.quadraticCurveTo(17,-37,21,0); cx.closePath(); cx.fill(); for(let i=0;i<9;i++) circ(cx,-13+(i*11)%27,-7-(i*8)%25,1.7,'rgba(255,255,255,.75)'); circ(cx,-8,-16,3,'#2b4a20'); circ(cx,5,-16,3,'#2b4a20'); cx.strokeStyle='#2b4a20'; cx.lineWidth=2.2; cx.beginPath(); cx.moveTo(-12,-22); cx.lineTo(-5,-20); cx.moveTo(9,-22); cx.lineTo(2,-20); cx.stroke(); ell(cx,-2,-7,5,3,'#2b4a20'); },
  cannon(e,t){ const k=(e.kick||0)*30; circ(cx,-10,14,10,'#6b3a22'); circ(cx,12,14,10,'#6b3a22'); circ(cx,-10,14,4,'#ffd166'); circ(cx,12,14,4,'#ffd166'); cx.save(); cx.translate(k,0); cx.rotate(0.6); for(let i=0;i<4;i++) rr(cx,-34+i*13,-15,13,30,3,i%2?'#fff':'#ff6f9d'); ell(cx,-34,0,6,17,'#5a2038'); cx.restore(); circ(cx,10,-3,15,'#ff8fb0'); circ(cx,5,-6,3,'#3a1020'); circ(cx,14,-6,3,'#3a1020'); cx.strokeStyle='#3a1020'; cx.lineWidth=2.4; cx.beginPath(); cx.moveTo(1,-12); cx.lineTo(8,-10); cx.moveTo(18,-12); cx.lineTo(12,-10); cx.stroke(); },
  cling(e,t){ if(e.up) cx.scale(1,-1); for(const x of [-14,-5,5,14]) rr(cx,x-3,6,6,9+Math.sin(t*12+x)*2,3,'#5a4aa0'); cx.fillStyle='#8c78e0'; cx.beginPath(); cx.ellipse(0,8,21,24,0,Math.PI,0); cx.fill(); ell(cx,0,8,21,5,'#6b58c0'); circ(cx,-3,-3,9,'#fff'); circ(cx,-6,-3,4.5,'#2a1a5a'); circ(cx,-7,-5,1.6,'#fff'); cx.strokeStyle='#ffd166'; cx.lineWidth=2.5; cx.beginPath(); cx.moveTo(4,-15); cx.lineTo(9,-25); cx.stroke(); circ(cx,9,-26,3.4,'#ffd166'); },
  orb(e,t){ circ(cx,0,0,34,'rgba(255,120,190,.12)'); circ(cx,0,0,15,'#ff6fa8'); ell(cx,0,0,24,5,'#ffd2e6'); circ(cx,-3,-3,6,'#fff'); circ(cx,-5,-3,3,'#3a1040'); for(let k=0;k<3;k++){ const a=t*2+k*2.094,x=Math.cos(a)*52,y=Math.sin(a)*52; circ(cx,x,y,12,'rgba(255,220,120,.3)'); cx.save(); cx.translate(x,y); cx.rotate(a*2); for(let i=0;i<4;i++){ cx.rotate(Math.PI/2); poly([[-4,0],[4,0],[0,-12]],'#ffd166'); } cx.restore(); } },
};
function drawMob(e){
  const t=ADV.t; if(!onView(e.x)) return;
  cx.save(); cx.translate(e.x,e.y); if(e.flash>0) cx.globalAlpha=0.45;
  if(e.key==='ufo'&&e.beam!==undefined){ cx.fillStyle='rgba(150,255,170,'+(e.beam?0.38:0.13)+')'; cx.beginPath(); cx.moveTo(-16,4); cx.lineTo(16,4); cx.lineTo(46,GROUND-e.y); cx.lineTo(-46,GROUND-e.y); cx.fill(); }
  if(e.key==='puff'&&e.zt<=0.75){ if(e.zt>0.16){ cx.fillStyle='rgba(255,236,130,.2)'; cx.fillRect(-15,14,30,320); txt('⚡',0,46,18,'#ffd166','#5a4a1a'); } else if(e.zt>0) zigzag(0,14,340); }
  if(e.elite) cx.scale(1.2,1.2); if(e.key==='slimelet') cx.scale(0.6,0.6); if(e.big) cx.scale(1+e.big*1.1,1+e.big*1.1);
  const f=(e.look||e.dir)>0&&!e.fixed||(e.fixed&&e.dir>0); if(f) cx.scale(-1,1);
  shOn(); if(MDR[e.key]) MDR[e.key](e,t); else drawOb(cx,{kind:e.k,x:0,y:0},t); shOff();
  cx.restore();
  if(e.elite) txt('👑',e.x,e.y+e.hb.dy*1.2-8,17,'#fff');
}

/* ───────── new bosses (drawn inside a ×3.1 frame, feet at y=0) ───────── */
const BDR={
  kraken(b,t){ cx.lineCap='round'; for(let i=0;i<6;i++){ const s=i<3?-1:1,k=i%3; cx.strokeStyle=k%2?'#c0508e':'#d8649f'; cx.lineWidth=5.5; cx.beginPath(); cx.moveTo(s*(4+k*4),-12); cx.quadraticCurveTo(s*(12+k*6),-4+Math.sin(t*3+i)*3,s*(14+k*6)+Math.sin(t*4+i)*3,5+k*2); cx.stroke(); } ell(cx,0,-18,17,16,'#e878b0'); ell(cx,-5,-26,6,4,'rgba(255,255,255,.35)'); const an=b.raged||b.suck>0; for(const s of [-1,1]){ circ(cx,s*6,-16,4.6,'#fff'); circ(cx,s*6-1,-15.5,2.3,an?'#ff2d55':'#3a1040'); cx.strokeStyle='#7a2458'; cx.lineWidth=1.5; cx.beginPath(); cx.moveTo(s*10,-22.5); cx.lineTo(s*3,-20); cx.stroke(); } const m=b.suck>0?5:(b.stun>0?3:1.6); ell(cx,0,-7,m,m,'#5a1238'); },
  baron(b,t){ const w=b.y>=GROUND-1?Math.sin(t*9)*1.5:0; rr(cx,-9,-5+w,6,6-w,2,'#6b3a22'); rr(cx,3,-5-w,6,6+w,2,'#6b3a22'); poly([[-13,-4],[13,-4],[9,-14],[-9,-14]],'#ff4f7d'); rr(cx,-3,-11,6,5,1,'#ffd166'); circ(cx,0,-24,13,'rgba(235,250,255,.95)'); for(let i=0;i<11;i++){ const a=i*2.4+(b.stun>0?0:Math.sin(t*3+i)*0.1), r=3+(i*2.3)%8; circ(cx,Math.cos(a)*r,-22+Math.sin(a)*r*0.8,2.7,['#ff5b7a','#ffd166','#7fd8e8','#b28dff','#8fd47a'][i%5]); } ell(cx,-5,-30,4,2.5,'rgba(255,255,255,.9)'); rr(cx,-7,-39,14,4,2,'#ff4f7d'); for(const s of [-1,1]){ circ(cx,s*4.5,-25,2.6,'#fff'); circ(cx,s*4.5-0.6,-25,1.3,b.raged?'#ff2d55':'#222'); } cx.strokeStyle='#4a2010'; cx.lineWidth=1.8; cx.beginPath(); cx.moveTo(-6,-19.5); cx.quadraticCurveTo(-3,-22,0,-20); cx.quadraticCurveTo(3,-22,6,-19.5); cx.stroke(); },
  eclipse(b,t){ cx.save(); cx.translate(0,-19); circ(cx,0,0,24+Math.sin(t*3),'rgba(255,190,90,.22)'); cx.rotate(t*0.2); for(let i=0;i<10;i++){ cx.rotate(Math.PI/5); poly([[-3,-17],[3,-17],[0,-24]],'#ffb14b'); } cx.restore(); circ(cx,0,-19,17.5,'#ffcf6e'); poly([[-14,-27],[-13,-41],[-3,-34]],'#241a4a'); poly([[14,-27],[13,-41],[3,-34]],'#241a4a'); poly([[-12,-30],[-12,-37],[-6,-33]],'#ff8fd0'); poly([[12,-30],[12,-37],[6,-33]],'#ff8fd0'); circ(cx,0,-19,16,'#241a4a'); for(const s of [-1,1]){ ell(cx,s*6,-20,3.6,b.stun>0?1:4,b.raged?'#ff5b7a':'#ffe27a'); rr(cx,s*6-0.7,-23.5,1.4,7,0.7,'#1a1030'); cx.strokeStyle='rgba(255,255,255,.6)'; cx.lineWidth=0.8; cx.beginPath(); cx.moveTo(s*9,-13); cx.lineTo(s*20,-15); cx.moveTo(s*9,-11.5); cx.lineTo(s*20,-10); cx.stroke(); } poly([[-1.6,-15],[1.6,-15],[0,-13]],'#ff8fd0'); },
};
/* ───────── keep, shop, cage, stars, boss (x in screen space, y in world space) ───────── */
function drawCastle(t){
  const A=ADV, sxp=x=>x-A.cam;
  /* goal castle — a proper keep */
  {
    const gx=sxp(A.goal);
    if(gx<W+280){
      for(const s of [-1,1]){                        /* twin side towers */
        const tx=gx+s*96;
        rr(cx,tx-21,GROUND-192,42,192,4,'#e2d5f5');
        cx.strokeStyle='rgba(120,90,150,.22)'; cx.lineWidth=1.5;
        for(let yy=GROUND-172;yy<GROUND-16;yy+=30){
          cx.beginPath(); cx.moveTo(tx-21,yy); cx.lineTo(tx+21,yy); cx.stroke();
        }
        for(let i=-1;i<=1;i++) rr(cx,tx+i*14-4.5,GROUND-204,9,13,2,'#e2d5f5');
        rr(cx,tx-5,GROUND-162,10,18,4,'#7a5a9a');    /* windows */
        rr(cx,tx-5,GROUND-118,10,18,4,'#7a5a9a');
        cx.fillStyle='#b28dff'; cx.beginPath();      /* cone roofs */
        cx.moveTo(tx-25,GROUND-204); cx.lineTo(tx+25,GROUND-204); cx.lineTo(tx,GROUND-244); cx.closePath(); cx.fill();
      }
      rr(cx,gx-54,GROUND-236,108,236,6,'#efe6fb');   /* central keep */
      cx.strokeStyle='rgba(120,90,150,.18)'; cx.lineWidth=1.5;
      for(let yy=GROUND-214;yy<GROUND-40;yy+=32){
        cx.beginPath(); cx.moveTo(gx-54,yy); cx.lineTo(gx+54,yy); cx.stroke();
      }
      for(let i=-2;i<=2;i++) rr(cx,gx+i*21-5,GROUND-248,11,14,2,'#efe6fb');
      rr(cx,gx-9,GROUND-212,18,24,6,'#7a5a9a');      /* keep window */
      circ(cx,gx,GROUND-206,3,'#ffd166');
      cx.strokeStyle='#c9a97a'; cx.lineWidth=3; cx.lineCap='round';  /* banner pole */
      cx.beginPath(); cx.moveTo(gx,GROUND-248); cx.lineTo(gx,GROUND-284); cx.stroke();
      const wv=Math.sin(t*5)*3;
      cx.fillStyle='#ff9ec6'; cx.beginPath();
      cx.moveTo(gx,GROUND-284); cx.lineTo(gx+32,GROUND-277+wv); cx.lineTo(gx,GROUND-270); cx.closePath(); cx.fill();
      cx.fillStyle='#7a5a9a'; cx.beginPath();        /* grand barred door */
      cx.arc(gx,GROUND-44,30,Math.PI,0); cx.lineTo(gx+30,GROUND); cx.lineTo(gx-30,GROUND); cx.closePath(); cx.fill();
      cx.strokeStyle='#5a4278'; cx.lineWidth=2;
      for(const ddx of [-15,0,15]){ cx.beginPath(); cx.moveTo(gx+ddx,GROUND-56); cx.lineTo(gx+ddx,GROUND); cx.stroke(); }
      cx.strokeStyle='#c9a97a'; cx.lineWidth=2.5;
      cx.beginPath(); cx.arc(gx,GROUND-44,30,Math.PI,0); cx.stroke();
      circ(cx,gx-70,GROUND-8,12,'#7dbb5e'); circ(cx,gx+72,GROUND-8,12,'#7dbb5e');  /* garden bushes */
      circ(cx,gx-58,GROUND-5,9,'#8cc76c'); circ(cx,gx+60,GROUND-5,9,'#8cc76c');
      circ(cx,gx-64,GROUND-14,3,'#ff9ec6'); circ(cx,gx+66,GROUND-12,3,'#ffd166');
      cx.font='16px sans-serif'; cx.textAlign='center'; cx.fillText('🏡',gx,GROUND-186); cx.textAlign='left';
    }
  }
}
function drawShop(t){
  const A=ADV, sxp=x=>x-A.cam;
  /* 🛒 merchant stall */
  if(A.shop){
    const x0=sxp(A.shop.x);
    if(x0>-120 && x0<W+120){
      rr(cx,x0-46,GROUND-40,8,40,3,'#b98a5a'); rr(cx,x0+38,GROUND-40,8,40,3,'#b98a5a');
      rr(cx,x0-40,GROUND-48,80,12,4,'#d9b98a');
      for(let i=0;i<6;i++){ cx.fillStyle=i%2?'#ff9ec6':'#fff';
        cx.fillRect(x0-52+i*17.4,GROUND-100,17.4,14); }
      rr(cx,x0-52,GROUND-104,104,8,4,'#c9a97a');
      circ(cx,x0,GROUND-66,15,'#8a6aa8');                 /* hooded vendor */
      circ(cx,x0,GROUND-62,10.5,'#e8d8f2');
      circ(cx,x0-4,GROUND-64,1.8,'#4a3a5a'); circ(cx,x0+4,GROUND-64,1.8,'#4a3a5a');
      cx.strokeStyle='#4a3a5a'; cx.lineWidth=1.6; cx.lineCap='round';
      cx.beginPath(); cx.arc(x0,GROUND-59,3,0.3,Math.PI-0.3); cx.stroke();
      cx.font='11px sans-serif'; cx.textAlign='center';
      cx.fillText('🛒', x0, GROUND-110); cx.textAlign='left';
    }
  }
}
function drawShopPanel(){
  const A=ADV;
    if(A.shop.open){
      rr(cx,W/2-185,108,370,166,16,'rgba(30,22,40,.88)');
      cx.textAlign='center';
      cx.fillStyle='#ffd166'; cx.font='bold 15px "Trebuchet MS",sans-serif';
      cx.fillText('🛒 Traveling Merchant — you have 🍬 '+G.treats, W/2, 132);
      cx.font='13px "Trebuchet MS",sans-serif';
      A.shop.items.forEach((it2,i)=>{
        const owned=advOwned(i);
        cx.fillStyle= owned? '#7fd8e8' : (G.treats>=it2.cost? '#fff':'#888');
        cx.fillText((i+1)+'.  '+it2.ic+' '+it2.name+'  —  '+it2.cost+' 🍬'+(owned?'  ✓':''), W/2, 160+i*28);
      });
      cx.fillStyle='#b697c4'; cx.font='11px sans-serif';
      cx.fillText('press 1-4 (or tap a line) to buy', W/2, 266);
      cx.textAlign='left';
    }
}
function drawCage(t){
  const A=ADV, sxp=x=>x-A.cam;
  /* 🫶 the cage */
  if(A.cage){
    const x0=sxp(A.cage.x);
    if(x0>-80 && x0<W+80){
      if(!A.cage.open){
        cx.save(); cx.translate(x0,A.cage.y-4); cx.scale(0.72,0.72);
        drawChar(cx,A.cage.who,0,-28,'run',t,2); cx.restore();
        rr(cx,x0-36,A.cage.y-6,72,8,3,'#6a748a'); rr(cx,x0-34,A.cage.y-76,68,8,4,'#8a94a8');
        cx.strokeStyle='#8a94a8'; cx.lineWidth=3.5; cx.lineCap='round';
        for(let i=-2;i<=2;i++){ cx.beginPath(); cx.moveTo(x0+i*14,A.cage.y-70); cx.lineTo(x0+i*14,A.cage.y-4); cx.stroke(); }
        circ(cx,x0,A.cage.y-80,5,'#ffd166');
        rr(cx,x0-30,A.cage.y-116-Math.sin(t*3)*3,60,22,10,'rgba(255,255,255,.92)');
        cx.font='bold 12px "Trebuchet MS",sans-serif'; cx.textAlign='center'; cx.fillStyle='#e0679a';
        cx.fillText('help! 🥺',x0,A.cage.y-101-Math.sin(t*3)*3); cx.textAlign='left';
      } else {
        rr(cx,x0-36,A.cage.y-6,72,8,3,'#6a748a');
        cx.strokeStyle='#8a94a8'; cx.lineWidth=3.5; cx.lineCap='round';
        cx.beginPath(); cx.moveTo(x0-28,A.cage.y-4); cx.lineTo(x0-36,A.cage.y-30); cx.moveTo(x0+28,A.cage.y-4); cx.lineTo(x0+38,A.cage.y-26); cx.stroke();
      }
    }
  }
}
function drawCoins(t){
  const A=ADV, sxp=x=>x-A.cam;
  /* ⭐ star coins */
  for(const cn of A.coins){
    if(cn.got) continue;
    const x0=sxp(cn.x); if(x0<-40||x0>W+40) continue;
    const wob=Math.sin(t*3+cn.x)*4;
    const sq=Math.abs(Math.sin(t*2.2+cn.x*0.1));
    circ(cx,x0,cn.y+wob,16,'rgba(255,209,102,.22)');
    cx.save(); cx.translate(x0,cn.y+wob); cx.scale(0.35+0.65*sq,1);
    circ(cx,0,0,11,'#ffd166'); circ(cx,0,0,8.5,'#ffca3a');
    cx.fillStyle='#fff3b0'; cx.beginPath();
    for(let i=0;i<10;i++){ const a=i*Math.PI/5-Math.PI/2, r=i%2?2.6:6;
      const px2=Math.cos(a)*r, py2=Math.sin(a)*r; i? cx.lineTo(px2,py2) : cx.moveTo(px2,py2); }
    cx.closePath(); cx.fill();
    cx.restore();
  }
}
function drawBoss(t){
  const A=ADV, sxp=x=>x-A.cam;
  /* boss */
  if(A.bossOn && A.boss.hp>0){
    const b=A.boss, bx=sxp(b.x);
    if(b.wasAir && b.slamTo!==null){                /* ⚠️ slam shadow — MOVE! */
      const shx=sxp(b.slamTo), gr=Math.max(0.3,1-Math.max(0,GROUND-b.y)/420);
      ell(cx,shx,GROUND+10,55*gr+22,10,'rgba(40,30,50,.35)');
      cx.font='16px sans-serif'; cx.textAlign='center';
      cx.fillText('⚠️',shx,GROUND-30); cx.textAlign='left';
    }
    if(b.raged){                                     /* 💢 angry aura */
      const bz=b.type==='golem', cy0=b.y-(b.type==='storm'? 70 : 62);
      circ(cx,bx,cy0,(bz? 110 : 92)+Math.sin(t*(bz? 14 : 8))*8,'rgba(255,40,60,'+(bz? 0.24 : 0.16)+')');
      circ(cx,bx,cy0,(bz? 80 : 70)+Math.sin(t*11)*5,'rgba(255,140,60,.14)');
    }
    cx.save(); cx.translate(bx+(b.raged? Math.sin(t*(b.type==='golem'? 70 : 45))*(b.type==='golem'? 3 : 1.6) : 0),b.y);
    if(b.flash>0) cx.globalAlpha=0.5;
    cx.scale(3.1*(b.raged&&b.type==='golem'? 1.12 : 1),3.1*(b.raged&&b.type==='golem'? 1.12 : 1));
    shOn();
    if(b.type==='storm'){ drawOb(cx,{kind:6,x:0,y:-22},t); cx.translate(0,-14); }
    else if(b.type==='golem'){ cx.save(); cx.translate(0,-21); cx.rotate(b.spin||0); drawOb(cx,{kind:3,x:0,y:0},t); cx.restore(); cx.translate(0,-13); }
    else if(BDR[b.type]) BDR[b.type](b,t);
    else drawOb(cx,{kind:0,x:0,y:-11},t);
    shOff();
    if(b.type==='golem' && b.roll>0) cx.globalAlpha=0;
    if(BDR[b.type]) cx.translate(0,b.type==='kraken'?-4:-10);
    cx.fillStyle='#ffd166'; cx.beginPath();
    cx.moveTo(-14,-27); cx.lineTo(-14,-35); cx.lineTo(-8,-29); cx.lineTo(-2,-37);
    cx.lineTo(4,-29); cx.lineTo(10,-35); cx.lineTo(10,-27); cx.closePath(); cx.fill();
    cx.restore();
    for(const bo of b.bolts){                        /* ⚡ lightning: warning column, then the strike */
      const x0=sxp(bo.x);
      if(!bo.hit){
        cx.fillStyle='rgba(255,230,120,'+(0.13+0.1*Math.sin(t*30)).toFixed(2)+')'; cx.fillRect(x0-26,0,52,GROUND);
        cx.font='16px sans-serif'; cx.textAlign='center'; cx.fillText('⚡',x0,GROUND-16); cx.textAlign='left';
      } else {
        cx.lineCap='round'; cx.lineJoin='round';
        for(const [lw,col] of [[9,'rgba(255,247,194,.9)'],[3.5,'#ffd166']]){
          cx.strokeStyle=col; cx.lineWidth=lw; cx.beginPath();
          cx.moveTo(x0+8,0); cx.lineTo(x0-10,GROUND*0.35); cx.lineTo(x0+9,GROUND*0.6); cx.lineTo(x0-4,GROUND); cx.stroke(); }
      }
    }
    for(const f of b.falls){                         /* 💎 falling crystals */
      const x0=sxp(f.x);
      if(f.y===undefined){ ell(cx,x0,GROUND+8,24,6,'rgba(120,60,160,.32)');
        cx.font='15px sans-serif'; cx.textAlign='center'; cx.fillText('⚠️',x0,GROUND-22); cx.textAlign='left'; }
      else if(b.type==='baron'){ circ(cx,x0,f.y-12,13,CHC[Math.abs(Math.round(f.x))%4]); circ(cx,x0-4,f.y-16,4,'rgba(255,255,255,.7)'); }
      else { cx.save(); cx.translate(x0,f.y-34); cx.scale(1,-1); drawOb(cx,{kind:12,x:0,y:-10},t); cx.restore(); }
    }
    if(b.raged){ cx.font=(b.type==='golem'? 30 : 24)+'px sans-serif'; cx.textAlign='center';
      cx.fillText('💢',bx+38+Math.sin(t*6)*4,b.y-(b.type==='storm'? 128 : 142)-Math.abs(Math.sin(t*5))*6); cx.textAlign='left'; }
    if(b.stun>0){ cx.font='22px sans-serif'; cx.textAlign='center';
      cx.fillText('💫',bx+Math.sin(t*8)*22,b.y-150); cx.textAlign='left'; }
    for(const s of b.shots){ if(s.bnc){ circ(cx,sxp(s.x),s.y,11,CHC[s.c%4]); circ(cx,sxp(s.x)-4,s.y-4,3.5,'rgba(255,255,255,.75)'); continue; } circ(cx,sxp(s.x),s.y,s.ink?10:7,s.ink?'#2a1040':'#5a4666'); if(A.ch===6||A.ch===3||A.ch===2) circ(cx,sxp(s.x),s.y,5,'#ff8fd0'); circ(cx,sxp(s.x)-2,s.y-2,2,'rgba(255,255,255,.4)'); }
    for(const q of b.tents){                         /* 🐙 tentacles: warning, then up they come */
      if(q.arm){ if(q.t>0){ cx.fillStyle='rgba(255,90,140,'+(0.14+0.08*Math.sin(t*25)).toFixed(2)+')'; cx.fillRect(0,q.y-28,W,56); txt('⚠️',80,q.y+7,22,'#fff'); }
        else tentacle(W+20,q.y,-(W+20)*(q.k||0),0,t); }
      else if(q.t>0){ ell(cx,sxp(q.x),GROUND+4,34,9,'rgba(90,20,70,.45)'); for(let i=0;i<3;i++) circ(cx,sxp(q.x)-12+i*12,GROUND-((t*90+i*20)%50),4,'rgba(255,255,255,.7)'); txt('⚠️',sxp(q.x),GROUND-58,19,'#fff'); }
      else tentacle(sxp(q.x),GROUND+20,0,-260*(q.k||0),t); }
    if(b.suck>0){ cx.strokeStyle='rgba(255,255,255,.4)'; cx.lineWidth=3; for(let i=0;i<4;i++){ const r=170-((t*200+i*42)%170); cx.beginPath(); cx.arc(bx,b.y-40,r+20,i+t*3,i+t*3+4); cx.stroke(); } }
    if(b.belt>0){ const s=Math.sign(b.beltV); for(let i=0;i<14;i++){ const x=(((i*72+t*b.beltV*1.0)%W)+W)%W; poly([[x,GROUND+3],[x+14*s,GROUND+11],[x,GROUND+19]],'#ffd166'); } }
    if(b.flipT>0) txt('🙃 gravity flip!',W/2,150,28,'#ffd166','#2a1a5a');
    if(b.burn){ const y=b.burn.top? GROUND-330 : GROUND-74; if(b.burn.t>0){ cx.fillStyle='rgba(255,120,60,'+(0.14+0.10*Math.sin(t*26)).toFixed(2)+')'; cx.fillRect(0,y,W,92); txt('⚠️  ⚠️  ⚠️',W/2,y+54,24,'#fff'); }
      else { cx.fillStyle=vgrad(y,y+92,b.burn.top?'rgba(255,240,170,.95)':'rgba(255,120,60,.15)',b.burn.top?'rgba(255,120,60,.15)':'rgba(255,240,170,.95)'); cx.fillRect(0,y,W,92); for(let i=0;i<24;i++) ell(cx,(i*43+t*300)%W,b.burn.top? y+20 : y+72,16,24+Math.sin(t*20+i)*12,'rgba(255,190,80,.7)'); } }
    rr(cx,W/2-130,84,260,14,7,'rgba(40,30,50,.55)');
    cx.fillStyle= b.raged? (Math.floor(t*(b.type==='golem'? 10 : 5))%2? '#ff2d55' : '#ffb14b') : '#ff6b6b'; cx.beginPath();
    cx.roundRect(W/2-127,87,Math.max(2,254*Math.max(0,b.hp/b.maxHp)),8,4); cx.fill();
    cx.fillStyle='rgba(255,255,255,.7)'; cx.fillRect(W/2-127+254*0.3-1,85,2,12);   /* 30% rage mark */
    cx.textAlign='center'; cx.font='bold 13px "Trebuchet MS",sans-serif'; cx.fillStyle='#fff';
    cx.lineWidth=4; cx.lineJoin='round'; cx.strokeStyle='rgba(60,20,60,.75)'; cx.strokeText((b.raged? (b.type==='golem'? '💢 BERSERK ' : '💢 ENRAGED ') : '👑 ')+A.C.name.toUpperCase(), W/2, 78);
    cx.fillText((b.raged? (b.type==='golem'? '💢 BERSERK ' : '💢 ENRAGED ') : '👑 ')+A.C.name.toUpperCase(), W/2, 78); cx.textAlign='left';
  }
}
function tentacle(x,y,dx,dy,t){                     /* a tapering, suckered arm */
  const n=16, nx=dy?1:0, ny=dx?1:0; for(let p=0;p<2;p++) for(let i=0;i<=n;i++){ const q=i/n, w=Math.sin(t*7+q*6)*9*q, r=(24-q*17), X=x+dx*q+nx*w, Y=y+dy*q+ny*w; if(!p) circ(cx,X,Y,r,'#b8447f'); else { circ(cx,X-nx*3,Y-ny*3,r*0.7,'#e878b0'); if(i%2) circ(cx,X+nx*r*0.5,Y+ny*r*0.5,r*0.26,'#ffd2e6'); } } }


/* ───────── light in the dark (chapter 3) ───────── */
let darkCv=null;
function drawDarkness(){
  const A=ADV; A.lightK+=((A.bossOn?0:1)-A.lightK)*0.05; if(A.lightK<0.02) return;
  if(!darkCv){ darkCv=document.createElement('canvas'); darkCv.width=W/2; darkCv.height=H/2; }
  const c=darkCv.getContext('2d'); c.setTransform(0.5,0,0,0.5,0,0); c.globalCompositeOperation='source-over'; c.clearRect(0,0,W,H);
  c.fillStyle='rgba(4,8,20,'+(0.90*A.lightK).toFixed(3)+')'; c.fillRect(0,0,W,H); c.globalCompositeOperation='destination-out';
  const hole=(x,y,r,a=1)=>{ x-=A.cam; y-=A.camY; if(x<-r||x>W+r||y<-r||y>H+r) return; const g=c.createRadialGradient(x,y,r*0.2,x,y,r); g.addColorStop(0,'rgba(0,0,0,'+a+')'); g.addColorStop(1,'rgba(0,0,0,0)'); c.fillStyle=g; c.fillRect(x-r,y-r,r*2,r*2); };
  hole(A.px,A.py-26,205+Math.sin(A.t*3)*5);
  for(const o of A.objs){ if(o.type==='glow') hole(o.x,o.y-30,170,0.9); else if(o.type==='lamp') hole(o.x,o.y,o.lit>0?360:80,o.lit>0?1:0.6); else if(o.type==='chimes'){ hole(o.x,o.y,150); o.pts.forEach(([x,h],i)=>hole(x,GROUND-h,o.fl[i]>0?170:85,0.9)); } else if(o.type==='sign') hole(o.x,o.y-30,60,0.6); }
  for(const p of A.plats){ if(p.lamp&&!p.gone) hole(p.x+p.w/2,p.y,120); if(p.cart) hole(p.x+p.w+50,p.y-20,250,0.95); }
  for(const s of A.shots) hole(s.x,s.y,70,0.8); for(const f of A.flags) hole(f.x,f.y-60,90,0.7); for(const n of A.coins) if(!n.got) hole(n.x,n.y,60,0.6);
  if(A.shop) hole(A.shop.x,GROUND-60,220);
  cx.drawImage(darkCv,0,0,W,H);
}

/* ───────── the whole frame ───────── */
function renderAdv(){
  const A=ADV, t=A.t, C=A.C, T=TH[A.ch];
  A.dark=!!C.dark;
  BG[A.ch](t,A.camY);
  if(C.swim){ const d=Math.max(0,Math.min(0.42,A.camY/1100)); if(d>0){ cx.fillStyle='rgba(4,14,50,'+d.toFixed(2)+')'; cx.fillRect(-12,-12,W+24,H+24); } }
  const inWorld=fn=>{ cx.save(); cx.translate(-A.cam,-A.camY); fn(); cx.restore(); }, inY=fn=>{ cx.save(); cx.translate(0,-A.camY); fn(); cx.restore(); };
  inY(()=>drawCastle(t));
  inWorld(()=>{
    if(A.ch===3) drawRails();
    for(const o of A.objs) if((o.type==='gear'||o.type==='updraft'||o.type==='flip'||o.type==='current')&&onView(o.x-150,(o.w||0)+300)) ODR[o.type](o,t);
    if(!C.swim){ cx.fillStyle=vgrad(A.y1-150,A.y1+6,T.fog+'00',T.fog+'d0',T.fog+'ff'); cx.fillRect(A.cam-20,A.y1-150,W+40,180); }      /* the abyss */
    for(const s of A.solids) drawSolid(s);
    for(const p of A.plats) drawPlat(p);
    for(const o of A.objs) if(!['gear','updraft','flip','current','flood','gust'].includes(o.type)&&ODR[o.type]&&onView(o.x-240,(o.w||0)+(o.len||0)+700)) ODR[o.type](o,t);
    for(const f of A.flags){ if(!onView(f.x)) continue; const on=A.flags.indexOf(f)<=A.flagI; rr(cx,f.x-2.5,f.y-92,5,92,2,'#e8d8b8'); circ(cx,f.x,f.y-94,5,'#ffd166'); const w=Math.sin(t*5+f.x)*3; poly([[f.x+2,f.y-90],[f.x+36,f.y-79+w],[f.x+2,f.y-66]],on?'#8fd47a':'#ff9ec6'); }
  });
  inY(()=>{ drawShop(t); drawCage(t); drawCoins(t); });
  inWorld(()=>{
    for(const it of A.items){ if(!onView(it.x)) continue;
      if(it.t==='heart') drawHeart(cx,it.x,it.y,t);
      else if(it.t==='buff'){ const y=it.y+Math.sin(t*3+it.x)*4; circ(cx,it.x,y,17,'rgba(255,209,102,.35)'); circ(cx,it.x,y,13,'rgba(255,255,255,.92)'); txt({heal:'❤️',dmg:'🗡️',shield:'🛡️'}[it.kind],it.x,y+5,13,'#fff'); }
      else drawTreat(cx,charKey,it.x,it.y,t); }
    for(const e of A.ents) drawMob(e);
  });
  if(A.bossOn&&A.boss.hp>0) inY(()=>drawBoss(t));
  inWorld(()=>{
    for(const s of A.eshots){ if(s.ball){ circ(cx,s.x,s.y,10,'#ff5b7a'); circ(cx,s.x-3,s.y-3,3,'#ffd2dc'); } else { circ(cx,s.x,s.y,9,'rgba(255,255,255,.4)'); circ(cx,s.x,s.y,6.5,s.col||'#6a7a2e'); } }
    for(const s of A.shots){
      if(s.cls==='melee'){ const a=1-Math.max(0,s.life)/0.16; cx.save(); cx.translate(s.x,s.y); cx.scale(s.face,1); cx.lineCap='round'; for(const [r,w,c] of [[48,6,'rgba(255,255,255,'],[36,3.5,'rgba(255,209,102,']]){ cx.strokeStyle=c+(0.9-a*0.7).toFixed(2)+')'; cx.lineWidth=w; cx.beginPath(); cx.arc(-16,0,r,-1.15+a*1.1,0.85+a*1.1); cx.stroke(); } cx.restore(); }
      else { cx.save(); cx.translate(s.x,s.y); cx.rotate(s.spin); cx.scale(0.85,0.85); drawTreat(cx,charKey,0,0,t); cx.restore(); } }
    if(A.buddy){ const b=A.buddy; cx.save(); cx.translate(b.x,b.y); cx.scale((A.face<0?-1:1)*0.74,0.74*A.grav); drawChar(cx,b.who,0,-28,A.grounded?'run':'jump',t+0.3,0); cx.restore(); }
    drawHero(t);
    for(const o of A.objs) if(o.type==='gust'&&onView(o.x,o.w)) ODR.gust(o,t); else if(o.type==='flood') drawFlood(o,t);
    for(const p of G.parts){ cx.globalAlpha=Math.max(0,Math.min(1,p.life*2)); circ(cx,p.x,p.y,p.r,p.col); } cx.globalAlpha=1;
  });
  if(C.dark) drawDarkness();
  inWorld(()=>{ for(const o of A.objs) if(o.type==='sign'&&Math.abs(o.x-A.px)<150&&Math.abs(o.y-A.py)<170) signBubble(o); drawTexts(); });
  drawHud(t);
}
function drawHero(t){
  const A=ADV; if(G.inv>0&&!(A.dashT>0)&&Math.floor(t*14)%2===0) return;
  cx.save(); cx.translate(A.px,A.py); cx.scale(A.face<0?-1:1,A.grav);
  if(A.C.swim&&!A.grounded) cx.rotate(Math.max(-0.35,Math.min(0.45,A.vy/500)));
  if(A.gliding){ cx.strokeStyle='#8a5a3a'; cx.lineWidth=3; cx.beginPath(); cx.moveTo(8,-34); cx.lineTo(8,-84); cx.stroke(); cx.fillStyle='#ff6f8f'; cx.beginPath(); cx.arc(8,-80,34,Math.PI,0); for(let i=0;i<4;i++) cx.quadraticCurveTo(33.5-i*17,-88,25-i*17,-80); cx.fill(); cx.fillStyle='#fff'; cx.beginPath(); cx.moveTo(8,-114); cx.quadraticCurveTo(-6,-98,-1,-81); cx.lineTo(16,-81); cx.quadraticCurveTo(20,-98,8,-114); cx.fill(); circ(cx,8,-115,3,'#ffd166'); }
  shOn(); drawChar(cx,charKey,0,-28,A.grounded||A.C.swim?'run':'jump',A.grounded&&Math.abs(A.vx)<12?0:t,G.hurtT>0?1:0); shOff();
  if(A.C.swim) { circ(cx,0,-30,33,'rgba(190,235,255,.16)'); cx.strokeStyle='rgba(255,255,255,.65)'; cx.lineWidth=2; cx.beginPath(); cx.arc(0,-30,33,0,7); cx.stroke(); ell(cx,-13,-46,7,4,'rgba(255,255,255,.55)'); }
  if(A.shield){ cx.strokeStyle='rgba(127,216,232,.8)'; cx.lineWidth=3; cx.beginPath(); cx.arc(0,-26,37,0,7); cx.stroke(); }
  cx.restore();
}
function signBubble(o){
  const A=ADV; cx.font='bold 15px "Trebuchet MS",sans-serif'; const w=cx.measureText(o.text).width+30, x=Math.max(A.cam+w/2+12,Math.min(A.cam+W-w/2-12,o.x)), y=o.y-104;
  rr(cx,x-w/2,y-17,w,34,14,'rgba(255,255,255,.95)'); poly([[o.x-8,y+15],[o.x+8,y+15],[o.x,y+28]],'rgba(255,255,255,.95)'); txt(o.text,x,y+5,15,'#7a4a6a');
}
function drawRails(){ if(!onView(3060,2400)) return; const y=GROUND+36; for(let x=Math.max(3060,Math.floor(ADV.cam/40)*40);x<Math.min(5410,ADV.cam+W+40);x+=40){ rr(cx,x,y+2,9,14,2,'#6b4a34'); if(x%200===0){ cx.strokeStyle='#4a3426'; cx.lineWidth=7; cx.beginPath(); cx.moveTo(x,y+8); cx.lineTo(x-26,ADV.y1+20); cx.moveTo(x,y+8); cx.lineTo(x+26,ADV.y1+20); cx.stroke(); } } rr(cx,3060,y,2345,5,2,'#9aa6c8'); }
function drawFlood(o,t){
  if(!onView(o.x,o.x2-o.x)||o.lv>ADV.camY+H+30) return; const y=o.lv, b=Math.min(GROUND-60,ADV.camY+H+20); if(b<=y) return;
  cx.fillStyle=vgrad(y,y+300,'#8a4a2c','#4a2212'); cx.beginPath(); cx.moveTo(o.x,b); for(let x=o.x;x<=o.x2;x+=20) cx.lineTo(x,y+Math.sin(x*0.03+t*3)*7); cx.lineTo(o.x2,b); cx.fill();
  cx.strokeStyle='#c98258'; cx.lineWidth=6; cx.beginPath(); for(let x=o.x;x<=o.x2;x+=20){ const yy=y+Math.sin(x*0.03+t*3)*7; x===o.x?cx.moveTo(x,yy):cx.lineTo(x,yy); } cx.stroke();
  for(let i=0;i<8;i++){ const q=(t*0.8+i*0.37)%1; circ(cx,o.x+40+(i*83)%(o.x2-o.x-80),y+34-q*34,3+q*7,'#a8623e'); }
}
function drawHud(t){
  const A=ADV, C=A.C;
  if(A.bossOn&&A.boss.raged&&A.boss.hp>0){ cx.fillStyle='rgba(255,30,50,'+(0.07+0.04*Math.sin(t*6)).toFixed(3)+')'; cx.fillRect(-12,-12,W+24,H+24); }
  if(vigGrad){ cx.fillStyle=vigGrad; cx.fillRect(-12,-12,W+24,H+24); }
  if(G.flash>0){ cx.fillStyle='rgba(255,255,255,'+Math.min(1,G.flash*1.6).toFixed(2)+')'; cx.fillRect(-12,-12,W+24,H+24); }
  if(A.shop.open) drawShopPanel();
  if(A.intro>0){                                   /* chapter card */
    const k=Math.min(1,A.intro*1.6,(4.2-A.intro)*3); cx.save(); cx.globalAlpha=k; cx.translate(W/2,205+(1-k)*20);
    rr(cx,-290,-66,580,132,26,'rgba(255,255,255,.93)'); txt('CHAPTER '+A.ch,0,-36,15,'#b697c4'); txt(C.icon+' '+C.title+' '+C.icon,0,6,38,'#e0679a'); txt(C.tip,0,42,17,'#8a5a78'); cx.restore(); }
  if(G.banner){ const bt=G.banner.t, sc=1+Math.max(0,bt-1.5)*1.6; cx.save(); cx.globalAlpha=Math.min(1,bt*2.2); cx.translate(W/2,190); cx.scale(sc,sc); txt(G.banner.s,0,0,40,'#ff2d55','#fff'); cx.restore(); }
  rr(cx,18,16,216,30,15,'rgba(255,255,255,.8)');
  const hg=cx.createLinearGradient(26,0,226,0); hg.addColorStop(0,'#ff6b9d'); hg.addColorStop(1,'#ffb3d1'); cx.fillStyle=hg; cx.beginPath(); cx.roundRect(26,22,Math.max(0.01,Math.max(0,G.hp)*2),18,9); cx.fill(); circ(cx,30,31,15,'#fff'); cx.save(); cx.translate(30,36); cx.scale(1.35,1.35); drawHeart(cx,0,0,t); cx.restore();
  if(C.swim){ rr(cx,18,52,216,20,10,'rgba(255,255,255,.7)'); rr(cx,26,56,Math.max(1,A.oxy*2),12,6,A.oxy<28&&Math.floor(t*6)%2?'#ff6b6b':'#4fc3ee'); txt('🫧',24,68,17,'#fff'); if(A.oxy<28) txt('find bubbles!',126,92,15,'#fff','#2a5a90'); }
  if(A.ch===5){ rr(cx,18,52,92,22,11,'rgba(255,255,255,.75)'); for(const i of [0,1]) rr(cx,26+i*40,56,34,14,6,A.color===i?COL2[i]:COL2[i]+'44'); }
  const R=(s,y,z)=>{ cx.font='bold '+z+'px "Trebuchet MS",sans-serif'; cx.textAlign='right'; cx.lineJoin='round'; cx.lineWidth=4; cx.strokeStyle='rgba(255,255,255,.85)'; cx.strokeText(s,W-24,y); cx.fillStyle='#8a5a78'; cx.fillText(s,W-24,y); cx.textAlign='left'; };
  R('⭐ '+Math.floor(G.score),40,22); R('🍬 '+G.treats,62,15);
  const bf=(A.dmg>1?'🗡️'+A.dmg+' ':'')+(A.tripleJump?'👟 ':'')+(A.lungs?'🫧 ':'')+(A.shield?'🛡️':''); if(bf) R(bf,84,15);
  rr(cx,W/2-110,20,220,10,5,'rgba(255,255,255,.7)'); rr(cx,W/2-108,22,Math.max(4,216*Math.min(1,A.px/A.goal)),6,3,'#8fd47a'); A.flags.forEach((f,i)=>circ(cx,W/2-108+216*f.x/A.goal,25,2.4,i<=A.flagI?'#3f9e4a':'#c9b4d8')); txt('🏁',W/2+118,31,12,'#fff');
  txt(A.coins.map(c=>c.got?'⭐':'☆').join('')+(A.buddy?'  🫶':'')+'   ⏱ '+Math.floor(A.time/60)+':'+String(Math.floor(A.time%60)).padStart(2,'0'),W/2,50,15,'#6a4a6a','rgba(255,255,255,.8)');
}
