// All sound is made here, live, with no audio files: effects, the tram, the street outside and a short tune.
const Sound=(()=>{
let ac,out,fxG,musG,rumble,street,noiseBuf,on={snd:true,mus:true,mute:false},tense=false,timer=0,step=0,next=0,lastAt=0,lastClack=0,nextStreet=0;
const hz=m=>440*2**((m-69)/12);
function boot(){
  if(ac){if(ac.state==='suspended'&&!document.hidden)ac.resume().catch(()=>{});return}
  try{ac=new(window.AudioContext||window.webkitAudioContext)()}catch{return}
  const c=ac.createDynamicsCompressor();c.threshold.value=-14;c.ratio.value=5;out=ac.createGain();out.connect(c).connect(ac.destination);
  fxG=ac.createGain();fxG.connect(out);musG=ac.createGain();musG.connect(out);
  noiseBuf=ac.createBuffer(1,ac.sampleRate*2,ac.sampleRate);const d=noiseBuf.getChannelData(0);let b=0;for(let i=0;i<d.length;i++){b=b*.96+(Math.random()*2-1)*.2;d[i]=b*1.6+(Math.random()*2-1)*.12}
  const loop=(type,f,q)=>{const s=ac.createBufferSource(),l=ac.createBiquadFilter(),v=ac.createGain();s.buffer=noiseBuf;s.loop=true;l.type=type;l.frequency.value=f;l.Q.value=q;v.gain.value=0;s.connect(l).connect(v).connect(fxG);s.start();return{f:l.frequency,g:v.gain}};
  rumble=loop('lowpass',150,.8);street=loop('bandpass',620,.5);
  apply();next=ac.currentTime+.15;timer=setInterval(tick,60);
}
function apply(){if(!ac)return;const t=ac.currentTime;out.gain.setTargetAtTime(on.mute?0:.9,t,.03);fxG.gain.setTargetAtTime(on.snd?1:0,t,.03);musG.gain.setTargetAtTime(on.mus?1.7:0,t,.12)}
function tone(f,at,len,g=.12,type='sine',to,bus){if(!ac)return;const o=ac.createOscillator(),v=ac.createGain(),t=Math.max(ac.currentTime,ac.currentTime+at);v.gain.value=0;o.type=type;o.frequency.setValueAtTime(f,t);if(to)o.frequency.exponentialRampToValueAtTime(to,t+len);v.gain.setValueAtTime(.0001,t);v.gain.exponentialRampToValueAtTime(g,t+.004);v.gain.exponentialRampToValueAtTime(.0001,t+len);o.connect(v).connect(bus||fxG);o.start(t);o.stop(t+len+.02)}
function hiss(at,len,f,g=.1,type='bandpass',q=1,bus){if(!ac)return;const s=ac.createBufferSource(),l=ac.createBiquadFilter(),v=ac.createGain(),t=Math.max(ac.currentTime,ac.currentTime+at);v.gain.value=0;s.buffer=noiseBuf;l.type=type;l.frequency.value=f;l.Q.value=q;v.gain.setValueAtTime(.0001,t);v.gain.exponentialRampToValueAtTime(g,t+.002);v.gain.exponentialRampToValueAtTime(.0001,t+len);s.connect(l).connect(v).connect(bus||fxG);s.start(t,Math.random());s.stop(t+len+.02)}
// the tram's foot gong: a struck bell has overtones that are not whole multiples
const gong=(at,g=.16)=>[[1180,1,1.1],[2360*1.19,.45,.6],[1180*3.76,.22,.3],[590,.3,.8]].forEach(([f,k,l])=>tone(f,at,l,g*k));
const fx={
  bell(n){if(!n){tone(196,0,.4,.14,'triangle',98);return hiss(0,.25,300,.12,'lowpass')}for(let i=0;i<(n>4?2:1);i++){gong(i*.6);gong(i*.6+.19)}const run=[72,76,79,84,88,91];for(let i=0;i<=n;i++)tone(hz(run[i]),.12+i*.085,.4,.07,'triangle');if(n>4)[84,88,91,96].forEach((m,i)=>tone(hz(m),1.25+i*.1,.8,.06,'triangle'))}, // ding ding, then a rising flourish
  start(){gong(0);gong(.17);hiss(.35,.5,900,.05,'highpass')},
  pass(n){tone(hz(67+n),0,.1,.06,'square');hiss(0,.08,2400,.09)},
  fix(){tone(660,0,.08,.05,'square');tone(990,.09,.12,.05,'square')},
  nope(){tone(150,0,.13,.09,'square',110);tone(120,.12,.16,.08,'square',85)},
  tick(){tone(1320,0,.04,.05,'square')},
  key(){hiss(0,.02,3200,.035)},
  click(){tone(520,0,.05,.05,'square');tone(780,.04,.06,.04,'square')},
  unlock(){[79,84,88,91].forEach((m,i)=>tone(hz(m),i*.09,.35,.07,'square'))},
  brake(){hiss(0,.7,1900,.05,'bandpass',6);tone(2100,.05,.5,.012,'sawtooth',1300)}
};
/* what you hear out of the window, by district */
const STREET=[
  ()=>{tone(116,0,1.3,.05,'sawtooth',114);tone(146,0,1.3,.035,'sawtooth',144)},                                            // ferry horn
  ()=>{for(let i=0;i<7;i++)hiss(i*.13+Math.random()*.05,.05,1500+Math.random()*900,.05,'bandpass',3)},                     // dried seafood being shovelled
  ()=>{for(let i=0;i<16;i++)tone(980,i*(i<6?.24:.11)-(i<6?0:-.78),.025,.03,'square')},                                     // the crossing: slow ticks, then go
  ()=>{for(let i=0;i<22;i++)hiss(i*.045+Math.random()*.05,.03,2600+Math.random()*2400,.05,'bandpass',5)},                  // washing the mahjong tiles
  ()=>{for(let i=0;i<20;i++)tone(980,i*.1,.025,.03,'square')},
  ()=>{for(let i=0;i<5;i++){hiss(i*.21,.05,700,.12,'lowpass');tone(180,i*.21,.05,.05,'triangle',90)}},                     // the butcher's cleaver
  ()=>{[[262,1,3],[262*2.4,.3,1.6],[262*3.9,.12,.9]].forEach(([f,k,l])=>tone(f,0,l,.09*k))},                               // temple bell
  ()=>{for(let i=0;i<3;i++)tone(1500+i*120,i*.22,.16,.025,'triangle',2100)}                                                // gulls
];
/* the tune: sixteen bars in F, written for this game. One number is a note, 0 is a rest, each bar is eight half-beats */
const LEAD=[72,0,74,72,69,0,67,0, 69,0,72,0,74,0,0,0, 74,0,77,74,72,0,69,0, 67,0,0,69,67,0,0,0, 72,0,74,72,69,0,72,0, 77,0,74,0,72,0,69,0, 70,0,69,67,65,0,67,0, 67,0,0,0,72,0,74,0,
 77,0,0,76,74,0,72,0, 74,0,0,72,69,0,0,0, 70,0,72,74,77,0,74,0, 72,0,0,0,0,0,69,72, 77,0,0,76,74,0,72,0, 74,0,72,0,69,0,65,0, 67,0,69,70,67,0,64,0, 65,0,0,0,0,0,0,0];
const CH=[[41,60,64,69],[38,60,65,69],[46,58,62,69],[36,58,64,67],[45,60,64,67],[38,60,65,69],[43,58,62,65],[36,58,62,64],[46,58,62,65],[41,57,60,65],[43,58,62,65],[36,58,64,67],[46,58,62,65],[45,55,60,64],[36,58,62,64],[41,57,60,65]];
function note(t){
  const at=t-ac.currentTime,s=step%128,bar=s>>3,k=s%8,c=CH[bar],m=LEAD[s],rest=(step>>7)%3===2; // every third time round the lead sits out
  if(m&&!rest){tone(hz(m),at,.42,.085,'triangle',0,musG);tone(hz(m+12),at,.16,.014,'square',0,musG)}
  if(k===0||k===5)tone(hz(c[0]),at,k?.22:.42,.13,'triangle',0,musG);if(k===4)tone(hz(c[0]+7),at,.3,.1,'triangle',0,musG);
  if(k===2||k===6)for(let i=1;i<4;i++)tone(hz(c[i]),at+i*.012,.2,.022,'square',0,musG);
  if(k%2)hiss(at,.035,6500,.03,'highpass',1,musG);if(k===2||k===6)hiss(at,.07,1800,.045,'bandpass',1,musG);
}
function tick(){
  if(!ac||ac.state!=='running')return;const t=ac.currentTime,beat=60/(tense?124:98)/2;
  if(next<t-.3)next=t+.05;while(next<t+.16){if(on.mus)note(next);step++;next+=beat*(step%2?1.12:.88)}
  const v=Math.min(1,Ride.speed()/900),at=Ride.at();
  rumble.g.setTargetAtTime(.015+v*.14,t,.12);rumble.f.setTargetAtTime(120+v*260,t,.12);street.g.setTargetAtTime(.035,t,.5);
  if(Math.abs(at-lastAt)>26){lastAt=at;if(t-lastClack>.11){lastClack=t;const g=.05+v*.12;tone(95,0,.05,g,'triangle',52);tone(95,.045,.05,g*.8,'triangle',52)}} // wheels over the joints
  if(t>nextStreet){if(nextStreet&&on.snd)STREET[Ride.district()]();nextStreet=t+6+Math.random()*8}
}
for(const e of['pointerdown','keydown'])addEventListener(e,boot,true);
document.addEventListener('visibilitychange',()=>{if(ac)document.hidden?ac.suspend():ac.resume().catch(()=>{})});
return{fx,set(o){Object.assign(on,o);apply()},tense(v){tense=v},get ctx(){return ac},get out(){return out}};
})();
