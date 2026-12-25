const Crowd={share(){},say(){},line:()=>'',report:async()=>false}; // player counts need a shared store, which the website does not have
{
const $=id=>document.getElementById(id), SECS=25;
const TIERS=[[1,10,'Everyone says it'],[3,30,'Well known'],[8,60,'Rare'],[9,85,'Deep cut'],[10,100,'The one hidden pearl']];
const esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt()+';'), num=n=>Math.round(n).toLocaleString('en');
const BY=new Map(PROMPTS.map(p=>[p.id,p]));

/* ---------- storage ---------- */
let store={best:0,dives:0,streak:0,last:0,done:{},run:null,calm:false,snd:true,seen:{},tick:0,hist:[],pearls:{},hats:{},hat:'',longest:0,mute:false,share:true};
try{Object.assign(store,JSON.parse(localStorage.getItem('hargow')||'{}'))}catch{}
const save=()=>{try{localStorage.setItem('hargow',JSON.stringify(store))}catch{}};
// Runs from the first question bank stored list positions: give each answer its question text instead
const upgrade=r=>{if(r&&typeof r.set?.[0]==='number'){r.r.forEach((x,i)=>x.q=OLDQ[r.set[i]]||'');r.set=r.set.map(()=>'')}return r};
Object.values(store.done).forEach(upgrade);upgrade(store.run);
if(store.run&&store.run.r.length<7&&!store.run.set.every(i=>BY.has(i)))store.run=null;

if(store.mus===undefined)store.mus=store.snd; // anyone who had turned the bells off gets no music either
if(store.streak>store.longest)store.longest=store.streak;

/* ---------- signal symbols, as hoisted by the Observatory ---------- */
const SHAPE={0:'<path d="M14 20h12" stroke="#fff" stroke-width="5"/>',1:'<path d="M9 10h22v6h-8v15h-6V16H9z"/>',3:'<path d="M9 30h22v-6h-8V9h-6v15H9z"/>',8:'<path d="M20 9l12 21H8z"/>',9:'<path d="M9 9h22L20 20zM20 20l11 11H9z"/>',10:'<path d="M17 8h6v9h9v6h-9v9h-6v-9H8v-6h9z"/>'};
const FILL={0:'#77727f',1:'#12418f',3:'#12418f',8:'#c8161d',9:'#c8161d',10:'#ffcf3f'};
const sig=n=>`<span class="sig"><svg viewBox="0 0 40 40" role="img" aria-label="${n?'Signal '+n:'Miss'}"><rect width="40" height="40" rx="8" fill="${FILL[n]}"/><g fill="${n==10?'#1c1a2b':'#fff'}">${SHAPE[n]}</g></svg></span>`;

