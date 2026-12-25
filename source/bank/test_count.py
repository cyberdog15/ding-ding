import re,sys
for b in re.split(r'\n(?=@)',open('bank/9-more.txt',encoding='utf8').read()):
    ls=b.strip().split('\n');c=[(l.split(':',1)[0],len([x for x in l.split(':',1)[1].split(';') if x.strip()])) for l in ls[1:]]
    print(ls[0].split('|')[0],c,sum(x[1] for x in c),'junk:',[x.strip()[:30] for l in ls[1:] for x in re.split('[;|]',l) if x.strip().endswith(' old')])
