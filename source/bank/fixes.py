"""Last corrections, applied to the finished prompts: explanations that must match the best answer, ratings, and wrong entries."""
import re
FACT={
'slang':"The full saying is about knowing there's a tiger on the mountain and climbing it anyway. Handy before a bad idea.",
'surname':"Sheung-kwun is one of the few two-character Chinese surnames, best known to Hongkongers from martial arts novels.",
'gname':"The character for Piu pictures a tiger with stripes, so it's a name for a tough boy. Actor Yuen Biao has it.",
'school':"Mercy marks are the few points a kind teacher finds to turn a 48 into a pass.",
'job':"Under the Canal Road flyover, women beat paper figures with an old shoe to drive off a customer's enemies.",
'loan':"Si be comes straight from \"spare\". A spare tyre is also what people call a roll of fat round the waist.",
'mahjong':"One dragon is one to nine of a single suit in one hand. Whether it earns extra depends on whose table you're at.",
'roadK':"Yu Chau Street in Sham Shui Po is known as Bead Street, for its shops full of beads, buttons and ribbon.",
'roadN':"The road is named after Bride's Pool, where a bride is said to have drowned when her sedan chair slipped on the way to her wedding.",
'estU':"Model Housing Estate in North Point dates from the early 1950s and is the oldest public housing estate still standing.",
'estN':"Clague Garden Estate in Tsuen Wan is a Housing Society estate, named after the businessman Sir Douglas Clague.",
'public':"The playground in Tuen Mun keeps the name of a small island, Mouse Island, that vanished when the shore was filled in.",
'singer':"Teddy Robin sang with the Playboys in the 1960s beat boom, before Cantopop had a name, then moved into film.",
'wan':"Wan means bay, and this is one of the many small inlets that most people only ever see on a map.",
'tai':"Siu Lek Yuen was a cluster of villages in Sha Tin. The name now covers a whole district of estates and industrial blocks.",
}
TIER={
'star':{'Jackie Chan':0,'Tony Leung':0,'Carina Lau':1,'Hacken Lee':1,'Hins Cheung':1,'Priscilla Chan':1,'Danny Chan':1,'Lau Ching-wan':1,'Cecilia Cheung':1,'Nick Cheung':1},
'hike':{'High Island':2,'Sai Kung East':1,"Dragon's Back":0,'Kowloon':2},
'museum':{'Hong Kong Science Museum':1,'Ten Thousand Buddhas Monastery':1},
'estN':{'Tin Yiu Estate':2},
'outing':{'Lion Rock':1,'Tai Mo Shan':1,'Shek O':1,'M+':1,'Kowloon Park':1,'Peak Tram':1,'Ngong Ping 360':1,'Sham Shui Po':2,'Tung Chung':2,'Citygate Outlets':2,'Po Lin Monastery':2,'Che Kung Temple':2,'Ten Thousand Buddhas Monastery':2,'Hong Kong Heritage Museum':2,'Sunset Peak':2,'Lantau Peak':2},
'home':{'Instant noodles':2},'chain':{'Salad':3},
}
DROP={'film':r'^(Rush Hour|Kung Fu Panda|Shanghai (Noon|Knights)|The Karate Kid|The Tuxedo|The Forbidden Kingdom)'}
def fix(out):
    for p in out:
        i=p['id'];p['f']=FACT.get(i,p['f']);rows=[[x for x in s.split(';') if x] for s in p['a']]
        for name,t in TIER.get(i,{}).items():
            for r,row in enumerate(rows):
                for x in list(row):
                    if r<4 and x.split('|')[0]==name and r!=t: row.remove(x);rows[t].append(x)
        if i in DROP: rows=[[x for x in row if not re.match(DROP[i],x)] for row in rows]
        p['a']=[';'.join(row) for row in rows]
