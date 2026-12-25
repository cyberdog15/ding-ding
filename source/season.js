// What time of year it is in Hong Kong, for the street decorations, the seasonal ride and three of the hats.
const SEASONS={
  xmas:{name:'Christmas',plate:'聖誕快樂',ids:['outing','mall','sweet','ride','toy','song','dish','custom','snack','chain']},
  lny:{name:'Lunar New Year',plate:'恭喜發財',ids:['custom','dish','sweet','yumcha','wet','surname','gname','home','snack','mahjong']},
  moon:{name:'Mid-Autumn',plate:'中秋快樂',ids:['custom','sweet','brand','outing','snack','wet','dish','chain','coast','drink']},
  typhoon:{name:'Typhoon season',plate:'八號風球',ids:['event','home','sight','school','wet','coast','job','noodle','tv','cct']}
};
const SEASON=(()=>{
  const d=new Date(Date.now()+288e5),m=d.getUTCMonth()+1,day=d.getUTCDate();
  try{ // the lunar calendar comes with the browser
    const p=new Intl.DateTimeFormat('en-u-ca-chinese',{month:'numeric',day:'numeric',timeZone:'UTC'}).formatToParts(d),g=t=>p.find(x=>x.type===t).value,lm=g('month'),ld=+g('day');
    if(lm==='1'&&ld<16||lm==='12'&&ld>22)return'lny';if(lm==='8'&&ld>7&&ld<18)return'moon';
  }catch{}
  if(m===12&&day>9||m===1&&day<2)return'xmas';
  return m>6&&m<10?'typhoon':'';
})();