/* ---------- choosing prompts ---------- */
const rng=s=>()=>{s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const mix=(a,r)=>{a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const all=PROMPTS.map(p=>p.id);
// Everyone shares one ride per Hong Kong calendar day (UTC+8). Ride 1 is 24 December 2026.
const today=()=>Math.max(1,Math.floor((Date.now()+288e5)/864e5)-Math.floor(Date.UTC(2026,11,24)/864e5)+1);
const DAYS=Math.floor(all.length/7);
const dailySet=n=>{const c=Math.floor((n-1)/DAYS),k=(n-1)%DAYS;return mix(all,rng(c*7919+852)).slice(k*7,k*7+7)};
// Free rides reach for the prompts this player has gone longest without
const freeSet=t=>mix(all.filter(i=>t==='all'||BY.get(i).t===t),Math.random).sort((a,b)=>(store.seen[a]||0)-(store.seen[b]||0)).slice(0,7);

/* ---------- view ---------- */
let view='home';
Ride.onMove(d=>$('metre').textContent=num(d)+' m');
const art=(c,alt)=>{const i=new Image();i.src=c.toDataURL();i.alt=alt;return i};
Ride.onPass((n,last)=>{if(!last)sound.pass(n)});
function show(v){ // home, play, end, or a ride with the card out of the way
  view=v;for(const s of['home','play','end'])$(s).hidden=s!==v;
  $('metre').hidden=$('gauge').hidden=v==='home';$('skip').hidden=v!=='replay';document.body.dataset.view=v;$('ui').scrollTop=0;Ride.mode(v==='home');
}
const pop=e=>{e.classList.remove('pop');void e.offsetWidth;e.classList.add('pop')};

const sound=Sound.fx,voice=()=>{Sound.set({snd:store.snd,mus:store.mus,mute:store.mute});$('mute').textContent=store.mute?'Unmute':'Mute';$('mute').setAttribute('aria-pressed',store.mute)};

/* ---------- game ---------- */
let run=null,left=SECS,last=0,timer=0,open=false,secs=0,found=null;
const total=()=>run.r.reduce((s,x)=>s+x.pts,0), prompt=()=>BY.get(run.set[run.r.length]);
/* The first ride ever starts with one practice prompt: no clock, no score, nothing saved */
const PRACTICE={id:'practice',q:'A way to get around Hong Kong',f:'Sedan chairs carried the wealthy up the Peak before the tram opened in 1888, and a few were still for hire decades later.',a:[
 'MTR|港鐵|Subway|Train|地鐵|Metro|Underground;Bus|巴士|Double-decker bus|Double decker;Taxi|的士|Cab|Red taxi',
 'Tram|電車|Ding ding|叮叮;Minibus|小巴|Red minibus|Green minibus|Van仔|Public light bus;Star Ferry|天星小輪;Ferry|渡輪|Boat|船;Walking|行路|Walk|On foot|步行;Light Rail|輕鐵|LRT',
 'Airport Express|機場快綫;Peak Tram|山頂纜車;Bicycle|單車|Bike|Cycling;Cable car|纜車|Ngong Ping 360|昂坪360;Escalator|扶手電梯|Mid-Levels escalator|Central Mid-Levels escalator;Car|私家車|Driving|Drive;Uber|優步;High speed rail|高鐵|High speed train;Motorbike|電單車|Motorcycle;Helicopter|直升機;School bus|校巴;Night bus|通宵巴士;Running|跑步|Run|Jogging;Scooter|滑板車|Electric scooter;Coach|旅遊巴|Tour bus;Swimming|游水|Swim;Plane|飛機|Aeroplane|Airplane',
 'Kaito|街渡|Kaido;Sampan|舢舨;Rickshaw|人力車;Village vehicle|鄉村車;Junk|帆船|Junk boat;Residents bus|Estate bus|屋邨巴士|邨巴;Kayak|獨木舟|Kayaking|Canoe;Skateboard|滑板;Wheelchair|輪椅;Hydrofoil|水翼船|Jetfoil|噴射船|TurboJET;Dragon boat|龍舟;Horse|馬|Horse riding;Yacht|遊艇;Travelator|自動行人道|Moving walkway;Lift|升降機|Elevator;Open-top bus|開篷巴士;Trolley|手推車;Rowing boat|划艇',
 'Sedan chair|轎|轎子|Palanquin|Litter']};
BY.set('practice',PRACTICE);let after=null;
const training=()=>run&&run.kind==='practice';
function start(kind,id,set){
  const go=()=>{after=null;run={kind,id,set,r:[]};store.run=run;save();Ride.reset();ask(true)};
  if(store.dives||store.tut)return go();
  store.tut=1;save();after=go;run={kind:'practice',id:0,set:['practice'],r:[]};Ride.reset();ask(true);
}
function ask(first){
  const p=Match.prep(prompt());if(!training()){store.seen[p.id]=++store.tick;save()}
  $('count').textContent=training()?'Practice stop':`Prompt ${run.r.length+1} of 7`;$('coach').hidden=!training();$('pass').textContent=training()?'Skip practice':'Pass';$('odd').hidden=true;$('q').textContent=p.q;
  $('asking').hidden=false;$('told').hidden=true;$('ans').value='';$('msg').textContent='';$('ans').inputMode='text';hint(null);
  left=SECS;open=true;found=null;last=performance.now();
  show('play');pop($('play'));if(first&&!run.r.length)Ride.hopOn();
  $('ans').focus({preventScroll:true});
  clearInterval(timer);timer=setInterval(clock,100);clock();
}
function clock(){
  const n=performance.now(),calm=store.calm||training();
  if(!calm&&!$('rules').open)left-=Math.min(1,(n-last)/1000);
  last=n;
  const s=Math.max(0,Math.ceil(left));
  $('bar').hidden=calm;$('secs').textContent=training()?'No clock':calm?'No timer':s+' s';
  $('bar').firstElementChild.style.transform=`scaleX(${Math.max(0,Math.min(1,left/SECS))})`;$('bar').className=left<7?'low':'';
  const low=!calm&&left<7&&left>0;Ride.panic(low);Sound.tense(low);if(low&&s!==secs)sound.tick();secs=s;
  if(left<=0){const v=$('ans').value,m=Match.find(prompt(),v);settle(m.hit&&(!m.guess||near&&near.v===v.trim())?m.hit:null,m.guess&&v)} // a right answer left in the box still counts
}
/* A slip is never fixed behind the player's back: the one reading is shown, and sending it again confirms it */
let near=null;
function hint(v,e){near=e?{v,e}:null;$('hints').innerHTML=e?`<span>"${esc(v)}" corrects to</span><strong>${esc(e.name)}</strong><span>Press Go again to confirm, or keep typing.</span>`:''}
$('ans').oninput=()=>{Ride.type();sound.key();$('odd').hidden=true;$('msg').textContent='';hint()};
$('form').onsubmit=e=>{
  e.preventDefault();const v=$('ans').value.trim();if(!v||!open)return;
  if(near&&near.v===v)return settle(near.e,v);
  const m=Match.find(prompt(),v);
  if(m.hit&&!m.guess)return settle(m.hit);
  $('msg').textContent=m.guess?'':m.close?'So close. Check your spelling.':`"${v}" isn't on the board. Try another.`;
  hint(v,m.guess&&m.hit);$('odd').hidden=true;if(m.guess)return sound.fix();
  Ride.nope();sound.nope();$('odd').textContent='This should count';$('odd').disabled=false;$('odd').onclick=async()=>{$('odd').disabled=true;const ok=await Crowd.report(prompt().id,v);if(!ok){(store.ideas=store.ideas||[]).push({q:prompt().id,text:v});store.ideas=store.ideas.slice(-100);save()}$('odd').textContent=ok?'Sent for review':'Noted on this device'};$('ans').select();
  $('form').classList.remove('shake');void $('form').offsetWidth;$('form').classList.add('shake');
};
/* what we can say about the answer itself */
function about(p,e){
  const f=FACTS[p.id+'/'+e.name]||(['ename','gname','surname','typhoon'].includes(p.id)?'':FACTS[e.name]);if(f)return esc(f);
  if(e.note)return `Route ${esc(e.name)} runs ${esc(e.note)}.`;
  const bits=[];if(e.zh&&e.zh!==e.name)bits.push(`In Cantonese it's ${esc(e.zh)}${JYUT[e.zh]?` (${esc(JYUT[e.zh])})`:''}.`);
  if(e.alt.length)bits.push(`Also known as ${e.alt.slice(0,2).map(esc).join(' or ')}.`);
  return bits.join(' ');
}
/* every accepted answer to a prompt, rarest first, with the player's own marked; filled in when opened */
const board=(d,p,name)=>{d.ontoggle=()=>{const b=d.lastElementChild;if(!b.innerHTML)b.innerHTML=TIERS.map((T,i)=>`<div>${sig(T[0])}<span>${Match.prep(p).list.filter(x=>x.t===i).map(x=>x.name===name?`<mark>${esc(x.name)}</mark>`:esc(x.name)).join(', ')}</span></div>`).reverse().join('')}};
async function settle(e,typed){
  if(!open)return;open=false;clearInterval(timer);Ride.panic(false);Sound.tense(false);
  if(training()&&!e)return after();
  const p=prompt(),t=e?TIERS[e.t]:[0,0],me=run;
  run.r.push({name:e?e.name:'',sig:t[0],pts:t[1],q:p.q});const crowd=e&&!training()?Crowd.line(p.id,e.name):'';
  if(!training()){if(e&&e.t===4)store.pearls[p.id]=1;if(e)Crowd.say(p.id,e.name);save()}
  $('secs').textContent='';
  $('asking').hidden=true;$('coach').hidden=true;$('told').hidden=false;
  hint();const gem=p.list.find(x=>x.t===4),mine=e&&e!==gem?about(p,e):'',zh=x=>x.zh&&x.zh!==x.name?` <span lang="zh-HK">${esc(x.zh)}</span>`:'';
  $('told').innerHTML=`<div class="got">${sig(t[0])}<div><div class="big">${e?esc(e.name)+zh(e):'No answer'}</div>
   <p>${e?`Signal ${t[0]}: ${TIERS[e.t][2].toLowerCase()}. ${num(t[1]*10)} m further.`:'The tram stays put.'}</p></div></div>
   ${mine?`<p class="fact">${mine}</p>`:''}${crowd?`<p class="fact riders">${esc(crowd)}</p>`:''}
   ${training()?`<p class="coach">That's the whole game: the rarer the answer, the further the tram goes. Next come seven prompts, 25 seconds each.</p>`:''}
   <div class="best"><b>${e===gem?'You found the best answer':'Best answer: '+esc(gem.name)+zh(gem)}</b><p>${esc(p.f)}</p></div>
   <button class="go" id="next">${training()?'Start the real ride':run.r.length<7?'Next prompt':'End of the line'}</button>
   <details><summary>All ${p.list.length} accepted answers</summary><div class="board" tabindex="0"></div></details>`;
  $('next').onclick=()=>training()?after():run.r.length<7?ask():finish();
  board($('told').querySelector('details'),p,e?.name);
  if(!e){Ride.sad();sound.bell(0);$('next').focus({preventScroll:true});return}
  // the card steps aside, the answer goes up on the tram, and it runs past each stop until its own
  Ride.board(e.name);show('ride');sound.start();await new Promise(r=>setTimeout(r,Ride.calm?0:420));
  if(run!==me||view!=='ride')return;
  await Ride.go(total()*10);sound.brake();
  if(run!==me||view!=='ride')return;
  Ride.score(e.t,num(t[1]*10));sound.bell(e.t+1);await new Promise(r=>setTimeout(r,Ride.calm?0:e.t>3?2300:1050));
  if(run!==me||view!=='ride')return;
  show('play');pop($('play'));$('next').focus({preventScroll:true});
}
const RANK=[[600,'Last-tram legend'],[480,'Shau Kei Wan regular'],[360,'Top-deck front seat'],[240,'North Point commuter'],[120,'Wan Chai window shopper'],[0,'Still at the depot']];
const label=r=>r.kind==='daily'||r.kind==='past'?'Daily ride '+r.id:r.id==='season'?(SEASONS[r.season]?.name||'Seasonal')+' ride':r.id==='all'?'Free ride':(TOPICS[r.id]||'Topic')+' ride';
async function finish(){
  clearInterval(timer);
  if(store.run){ // count each ride once
    const pts=total(),h=store.hist,had=new Set(HATS.filter(owns).map(x=>x[0]));
    run.prev={best:store.best,n:store.dives,avg:h.length?Math.round(h.reduce((x,y)=>x+y.p,0)/h.length)*10:0};
    store.dives++;store.best=Math.max(store.best,pts*10);h.push({d:today(),p:pts,s:run.r.map(x=>x.sig)});if(h.length>400)h.shift();
    if(run.kind==='daily'){store.streak=store.last===run.id-1?store.streak+1:1;store.longest=Math.max(store.longest,store.streak);store.last=run.id}
    if(run.kind==='daily'||run.kind==='past')store.done[run.id]=run;
    if(SEASON)store.hats[SEASON]=1;
    run.won=HATS.filter(x=>owns(x)&&!had.has(x[0])).map(x=>x[0]);
    store.run=null;save();
  }
  // run the whole trip again, end to end, before the results
  if(!Ride.calm&&total()){
    const me=run,big=total()>=480?4:total()>=300?3:2;Ride.reset();Ride.board(num(total()*10)+' m');show('replay');sound.start();
    await Promise.race([new Promise(r=>setTimeout(r,500)).then(()=>Ride.go(total()*10,1700+total()*5,{express:true})),new Promise(r=>$('skip').onclick=r)]);
    if(run!==me||view!=='replay')return;
    Ride.reset(total()*10);Ride.score(big,num(total()*10));sound.bell(big+1);
    await Promise.race([new Promise(r=>setTimeout(r,1900)),new Promise(r=>$('skip').onclick=r)]);
    if(run!==me||view!=='replay')return;
  }
  results();
}
let ticking=0;
function toNext(){const t=864e5-(Date.now()+288e5)%864e5,p=n=>String(Math.floor(n)).padStart(2,'0');return`${p(t/36e5)}:${p(t/6e4%60)}:${p(t/1e3%60)}`}
/* one honest sentence on how this ride compares with this player's own past */
function compare(m){
  const v=run.prev;if(!v)return'';if(!m)return'No distance this time. The next tram is never far behind.';if(!v.n)return'Your first finished ride. This is the one to beat.';
  if(m>v.best)return`A new best, ${num(m-v.best)} m further than before.`;if(m===v.best)return'Level with your best ride.';
  return v.avg?(m>=v.avg?`${num(m-v.avg)} m above your average, ${num(v.best-m)} m short of your best.`:`${num(v.avg-m)} m below your average of ${num(v.avg)} m.`):`${num(v.best-m)} m short of your best.`;
}
function results(){
  const pts=total(),m=pts*10,rank=RANK.find(r=>pts>=r[0])[1];Ride.reset(m);
  const gem=i=>{const p=BY.get(run.set[i]);return p?Match.prep(p).list.find(x=>x.t===4):null};
  const top=run.r.reduce((a,x,i)=>x.pts>(a?.x.pts||0)?{x,i}:a,null),low=run.r.reduce((a,x,i)=>gem(i)&&x.sig<10&&(!a||x.pts<a.x.pts)?{x,i}:a,null);
  const won=(run.won||[]).map(k=>HATS.find(h=>h[0]===k)).filter(Boolean);
  $('end').innerHTML=`<div class="top"><span>${label(run)}</span><span>Best ${num(store.best)} m</span></div>
  <div class="big depth">${num(m)} m</div><h2 style="margin:4px 0 0">${rank}</h2><p class="cmp">${compare(m)}</p>
  ${won.length?`<div class="won"><span id="wonart"></span><p><b>New hat: ${won.map(h=>h[1]).join(', ')}</b><br>Put it on under My rides.</p></div>`:''}
  <figure id="tick"></figure>
  <div class="row"><button class="go" id="copy">Copy result</button><button class="ghost" id="keep" hidden>Save ticket</button><button class="link" id="again">Free ride</button><button class="link" id="back">Home</button></div>
  ${top?`<div class="pair2"><div class="best"><b>Your best stop</b><p>${esc(top.x.name)}. ${esc(top.x.q||'')}.</p></div>${low?`<div class="best"><b>The one that got away</b><p>${esc(gem(low.i).name)}. ${esc(low.x.q||'')}.</p></div>`:''}</div>`:''}
  <h3 class="all">Your seven answers</h3><p class="tip">Tap a question to see every answer it accepts.</p>
  <ol>${run.r.map((x,i)=>{const p=BY.get(run.set[i]),row=`${sig(x.sig)}<span><b>${esc(x.name||'No answer')}</b><small>${esc(x.q||'')}</small>${x.sig<10&&gem(i)?`<small>Best answer: ${esc(gem(i).name)}</small>`:''}${p?`<small class="see">All ${Match.prep(p).list.length} answers</small>`:''}</span><b>${num(x.pts*10)} m</b>`;return`<li style="--n:${i}">${p?`<details name="answers" data-i="${i}"><summary>${row}</summary><div class="board" tabindex="0" role="region" aria-label="Accepted answers: ${esc(p.q)}"></div></details>`:`<div class="line">${row}</div>`}</li>`}).join('')}</ol>
  ${run.kind==='daily'?`<p class="next">Next daily ride in <b id="count2">${toNext()}</b>, at midnight in Hong Kong.</p>`:''}`;
  $('end').querySelectorAll('details').forEach(d=>board(d,BY.get(run.set[d.dataset.i]),run.r[d.dataset.i].name));
  clearInterval(ticking);if(run.kind==='daily')ticking=setInterval(()=>{const e=$('count2');if(!e||view!=='end')return clearInterval(ticking);e.textContent=toNext()},1000);
  const c=Ride.ticket({title:label(run),date:new Date(Date.now()+288e5).toISOString().slice(0,10),metres:num(m)+' m',rank,sigs:run.r.map(x=>x.sig)});
  $('tick').append(art(c,`Souvenir ticket: ${label(run)}, ${num(m)} m, ${rank}`));
  if(won.length)$('wonart').append(art(Ride.portrait(won[0][0]),''));
  // save the ticket: the share sheet on phones, a download everywhere else
  {const k=$('keep'),name=`ding-ding-${label(run).toLowerCase().replace(/\W+/g,'-')}.png`;k.hidden=false;let pic=null;c.toBlob(b=>pic=b);
  const phone=matchMedia('(pointer:coarse)').matches;if(phone&&navigator.canShare?.({files:[new File([''],name,{type:'image/png'})]}))k.textContent='Share ticket';
  k.onclick=async()=>{if(!pic)return;const f=new File([pic],name,{type:'image/png'});
    if(phone&&navigator.canShare?.({files:[f]})){try{await navigator.share({files:[f]})}catch{}return}
    const l=document.createElement('a');l.href=URL.createObjectURL(pic);l.download=name;l.click();setTimeout(()=>URL.revokeObjectURL(l.href),9000);k.textContent='Saved'}}
  $('copy').onclick=async()=>{
    const s=`Ding Ding 叮叮\n${label(run)}: ${num(m)} m\nSignals ${run.r.map(x=>x.sig?'T'+x.sig:'–').join(' ')}\n${location.href.split(/[?#]/)[0]}`;
    try{await navigator.clipboard.writeText(s);$('copy').textContent='Copied'}
    catch{const t=document.createElement('textarea');t.value=s;t.readOnly=true;t.rows=4;t.style.cssText='width:100%;font:inherit;margin-top:10px';t.setAttribute('aria-label','Result to copy');$('copy').parentNode.after(t);t.select();$('copy').disabled=true}};
  $('again').onclick=()=>free('all');$('back').onclick=home;
  if(won.length)sound.unlock();
  show('end');pop($('end'));
}
/* ---------- my rides: past days, numbers, best answers found, hats ---------- */
const HATS=[['','No hat','Yours from the start',()=>1],['cap','Conductor\'s cap','Finish a ride',()=>store.dives>0],['paper','Bing sutt paper cap','Finish 5 rides',()=>store.dives>4],['helmet','Scaffolder\'s helmet','Reach 3,000 m',()=>store.best>=3000],['hakka','Hakka hat','A 3-day daily streak',()=>store.longest>2],['tile','Red dragon tile','Find 3 Signal 10 answers',()=>Object.keys(store.pearls).length>2],['crown','Tram king\'s crown','Reach 5,000 m',()=>store.best>=5000],['santa','Santa hat','Ride at Christmas',()=>store.hats.xmas],['lion','Lion dance head','Ride at Lunar New Year',()=>store.hats.lny],['rabbit','Rabbit lantern ears','Ride at Mid-Autumn',()=>store.hats.moon]];
const owns=h=>!!h[3]();
const TABS={past:'Past days',stats:'Stats',finds:'Signal 10s',hats:'Hats'};
function mine(tab='past'){
  $('tabs').innerHTML=Object.entries(TABS).map(([k,v])=>`<button role="tab" id="tab-${k}" aria-selected="${k===tab}" aria-controls="panel" data-k="${k}">${v}</button>`).join('');
  const box=$('panel');box.setAttribute('aria-labelledby','tab-'+tab);
  if(tab==='past'){
    const n=today();box.innerHTML='<p>Every daily ride so far. Past days don\'t change your streak.</p><div class="days">'+Array.from({length:Math.min(n,400)},(_,i)=>n-i).map(d=>{const r=store.done[d],m=r?r.r.reduce((s,x)=>s+x.pts,0)*10:0;return`<button class="day${r?' has':''}" data-d="${d}"><span>${d===n?'Today':'Ride '+d}</span><b>${r?num(m)+' m':'Play'}</b></button>`}).join('')+'</div>';
  }else if(tab==='stats'){
    const h=store.hist,c=[10,9,8,3,1,0].map(s=>[s,h.reduce((a,x)=>a+x.s.filter(v=>v===s).length,0)]),mx=Math.max(1,...c.map(x=>x[1])),avg=h.length?h.reduce((a,x)=>a+x.p,0)/h.length*10:0;
    box.innerHTML=`<dl>${[['Rides',store.dives],['Best',num(store.best)+' m'],['Average',h.length?num(avg)+' m':'–'],['Longest streak',store.longest]].map(([k,v])=>`<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl><h3>Answers by signal</h3>${c.map(([s,n])=>`<div class="bar">${sig(s)}<i style="width:${n/mx*70}%"></i><span>${n}</span></div>`).join('')}${store.dives>h.length?'<p>Averages and signals count from the update that added this page.</p>':''}`;
  }else if(tab==='finds'){
    const got=PROMPTS.filter(p=>store.pearls[p.id]);
    box.innerHTML=`<p>Each prompt hides one Signal 10 answer. You have found ${got.length} of ${PROMPTS.length}.</p>`+[...got,...PROMPTS.filter(p=>!store.pearls[p.id])].map(p=>{const g=store.pearls[p.id]?Match.prep(p).list.find(x=>x.t===4):null;return`<div class="find${g?' has':''}">${sig(g?10:0)}<div><b>${g?esc(g.name):'Not found yet'}</b><small>${esc(p.q)}</small>${g?`<p>${esc(p.f)}</p>`:''}</div></div>`}).join('');
  }else{
    box.innerHTML='<div class="hats">'+HATS.map(h=>`<button class="hatb" data-h="${h[0]}" ${owns(h)?'':'disabled'} aria-pressed="${store.hat===h[0]}"><i></i><b>${h[1]}</b><small>${store.hat===h[0]?'Wearing it':owns(h)?'Put it on':h[2]}</small></button>`).join('')+'</div>';
    box.querySelectorAll('.hatb').forEach((b,i)=>b.firstElementChild.append(art(Ride.portrait(HATS[i][0]),'')));
  }
  if(!$('mybox').open)$('mybox').showModal();box.scrollTop=0;
}
$('tabs').onclick=e=>{const b=e.target.closest('[data-k]');if(b){sound.click();mine(b.dataset.k);$('tab-'+b.dataset.k).focus()}};
$('tabs').onkeydown=e=>{const k=Object.keys(TABS),i=k.indexOf(document.activeElement.dataset.k),j=e.key==='ArrowRight'?i+1:e.key==='ArrowLeft'?i-1:-9;if(j>-9){const t=k[(j+k.length)%k.length];mine(t);$('tab-'+t).focus()}};
$('panel').onclick=e=>{
  const d=e.target.closest('[data-d]'),h=e.target.closest('[data-h]');
  if(h){store.hat=h.dataset.h;save();Ride.wear(store.hat);sound.click();mine('hats');$('panel').querySelector(`[data-h="${store.hat}"]`).focus()}
  if(d){const n=+d.dataset.d,r=store.done[n];$('mybox').close();if(r){run=r;results()}else start(n===today()?'daily':'past',n,dailySet(n))}
};
$('mine').onclick=()=>{sound.click();mine()};$('shut2').onclick=()=>$('mybox').close();
const free=t=>{start('free',t,t==='season'?mix(SEASONS[SEASON].ids,Math.random).slice(0,7):freeSet(t));if(t==='season'){const f=()=>{if(run.kind==='free')run.season=SEASON};f();const a=after;if(a)after=()=>{a();f();save()};else save()}};
function home(){
  clearInterval(timer);clearInterval(ticking);open=false;after=null;Ride.panic(false);Sound.tense(false);
  const n=today(),done=store.done[n],r=store.run;
  $('daily').textContent=r?`Continue ${label(r).toLowerCase()}, prompt ${Math.min(7,r.r.length+1)}`:done?'See today\'s result':'Play daily ride '+n;
  $('daily').onclick=()=>{if(r){run=r;Ride.reset(total()*10);run.r.length<7?ask(true):finish()}else if(done){run=done;results()}else start('daily',n,dailySet(n))};
  $('chips').innerHTML=[...(SEASON?[['season',SEASONS[SEASON].name+' ride']]:[]),['all','Free ride'],...Object.entries(TOPICS)].map(([k,v])=>`<button class="ghost" data-t="${k}">${v}</button>`).join('');$('chips').className=SEASON?'chips four':'chips';
  $('stats').textContent=store.dives?`Best ${num(store.best)} m, ${store.dives} ${store.dives===1?'ride':'rides'}, daily streak ${store.last>=n-1?store.streak:0}`:`${PROMPTS.length} prompts, over 100 answers to each`;
  Ride.reset();show('home');Ride.board(SEASON?SEASONS[SEASON].plate:'叮叮');
}
$('chips').onclick=e=>{const b=e.target.closest('[data-t]');if(b)free(b.dataset.t)};
$('more').onclick=()=>{const m=$('more');m.setAttribute('aria-expanded',m.getAttribute('aria-expanded')!=='true')};
$('pass').onclick=()=>settle(null);
$('home2').onclick=()=>{if(view!=='home')home()};
$('tiers').innerHTML=TIERS.map(t=>`<li>${sig(t[0])}<span><b>Signal ${t[0]}</b>, ${t[1]} points. ${t[2]}${t[0]===10?', one per prompt':''}.</span></li>`).join('');
$('how').onclick=()=>$('rules').showModal();$('shut').onclick=()=>$('rules').close();
$('calm').checked=store.calm;$('snd').checked=store.snd;
$('calm').onchange=e=>{store.calm=e.target.checked;save()};$('snd').onchange=e=>{store.snd=e.target.checked;save();voice()};$('mus').checked=store.mus;$('mus').onchange=e=>{store.mus=e.target.checked;save();voice()};
$('share').checked=store.share;Crowd.share(store.share);$('share').onchange=e=>{store.share=e.target.checked;Crowd.share(store.share);save()};
$('mute').onclick=()=>{store.mute=!store.mute;save();voice()};voice();
if(!owns(HATS.find(h=>h[0]===store.hat)||HATS[0]))store.hat='';Ride.wear(store.hat);
home();
}
