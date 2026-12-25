"""Builds the standalone website in site/ from the game's files, and zips it.
python3 make_site.py [https://the-address-it-will-live-at/]
The address is optional. With it, chat apps can show the picture when the link is shared."""
import hashlib,json,os,re,shutil,sys,zipfile
here=os.path.dirname(os.path.abspath(__file__));os.chdir(here)
url=(sys.argv[1].rstrip('/')+'/') if len(sys.argv)>1 else ''
JS='data facts facts2 match season ride sound game'.split()
rd=lambda p:open(p,encoding='utf8').read()
def swap(s,pairs):
    for a,b in pairs:
        assert s.count(a)==1,(s.count(a),a[:80]);s=s.replace(a,b)
    return s
os.makedirs('site',exist_ok=True)
game=swap(rd('game.js'),[
 # nothing is collected on the website, so there is no review button and no player counts
 ("$('odd').hidden=!!(m.guess||m.close||training());","$('odd').hidden=true;"),
 ("\\nhttps://claude.ai/artifact/EvQd2qYJWo19S8ZNvfRink`","\\n${location.href.split(/[?#]/)[0]}`"),
])
a=game.index("  self.claude?.use?.('downloads')");b=game.index("\n",a)
game=game[:a]+"""  // save the ticket: the share sheet on phones, a download everywhere else
  {const k=$('keep'),name=`ding-ding-${label(run).toLowerCase().replace(/\\W+/g,'-')}.png`;k.hidden=false;let pic=null;c.toBlob(b=>pic=b);
  const phone=matchMedia('(pointer:coarse)').matches;if(phone&&navigator.canShare?.({files:[new File([''],name,{type:'image/png'})]}))k.textContent='Share ticket';
  k.onclick=async()=>{if(!pic)return;const f=new File([pic],name,{type:'image/png'});
    if(phone&&navigator.canShare?.({files:[f]})){try{await navigator.share({files:[f]})}catch{}return}
    const l=document.createElement('a');l.href=URL.createObjectURL(pic);l.download=name;l.click();setTimeout(()=>URL.revokeObjectURL(l.href),9000);k.textContent='Saved'}}"""+game[b:]
game="const Crowd={share(){},say(){},line:()=>'',report:async()=>false}; // player counts need a shared store, which the website does not have\n"+game
assert 'claude' not in game
out={'game.js':game}
for n in JS[:-1]: out[n+'.js']=rd(n+'.js')
text='Hong Kong trivia on the last tram. The rarer your answer, the further your dumpling rides.'
h=rd('index.html')
h=re.sub(r'<link rel="artifact-thumbnail"[^>]*>\n<meta name="claude:search"[^>]*>',f'''<meta name="description" content="{text}">
<meta property="og:type" content="website">
<meta property="og:title" content="Ding Ding 叮叮">
<meta property="og:description" content="{text}">
<meta property="og:image" content="{url}thumb.png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
{f'<meta property="og:url" content="{url}">' if url else ''}
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#6a1f4c">
<link rel="icon" type="image/png" href="icon-192.png">
<link rel="apple-touch-icon" href="icon-180.png">
<link rel="manifest" href="manifest.webmanifest">''',h)
a=h.index('  <label class="opt"><input type="checkbox" id="share">');b=h.index('</p>',a)+4
h=h[:a]+'  <input type="checkbox" id="share" hidden>\n  <p>Your rides, stats and hats are saved in this browser, on this device only.</p>'+h[b:]
h=swap(h,[('<script src="crowd.js"></script>\n','')])
for n in JS: h=swap(h,[(f'src="{n}.js"',f'src="{n}.js?v={hashlib.sha256(out[n+".js"].encode()).hexdigest()[:8]}"')])
assert 'claude' not in h
out['index.html']=h
out['manifest.webmanifest']=json.dumps(dict(name='Ding Ding 叮叮',short_name='Ding Ding',description=text,start_url='./',scope='./',display='standalone',background_color='#6a1f4c',theme_color='#6a1f4c',icons=[dict(src=f'icon-{s}.png',sizes=f'{s}x{s}',type='image/png') for s in(192,512)]),ensure_ascii=False,indent=1)
for n,t in out.items(): open('site/'+n,'w',encoding='utf8').write(t)
for n in 'pixel.woff2 pixel-license.txt thumb.png'.split(): shutil.copy(n,'site/'+n)
for s in(180,192,512): shutil.copy(f'icons/icon-{s}.png','site/')
with zipfile.ZipFile('ding-ding-website.zip','w',zipfile.ZIP_DEFLATED) as z:
    for n in sorted(os.listdir('site')): z.write('site/'+n,n)
print(len(os.listdir('site')),'files,',os.path.getsize('ding-ding-website.zip')//1024,'KB zipped')
