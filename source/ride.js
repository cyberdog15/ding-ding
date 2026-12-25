// The tram ride, drawn as real pixel art on one small canvas that the browser enlarges with hard edges.
// The street is painted once into long strips that slide at different speeds; everything alive is drawn on top.
const Ride=(()=>{
const $=id=>document.getElementById(id),calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),rnd=(a,b)=>a+Math.random()*(b-a),I=Math.round;
const A=.9,END=7000*A,LEG=1000*A;             // art pixels per metre along the street
const STOPS=[['Kennedy Town','堅尼地城'],['Sheung Wan','上環'],['Central','中環'],['Wan Chai','灣仔'],['Causeway Bay','銅鑼灣'],['North Point','北角'],['Quarry Bay','鰂魚涌'],['Shau Kei Wan','筲箕灣']];
const cv=$('scene'),g=cv.getContext('2d');
let S=3,W=0,H=0,G=0,FH=190,signs=[],lit=[],flaps=[],steam=[],strips=[];
let seed=7;const R=()=>(seed=seed*16807%2147483647)/2147483647,pick=a=>a[Math.floor(R()*a.length)];

/* ---------- drawing kit ---------- */
function make(w,h,f){const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d');f&&f(x,(a,b,w,h,k)=>{x.fillStyle=k;x.fillRect(I(a),I(b),I(w),I(h))},c);return c}
const hex=c=>[1,3,5].map(i=>parseInt(c.slice(i,i+2),16));
const BAYER=[0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5];
function dither(x,w,y0,h,stops){ // bands of flat colour, mixed with a checker pattern as old consoles did
  const im=x.createImageData(w,h),d=im.data,s=stops.map(([p,c])=>[p,hex(c)]);
  for(let y=0,i=0,k=0;y<h;y++){while(i<s.length-2&&y/h>=s[i+1][0])i++;
    const t=clamp((y/h-s[i][0])/(s[i+1][0]-s[i][0]),0,1);
    for(let q=0;q<w;q++,k+=4){const c=t>(BAYER[(y%4)*4+q%4]+.5)/16?s[i+1][1]:s[i][1];d[k]=c[0];d[k+1]=c[1];d[k+2]=c[2];d[k+3]=255}}
  x.putImageData(im,0,y0);
}
const TX={};
function text(s,c,out,up=1){ // crisp pixel lettering, from the 12-pixel font
  const id=s+c+out+up;if(TX[id])return TX[id];
  const t=make(s.length*13+4,18),x=t.getContext('2d',{willReadFrequently:true});x.font='12px HarGowPixel,"Noto Sans HK",sans-serif';x.fillText(s,1,13);
  const n=Math.max(1,Math.ceil(x.measureText(s).width)+2),d=x.getImageData(0,0,n,18).data,r=make(n*up+2*!!out*up,18*up+2*!!out*up),y=r.getContext('2d');
  const put=(ox,oy,k)=>{y.fillStyle=k;for(let j=0;j<18;j++)for(let i=0;i<n;i++)if(d[(j*n+i)*4+3]>110)y.fillRect((i+ox)*up,(j+oy)*up,up,up)};
  if(out){for(const[a,b]of[[0,0],[1,0],[2,0],[0,1],[2,1],[0,2],[1,2],[2,2]])put(a,b,out);put(1,1,c)}else put(0,0,c);
  return document.fonts?.check('12px HarGowPixel')?TX[id]=r:r;
}
/* a hanging neon sign: lettering, tube border and the halo it throws */
const NEON=['#ff4f5e','#ffd24a','#4fe0c0','#ff8fc7','#7fd0ff','#ff9a3d'];
function neon(s,c,c2,flat){
  const n=[...s],w=flat?n.length*13+7:20,h=flat?20:n.length*13+7;
  const face=on=>make(w,h,(x,r)=>{r(0,0,w,h,'#2a0f26');r(1,1,w-2,h-2,on?c2:'#5b3246');r(2,2,w-4,h-4,on?'#3b1230':'#2f1429');
    n.forEach((k,i)=>x.drawImage(text(k,on?c:'#7a4a5c'),flat?4+i*13:3,flat?1:2+i*13-1))});
  const halo=make(w+20,h+20,(x,r)=>{x.globalAlpha=.1;for(let i=0;i<4;i++)r(i*2.5,i*2.5+2,w+20-i*5,h+16-i*5,c2)});
  return{on:face(1),off:face(0),halo,w,h};
}
function sign(list,s,x,y,c,c2,flat){const n=neon(s,c,c2,flat);list.push({...n,x:I(x),y:I(y),q:rnd(0,60),bad:Math.random()<.22});return n}

/* ---------- street furniture ---------- */
const WARM=['#ffd88a','#ffb84f','#ffe9b0','#ff9d5c'];
function win(r,x,y,w,h,on,frame='#5a3340'){r(x-1,y-1,w+2,h+2,frame);r(x,y,w,h,on||'#2f3b56');if(on){r(x,y,w,2,'#fff3cf')}else r(x,y,w,1,'#4c5f80');r(x+(w>>1),y,1,h,frame);if(h>8)r(x,y+(h>>1),w,1,frame)}
function aircon(r,x,y){r(x,y,9,6,'#d9cdb8');r(x,y+5,9,1,'#8d7f74');r(x+1,y+1,5,3,'#9a8d84');r(x+7,y+1,1,2,'#6d5f5c');r(x+3,y+6,1,5,'#00000030')}
function laundry(list,x,y,n){for(let i=0;i<n;i++)list.push({x:x+i*7,y,c:pick(['#ff6b5e','#ffd24a','#fff3dc','#6fc7d8','#f7a1c4','#7ec98b','#4d74c9']),k:Math.floor(R()*3),q:R()*6})}
function tong(r,x,y,w,fl,col,right,F){ // one floor of a tong lau
  const [a,b,d]=col;r(x,y,w,fl,a);r(x,y,w,2,b);r(x,y+fl-2,w,2,d);r(right?x:x+w-2,y,2,fl,right?b:d);
  for(let q=x+5;q+11<=x+w-3;q+=17){const on=R()<.55?pick(WARM):0;win(r,q,y+6,11,fl-13,on,d);if(on&&R()<.4){r(q+3,y+fl-13,4,5,'#7a3440');r(q+4,y+fl-16,3,3,'#7a3440')}
    if(R()<.42)aircon(r,q+1,y+fl-8);else if(R()<.4){r(q-1,y+fl-7,13,1,d);for(let i=0;i<13;i+=2)r(q-1+i,y+fl-7,1,4,d);r(q+2,y+fl-10,3,3,'#4f9b57');r(q+7,y+fl-9,3,2,'#e85d75')}}
  if(R()<.45)laundry(F,x+(right?2:4),y+4,Math.min(4,(w-8)/7|0));
}
const TONG=[['#e9a07c','#f6bf98','#b56a58'],['#e8c27a','#f8dc9c','#b98a4c'],['#d98a86','#efaaa0','#a35a62'],['#8fb8a0','#b2d3b8','#5f8a7c'],['#c9a2b4','#e2bfca','#94708a']];

/* ---------- vehicles and beasts, each a sprite ---------- */
let SP={};
function sprites(){
  SP.tram=make(62,48,(x,r)=>{ // double-deck ding ding
    r(28,0,1,6,'#3a1a2c');r(24,0,10,1,'#3a1a2c');r(3,5,56,38,'#3a1a2c');r(4,6,54,36,'#0f7a55');r(4,6,54,3,'#f6e7c2');r(4,22,54,5,'#f6e7c2');r(4,38,54,2,'#0a5a40');
    for(let i=0;i<6;i++){r(7+i*8.4,10,6,10,'#ffe09a');r(7+i*8.4,10,6,2,'#fff6d8');r(7+i*8.4,28,6,8,'#ffd074')}
    [[8,15],[25,14],[42,15],[50,32]].forEach(([a,b],i)=>{r(a,b,4,5,['#c8323c','#3c5aa8','#7a3450','#e27a3a'][i]);r(a+1,b-3,3,3,'#f0b98c')});
    x.drawImage(text('筲箕灣','#c8161d'),13,18);r(4,42,54,2,'#2a1420');for(const a of[12,20,38,46]){r(a,42,6,5,'#2a1420');r(a+2,44,2,1,'#b9a594')}});
  SP.mini=make(46,28,(x,r)=>{r(1,4,44,19,'#3a1a2c');r(2,5,42,17,'#fff0c8');r(2,3,42,5,'#d4202a');r(2,17,42,2,'#e2c99a');for(let i=0;i<4;i++)r(4+i*8,9,6,7,'#6fc3cf');r(36,9,7,8,'#8fdbe0');r(12,-1,20,6,'#fff');r(12,0,20,5,'#fff8e0');r(14,1,3,3,'#c8161d');r(19,1,3,3,'#c8161d');r(24,1,3,3,'#c8161d');
    r(42,18,3,2,'#ffe27a');r(6,20,8,8,'#2a1420');r(33,20,8,8,'#2a1420');r(9,23,2,2,'#c9b8a8');r(36,23,2,2,'#c9b8a8')});
  SP.bus=make(74,46,(x,r)=>{r(1,1,72,40,'#3a1a2c');r(2,2,70,38,'#f6e7c2');r(2,18,70,5,'#2f62b8');r(2,34,70,6,'#2f62b8');r(2,2,70,2,'#fff8e6');for(let i=0;i<7;i++){r(4+i*9,7,8,9,'#51607c');r(5+i*9,8,6,7,i%3?'#ffe09a':'#8fdbe0');if(i<6){r(4+i*9,25,8,8,'#51607c');r(5+i*9,26,6,6,'#ffe09a')}}r(59,25,11,15,'#3a1a2c');r(60,26,9,13,'#8fdbe0');r(58,19,13,5,'#2a1420');r(60,20,3,2,'#ffd24a');r(65,20,4,2,'#ffd24a');r(12,17,34,7,'#dc2430');r(15,19,28,1,'#ffe27a');r(18,21,22,1,'#ffe27a');for(const a of[10,52]){r(a,37,11,8,'#2a1420');r(a+3,39,5,4,'#8d7f84')}});
  SP.taxi=make(38,19,(x,r)=>{r(9,2,17,8,'#3a1a2c');r(10,3,15,7,'#e9e2d0');r(11,4,6,5,'#6fc3cf');r(18,4,6,5,'#8fdbe0');r(15,0,6,3,'#ffd24a');r(1,8,36,8,'#3a1a2c');r(2,9,34,6,'#dc2430');r(2,9,34,1,'#ff6a5e');r(34,10,2,2,'#ffe27a');r(2,10,1,2,'#ff9d5c');r(16,10,6,4,'#c01822');r(6,12,7,7,'#2a1420');r(25,12,7,7,'#2a1420');r(8,14,3,3,'#c9b8a8');r(27,14,3,3,'#c9b8a8')});
  SP.ferry=make(94,38,(x,r)=>{ // Star Ferry: green hull, white upper deck
    r(44,0,8,9,'#2a1420');r(45,1,6,7,'#f5efdc');r(45,5,6,2,'#2a1420');r(14,8,66,2,'#0c6b4a');r(16,10,62,8,'#f8efd8');r(8,18,78,2,'#0c6b4a');r(10,20,74,8,'#f8efd8');
    for(let i=0;i<10;i++)r(19+i*6,11,4,5,i%3?'#ffcf74':'#51708a');for(let i=0;i<12;i++)r(12+i*6,21,4,5,i%4?'#ffb84f':'#51708a');
    r(1,28,92,3,'#1a9166');r(3,31,88,3,'#0c6b4a');r(7,34,80,3,'#084a36');r(24,28,46,1,'#f8efd8');r(18,3,1,5,'#3a1a2c');r(76,3,1,5,'#3a1a2c');r(77,3,5,3,'#dc2430')});
  SP.junk=make(56,56,(x,r)=>{const sail=(a,b,w,h,c,d)=>{for(let i=0;i<h;i++){const q=Math.sin(i/h*2.6)*w*.45;r(a-q*.5,b+i,w*.55+q,1,i%8===7?d:i%8<2?'#f0544c':c)}};
    r(30,0,2,46,'#4a2230');r(14,12,2,34,'#4a2230');r(46,16,1,28,'#4a2230');sail(31,3,22,40,'#d02a30','#8a1622');sail(13,14,15,28,'#d02a30','#8a1622');sail(46,18,10,22,'#c02430','#8a1622');
    r(2,43,52,3,'#a85a34');r(4,46,48,4,'#7c3a2a');r(9,50,38,3,'#582420');r(44,38,10,6,'#a85a34');r(47,40,3,3,'#ffd074')});
  SP.plane=make(86,30,(x,r)=>{ // a jumbo on finals to Kai Tak
    r(8,12,66,9,'#f8f0e0');r(74,13,5,7,'#f8f0e0');r(79,15,3,4,'#e2d2bc');r(8,18,70,3,'#d8c3b0');r(48,9,24,4,'#f8f0e0');r(6,14,3,4,'#f8f0e0');for(let i=0;i<14;i++)r(14+i*4,14,2,2,'#5a4a68');r(75,14,3,2,'#4a5a7a');
    for(let i=0;i<13;i++)r(3+i*.6,0+i,9-i*.35,1,'#0e7c66');r(5,3,4,3,'#f8f0e0');r(1,12,12,2,'#d8c3b0');for(let i=0;i<9;i++)r(30-i*1.6,19+i,20,1,i%2?'#cdb6a6':'#e2d2bc');r(37,22,8,4,'#9a8290');r(27,25,8,4,'#9a8290');r(68,21,1,5,'#4a3344');r(67,25,3,3,'#2a1420');r(44,21,1,6,'#4a3344');r(43,26,4,3,'#2a1420')});
  SP.dolphin=make(40,20,(x,r)=>{for(let i=0;i<32;i++){const t=i/31,h=Math.sin(Math.pow(t,.75)*3.1)*6+1;r(5+i,11-h*.9-Math.sin(t*3)*2,1,h*1.7,'#f79ab4');r(5+i,11+h*.3-Math.sin(t*3)*2,1,h*.45,'#ffd2d8')}r(36,10,4,2,'#f79ab4');r(18,1,4,4,'#e07a9a');r(20,0,2,2,'#e07a9a');r(1,7,4,3,'#e07a9a');r(0,12,4,3,'#e07a9a');r(3,9,4,4,'#f79ab4');r(17,14,3,4,'#e07a9a');r(31,8,1,2,'#3a1230')});
  SP.car=make(74,32,(x,r)=>{r(0,1,73,28,'#3a1a2c');r(1,2,71,26,'#f3e9da');r(1,2,71,4,'#d4202a');r(1,22,71,3,'#d4202a');for(const a of[4,30,56]){r(a,7,12,19,'#c9bcae');r(a+1,9,4,9,'#ffd98a');r(a+7,9,4,9,'#ffd98a')}for(const a of[18,44]){r(a,9,10,9,'#ffe09a');r(a+3,13,4,5,pick(['#4d74c9','#c8323c','#7a3450','#2f8a6a']));r(a+4,10,3,3,'#f0b98c')}r(4,29,8,3,'#2a1420');r(60,29,8,3,'#2a1420')});
  SP.lantern=make(22,30,(x,r)=>{r(8,0,6,2,'#ffd24a');for(let i=0;i<18;i++){const w=Math.sin((i+2)/21*3.14)*20;r(11-w/2,2+i,w,1,i%6===5?'#c01822':'#ff4a44');r(11-w/2+2,2+i,w*.25,1,'#ff9470')}r(7,20,8,2,'#ffd24a');x.drawImage(text('福','#ffe27a'),4,2);for(let i=0;i<4;i++)r(7+i*2,22,1,4+i%2*4,'#ffd24a')});
  SP.gold=make(14,9,(x,r)=>{r(4,2,8,5,'#ff7a2e');r(5,1,5,7,'#ff7a2e');r(6,6,4,1,'#ffd28a');r(10,3,1,1,'#2a1020');r(1,1,3,3,'#ffb04a');r(1,5,3,3,'#ffb04a');r(3,3,2,3,'#ff7a2e');r(6,0,3,1,'#ffb04a')});
  SP.pearl=make(26,26,(x,r)=>{for(let y=0;y<26;y++)for(let q=0;q<26;q++){const d=Math.hypot(q-12.5,y-12.5),e=Math.hypot(q-8,y-8);if(d<12.6)r(q,y,1,1,d>11.4?'#c98a5a':e<3?'#ffffff':e<8?'#fff6d6':e<13+(q+y)%2?'#ffe3a4':'#f7b978')}});
  SP.head=make(48,36,(x,r)=>{ // dragon, facing right
    r(6,10,30,18,'#c8161d');r(8,8,26,20,'#e83a30');r(30,14,14,8,'#e83a30');r(30,24,13,4,'#b01020');r(40,12,5,4,'#ffb04a');r(31,22,12,2,'#fff3dc');for(let i=0;i<4;i++)r(32+i*3,22,1,4,'#fff3dc');r(23,11,8,7,'#fff3dc');r(26,13,4,4,'#2a1020');r(22,8,9,3,'#ffd24a');
    for(let i=0;i<9;i++)r(16-i,8-i,4,1,'#ffd24a');r(6,2,2,5,'#ffd24a');for(let i=0;i<6;i++){r(0+i%2*2,9+i*4,10,3,i%2?'#ffb04a':'#ffd24a')}r(33,28,2,6,'#ffd24a');r(29,28,2,5,'#ffb04a');r(38,28,1,5,'#ffd24a')});
}

/* ---------- the dumpling ---------- */
const frames={};
function dumpling(mouth,shut,k){
  const id=mouth+shut+k;if(frames[id])return frames[id];
  return frames[id]=make(54,46,(x,r,c)=>{
    const cx=25,cy=24;
    for(let y=6;y<40;y++)for(let q=2;q<50;q++){
      const u=(q-cx)/20,v=(y-cy)/(y<cy?14:13),crown=y<13&&Math.hypot((q-cx+2.5+200*5)%5-2.5,(y-12.5)*.8)<2.7&&Math.abs(q-cx)<13;
      if(u*u+v*v<1||crown){const lo=(y-cy)/13+Math.abs(u)*.4,ch=(q+y)%2;
        r(q,y,1,1,lo>.95?'#e3a689':lo>.62+.12*ch?'#f6cdb2':y>20&&Math.abs(u)<.72&&lo>.12+.2*ch?'#ffc3a6':u>.55+.2*ch?'#fbe3cc':'#fffaf0')}}
    for(let i=-2;i<=2;i++)for(let y=0;y<9;y++)r(cx+i*5*(1+y*.045),9+y,1,1,'#ecbfa2');
    const im=x.getImageData(0,0,c.width,c.height),d=im.data,w=c.width,o=[];
    for(let y=1;y<c.height-1;y++)for(let q=1;q<w-1;q++){const p=(y*w+q)*4;if(!d[p+3]&&(d[p-1]||d[p+7]||d[p-w*4+3]||d[p+w*4+3]))o.push([q,y])}
    o.forEach(([q,y])=>r(q,y,1,1,'#5a1f33'));
    // little arms, swinging as it rides, or thrown up when it is thrilled
    const up=mouth==='wow',t=[0,1,2,1][k];for(const[q,d]of[[1,-1],[45,1]]){const y=up?15+t:mouth==='sad'?30:26+(d>0?t:2-t);r(q,y,5,7,'#5a1f33');r(q+1,y+1,3,5,'#fff3e2');r(q+1,y+(up?1:4),3,2,'#ffc3a6')}
    // the face: big shiny eyes, rosy cheeks
    if(shut)for(const a of[15,29]){r(a,23,1,1,'#3a1026');r(a+1,22,4,1,'#3a1026');r(a+5,23,1,1,'#3a1026')}
    else for(const a of[15,29]){r(a+1,18,4,9,'#3a1026');r(a,19,6,7,'#3a1026');r(a+1,19,2,3,'#fff');r(a+4,23,1,2,'#fff');r(a+1,25,3,1,'#8a3a5a')}
    if(mouth==='sad'){r(15,16,3,1,'#8a4a4a');r(18,15,3,1,'#8a4a4a');r(29,15,3,1,'#8a4a4a');r(32,16,3,1,'#8a4a4a');r(35,27,2,4,'#7fd0ff');r(35,27,1,1,'#fff')}
    r(9,27,5,3,'#ff9a8c');r(36,27,5,3,'#ff9a8c');r(10,27,2,1,'#ffc4b8');r(37,27,2,1,'#ffc4b8');
    if(mouth==='glad'){r(21,27,1,2,'#5a1f33');r(22,29,2,1,'#5a1f33');r(24,28,2,1,'#5a1f33');r(26,29,2,1,'#5a1f33');r(28,27,1,2,'#5a1f33')}
    if(mouth==='sad'){r(22,30,1,1,'#5a1f33');r(23,29,4,1,'#5a1f33');r(27,30,1,1,'#5a1f33')}
    if(mouth==='wow'){r(21,26,8,1,'#5a1f33');r(21,27,8,3,'#a8202c');r(22,30,6,1,'#a8202c');r(23,29,4,2,'#ff8a8a')}
    // it travels in its own bamboo steamer
    r(5,33,40,11,'#4a2438');r(6,34,38,9,'#d8a45c');r(6,34,38,2,'#f6d08a');r(6,38,38,1,'#a8703a');r(6,42,38,1,'#a8703a');for(let q=10;q<44;q+=7)r(q,36,1,6,'#bc8646');r(22,36,6,6,'#a8703a');r(23,36,4,6,'#f6d08a');
  });
}

/* ---------- the famous towers, standing behind the streets: x is the left edge, b the ground ---------- */
const lights=(r,x,y,w,h,dark,sx=4,sy=6,p=.55)=>{for(let j=y;j<y+h-3;j+=sy)for(let q=x;q<x+w-1;q+=sx)r(q,j,2,3,R()<p?pick(WARM):dark)};
const TOWER={
  ifc(r,x,b){const w=30;r(x,b-150,w,150,'#8fa3c0');r(x+3,b-164,w-6,14,'#9db2cc');r(x+6,b-172,w-12,8,'#afc4da');r(x,b-150,4,150,'#c4d6e6');r(x+w-3,b-164,3,164,'#62708f');lights(r,x+6,b-160,w-10,156,'#6f7f9f');for(let q=0;q<6;q++)r(x+5+q*4,b-177+Math.abs(q-2.5)*1.2,2,8,'#dbe8f2')},
  boc(r,x,b){const w=36,st=[150,126,102,78],q=w/4;for(let i=0;i<4;i++){r(x+i*q,b-st[i],q,st[i],i%2?'#48759a':'#5d8fb0');for(let k=0;k<q;k++)r(x+i*q+k,b-st[i]-q+k,1,q-k,'#a5dbe4')}
    for(let y=b;y>b-150;y-=36)for(let k=0;k<w;k++)for(const v of[y-k,y-w+k])if(b-v<st[Math.floor(k/q)])r(x+k,v,1,2,'#f4fbff');for(let i=0;i<4;i++)r(x+i*q,b-st[i],1,st[i],'#dff2f8');r(x+2,b-178,1,22,'#f4fbff');r(x+6,b-172,1,18,'#f4fbff')},
  hsbc(r,x,b){const w=48;r(x+6,b-112,w-12,112,'#8b8fa4');r(x,b-98,w,98,'#7b7f96');lights(r,x+4,b-94,w-7,92,'#5a5e78',4,5,.6);for(const y of[98,76,54,32]){r(x,b-y,w,2,'#dfe2ea');for(let k=0;k<12;k++){r(x+k,b-y+12-k,2,2,'#dfe2ea');r(x+w-2-k,b-y+12-k,2,2,'#dfe2ea');r(x+w/2-k,b-y+1+k,2,2,'#dfe2ea');r(x+w/2+k,b-y+1+k,2,2,'#dfe2ea')}}for(const q of[11,w-14])r(x+q,b-114,3,114,'#dfe2ea');
    r(x+15,b-126,18,11,'#fff');for(let k=0;k<5;k++){r(x+15,b-126+k,5-k,1,'#db0011');r(x+15,b-116-k,5-k,1,'#db0011');r(x+28+k,b-126+k,5-k,1,'#db0011');r(x+28+k,b-116-k,5-k,1,'#db0011');r(x+19+k,b-126+k,10-k*2,1,'#db0011');r(x+19+k,b-116-k,10-k*2,1,'#db0011')}r(x+20,b-138,2,12,'#dfe2ea');r(x+20,b-138,12,2,'#dfe2ea')},
  center(r,x,b){const w=26,c=['#ff6f91','#ffb84f','#ffe27a','#5fe0b0','#5fc0ff','#b48cff'];r(x,b-148,w,148,'#4a3a68');for(let y=b-144;y<b;y+=5)r(x+2,y,w-4,2,c[Math.floor((y-b+148)/25)%6]);r(x+w/2-6,b-156,12,8,'#6a5688');r(x+w/2,b-180,1,24,'#ffe9b0')},
  jardine(r,x,b){const w=34;r(x,b-108,w,108,'#ddcfc8');r(x+w-3,b-108,3,108,'#a8949c');for(let y=b-103;y<b-4;y+=8)for(let q=x+3;q<x+w-6;q+=7){r(q+1,y,3,5,'#6a5a78');r(q,y+1,5,3,R()<.5?'#ffcf74':'#6a5a78')}},
  hopewell(r,x,b){const w=36;for(let k=0;k<w;k++){const d=Math.abs(k-w/2)/(w/2);r(x+k,b-138,1,138,d>.8?'#8a5a68':k<w*.4?'#f0cdb0':'#d0a090')}for(let y=b-130;y<b;y+=6)for(let q=2;q<w-2;q+=3)r(x+q,y,2,3,R()<.55?pick(WARM):'#7a5668');r(x-2,b-142,w+4,5,'#f6dcc0');r(x+5,b-149,w-10,7,'#c89888')},
  plaza(r,x,b){const w=34;r(x,b-146,w,146,'#b98a58');r(x,b-146,5,146,'#f0c88a');r(x+w-4,b-146,4,146,'#7c5444');lights(r,x+7,b-142,w-12,138,'#8a6048');for(let k=0;k<16;k++)r(x+k,b-147-k,w-k*2,1,k%4<2?'#ffd24a':'#e0a040');r(x+w/2,b-188,1,26,'#fff3dc');for(let i=0;i<4;i++)r(x+w/2-2,b-184+i*5,5,3,['#ff5a5e','#ffd24a','#4fe0c0','#ff8fc7'][i])},
  hkcec(r,x,b){const w=110;r(x+6,b-34,w-12,34,'#8fb8c8');for(let q=8;q<w-8;q+=5)r(x+q,b-32,3,30,q%3?'#c8e8ee':'#ffd88a');for(let k=0;k<w;k++){const u=k/w,y=36+Math.sin(u*3.1416)*26-Math.abs(Math.sin(u*9.42))*6;r(x+k,b-y,1,8,'#f2eee8');r(x+k,b-y+7,1,2,'#a89ca8')}},
  wheel(r,x,b){const R0=33,cx=x+36,cy=b-46;for(let k=0;k<120;k++){const a=k/120*6.283;r(cx+Math.cos(a)*R0,cy+Math.sin(a)*R0,2,2,'#fff3dc')}for(let k=0;k<12;k++){const a=k/12*6.283;for(let j=3;j<R0;j+=3)r(cx+Math.cos(a)*j,cy+Math.sin(a)*j,1,1,'#e8d0c8');r(cx+Math.cos(a)*(R0+2)-2,cy+Math.sin(a)*(R0+2)-1,5,5,k%2?'#ffd24a':'#4fe0c0')}for(let k=0;k<46;k++){r(cx-k*.4,cy+k,2,1,'#fff3dc');r(cx+k*.4,cy+k,2,1,'#fff3dc')}},
  icc(r,x,b){const w=36;r(x,b-168,w,168,'#6d80a4');r(x+2,b-176,w-4,8,'#7f94b6');r(x,b-168,4,168,'#a8bcd4');r(x+w-3,b-172,3,172,'#4c5a7c');lights(r,x+6,b-170,w-10,166,'#56688c',4,5,.35);r(x+4,b-151,w-7,16,'#4c5a7c');ctxText(r,'香港',x+6,b-152)},
  ifc1(r,x,b){const w=26;r(x,b-112,w,112,'#9db0c8');r(x+3,b-120,w-6,8,'#b4c6d8');r(x,b-112,3,112,'#d4e2ee');r(x+w-3,b-112,3,112,'#6b7a98');lights(r,x+5,b-114,w-9,110,'#74849f');for(let q=0;q<5;q++)r(x+4+q*4,b-124,2,6,'#dbe8f2')},
  ckc(r,x,b){const w=32;r(x,b-140,w,140,'#51607c');r(x,b-140,3,140,'#90a4bc');r(x+w-3,b-140,3,140,'#38445e');r(x,b-142,w,3,'#c4d6e6');for(let y=b-134;y<b;y+=6)for(let q=x+5;q<x+w-4;q+=5)r(q,y,2,2,R()<.75?'#ffe9b0':'#8fb0d0')},
  lippo(r,x,b){for(const[o,h]of[[0,132],[21,118]]){const w=19;r(x+o+3,b-h,w-6,h,'#5a7890');lights(r,x+o+5,b-h+4,w-9,h-6,'#46607a',4,5,.4);for(let k=0;k<3;k++){const y=b-h+8+k*36;r(x+o,y,8,18,'#8fb8c8');r(x+o+w-8,y+14,8,18,'#8fb8c8');r(x+o,y,8,2,'#d4ecf0');r(x+o+w-8,y+14,8,2,'#d4ecf0');r(x+o,y+16,8,2,'#38546c');r(x+o+w-8,y+30,8,2,'#38546c')}r(x+o+4,b-h-4,w-8,4,'#8fb8c8')}},
  shuntak(r,x,b){for(const[o,h]of[[0,124],[34,124]]){r(x+o,b-h,24,h,'#5a4a68');lights(r,x+o+5,b-h+8,17,h-10,'#46385a',4,6,.5);for(const q of[0,21])r(x+o+q,b-h,3,h,'#e0322c');for(let y=0;y<h;y+=30){r(x+o,b-h+y,24,3,'#e0322c');for(let k=0;k<12;k++){r(x+o+k,b-h+y+k,2,2,'#f2584a');r(x+o+22-k,b-h+y+k,2,2,'#f2584a')}}}r(x,b-26,58,26,'#c8a8a0');r(x,b-28,58,3,'#e0322c')},
  exchange(r,x,b){for(const[o,h]of[[0,116],[20,108]]){for(let k=0;k<19;k++)r(x+o+k,b-h+Math.abs(k-9)*.5,1,h,k<5?'#f0b8b0':k>14?'#9a6470':'#d8989a');for(let y=b-h+8;y<b;y+=6)r(x+o+1,y,17,3,R()<.5?'#6f86a0':'#8fa8bc')}},
  culture(r,x,b){const w=64;for(let k=0;k<w;k++){const u=k/w,h=u<.42?52-u*70:22.6+(u-.42)*50;r(x+k,b-h,1,h,'#e8c8b0');r(x+k,b-h,1,2,'#fff0dc');if(k%4===0)r(x+k,b-h+3,1,h,'#d0a898')}for(let q=2;q<w;q+=7)r(x+q,b-12,4,12,'#7a4a58')},
  pen(r,x,b){const w=60;r(x+16,b-104,28,104,'#e8d8c4');r(x+16,b-104,3,104,'#fff6e4');lights(r,x+21,b-100,20,60,'#8a7888',4,5,.65);r(x+18,b-108,24,4,'#c8b4a4');r(x,b-46,w,46,'#f0e2cc');r(x,b-48,w,3,'#fff6e4');lights(r,x+3,b-43,w-4,40,'#8a7888',5,7,.7)},
  estate(r,x,b){const w=66;for(let i=0;i<3;i++){const h=112-i*9,k=x+i*22;r(k,b-h,20,h,['#e0a890','#d8c088','#98b8a8'][i]);r(k+17,b-h,3,h,'#8a5a68');for(let y=b-h+5;y<b;y+=6)for(let q=k+2;q<k+15;q+=5)r(q,y,3,4,R()<.6?pick(WARM):'#6a4a68');r(k+4,b-h-5,8,5,'#b88a80')}},
  clock(r,x,b){r(x,b-86,16,86,'#b8503c');r(x+12,b-86,4,86,'#7c3438');for(let y=b-80;y<b;y+=11)r(x,y,16,2,'#e8c8a8');r(x-2,b-88,20,3,'#e8c8a8');r(x+4,b-72,7,7,'#fff8e8');r(x+7,b-71,1,4,'#3a1a2c');r(x+7,b-68,3,1,'#3a1a2c');r(x+3,b-98,10,10,'#e8c8a8');for(let k=0;k<6;k++)r(x+3+k*.8,b-99-k,10-k*1.6,1,'#c8a088');r(x+7,b-112,1,8,'#e8c8a8')}
};
let ctxText=()=>{};
// which of them you see from each tram stop, left to right, and how wide each is
const SKYLINE=[
  'ifc ifc1 jardine hsbc boc ckc lippo wheel','shuntak center exchange ifc ifc1 jardine wheel hsbc','wheel ifc jardine center lippo hopewell plaza boc','plaza hkcec hopewell boc hsbc ckc lippo',
  'icc clock pen ifc boc hsbc center culture','icc clock boc plaza estate hkcec','estate boc hsbc ifc ifc1 center wheel','icc clock hsbc boc plaza hkcec ifc ifc1 center'].map(v=>v.split(' '));
// where the light-show beams leave: across from the left edge, and up from the ground
const TIP={ifc:[15,176],boc:[3,177],icc:[18,175],plaza:[17,187]};
const TW={ifc:30,ifc1:26,center:26,jardine:34,hsbc:48,boc:36,ckc:32,lippo:40,wheel:72,shuntak:58,exchange:39,hkcec:110,plaza:34,hopewell:36,icc:36,clock:16,culture:64,pen:60,estate:66};

/* ---------- hats, drawn to sit on the dumpling: same sprite origin, 16 pixels taller ---------- */
const HAT={
  cap(r){r(12,16,27,7,'#3a1a2c');r(13,17,25,5,'#24406e');r(13,17,25,1,'#4d74c9');r(12,22,28,4,'#3a1a2c');r(13,23,26,2,'#ffc94f');r(33,25,13,3,'#3a1a2c');r(34,25,11,2,'#24406e');r(23,18,5,4,'#ffe27a')},
  helmet(r){for(let y=0;y<13;y++){const w=Math.sqrt(1-((13-y)/13)**2)*17;r(25-w-1,12+y,w*2+2,1,'#3a1a2c');r(25-w,12+y,w*2,1,y?'#ffd24a':'#3a1a2c')}r(18,14,4,9,'#fff3b8');r(23,11,5,14,'#ffb02e');r(4,25,43,3,'#3a1a2c');r(5,25,41,2,'#ffd24a')},
  paper(r){r(9,13,33,14,'#3a1a2c');r(10,14,31,12,'#fffaf0');r(10,21,31,2,'#dc2430');r(10,24,31,1,'#d8c8b0');r(13,14,1,7,'#d8c8b0');r(37,14,1,7,'#d8c8b0')},
  hakka(r){r(1,20,49,5,'#3a1a2c');r(2,21,47,3,'#e8c27a');r(2,21,47,1,'#f8dc9c');for(let q=4;q<48;q+=5)r(q,22,2,1,'#b98a4c');r(16,17,19,4,'#3a1a2c');r(17,18,17,3,'#c9964e');for(let q=2;q<49;q+=2)r(q,25,1,6+(q%3),'#2a2438')},
  tile(r,x){r(15,4,21,24,'#3a1a2c');r(16,5,19,22,'#fffaf0');r(16,23,19,4,'#17a184');r(16,5,19,1,'#ffffff');x.drawImage(text('中','#dc2430'),19,6)},
  crown(r){r(10,20,31,7,'#3a1a2c');r(11,21,29,5,'#ffc94f');for(const q of[10,17,24,31,37]){r(q,12,5,9,'#3a1a2c');r(q+1,13,3,9,'#ffc94f');r(q+1,12,2,2,'#ff5a5e')}r(11,24,29,1,'#d8983a');r(23,21,4,3,'#4fe0c0')},
  santa(r){for(let y=0;y<15;y++){const w=3+y*.95;r(25-w-1,8+y,w*2+2,1,'#3a1a2c');r(25-w,8+y,w*2,1,y%7===5?'#b01622':'#dc2430')}r(9,22,33,6,'#3a1a2c');r(10,23,31,4,'#fff8ee');r(21,2,8,8,'#3a1a2c');r(22,3,6,6,'#fff8ee')},
  lion(r){r(7,10,37,18,'#3a1a2c');r(8,11,35,16,'#dc2430');r(8,11,35,2,'#ffc94f');for(let q=8;q<43;q+=4){r(q,8,3,3,'#fff8ee');r(q,25,3,3,'#fff8ee')}for(const q of[12,30]){r(q,15,9,8,'#fff8ee');r(q+2,16,5,6,'#3a1a2c');r(q+3,17,2,2,'#fff')}r(22,5,7,7,'#3a1a2c');r(23,6,5,5,'#17a184');r(23,18,5,5,'#ffc94f')},
  rabbit(r){for(const[q,k]of[[13,-1],[29,1]]){r(q,1,9,24,'#3a1a2c');r(q+1,2,7,22,'#fff8ee');r(q+3,5,3,17,'#ff9ab0')}r(10,23,31,4,'#3a1a2c');r(11,24,29,2,'#ffc94f')}
};
const hats={};const hatOf=id=>HAT[id]?hats[id]||(hats[id]=make(54,50,(x,r)=>HAT[id](r,x))):null;
let hat='';

/* ---------- the open-top tram ---------- */
let car;
function tramcar(){car=make(124,102,(x,r0)=>{const r=(a,b,w,h,c)=>r0(a,b+36,w,h,c);
  r(3,-26,60,40,'#3a1a2c');r(4,-25,58,38,'#0f7a55');r(4,-9,58,3,'#f6e7c2');r(4,8,58,4,'#0a5a40');r(4,-25,58,2,'#2fae84');
  for(let i=0;i<4;i++){r(7+i*14,-21,12,13,'#3a1a2c');r(8+i*14,-20,10,12,'#ffe09a');r(8+i*14,-20,10,3,'#fff6d8')}[[10,'#7a3450'],[39,'#dc2430']].forEach(([a,c])=>{r(a,-12,6,4,c);r(a+1,-16,4,4,'#f0b98c');r(a+1,-17,4,2,'#2a1420')});
  r(7,-5,52,12,'#c8161d');r(7,-5,52,1,'#ff7a5e');x.drawImage(text('涼茶','#fff3d2','#7a1426'),11,27);r(42,-3,1,8,'#ff7a5e');r(47,-2,8,6,'#6a3a24');r(46,-3,10,2,'#fff3dc');r(55,-1,2,3,'#fff3dc');
  r(1,-30,66,4,'#3a1a2c');r(2,-29,64,2,'#f6e7c2');r(26,-34,14,4,'#3a1a2c');
 
  r(62,0,56,3,'#3a1a2c');r(62,1,55,2,'#ffc94f');for(let a=66;a<118;a+=9)r(a,3,1,9,'#3a1a2c');r(6,11,112,2,'#3a1a2c'); // rail of the top deck
  r(3,12,118,42,'#3a1a2c');r(4,13,116,40,'#0f7a55');r(4,13,116,3,'#2fae84');r(4,31,116,4,'#f6e7c2');r(4,49,116,3,'#0a5a40');
  r(9,16,92,14,'#3a1a2c');                                                     // board that carries the answer
  for(let i=0;i<7;i++){r(9+i*13,36,10,12,'#3a1a2c');r(10+i*13,37,8,10,'#ffe09a');r(10+i*13,37,8,3,'#fff6d8')}
  [[12,'#c8323c'],[39,'#3c5aa8'],[64,'#7a3450']].forEach(([a,c])=>{r(a,43,5,4,c);r(a+1,40,3,3,'#f0b98c')});
  r(102,34,14,18,'#3a1a2c');r(103,35,12,16,'#8fdbe0');r(103,35,12,4,'#d6fbf4');r(105,43,5,8,'#2c4a7a');r(106,39,4,4,'#f0b98c');r(105,38,6,2,'#2a1420');
  r(104,17,13,12,'#fff8e6');x.drawImage(text('68','#c8161d'),104,50);r(119,44,3,4,'#ffe27a');r(119,50,4,3,'#3a1a2c');
  r(4,53,116,3,'#2a1420');r(12,56,42,5,'#2a1420');r(76,56,42,5,'#2a1420');r(8,46,1,1,'#fff')})}
function wheel(x,y,t){g.fillStyle='#2a1420';g.fillRect(x+1,y,10,12);g.fillRect(x,y+1,12,10);g.fillStyle='#8d7f84';g.fillRect(x+3,y+3,6,6);g.fillStyle='#2a1420';const a=t%3.14;g.fillRect(I(x+5.5+Math.cos(a)*2.5),I(y+5.5+Math.sin(a)*2.5),1,1);g.fillRect(I(x+5.5-Math.cos(a)*2.5),I(y+5.5-Math.sin(a)*2.5),1,1)}

/* ---------- people of the pavement, two steps each ---------- */
let folk=[];
function people(){
  const P=(hair,skin,top,leg,extra)=>[0,1].map(k=>make(20,26,(x,r)=>{const o='#3a1a2c';r(7,3,6,6,skin);r(6,2,8,3,hair);r(6,9,8,9,top);r(6,9,1,9,o);r(5,10,2,6,skin);r(13,10,2,6,skin);r(7,18,2+0,5-(k?1:0),leg);r(11,18,2,5-(k?0:1),leg);r(6+(k?1:0),23,3,1,o);r(11,23-(k?0:1),3,1,o);r(11,5,1,1,o);extra&&extra(r,k)}));
  folk=[P('#e8e0dc','#e0a07a','#ffffff','#4d5a8a',(r,k)=>{r(15,8+k,4,5,'#f0c070');r(15,13+k,1,3,'#a85a34')}),   // vest uncle with a fan
    P('#b9b0b4','#eab58e','#a84a7a','#3a2a4a',(r)=>{r(0,14,5,7,'#dc2430');r(0,14,5,2,'#fff');r(1,21,2,2,'#2a1420');r(3,11,2,3,'#8a8a94')}),  // granny with a trolley
    P('#2a1a24','#f0c09a','#ffffff','#f0c09a',(r)=>{r(6,14,8,5,'#5a86d8');r(3,9,3,7,'#dc2430')}),           // school pupil
    P('#2a1a24','#f0c09a','#3c4668','#2a2438',(r)=>{r(9,9,2,5,'#dc2430');r(14,15,4,4,'#7a4a34')}),          // office worker
    P('#3a2028','#c98a62','#ffd24a','#3c5aa8',(r)=>{r(0,1,20,2,'#ff6b8a');r(3,0,14,1,'#ff9ab0');r(9,1,1,3,'#3a1a2c')}), // umbrella
    P('#2a1a24','#f0c09a','#2f9a7a','#2a2438',(r)=>{r(14,9,5,2,'#fff3dc');r(15,8,3,1,'#ff8a3c')})];        // snack in hand
}

/* ---------- the street ---------- */
let roof=[],far,mid,midLit,front,skies,towers=[],crowd=[];
const MID=.42,FAR=.13;
function shopfront(r,x,b,w,name,c){
  r(x,b-26,w,26,'#5a2338');for(let q=0;q<w;q+=8){r(x+q,b-27,Math.min(4,w-q),7,c);if(q+4<w)r(x+q+4,b-27,Math.min(4,w-q-4),7,'#fff0d0')}r(x,b-20,w,1,'#3a1a2c');
  r(x+3,b-17,w-6,17,'#ffcf74');r(x+3,b-17,w-6,3,'#fff0b8');
  for(let q=x+5;q+6<x+w-14;q+=8){r(q,b-12,6,3,pick(['#dc2430','#0e8a6a','#ff8a3c','#fff']));r(q,b-6,6,5,pick(['#ffb04a','#c8323c','#4d74c9','#8a4a34','#7ec98b']));r(q,b-6,6,1,'#fff3dc')}
  r(x+w-14,b-15,9,15,'#7a3a44');r(x+w-13,b-14,7,9,'#8fdbe0');
}
function building(ctx,r,x,w,b,n,c,name,awn){
  for(let i=0;i<n;i++)tong(r,x,b-27-(i+1)*27,w,27,c,R()<.5,flaps);const t=b-27-n*27;
  r(x-1,t-3,w+2,3,c[2]);r(x-1,t-4,w+2,1,c[1]);if(R()<.6){r(x+6,t-13,9,10,'#a85a4c');r(x+6,t-13,9,2,'#d8866a')}for(let i=0;i<2;i++){const q=x+w-16+i*7;r(q,t-15+i*3,1,12-i*3,'#4a2438');r(q-3,t-15+i*3,7,1,'#4a2438');r(q-2,t-12+i*3,5,1,'#4a2438')}
  shopfront(r,x,b,w,name,awn||pick(['#0e8a6a','#dc2430','#3c5aa8','#d8733a']));
  if(name==='燒臘')geese(r,x,b,w);
  if(name){const im=text(name,'#fff3d2','#7a1426');const pw=Math.min(w-4,im.width+6);r(x+(w-pw)/2,b-41,pw,15,'#c8161d');r(x+(w-pw)/2,b-41,pw,1,'#ff7a5e');ctx.drawImage(im,I(x+(w-im.width)/2),b-44)}
}
function scaffold(r,x,b,w,h){for(let q=2;q<w;q+=13)for(let y=h-10;y>34;y-=26)if(R()<.45)for(let i=0;i<24;i+=2)r(x+q,b-y-i,12,1,'#3f9a6a');
  for(let q=0;q<=w;q+=9){r(x+q,b-h-6-R()*6,2,h+4,'#c9964e');r(x+q,b-h-4,1,h,'#f0c47a')}for(let y=30;y<=h;y+=13){r(x-3,b-y,w+7,2,'#c9964e');r(x-3,b-y,w+7,1,'#f0c47a');for(let q=0;q<=w;q+=9)r(x+q,b-y,2,2,'#3a1a2c')}for(let i=0;i<h-30;i++)r(x+(i*.6)%w,b-30-i,2,1,'#e0ac60')}
function geese(r,x,b,w){r(x+3,b-17,w-18,17,'#ffe09a');r(x+3,b-16,w-18,1,'#3a1a2c');for(let q=x+6;q<x+w-20;q+=9){const k=R()<.6;if(k){r(q+2,b-16,1,4,'#7a2a14');r(q+1,b-13,5,8,'#a8401c');r(q+1,b-12,2,5,'#e08a3c');r(q+2,b-5,1,2,'#7a2a14')}else{r(q+1,b-15,4,11,'#c8301c');r(q+1,b-15,1,11,'#ff7a4a')}}r(x+3,b-3,w-18,3,'#8a4a34')}
function pawn(x,y,on){const c=on?'#ff5a5e':'#7a3444',d=on?'#5affb0':'#2f6a54';if(on){g.globalAlpha=.16;box(x-19,y-4,38,44,'#ff5a5e');g.globalAlpha=1}box(x-1,y-6,2,6,'#3a1a2c');
  for(let i=-13;i<=13;i++){const a=Math.abs(i),t=a<4?0:a<9?2:5-(a-9),u=a<5?13:a<10?11-(a-5)*.6:9;box(x+i,y+t,1,u-t,'#3a1a2c');box(x+i,y+t,1,1,d);box(x+i,y+u-1,1,1,d)}
  for(let k=-11;k<=11;k++){const q=Math.round(Math.sqrt(125-k*k));box(x-q,y+24+k,q*2,1,'#3a1a2c');box(x-q,y+24+k,2,1,c);box(x+q-2,y+24+k,2,1,c)}g.drawImage(text('押',on?'#ffe27a':'#8a6a5c'),x-6,y+15)}
function glass(r,x,w,b,h,a,l,d){r(x,b-h,w,h,a);r(x,b-h,3,h,l);r(x+w-2,b-h,2,h,d);for(let y=b-h+5;y<b-24;y+=7)for(let q=x+6;q<x+w-6;q+=7){const o=R()<.5;r(q,y,5,4,o?pick(WARM):d);if(!o)r(q,y,2,1,l)}r(x,b-22,w,22,d);r(x+4,b-19,w-8,19,'#ffe9b0');for(let q=x+8;q<x+w-8;q+=11)r(q,b-19,1,19,d);r(x+w/2-6,b-14,12,14,'#8fdbe0')}
function tree(r,x,b,h,c1='#4f9b57',c2='#7ec26a'){r(x-2,b-h*.5,4,h*.5,'#7c4a34');for(let i=0;i<26;i++){const a=R()*6.3,d=R()*h*.36;r(x+Math.cos(a)*d-5,b-h*.7+Math.sin(a)*d*.7-4,11,8,i%3?c1:'#3d8050')}for(let i=0;i<9;i++)r(x-h*.25+R()*h*.4,b-h*.95+R()*h*.3,6,3,c2)}
function neonAt(s,x,up,c,c2,flat){sign(signs,s,x,-up,c,c2,flat)}
function town(){
  seed=31;const open=[];const L=I(END+W+260);
  front=make(L,FH,(ctx,r)=>{
    const b=FH;let x=0;const at=k=>x=I(k*LEG);
    const T=(w,n,c,name,awn)=>{building(ctx,r,x,w,b,Math.ceil(n/2),TONG[c],name,awn);x+=w+1}; // low enough to keep the skyline in view
    const HB=(w,...boats)=>{open.push([x,x+w]);r(x,b-22,w,22,'#1f9a92');r(x,b-22,w,1,'#8fe0cc');for(let i=0;i<w/8;i++)r(x+R()*(w-12),b-20+R()*13,10,1,pick(['#8fe0cc','#ffc98a','#4fc0b0']));boats.forEach((n,i)=>{const q=SP[n];ctx.drawImage(q,I(x+w*(i+.5)/boats.length-q.width/2),b-14-q.height+4)});r(x,b-6,w,6,'#c98a68');r(x,b-13,w,2,'#5a2a3c');for(let q=x+3;q<x+w;q+=16)r(q,b-12,2,8,'#5a2a3c');for(let q=x+22;q<x+w-8;q+=74){r(q,b-44,2,40,'#3a1a2c');r(q-4,b-46,10,3,'#3a1a2c');strips.push({lamp:1,x:q+1,up:43,q:R()*6})}x+=w+2};
    const gap=w=>{x+=w};
    // 0 Kennedy Town: the old praya, wall trees and a bing sutt
    r(0,b-20,150,20,'#1f9a92');for(let i=0;i<16;i++)r(R()*140,b-18+R()*14,10,1,'#8fe0cc');ctx.drawImage(SP.junk,56,b-66);r(0,b-6,150,6,'#c98a68');for(let q=6;q<150;q+=16)r(q,b-12,2,8,'#5a2a3c');r(0,b-13,150,2,'#5a2a3c');
    x=150;T(58,3,1,'士多');T(66,4,0,'冰室','#0e8a6a');
    r(x,b-58,118,58,'#a8785a');for(let y=0;y<58;y+=9)for(let q=(y/9%2)*7;q<118;q+=15)r(x+q,b-58+y,14,8,pick(['#b98a68','#c89a74','#a87458']));for(const q of[24,70,100]){tree(r,x+q,b-50,64);for(let i=0;i<9;i++)r(x+q-12+i*3,b-56,1,14+R()*34,'#6a4434')}x+=120;
    T(62,4,3,'理髮');T(54,3,2,'報紙');T(74,4,1,'茶餐廳','#dc2430');T(56,5,4,'五金');T(60,4,0,'糖水');T(66,3,2,'藥房','#0e8a6a');T(LEG-x-2,4,3,'士多');
    // 1 Sheung Wan: dried seafood and Western Market
    at(1);T(64,4,2,'海味','#d8733a');HB(150,'ferry');T(70,5,0,'海味','#0e8a6a');
    {const w=150;r(x,b-92,w,92,'#b8443a');for(let y=0;y<92;y+=5)r(x,b-92+y,w,1,'#a03630');r(x,b-94,w,4,'#f0dcc0');r(x,b-50,w,3,'#f0dcc0');for(const q of[0,w-26]){r(x+q,b-108,26,108,'#c8544a');r(x+q-1,b-112,28,4,'#f0dcc0');for(let i=0;i<8;i++)r(x+q+13-i*1.7,b-120+i,i*3.4+1,1,'#7a3a44');for(let y=0;y<108;y+=10)r(x+q,b-108+y,3,5,'#f0dcc0'),r(x+q+23,b-108+y,3,5,'#f0dcc0')}
      for(let q=32;q<w-36;q+=18){for(const[y,h]of[[84,28],[42,36]]){r(x+q,b-y,12,h,'#f0dcc0');r(x+q+1,b-y+2,10,h-2,y<50?'#ffcf74':'#51405a');r(x+q+5,b-y+2,1,h-2,'#f0dcc0')}}for(const q of[6,w-20])for(const y of[96,70,34]){r(x+q,b-y,14,18,'#f0dcc0');r(x+q+2,b-y+2,10,16,'#ffcf74')}ctx.drawImage(text('西港城','#fff3d2','#7a1426'),x+54,b-112);r(x+48,b-95,56,1,'#7a1426');x+=w+2}
    T(60,4,4,'藥材');scaffold(r,x-61,b,60,78);T(66,4,1,'海味','#3c5aa8');T(72,5,0,'蓮香');T(56,3,3,'茶莊');HB(2*LEG-x-2,'junk');
    // 2 Central: the banks
    at(2);HB(124,'ferry');
    {const w=118;r(x,b-150,w,150,'#8d8a9c');r(x+10,b-164,w-20,14,'#75728a');for(const y of[146,108,70]){for(let i=0;i<w/2;i++){r(x+i,b-y+i*.42,1,3,'#e6e0e6');r(x+w-1-i,b-y+i*.42,1,3,'#e6e0e6')}}for(let y=0;y<17;y++)for(let q=8;q<w-8;q+=8)if(R()<.7)r(x+q,b-140+y*7,6,4,pick(WARM));for(const q of[0,28,w-32,w-4])r(x+q,b-150,4,150,'#c9c4d0');r(x+34,b-162,50,14,'#fff');r(x+52,b-162,14,14,'#dc2430');for(let i=0;i<7;i++){r(x+34+i,b-162+i,1,14-i*2,'#dc2430');r(x+83-i,b-162+i,1,14-i*2,'#dc2430')}r(x+4,b-22,w-8,22,'#ffe9b0');
      for(const q of[14,w-34]){r(x+q,b-7,20,7,'#8d7f84');r(x+q+2,b-13,14,7,'#d8a04a');r(x+q+12,b-19,8,9,'#e8b45a');r(x+q+17,b-16,2,2,'#3a1a2c');r(x+q+10,b-18,3,8,'#b87a34')}x+=w+3}
    {const w=128;r(x,b-62,w,62,'#e6d3bc');r(x,b-64,w,4,'#fff0dc');for(let q=5;q<w-6;q+=13){r(x+q,b-56,5,56,'#fff0dc');r(x+q+7,b-50,5,20,'#7a6a80');r(x+q+6,b-24,7,24,'#a8806a')}for(let y=0;y<22;y++){const k=Math.sqrt(1-((22-y)/22)**2)*21;r(x+w/2-k,b-90+y,k*2,1,'#8a9ab0');r(x+w/2-k,b-90+y,k*.6,1,'#b4c4d0')}r(x+w/2-22,b-70,44,7,'#fff0dc');r(x+w/2,b-102,1,12,'#fff');for(let i=0;i<18;i++)r(x+w/2-18+i,b-64-i*.5,36-i*2+0,1,'#d8c0a4');x+=w+3}
    {const w=74;for(let i=0;i<4;i++){const k=x+i*18.5,h=184-i*34;r(k,b-h,19,h,i%2?'#4a7d98':'#5c96ac');for(let y=0;y<16;y++)r(k+y*1.15,b-h-16+y,19-y*1.15,1,'#9fd6dc')}for(let y=b-10;y>b-190;y-=36)for(let i=0;i<w;i++){const top=b-184+Math.floor(i/18.5)*34;if(y-i*.48>top)r(x+i,y-i*.48,2,1,'#fff');if(y-36+i*.48>top)r(x+i,y-36+i*.48,2,1,'#fff')}r(x,b-20,w,20,'#cfc4c0');r(x+28,b-17,18,17,'#ffe9b0');x+=w+3}
    TOWER.ckc(r,x+4,b-14);r(x,b-18,40,18,'#cfc4c0');r(x+12,b-15,16,15,'#ffe9b0');x+=44;
    {const w=70;r(x,b-128,w,128,'#d8c8bc');for(let y=0;y<13;y++)for(let i=0;i<7;i++){r(x+5+i*9,b-122+y*8,6,6,'#8a7a8a');r(x+6+i*9,b-121+y*8,4,4,R()<.6?'#ffcf74':'#51607c')}r(x,b-18,w,18,'#7a6a78');r(x+22,b-15,26,15,'#ffe9b0');x+=w+3}
    TOWER.lippo(r,x+4,b-14);r(x,b-18,48,18,'#cfc4c0');r(x+16,b-15,16,15,'#ffe9b0');x+=52;T(66,4,1,'金行','#dc2430');scaffold(r,x-67,b,66,78);T(64,5,2,'餅店');HB(3*LEG-x-2,'junk');
    // 3 Wan Chai
    at(3);T(70,5,2,'燒臘','#dc2430');HB(170,'junk');
    {const w=108;r(x,b-108,w,108,'#2f74b8');for(let f=0;f<3;f++){const y=b-104+f*28;r(x,y,w,2,'#5a9ad8');for(let q=5;q<w-10;q+=17){win(r,x+q,y+5,11,13,R()<.6?pick(WARM):0,'#f0e6d0')}r(x,y+20,w,1,'#f0e6d0');for(let q=0;q<w;q+=4)r(x+q,y+20,1,6,'#1d4f86')}r(x-1,b-111,w+2,3,'#1d4f86');r(x,b-22,w,22,'#1d4f86');for(let q=6;q<w-12;q+=20){r(x+q,b-19,15,19,'#ffcf74');r(x+q+7,b-19,1,19,'#7a4a34')}ctx.drawImage(text('藍屋','#fff3d2','#123a68'),x+40,b-40);laundry(flaps,x+20,b-78,5);x+=w+2}
    {const w=96;r(x,b-92,w,92,'#f0e0c4');for(let f=0;f<2;f++){r(x,b-90+f*30,w,24,'#7a5a54');for(let q=0;q<w;q+=16)r(x+q,b-90+f*30,4,24,'#fff3dc');r(x,b-70+f*30,w,7,'#0e7c66');for(let q=2;q<w;q+=4)r(x+q,b-70+f*30,1,7,'#fff3dc')}r(x,b-94,w,4,'#fff3dc');r(x,b-30,w,30,'#5a3a40');for(let q=0;q<w;q+=16)r(x+q,b-30,4,30,'#fff3dc');r(x+38,b-26,24,26,'#c8161d');strips.push({pawn:1,x:x-6,up:112,q:0});strips.push({pawn:1,x:1.5*LEG,up:118,q:2});ctx.drawImage(text('和昌大押','#c8161d','#fff3dc'),x+18,b-48);x+=w+2}
    T(64,5,4,'酒吧');T(60,4,1,'桌球');T(68,4,0,'夜總會','#d8733a');T(70,3,2,'車仔麵','#0e8a6a');T(4*LEG-x-2,4,1,'花店');
    // 4 Causeway Bay: the big screen, then Victoria Park
    at(4);{const w=140;r(x,b-160,w,160,'#e8dcd0');r(x,b-160,4,160,'#fff');for(let q=8;q<w;q+=12)r(x+q,b-160,1,60,'#c9b8b0');r(x+12,b-150,w-24,54,'#3a1a2c');strips.push({screen:1,x:x+14,up:148,w:w-28,h:50});r(x+34,b-92,72,17,'#c8161d');ctx.drawImage(text('崇光百貨','#fff','#8a0f1c'),x+42,b-94);r(x,b-72,w,3,'#c9b8b0');for(let q=6;q<w-14;q+=19){r(x+q,b-66,15,30,'#ffcf74');r(x+q+4,b-56,6,20,pick(['#dc2430','#3c5aa8','#7a3450','#0e8a6a']));r(x+q+5,b-61,4,5,'#f0b98c')}r(x,b-28,w,28,'#8a7a80');r(x+8,b-24,w-16,24,'#fff0c8');x+=w+3}
    HB(170,'junk','junk');T(70,5,2,'波鞋');T(64,5,0,'奶茶','#0e8a6a');T(62,4,1,'化妝');T(66,5,4,'唱片');
    {const w=5*LEG-x-2;r(x,b-9,w,9,'#7ec26a');r(x,b-9,w,2,'#a8dc84');r(x,b-30,w,21,'#5aa860');for(let q=14;q<w;q+=34)tree(r,x+q,b-5,52+R()*22);for(let q=0;q<w;q+=9)r(x+q,b-14,1,10,'#3a5a4a');r(x,b-15,w,1,'#3a5a4a');r(x+w/2-30,b-26,60,15,'#0e7c66');ctx.drawImage(text('維園','#fff3d2'),x+w/2-13,b-28)}
    // 5 North Point: the tram runs through the market, past the opera house
    at(5);HB(130,'ferry');for(let i=0;i<4;i++){const c=['#dc2430','#0e8a6a','#3c5aa8','#d8733a','#c8161d'][i];building(ctx,r,x,56,b,2+i%2,TONG[(i+2)%5],['豬肉','鮮魚','生果','乾貨','蔬菜'][i],c);r(x+2,b-13,50,3,'#a85a34');for(let q=4;q<48;q+=6){r(x+q,b-17,5,4,['#ff8a3c','#7ec26a','#dc2430','#ffd24a','#f7a1c4'][(q/6+i)%5|0]);r(x+q+1,b-18,3,1,'#fff3dc')}r(x+2,b-10,50,10,c);strips.push({lamp:1,x:x+27,up:32,q:R()*6});x+=57}
    {const w=140;r(x,b-118,w,118,'#d8a878');r(x,b-118,w,3,'#ffd8a8');for(let q=6;q<w;q+=12)r(x+q,b-115,3,42,'#b88058');r(x+10,b-76,w-20,34,'#7a1426');r(x+12,b-74,w-24,30,'#fff3d2');ctx.drawImage(text('新光戲院','#c8161d',0,2),x+16,b-78);r(x+4,b-40,w-8,16,'#dc2430');for(let q=7;q<w-8;q+=6)r(x+q,b-26,3,2,'#ffe27a');for(let i=0;i<4;i++){r(x+12+i*31,b-22,22,22,['#7a3450','#0e7c66','#3c5aa8','#d8733a'][i]);r(x+19+i*31,b-17,8,8,'#fff3dc');r(x+17+i*31,b-20,12,4,'#ffd24a');r(x+20+i*31,b-13,2,2,'#dc2430');r(x+25+i*31,b-13,2,2,'#dc2430');r(x+18+i*31,b-9,10,9,'#dc2430')}x+=w+2}
    T(64,5,3,'餃子');scaffold(r,x-65,b,64,96);T(60,4,0,'上海');T(70,5,1,'潮州','#dc2430');HB(6*LEG-x-2,'junk');
    // 6 Quarry Bay: the Monster Building, then on to the shipyards' end
    at(6);T(60,4,0,'書店');HB(160,'ferry');{const w=200;r(x,b-FH,w,FH,'#b8806a');for(let y=0;y<FH-24;y+=12)for(let q=0;q<w;q+=13){const c=pick(['#c89078','#a8705c','#d8a88a','#8fa89a','#b87868','#d8b878']);r(x+q,b-FH+y,12,11,c);r(x+q,b-FH+y,12,1,'#f0c8a4');r(x+q+2,b-FH+y+3,8,6,R()<.5?pick(WARM):'#3a2a4a');r(x+q+6,b-FH+y+3,1,6,'#6a3a44');if(R()<.18)aircon(r,x+q+2,b-FH+y+7)}for(const q of[50,148]){r(x+q,b-FH,5,FH-24,'#5a2a3c')}for(let i=0;i<4;i++)laundry(flaps,x+10+i*50,b-150+R()*90,4);for(let q=0;q<w;q+=50)shopfront(r,x+q,b,49,'',pick(['#0e8a6a','#dc2430','#3c5aa8']));x+=w+2}
    T(66,5,2,'酒樓','#dc2430');
    {const w=118;r(x,b-46,w,46,'#c8161d');for(let q=8;q<w;q+=25){r(x+q,b-46,6,46,'#e83a30');r(x+q,b-46,2,46,'#ff7a5e');r(x+q-2,b-4,10,4,'#ffc94f')}r(x+44,b-34,30,34,'#5a1426');r(x+48,b-22,22,14,'#ffc94f');r(x+55,b-30,8,10,'#f0b98c');r(x+53,b-34,12,4,'#ffe27a');for(const[y,k]of[[46,0],[68,16]]){for(let i=0;i<12;i++)r(x-8+k+i*1.2,b-y-12+i,w+16-k*2-i*2.4+0,1,i%3===2?'#0a6a52':'#17a184');for(let a=k;a<w-k;a+=6)r(x+a,b-y-10,1,10,'#0a6a52');r(x-10+k,b-y-15,6,3,'#ffc94f');r(x+w+4-k,b-y-15,6,3,'#ffc94f');r(x-6+k,b-y-13,w+12-k*2,2,'#ffc94f')}r(x+16,b-56,w-32,2,'#dc2430');ctx.drawImage(text('天后古廟','#ffe27a','#5a1426'),x+32,b-50);for(const q of[20,w-20])strips.push({lamp:2,x:x+q,up:44,q:R()*6});steam.push({x:x+59,up:6});x+=w+10}
    T(60,4,0,'魚蛋','#0e8a6a');T(Math.max(40,7*LEG-x-60),4,4,'海鮮','#d8733a');
    // 7 Shau Kei Wan: boats at sunrise and the end of the line
    x=I(7*LEG)-40;r(x,b-26,L-x,26,'#d8806a');r(x,b-26,L-x,2,'#ffd8a0');for(let i=0;i<40;i++)r(x+R()*(L-x),b-23+R()*18,12,1,pick(['#ffc98a','#ff9a78','#fff0c8']));for(let i=0;i<4;i++)ctx.drawImage(i%2?SP.junk:SP.ferry,x+70+i*96,b-(i%2?70:50));r(x,b-6,L-x,6,'#c98a68');for(let q=x;q<L;q+=16)r(q,b-12,2,8,'#5a2a3c');r(x,b-13,L-x,2,'#5a2a3c');
  });
  // how tall the street is at each step, to know what it hides
  {const d=front.getContext('2d').getImageData(0,0,front.width,FH).data;roof=Array.from({length:front.width},(_,x)=>{let y=0;while(y<FH&&d[(y*front.width+x)*4+3]<200)y++;return FH-y})}
  // the hanging signs
  const N=[['冰室',.24,96],['大押',.62,120],['藥房',.9,104],['海味',1.08,120],['燕窩',1.2,96],['蓮香樓',1.66,132],['珠寶',2.86,118],['麻雀',3.04,126],['夜總會',3.13,140],['桌球',3.5,120],['酒吧',3.42,146],['卡拉',3.62,136],['車仔麵',3.72,132],['時裝',4.3,140],['電器',4.42,120],['遊戲機',4.6,138],['上海理髮',5.02,140],['酒樓',5.2,124],['財務',5.56,126],['潮州',5.72,138],['酒家',6.36,126],['火鍋',6.44,142],['海鮮',6.8,124]];
  N.filter(([,k])=>!open.some(([p,q])=>k*LEG+22>p&&k*LEG-4<q)).forEach(([s,k,u],i)=>neonAt(s,k*LEG,u*.74,['#fff0a8','#ffffff','#ffe27a','#d8fff0','#ffd0e4'][i%5],NEON[i%6]));
  flaps.forEach(f=>f.up=FH-f.y);flaps.sort((a,b)=>a.x-b.x);
  const LM=[];SKYLINE.forEach((v,k)=>{let x=I(k*LEG*MID)+4;const end=k<7?I((k+1)*LEG*MID):1e9;for(const n of v){if(x+TW[n]>end+6)continue;LM.push({n,w:TW[n],x});x+=TW[n]+4+I(R()*4)}});towers=LM;
  mid=make(I(END*MID+W+20),190,(x,r)=>{ctxText=(q,t,a,b)=>x.drawImage(text(t,'#fff3dc'),I(a),I(b));for(const t of LM)TOWER[t.n](r,t.x,190);
    // the low roofs along the water
    for(let a=-4;a<END*MID+W+20;){const w=16+R()*22|0,h=5+R()*9|0;r(a,190-h,w,h,'#7c3454');r(a,190-h,w,2,'#b0607a');for(let q=a+3;q<a+w-3;q+=5)if(R()<.6)r(q,190-h+4,2,3,pick(WARM));a+=w+(R()*5|0)}});
  // the same skyline with only its lights on, laid over the night so the windows and signs stay bright
  midLit=make(mid.width,mid.height,x=>{const d=mid.getContext('2d').getImageData(0,0,mid.width,mid.height),p=d.data;for(let i=0;i<p.length;i+=4)if(!(p[i+3]&&(Math.max(p[i],p[i+1],p[i+2])>222&&(Math.min(p[i],p[i+1],p[i+2])<190||p[i]>240)||p[i]===219&&p[i+2]===17)))p[i+3]=0;
    const t=make(mid.width,mid.height,q=>q.putImageData(d,0,0));x.globalAlpha=.16;for(const[a,b]of[[1,0],[-1,0],[0,1],[0,-1]])x.drawImage(t,a,b);x.globalAlpha=1;x.drawImage(t,0,0)});
  far=make(I(END*FAR+W+20),150,(x,r,c)=>{const n=c.width;for(let a=0;a<n;a++){const h=62+Math.sin(a/70)*20+Math.sin(a/23)*7+Math.sin(a/9)*2;r(a,150-h,1,h,'#a83c5c');r(a,150-h,1,2,'#d8606a')}r(n*.3,58,22,3,'#7f2f55');r(n*.3+4,61,14,6,'#7f2f55');r(n*.3+9,66,4,14,'#7f2f55');
    // Lion Rock over Kowloon, and the Big Buddha on Lantau
    {const p=n*.62,P=[[0,0],[10,14],[20,34],[26,50],[34,52],[40,46],[48,44],[74,42],[84,34],[92,36],[104,18],[120,0]];for(let i=1;i<P.length;i++)for(let k=P[i-1][0];k<P[i][0];k++){const u=(k-P[i-1][0])/(P[i][0]-P[i-1][0]),h=70+P[i-1][1]+(P[i][1]-P[i-1][1])*u;r(p+k,150-h,1,h,'#93375c');r(p+k,150-h,1,3,'#e07a70');if(k%7===0)r(p+k,156-h,2,9,'#7f2f55')}}
    {const p=n*.13;for(let k=-34;k<34;k++){const h=84-Math.abs(k)*.7;r(p+k,150-h,1,h,'#93375c');r(p+k,150-h,1,2,'#d8606a')}r(p-9,60,18,6,'#c88a5a');r(p-7,53,14,8,'#d8a068');r(p-5,46,10,8,'#d8a068');r(p-3,40,6,7,'#e8b87c');r(p-1,38,3,3,'#c88a5a');r(p-10,56,4,4,'#d8a068');r(p+6,49,3,5,'#e8b87c')}
    for(let a=0;a<n;a+=9+R()*9){const h=16+R()*30;r(a,150-h,8,h,'#8c3560');for(let y=150-h+3;y<148;y+=5)if(R()<.5)r(a+2+(R()*2|0)*3,y,1,2,'#ffc878')}});
  skies=[[[0,'#6a1f4c'],[.25,'#b8324a'],[.5,'#ee6238'],[.75,'#ffa648'],[1,'#ffdf90']],[[0,'#3a1a4c'],[.35,'#7a2a5c'],[.65,'#c84a5a'],[1,'#ff9a58']],[[0,'#24143c'],[.4,'#4a2058'],[.75,'#8a305e'],[1,'#d8584e']],[[0,'#5a3a7c'],[.3,'#c8607c'],[.6,'#ff9a6c'],[1,'#fff0b0']]].map((s,i)=>make(W,G,(x,r)=>{dither(x,W,0,G,s);
    if(i===0||i===3){const sx=I(W*(i?.62:.74)),sy=G-(i?96:112);for(let y=-22;y<=22;y++){const q=Math.sqrt(500-y*y)|0;if(y<4||y%5)r(sx-q,sy+y,q*2,1,y<-6?'#fff6d0':'#ffe58a')}}else{for(let j=0;j<46;j++)r(R()*W,R()*G*.6,1,1,j%4?'#ffd8a8':'#fff');if(i===2){const m=I(W*.78);for(let y=-11;y<=11;y++){const q=Math.sqrt(125-y*y)|0;r(m-q,34+y,q*2,1,'#fff0c0')}r(m-5,30,4,3,'#ffd890');r(m+2,36,3,3,'#ffd890')}}
    for(let j=0;j<8;j++){const a=R()*W,b=G*.1+R()*G*.4,l=18+R()*40;r(a,b,l,2,i===3?'#ffd0b0':i===0?'#ff9d6e':'#8a3a68');r(a+6,b-2,l*.6,2,i===3?'#fff0d0':i===0?'#ffbf8c':'#a84a70')}}));
  crowd=[];for(let i=0;i<78;i++)crowd.push({x:R()*(END+W),v:(R()<.5?-1:1)*(4+R()*8),t:R()*6|0,q:R()*9});
}

/* ---------- state ---------- */
let home=true,at=0,vel=0,move=null,rock=0,rockV=0,shake=0,nod=0,panic=false,sadT=0,joyT=0,blink=2,last=0,ready=false,wipe=0,turn=0,flip=0,plate='',plateIm=null,nextPlate='',hop=0,hopV=0,marks=[],onMove=()=>{},onPass=()=>{};
const parts=[];
function size(){
  S=innerWidth<700||innerHeight<520?2:innerWidth>1500?4:3;W=Math.ceil(innerWidth/S);H=Math.ceil(innerHeight/S);G=H-(W<260?44:42);cv.width=W;cv.height=H;cv.style.width=W*S+'px';cv.style.height=H*S+'px';g.imageSmoothingEnabled=false;
  signs=[];strips=[];lit=[];flaps=[];steam=[];for(const k in frames)delete frames[k];for(const k in hats)delete hats[k];sprites();tramcar();people();town();setPlate(plate||'叮叮',true);ready=true;
}
function setPlate(s,now){if(now){plate=s;plateIm=text(s,'#ffd24a');flip=0}else{nextPlate=s;flip=1}}
/* The ride: pull away, ease past each stop sign, brake at the last. Each stretch slows near its sign, so nobody knows which one is theirs. */
const TIER=[[100,1],[300,3],[600,8],[850,9],[1000,10]];
function path(from,to,signs){
  const legs=signs?TIER.map(t=>from+t[0]).filter(m=>m<to-1).concat(to):[to],out=[];let a=from;
  legs.forEach((b,i)=>{const s0=i?.72:1,s1=i<legs.length-1?.72:1,t=[0];for(let k=1;k<=40;k++){const u=(k-.5)/40;t.push(t[k-1]+1-((1-u)*s0+u*s1)*Math.cos(u*6.283))}out.push({a,b,t:t.map(v=>v/t[40]),ms:signs?620+(b-a)*1.7+(i===legs.length-1?260:0):0});a=b});return out;
}
function go(to,ms,opt={}){return new Promise(done=>{if(calm){at=to;onMove(at);return done()}
  const p=path(at,to,!opt.express);if(opt.express)p[0].ms=ms;marks=opt.express?[]:TIER.map(([d,n])=>({m:at+d,n,on:0}));move={p,i:0,t:opt.express?0:-420,done,stop:Math.floor(at/1000)};rockV-=3})}
const COL=['#ffd24a','#ff5a5e','#fff3dc','#ff9a3d','#4fe0c0','#ff8fc7'];
let side=0;const wet=Math.floor(Date.now()/864e5)%3===0;const tx=()=>I((W*.5-62)*(1-side)+W*.06*side),hx=()=>tx()+90,hy=()=>G-97;
const add=(n,f)=>{if(!calm)for(let i=0;i<n;i++)parts.push(f(i))};
const spark=(x,y,p,c=COL)=>i=>{const a=rnd(0,6.28),s=rnd(p*.3,p);return{k:'s',x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s,r:i%4?2:3,l:rnd(.5,1.4),a:0,c:c[i%c.length],gr:60}};
const word=(t,c,up=1)=>()=>({k:'t',x:hx(),y:hy()-30,vx:0,vy:-9,l:1.9,a:0,im:text(t,c,'#3a0f26',up)});
const ring=c=>i=>({k:'r',x:hx(),y:hy(),r:12,l:.7+i*.15,a:-i*.12,c});
function firework(d){setTimeout(()=>{const x=rnd(W*.1,W*.9),y=rnd(H*.08,H*.5),c=[pick(COL),'#fff3dc'];add(54,i=>{const a=i/54*6.283,s=(i%3+2)*24;return{k:'s',x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s,r:2,l:rnd(.9,1.7),a:0,c:c[i%2],gr:26}})},d)}

function flap(f,x,y,T){const k=Math.sin(T*3+f.q)>0?1:0;g.fillStyle=f.c;if(f.k===0){g.fillRect(x-1,y,7,3);g.fillRect(x+k,y+3,5,5)}else if(f.k===1){g.fillRect(x,y,2,8+k);g.fillRect(x+3,y,2,8);g.fillRect(x,y,5,2)}else g.fillRect(x,y,5,6+k)}
function hang(s,x,y,T){const b=(T*3+s.q)%23,on=!s.bad||!(b<.5||b>1&&b<1.3||b>2&&b<2.2);if(on)g.drawImage(s.halo,x-10,y-10);g.fillStyle='#3a1a2c';g.fillRect(x-7,y+3,s.w+7,1);g.fillRect(x-7,y+s.h-4,s.w+7,1);g.drawImage(on?s.on:s.off,x,y)}
const put=(im,x,y,f)=>{x=I(x);y=I(y);if(x>W||x+im.width<0)return;if(f){g.save();g.translate(x+im.width,y);g.scale(-1,1);g.drawImage(im,0,0);g.restore()}else g.drawImage(im,x,y)};
const box=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(I(x),I(y),I(w),I(h))};
const loop=(v,span)=>((v%span)+span)%span;
const SYM={1:'M9 10h22v6h-8v15h-6V16H9z'};

function frame(now){
  requestAnimationFrame(frame);if(!ready)return;
  const dt=Math.min(.05,(now-last)/1000||0);last=now;const T=calm?3:now/1000,old=at;
  if(home&&!calm){at+=dt*46;if(at>6900)at=0,wipe=1}
  if(move){move.t+=dt*1000;if(move.t>0){const q=move.p[move.i],k=clamp(move.t/q.ms,0,1),u=k*40,j=Math.min(39,u|0);at=q.a+(q.b-q.a)*(q.t[j]+(q.t[j+1]-q.t[j])*(u-j));onMove(at);
      const s=Math.floor(at/1000+.0001);if(s>move.stop){move.stop=s;arrive(s)}
      if(k===1){const m=marks.find(m=>Math.abs(m.m-q.b)<2);if(m&&!m.on){m.on=1;onPass(m.n,move.i===move.p.length-1)}
        if(++move.i>=move.p.length){const d=move.done;move=null;rockV+=7;add(26,i=>({k:'s',x:tx()+(i%2?22:98),y:G+1,vx:rnd(20,130),vy:rnd(-60,-5),r:i%3?1:2,l:rnd(.2,.6),a:0,c:i%2?'#ffd24a':'#fff3dc',gr:200}));setTimeout(()=>{marks=[]},900);d()}else move.t=0}}}
  const v=(at-old)/Math.max(dt,.001);const acc=v-vel;vel+=(v-vel)*Math.min(1,dt*10);const fast=clamp(vel/900,0,1);turn+=(at-old)*A/6;
  rockV+=(-rock*120-rockV*8-clamp(acc,-500,500)*.02)*dt;rock+=rockV*dt;hopV+=700*dt;hop+=hopV*dt;if(hop>0){hop=0;hopV=hopV>60?-hopV*.4:0}
  if(vel>250&&hop===0&&Math.random()<dt*7)hopV=-rnd(45,90);
  shake=Math.max(0,shake-dt*9);nod=Math.max(0,nod-dt);sadT=Math.max(0,sadT-dt);joyT=Math.max(0,joyT-dt);wipe=Math.max(0,wipe-dt*2.2);
  if(flip>0){flip-=dt*3.2;if(flip<=.5&&nextPlate){plate=nextPlate;plateIm=text(plate,'#ffd24a');nextPlate=''}}
  $('fill').style.width=$('pin').style.left=clamp(at/70,0,100)+'%';
  const want=home&&W>=300?1:0;side=calm||last<900?want:side+(want-side)*Math.min(1,dt*5);const cam=at*A,X0=-cam+tx()+80,off=x=>x+X0; // the tram's nose stands at the distance shown
  g.setTransform(1,0,0,1,shake?I(rnd(-shake,shake)):0,shake?I(rnd(-shake,shake)):0);
  // sky, from sunset through a neon night to sunrise
  const z=clamp(at<2500?at/2500*1.6:at<5600?1.6+(at-2500)/3100*.4:2+(at-5600)/1300,0,3),si=Math.min(2,z|0);g.drawImage(skies[si],0,0);if(z>si){g.globalAlpha=Math.min(1,z-si);g.drawImage(skies[si+1],0,0);g.globalAlpha=1}
  if(SEASON==='moon'){const mx=I(W*.2);for(let y=-26;y<=26;y++){const q=Math.sqrt(690-y*y)|0;box(mx-q,I(G*.17)+y,q*2,1,y<-10?'#fffbe6':'#fff0b8')}box(mx-12,G*.17-6,8,5,'#f2d890');box(mx+4,G*.17+6,6,4,'#f2d890')}
  const p=loop(T*15,W+240)-100;put(SP.plane,p,G*.16+p*.08);
  g.drawImage(far,-I(cam*FAR),G-190);box(0,G-41,W,10,'#7f2f55');
  // after dark the harbour light show starts: beams from the tallest roofs
  // each starts at the real tip of its tower, and fades out while a building in the street hides that tower
  if(z>.7&&!calm){towers.forEach((t,i)=>{const p=TIP[t.n];if(!p)return;const x=t.x+p[0]-I(cam*MID),y=G-28-p[1];if(x<-4||x>W+4)return;
    let seen=0;for(let k=-6;k<6;k++)if((roof[I(x-X0+k)]||0)<p[1]-20)seen++;if(!seen)return;g.globalAlpha=Math.min(.34,(z-.7)*.6)*seen/12;
    for(let j=0;j<2;j++){const a=-1.57+Math.sin(T*.5+i*2+j*2.4)*.75,dx=Math.cos(a),dy=Math.sin(a);g.fillStyle=['#7fffd8','#8fc8ff','#ff9ad0','#ffe27a'][(i+j)%4];for(let k=0;k<150;k+=2)g.fillRect(I(x+dx*k)-1,I(y+dy*k),2,2)}});g.globalAlpha=1}
  g.drawImage(mid,-I(cam*MID),G-218);
  for(const t of towers)if(t.n==='icc'||t.n==='ifc'){const x=t.x-I(cam*MID);if(x>-40&&x<W){if(T%2<1)box(x+t.w/2,G-(t.n==='icc'?206:207),2,2,'#ff4f5e');if(t.n==='icc'&&z>.7)for(let q=0;q<7;q++){const h=8+Math.abs(Math.sin(T*1.4+q*.8))*46;box(x+6+q*4,G-52-h,2,h,['#ff6f91','#ffb84f','#ffe27a','#5fe0b0','#5fc0ff','#b48cff','#ff8fc7'][q])}}}
  // black kites circling over the harbour
  for(let i=0;i<4;i++){const a=T*(.22+i*.04)+i*1.9,x=I(W*(.2+i*.2)+Math.cos(a)*34-cam*.05%W*.1),y=I(H*.1+i*9+Math.sin(a)*9+26),f=Math.sin(T*2.2+i*2)>.75?2:0;box(x-5,y-f,4,1,'#3a1230');box(x-1,y,3,2,'#3a1230');box(x+2,y-f,4,1,'#3a1230');box(x-6,y+1-f,2,1,'#3a1230');box(x+5,y+1-f,2,1,'#3a1230')}
  const night=clamp(1-Math.abs(z-1.9)/1.1,0,1);if(night){g.globalAlpha=.3*night;box(-9,0,W+18,G,'#2a1040');g.globalAlpha=night;g.drawImage(midLit,-I(cam*MID),G-218);g.globalAlpha=1}
  const base=G-19,sx0=Math.max(0,I(-X0)),dx=Math.max(0,I(X0));g.drawImage(front,sx0,0,W,FH,dx,base-FH,W,FH);if(dx>0){box(-9,base-20,dx+9,20,'#1f9a92');box(-9,base-6,dx+9,6,'#c98a68');box(-9,base-13,dx+9,2,'#5a2a3c')}
  if(night){g.globalAlpha=.15*night;box(-9,base-FH,W+18,FH,'#2a1040');g.globalAlpha=1}
  for(const f of flaps){const x=off(f.x);if(x>-10&&x<W+10)flap(f,I(x),base-f.up,T)}
  for(const s of strips){const x=off(s.x);if(x<-170||x>W+30)continue;const y=base-s.up;
    if(s.screen){const m=Math.floor(T/2.6)%3;box(x,y,s.w,s.h,['#ff5a5e','#17a184','#3c5aa8'][m]);for(let i=0;i<7;i++)box(x+loop(i*19+T*16,s.w-8),y+(i%2?0:s.h-7),8,7,'#ffffff30');if(m===0)g.drawImage(text('大減價','#ffe27a','#7a0d1c',2),I(x+16),I(y+4));if(m===1){put(SP.gold,x+20+Math.sin(T*3)*8,y+20);g.drawImage(dumpling('glad',0,Math.floor(T*4)%4),I(x+34),I(y+3))}if(m===2)g.drawImage(text('奶茶$18','#fff','#1d2f68',2),I(x+8),I(y+4))}
    else if(s.pawn)pawn(I(x),I(y),Math.floor(T*5+s.q)%17!==0);
    else if(s.lamp===1){const q=I(Math.sin(T*1.6+s.q));g.globalAlpha=.18;box(x-16+q,y+2,32,30,'#ff5a4a');g.globalAlpha=1;box(x-6+q,y+3,12,4,'#ff5a4a');box(x-4+q,y,8,3,'#c01822');box(x-2+q,y+7,4,2,'#fff3c4')}
    else put(SP.lantern,x-11+Math.sin(T*1.6+s.q)*2,y)}
  for(const s of steam){const x=off(s.x);if(x<-10||x>W+10)continue;for(let i=0;i<5;i++){const k=(T*.5+i*.2)%1;g.globalAlpha=(1-k)*.7;box(x+Math.sin(k*7+i)*3,base-s.up-k*30,2+k*3,2,'#fff3dc')}g.globalAlpha=1}
  for(const s of signs){const x=off(s.x);if(x>-50&&x<W+20)hang(s,I(x),base+s.y,T)}
  // pavement, road and rails
  box(-9,base,W+18,7,'#c98a78');box(-9,base,W+18,1,'#ffd0a8');for(let a=-loop(cam,14);a<W;a+=14)box(a,base+1,1,6,'#a86a64');box(-9,base+7,W+18,2,'#7a4450');box(-9,base+9,W+18,H,'#5a3448');box(-9,base+9,W+18,1,'#8a5260');
  for(let a=-loop(cam,46);a<W;a+=46)box(a,G+22,22,2,'#e8c88a');
  for(let i=0;i<8;i++){const x=off(i*LEG)+150;if(x<-80||x>W+10)continue;for(let q=0;q<5;q++)box(x+q*9,G+10,5,H,'#e8dcd0');g.drawImage(text('望右','#fff3dc'),I(x+50),G+7)}
  box(-9,G+1,W+18,2,'#c9b4b0');box(-9,G+3,W+18,1,'#3a1a2c');box(-9,G+7,W+18,1,'#a8909a');for(let a=-loop(cam,9);a<W;a+=9)box(a,G+4,5,2,'#4a2a3c');
  for(const c of crowd){c.x+=c.v*dt;const x=off(c.x);if(x<-24||x>W+4)continue;const near=joyT&&Math.abs(x-W/2)<90;put(folk[c.t][Math.floor(T*4+c.q)%2],x,base-19-(near?Math.abs(Math.sin(T*9+c.q))*6:0),c.v<0)}
  for(let i=0;i<8;i++){const x=off(i*LEG)+12;if(x<-90||x>W+90)continue; // tram stops
    box(x-26,base-26,2,30,'#3a1a2c');box(x+26,base-26,2,30,'#3a1a2c');box(x-31,base-30,64,4,'#0f7a55');box(x-31,base-31,64,1,'#2fae84');const im=text(STOPS[i][1],'#fff3d2');box(x-im.width/2-3,base-47,im.width+6,17,'#c8161d');box(x-im.width/2-3,base-47,im.width+6,1,'#ff7a5e');g.drawImage(im,I(x-im.width/2),base-47)}
  // other traffic keeps to the far lane
  put(SP.taxi,W+40-loop(T*30+cam*1.15+60,W+520),G-19,true);put(SP.mini,loop(T*34-cam*.75,W+620)-60,G-26);put(SP.tram,W+60-loop(T*15+cam*1.06+300,W+1300),G-46,true);
  put(SP.bus,loop(T*26-cam*.6+240,W+900)-90,G-44);
  // stop signs to beat, one for each signal
  const col={1:'#12418f',3:'#12418f',8:'#dc2430',9:'#dc2430',10:'#ffc94f'};
  for(const m of marks){const x=off(m.m*A);if(x<-20||x>W+20)continue;const y=G-152,on=m.on;if(on){g.globalAlpha=.25;box(x-17,y-5,34,34,col[m.n]);g.globalAlpha=1}box(x-1,y+20,3,G-y-16,'#3a1a2c');box(x,y+20,1,G-y-18,on?'#ffd24a':'#8a6a74');box(x-13,y-2,27,27,'#3a1a2c');box(x-11,y,23,23,on?col[m.n]:'#8d7480');const im=text(String(m.n),m.n===10&&on?'#3a1230':'#fff');g.drawImage(im,I(x+1-im.width/2),I(y+2))}
  // overhead line
  box(-9,G-126,W+18,1,'#3a1a2c');for(let a=-loop(cam,150)+20;a<W+20;a+=150){box(a,G-131,2,127,'#4a2438');box(a-10,G-128,22,1,'#4a2438')}

  // the time of year
  if(SEASON==='xmas'||SEASON==='lny'||SEASON==='moon')for(let a=-loop(cam,150)+20;a<W+20;a+=150)for(let i=SEASON==='xmas'?6:18;i<150;i+=SEASON==='xmas'?9:38){const x=a+i,sag=Math.sin(i/150*3.1416)*7,k=Math.floor(i+T*3);
    if(SEASON==='xmas'){box(x-4,G-126+sag,9,1,'#2f6a54');box(x,G-125+sag,3,4,['#ff5a5e','#ffd24a','#5affb0','#7fd0ff'][(i/9+Math.floor(T*2))%4|0])}
    else put(SP.lantern,x-11+Math.sin(T*1.6+i)*1.5,G-125+sag*.5)}
  if(SEASON==='typhoon'&&wet){for(let i=0;i<70;i++){const x=loop(i*97-T*150-cam*.4,W+40)-20,y=loop(i*53+T*420,H);box(x,y,1,7,i%3?'#a8c4e0':'#e0eef8');}for(let i=0;i<14;i++)box(loop(i*61-cam,W),G+8+(i*7)%20,loop(T*14+i,5),1,'#a8909a')}

  /* the tram */
  const cx=tx(),jig=fast?I(Math.sin(turn*1.1)*fast*1.4):0,y=G-60+jig,tilt=clamp(rock*.012,-.07,.07);
  g.save();g.translate(cx+62,G);g.rotate(I(tilt/.012)*.012);g.translate(-cx-62,-G);
  g.fillStyle='#00000038';g.fillRect(cx+2,G+3,120,5);
  for(let i=0;i<20;i++)box(cx+32-i*1.1,y-44-i*1.05,2,2,'#3a1a2c'); // trolley pole
  if(vel>60&&Math.random()<dt*9)add(5,()=>({k:'s',x:cx+11,y:G-125,vx:rnd(-90,10),vy:rnd(-20,40),r:1,l:rnd(.15,.4),a:0,c:'#d8fff6',gr:90}));
  blink-=dt;if(blink<0)blink=rnd(1.6,4.6);const k=calm?0:Math.floor(T*(4+fast*12))%4,dx2=nod?Math.sin(nod*26)*4:0;
  const im=dumpling(sadT?'sad':joyT||fast>.55?'wow':'glad',blink<.13||joyT>2.4&&k%2,k);
  g.save();g.translate(I(cx+91+dx2-rock*.45+(panic?Math.sin(T*38):0)),I(y-25+hop+(calm?0:Math.sin(T*2.2)*1)));g.rotate(I(clamp(-fast*.16-rock*.03,-.4,.4)/.08)*.08);const st=1+clamp(hop*-.006,0,.12);g.scale(1/st,st);g.drawImage(im,-25,-23);{const h=hatOf(hat);h&&g.drawImage(h,-25,-39)}g.restore();
  wheel(cx+16,G-10,turn);wheel(cx+32,G-10,turn);wheel(cx+80,G-10,turn);wheel(cx+96,G-10,turn);
  g.drawImage(car,cx,y-46);
  // the roller blind with the answer on it
  if(plateIm){const q=flip>0?Math.abs(flip-.5)*2:1,iw=plateIm.width,w=90,slide=iw>w?I(loop(T*22,iw+30)):0;g.save();g.beginPath();g.rect(cx+10,y+7+(1-q)*6,w,12*q);g.clip();if(iw<=w)g.drawImage(plateIm,I(cx+10+(w-iw)/2),y+3);else{g.drawImage(plateIm,cx+12-slide,y+3);g.drawImage(plateIm,cx+12-slide+iw+30,y+3)}g.restore()}
  if(night>.2){g.globalAlpha=.16*night;for(let i=0;i<5;i++)box(cx+122,G-22+i*2-i,14+i*13,10+i*2,'#ffe27a');g.globalAlpha=1}
  g.restore();
  // things that whip past in front
  const dn=I((1-clamp(fast*2.2,0,1))*230);if(dn<230)for(let a=-loop(cam*1.55,420);a<W+30;a+=420){box(a+200,G-150+dn,3,190,'#3a1a2c');box(a+184,G-150+dn,20,3,'#3a1a2c');box(a+180,G-148+dn,9,3,'#ffe9b0')}
  if(fast>.3){g.globalAlpha=(fast-.3)*.7;for(let i=0;i<14;i++){const yy=loop(i*37,G-20),l=20+fast*60;box(W-loop(T*900+i*131,W+260)+100,yy,l,1,i%3?'#ffe9c0':'#fff')}g.globalAlpha=1}
  for(let i=parts.length;i--;){const p=parts[i];p.a+=dt;if(p.a>=p.l){parts.splice(i,1);continue}if(p.a<0)continue;const k=1-p.a/p.l;
    if(p.k==='s'){p.vx*=1-1.6*dt;p.vy=p.vy*(1-1.6*dt)+p.gr*dt;p.x+=(p.vx-vel*.25)*dt;p.y+=p.vy*dt;const s=k<.35?1:p.r;box(p.x,p.y,s,s,p.c)}
    else if(p.k==='r'){const q=p.r+(1-k*k)*Math.min(120,W*.4),n=I(q*1.6);for(let j=0;j<n;j++)if(k>.4||j%2)box(p.x+Math.cos(j/n*6.283)*q,p.y+Math.sin(j/n*6.283)*q,2,2,p.c)}
    else{p.y+=p.vy*dt;if(k>.2||(p.a*14|0)%2){const o=p.a<.12?-6:0;g.drawImage(p.im,I(p.x-p.im.width/2),Math.max(22,I(p.y-p.im.height/2+o)))}}}
  if(wipe>0){g.fillStyle='#3a1230';for(let a=0;a<W;a+=12)for(let b=0;b<H;b+=12){const s=clamp(wipe*2.4-(a/W+b/H)*.7,0,1)*12;if(s>0)g.fillRect(I(a+6-s/2),I(b+6-s/2),Math.ceil(s),Math.ceil(s))}}
}
function arrive(s){const z=$('zone');z.innerHTML=`<b>${STOPS[s][1]}</b>${STOPS[s][0]}`;z.classList.remove('on');void z.offsetWidth;z.classList.add('on')}
$('gauge').innerHTML='<i id="fill"></i>'+STOPS.map((s,k)=>`<u style="left:${k/7*100}%"><span>${s[1]}</span></u>`).join('')+'<b id="pin"></b>';
/* ---------- the souvenir ticket: route, signals and distance, but never the answers ---------- */
const ICON={0:[[14,18,12,4]],1:[[9,10,22,6],[17,16,6,15]],3:[[9,24,22,6],[17,9,6,15]],10:[[17,8,6,24],[8,17,24,6]]};
function signal(r,x,y,n){r(x,y,20,20,{0:'#77727f',1:'#12418f',3:'#12418f',8:'#c8161d',9:'#c8161d',10:'#ffcf3f'}[n]);const c=n===10?'#3a1230':'#fff';
  if(ICON[n])for(const[a,b,w,h]of ICON[n])r(x+a/2,y+b/2,w/2,h/2,c);else if(n===8)for(let i=0;i<11;i++)r(x+10-i*.55,y+4.5+i,i*1.1+1,1,c);else for(let i=0;i<6;i++){r(x+4+i,y+4.5+i,12-i*2,1,c);r(x+9.5-i,y+10+i,1+i*2,1,c)}}
function ticket({title,date,metres,rank,sigs}){
  const w=250,h=150,small=make(w,h,(x,r)=>{
    r(0,0,w,h,'#6a1f4c');r(6,6,w-12,h-12,'#3a1230');r(8,8,w-16,h-16,'#fff3d2');
    for(let y=12;y<h-12;y+=8){r(5,y,5,4,'#6a1f4c');r(w-10,y,5,4,'#6a1f4c')}
    r(14,12,w-28,27,'#c8161d');r(14,12,w-28,1,'#ff7a5e');x.drawImage(text('叮叮','#ffe27a','#7a0d1c',1),20,15);x.drawImage(text('Ding Ding','#fff3d2'),54,16);
    const d=text(date,'#ffd0a8');x.drawImage(d,w-20-d.width,16);
    x.drawImage(text(title,'#0b6b58'),18,41);const m=text(metres,'#c8161d',0,2);x.drawImage(m,17,53);x.drawImage(text(rank.replace(/,.*/,''),'#3a1230'),18,87);
    for(let i=0;i<7;i++)signal(r,20+i*25,107,sigs[i]??0);
    const k=dumpling('glad',0,0),q=hatOf(hat);x.drawImage(k,w-72,50);q&&x.drawImage(q,w-72,34);
    r(18,134,w-36,3,'#e8c894');const p=clamp(parseInt(metres.replace(/\D/g,''))/7000,0,1);r(18,134,(w-36)*p,3,'#0b8a6a');for(let i=0;i<8;i++)r(18+i*(w-39)/7,132,3,7,'#3a1230');r(16+(w-39)*p,130,7,11,'#c8161d')});
  const c=make(w*4,h*4),x=c.getContext('2d');x.imageSmoothingEnabled=false;x.drawImage(small,0,0,w*4,h*4);return c;
}
let rs;addEventListener('resize',()=>{clearTimeout(rs);rs=setTimeout(size,140)});size();
document.fonts?.load('12px HarGowPixel','茶A').then(size,()=>{});requestAnimationFrame(frame);

return{
  speed:()=>vel,at:()=>at,district:()=>clamp(Math.floor(at/1000),0,7),ticket,stop:()=>STOPS[clamp(Math.floor(at/1000),0,7)][0],
  wear(h){hat=h},
  portrait(h){return make(54,64,x=>{x.drawImage(dumpling('glad',0,0),0,18);const q=hatOf(h);q&&x.drawImage(q,0,2)})},
  onMove(f){onMove=f},onPass(f){onPass=f},calm,go,
  mode(isHome){if(home!==isHome&&!calm)wipe=1;home=isHome},
  reset(d=0){if(Math.abs(d-at)>60&&!calm)wipe=1;move=null;marks=[];at=d;vel=0;onMove(d);$('zone').classList.remove('on')},
  board(s){setPlate(s)},
  hopOn(){if(calm)return;hop=-150;hopV=0;setTimeout(()=>{shake=2;rockV+=6;add(12,spark(hx(),G-62,60,['#fff3dc','#ffd24a']))},640)},
  type(){if(!calm)hopV-=26},
  nope(){nod=.55;add(1,word('?','#ffd24a',2))},
  panic(v){panic=v;$('alarm').classList.toggle('on',v)},
  sad(){sadT=2.8;rockV-=4;add(1,word('0 m','#fff3dc',2))},
  score(n,m){const c=['#c9fff0','#7fd0ff','#ff9a3d','#ff5a5e','#ffd24a'][n];add(1,word('+'+m+' m',n>3?'#ffe27a':'#ffffff',2));add([14,24,44,70,120][n],spark(hx(),hy(),[90,120,160,210,280][n]));add(1+(n>1)+(n>2),ring(c));shake=[0,0,2,3,5][n];joyT=n>3?4:n>1?1.6:.7;hopV-=[90,120,170,210,260][n];if(n>2)for(let i=0;i<(n>3?11:3);i++)firework(i*300)}
};
})();
