// Understands what a player meant to type: exact spellings, missing words, typos, sound-alike romanisation and Chinese.
const Match=(()=>{
const han=/\p{Script=Han}/u;
const flat=s=>s.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f'’.`]/g,'').replace(/&/g,' and ').replace(/[^\p{L}\p{N}+*]+/gu,' ').trim();
const tight=s=>s.replace(/ /g,'');
const FILLER=/\b(the|a|an|of|in|and|hong|kong|hk|station|mtr|road|street|avenue|estate|court|gardens?|village|tsuen|island|beach|bay|park|country|reservoir|temple|museum|school|college|hospital|market|plaza|centre|center|building|tower|mountain|hill|peak|festival|day|typhoon|bun|rice|noodles?|soup|tea|cake|drink|shop|store|driver|game|tile|movie|film|song|drama|show)\b/g;
const bare=s=>tight(flat(s).replace(FILLER,' '));
const one=s=>s.length>4?s.replace(/(es|s)$/,''):s; // plural or not
// Folds the many ways of spelling Cantonese sounds, and common English slips, into one key
function sound(s){
  return s.replace(/ph/g,'f').replace(/tz|ts|ch|dz|zh|cz|j|z|q/g,'c').replace(/c(?=[aou]|k)/g,'c').replace(/x|sh/g,'s').replace(/kw|gw|qu/g,'g').replace(/ck|k/g,'g').replace(/p/g,'b').replace(/t/g,'d').replace(/v/g,'w')
    .replace(/ng/g,'n').replace(/(oeng|eung|eong|iong|eun|oen|eon)/g,'in').replace(/eoi|eui|oi|ui/g,'u').replace(/ow|ou|au|aau|ao|aw/g,'o').replace(/ee|ie|ea|ei|ey|ai|aai|ay|uy/g,'i').replace(/oo|yu|ue|eu|oe|eo/g,'u').replace(/[ey]/g,'i').replace(/aa+/g,'a').replace(/h(?![aeiou])/g,'').replace(/(.)\1+/g,'$1');
}
const jy=s=>s.replace(/j/g,'y').replace(/z/g,'j').replace(/c/g,'ch'); // Jyutping letters to everyday ones
function lev(a,b,m){ // edit distance with swapped neighbours, abandoned once it passes m
  const n=b.length;if(Math.abs(a.length-n)>m)return 99;
  let p2,p=Array.from({length:n+1},(_,i)=>i);
  for(let i=1;i<=a.length;i++){const c=[i];let lo=i;for(let j=1;j<=n;j++){let v=Math.min(p[j]+1,c[j-1]+1,p[j-1]+(a[i-1]!==b[j-1]));if(i>1&&j>1&&a[i-1]===b[j-2]&&a[i-2]===b[j-1])v=Math.min(v,p2[j-2]+1);c[j]=v;if(v<lo)lo=v}if(lo>m)return 99;p2=p;p=c}
  return p[n];
}
function prep(p){
  if(p.list)return p;
  p.list=[];p.exact=new Map();p.short=new Map();p.keys=[];
  const put=(m,k,e)=>{if(!k)return;const s=m.get(k);if(!s)m.set(k,[e]);else if(!s.includes(e))s.push(e)};
  p.a.forEach((s,t)=>s&&s.split(';').forEach(x=>{
    const all=x.split('|'),note=all.find(v=>v[0]==='~'),k=all.filter(v=>v[0]!=='~'),e={name:k[0],zh:k.find(v=>han.test(v))||'',alt:k.slice(1).filter(v=>!han.test(v)&&v.length>2),t,note:note?note.slice(1):''};
    p.list.push(e);
    for(const v of k){
      const f=flat(v),d=tight(f);put(p.exact,d,e);put(p.exact,one(d),e);
      if(p.n)continue;
      put(p.short,bare(v),e);
      if(!han.test(v))p.keys.push({d,s:sound(d),e,l:d.length});
      if(han.test(v)&&JYUT[v]){const j=tight(jy(JYUT[v]));p.keys.push({d:j,s:sound(j),e,l:j.length,j:true})}
    }
  }));
  return p;
}
// Typos allowed by length: none in short words, one from 5 letters, two from 10
const slack=n=>n<5?0:n<10?1:2;
/* {hit}: accepted. {hit,guess:true}: one slip-fixed reading, for the player to confirm. {close:true}: near several answers, so the player must spell it */
function find(p,text){
  prep(p);const f=flat(text),a=tight(f);if(!a)return{};
  const direct=p.exact.get(a)||p.exact.get(one(a));
  if(direct)return{hit:direct[0]};
  if(p.n||han.test(a))return{};
  const b=bare(text),sh=b.length>3&&(p.short.get(b)||(b===a?null:p.exact.get(b)));
  if(sh)return sh.length===1?{hit:sh[0]}:{close:true}; // "Nathan" for Nathan Road, but not when it fits several
  if(a.length<5)return{};
  const m=slack(a.length),sa=sound(a),by=new Map(),put=(e,d)=>{if(d<(by.get(e)??9))by.set(e,d)};
  for(const k of p.keys){
    if(!k.j)put(k.e,lev(a,k.d,Math.min(m,slack(k.l))+1));
    if(sa.length>3&&sa===k.s&&Math.abs(a.length-k.l)<4)put(k.e,1); // the same sounds, romanised another way
  }
  let best=9;for(const d of by.values())if(d<best)best=d;
  if(best>m+1)return{};
  const top=[...by].filter(x=>x[1]===best);
  if(top.length>1)return{close:true};
  return best<=m?{hit:top[0][0],guess:true}:{close:true};
}
return{prep,find};
})();
