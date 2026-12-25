"""Builds ../data.js from the text lists here, the first question bank (v1.js) and the open HK bus dataset.
usage: python3 build.py routeFareList.json   (needs: pip install ToJyutping; node)"""
import json,re,sys,subprocess,collections,statistics,glob,os
import ToJyutping
os.chdir(os.path.dirname(os.path.abspath(__file__)))
HAN=re.compile(r'[\u3400-\u9fff\U00020000-\U0003ffff]')
key=lambda s:re.sub(r'[^\w]','',s.lower())
OLD=json.loads(subprocess.check_output(['node','-e',"const s=require('fs').readFileSync('v1.js','utf8');console.log(JSON.stringify(new Function(s+';return PROMPTS')()))"]))
def split(t): return [[v.strip() for v in e.split('|') if v.strip()] for e in t.split(';') if e.strip()]

DROP={
'tv':"Pleasure and Sorrow;Music Bank;Hong Kong 1960s Gala;Food for the Soul;Good Show Good Kitchen;Bazaar Carnivals;Fly with Me;Boom Boom Ba;Money Smart;Walk the Hong Kong;Anthology of Hong Kong Architecture;Extra;Travel Man;The Pitiful Office;The Final Verdict;The Righteous Fists;The Seasons;Wax and Wane;The Greatest Lovers;Cold Blood Warm Heart;Aiming High;Web of Love;Heart Alert;Phoenix Rising;AI Romantic;Speakers of Law;Sinking City;Incredible Mama;The Truth About Fame;Beyond the Common Ground;Generation Slash;Night Shift;Showman's Show;Triumph in the Skies 3;Tung Wah special;Romantic Repertoire;Feather in the Air;Sign, Sealed & Delivered;P.S. Man;Homegrown Flavours;Sze U Tonight;Beyond the Realm;Files of Justice;I SWIM;Kids Click;After School ICU;Fun Abroad;Error;ICAC drama;We Got Game;The Voice;Neighborhood Gourmet;Good Cheap Eats",
'cartoon':"Agent Fat Boy;Milkfed;Boogie;Tenshi ni Narumon;Bookworm;Black Cat Detective",
'character':"Shaolin Soccer goalkeeper;Tuen Mun;Jorkin;Siu Ling Siu;Mo Kei;Dan Chu;Tyger Leung;Lau Kin;Fat Tong Monk;Goosie;Darby;May;Goosie Goose;Colt;Bad Mood Lazy Pig;Lai Fu;Agent Fat Boy;Kitty Uncle;Ha Fan-yau;Mo Kwan-lun;Lee Kang;Fong Chung-sum;Jewel of Greed;Crystal Boy;Turkey;Hung Yan;Stephen Chow;Golden Haired Lion's sword;Principal;Fai;Tou Lung Tou",
'event':"Edison Chen photo scandal;Double Tenth;Aberdeen;Oil Street;First Legco election;Hong Kong Bank strike;Lehman;Drainage;Seven golden 2023;Leung Tin-wai;Fish ball ban;2047;Sally;Kirogi;Dinah;Warren;Maliksi;Brenda;Halley's Comet;Clockenflap;McRefugees;Smoking ban",
'figure':"Joanna Tse;Lee Tung-foon;Tsang Yok-sing;Wong Yuk-man;Raymond Tsoi;Daisy Li;Janice Lau;Jack Wong;Derek Cruz;John Moore;Alice Li;Chan Fu-ming;Yam-Pak;Anthony Cheung;Joseph Lee;Jason Wu;Jimmy Choo;Wong Fei-hung;Chan King-ming;Alvin Yip;May Fung;Kwok Ka-wai;Lau Chu-pak;Leung Chin-man;Sham Kwok-fai;Finn Lau;So Wa Wai;Au Tak",
'sport':"Racing Post;Stewards;HK U23;Kowloon Cricket;Gold medal;Ozone;Paul Zimmerman;Tso Sing-yu;Bay Area Dragon Lions;Silver Lining;Tierce tierce;Elements ice rink;Happy Wednesday;Double Trio jackpot",
'media':"Ding Ding;Happy Family;Red Balloon;97 magazine;Mingpao Canada;TVBS;Uni Radio;Radio 5;Grown Up Seventeen;Arm Channel;See See TVB;Points Media;Dash;Saint;Wonder Boys;Teddy Bear;Racing Journal;Photography magazine;Car and Driver;Daddy, Mummy and I;Lau Fu Tze;Bomba;Dim Cook Guide;Smilemiann;TVB Classic;Property Times;Green daily;Fashion & Beauty;ViuTVsix;MyRadio;King of Fighters comic;Milk X;More",
'outing':"Water World Ocean Park;Fanling Wai;Woodside;Water Mill;Rainbow Seafood;Hong Kong Adventist;Hammer Hill;Ma Shi Po;Water taxi;Big Bus",
'sight':"Bottle opener building;Bird bridge;Stone lion;Two-way platform;Bamboo poles truck;Mall;Hospital;Man carrying a pig;Five phones on a taxi dashboard;Ladies pushing in;Triad-looking men;Butcher hooks;MTR toilet;Minibus speedometer;Loan ads",
'home':"Domestic helper;Grandma;Good Morning towel",
'ride':"Dark Side of Oz;Lingering Garden;Judge Doom;Crazy Climbers;Dreamland;Corner Cafe;Royal Princess Garden;Ginger;Tsui Tsui;Sai Yuen;Eagle;Old Dragon ride;Princess Tiana;Olaf Lucky Cookie;Jumpin' Jellyfish;Kids World;Swing ride;Balloon ride;Jia Jia;Karibuni Marketplace;Marvel land",
'school':"Tsuen Tsuen;Rough paper exercise;Dictation corrections;Barcode labels",
'custom':"Shoe luck;Rub the statue;No books as gifts;Chasing the bouquet;Number 13;Jumping over the coffin",
'surname':"Ngau;Kwan-ho;Cheuk-yan;Lum","gname":"Kau;Kwan-yin;Ying-tung;Ching-yi;Lung-kei;Gi;Hugh;Ngon;Zi","ename":"Keung;Siu;Hin",
'song':"天籟...星河傳說;朋友仔;蛋散;The Private Eyes;The Condor Heroes theme;IGNITED;Ignited;Seven Hundred Years Later",
'toy':"Operation;Snap;Baseball;Rugby;Computer class games;War Game;Baby Star",
'loan':"Inch;Yard;Talk show;Oats;Macaroni;Check;Carburettor;Horsepower;Cocktail;Shampoo;Plug;Counter;Shaft;Smart;Bonus;Foot;Mustard;Marmalade;Cable;Piston;Valve;Gasket;Accelerator;Cello;Trumpet;Harmonica;Champion;Penalty;Offside;Goal;Memo;Lottery;Captain;Vest;Bra;Polyester;Velvet;Mannequin;Lipstick;Junior;Cap;Sashimi;Virus;Gag;Croissant;Broccoli;Asparagus;Internet;Clone;Guard;Bacon;Sausage;Chips;Typhoon;Tennis;Sample;Buffet;Copy;Cancel;Quota;Feel;Friend;Fit;High;Doughnut;Bagel;Marshmallow;Yogurt;Ramen;Kiwi;Dollar;Mango;Avocado;Tuna;Lemon;Olive;Percentage;Inspector;Warrant;Model;Miss",
'job':"Barber shop shoe shiner;Shoeshine;Mahjong school staff;Bubble tea maker;Bird seller;Letterbox","noodle":"Fish shrimp","chain":"Hang Heung bakery;Tough;2%;Great;Angel Beauty","brand":"Outdoor","snack":"Coris whistle candy","dish":"Hot pot;Dim sum","mahjong":"Going to buy;Cooking the tiles;Half spicy half;Eight rounds",
}
ADD={
'loan':{2:"Cutlet|吉列; Toffee|拖肥; Wafer|威化; Puff|泡芙; Ounce|安士; Gallon|加侖; Ton|噸; Calorie|卡路里; Engine|引擎; Club|俱樂部; Snooker|士碌架; Jumbo|珍寶; Hippie|嬉皮士; Cookie|曲奇",3:"Scone|士干; Carat|卡; Cast|卡士; Hormone|荷爾蒙; Chiffon|雪紡; Khaki|卡其; Show hand|Five-card stud|梭哈; Ace|煙士; Full house|俘虜; Punk|龐克; Quinine|金雞納; Lorry|𨋍; Rugby ball|欖球; Hormones|荷爾蒙; Bourbon|波本; Sherry|雪利酒; Parfait|芭菲; Pesticide DDT|滴滴涕; Yoga|瑜伽; Trust|信託"},
'tv':{2:"So Good|蘇GOOD; Beautiful Cooking|美女廚房; Big Boys Club|兄弟幫",3:"What a Wonderful World|香港原味道; The Green Hope|綠色有約; Error Crazy Trip|ERROR自肥企画"},
'media':{2:"Pomato|小薯茄; Trial & Error|試當真"},
'figure':{3:"So Wa Wai|蘇樺偉"},
'character':{2:"Captain Cool|Jayden Koo|顧夏陽; Fat Lai|Fei Lo Lai|肥佬黎"},
'ride':{2:"Bumper cars|Bumper Blaster|橫衝直撞; Jia Jia|佳佳"},
'surname':{2:"Sze-to"},
}
GEM={ # list: (answer, fact)
'school':('Mercy marks|Sympathy marks|Pity marks|同情分',"The DSE was first sat in 2012, replacing the HKCEE and A-levels. Its top grade is written 5**."),
'home':('Good Morning towel|祝君早安毛巾',"Good Morning towels, thin and white with red 祝君早安 lettering, once hung in every barber shop and café."),
'custom':('Paper tiger offering|Paper tiger|White tiger offering|祭白虎',"In villain hitting, a paper tiger's mouth is smeared with pork fat so it cannot open and hurt you."),
'character':("Big Potato|大番薯","Big Potato is the short, round best friend of Old Master Q, whose strip began in the early 1960s."),
'event':('The 1937 typhoon|1937 typhoon|Great Hong Kong typhoon|丁丑風災',"The September 1937 typhoon came at night with a storm surge, and is thought to have killed about 11,000 people."),
'figure':('Tsang Tsou-choi|King of Kowloon|曾灶財|九龍皇帝',"The King of Kowloon spent decades covering walls and lamp posts with calligraphy claiming the land was his."),
'media':('Miss 13 Dots|Miss 13-Dot|十三點',"Miss 13 Dots, a fashion-mad 1960s comic heroine by Lee Wai-chun, wore a new outfit at every turn."),
'outing':('Tino the elephant|Lai Yuen elephant|Tino|天奴',"Lai Chi Kok Amusement Park, or Lai Yuen, had rides, a theatre, a zoo and an elephant called Tino. It closed in 1997."),
'sight':('Minibus speedometer|Speed display|Minibus speed display|車速顯示器',"Minibuses show their speed to passengers on a digital display, and it beeps when the driver goes over the limit."),
'surname':('Sheung-kwun|Sheung Kwun|Shangguan|上官',"Two-character surnames are rare in Hong Kong. Au-Yeung and Szeto are the ones most people have met."),
'gname':('Piu|彪',"Most Cantonese given names have two syllables: in Chan Ka-ming, Chan is the family name and Ka-ming the given name."),
'ename':('Chlorophyll',"Hong Kong is famous for inventive English names. Treacle, Decemb and Chlorophyll have all been reported."),
'mahjong':('One dragon|Pure straight|Dragon hand|一條龍',"Thirteen Orphans needs one of every terminal and honour tile. Everyone dreams of it and hardly anyone gets it."),
'cartoon':('McMug|McDull|麥嘜|麥兜',"McMug began as a gentle comic strip in 1988, years before cousin McDull got his own films."),
'chain':('Kee Wah Bakery|Kee Wah|奇華',"Kee Wah began in 1938 as a small grocery in Yau Ma Tei and became a go-to for bridal cakes and mooncakes."),
'song':('Below the Lion Rock|Under the Lion Rock|獅子山下',"\"Below the Lion Rock\" was the theme of an RTHK drama. Roman Tam's 1979 recording became the city's unofficial anthem."),
'sport':('So Wa Wai|So Wa-wai|蘇樺偉',"So Wa-wai won Paralympic gold in the 200 m at Beijing 2008. The 2021 film \"Zero to Hero\" tells the story."),
}
FIXNAME={'Kat-Ching':1,'Mak Sir':1} # first spelling is noise: drop it

lists={}
def add(L,ent,t,seen,force=False):
    ks=[key(v) for v in ent];h=[k for k in ks if k in seen]
    if h:
        e=seen[h[0]]
        for v in ent:
            if key(v) not in seen: e['k'].append(v);seen[key(v)]=e
        return
    e={'k':list(ent),'t':t};L.append(e)
    for k in ks: seen[k]=e
def finish(meta,rows,includes=()):
    """rows: {tier:[entries]}, includes: lists of already built entries"""
    L=[];seen={}
    drop={key(x) for x in DROP.get(meta['id'],'').split(';')}
    for t in (4,0,1,2,3):
        for ent in rows.get(t,[]):
            if ent[0] in FIXNAME: ent=ent[2:]
            if t<4 and key(ent[0]) in drop: continue
            if meta['id']=='loan' and not any(HAN.search(v) for v in ent): continue
            add(L,ent,t,seen)
    for inc in includes:
        for t,ent in inc:
            if key(ent[0]) in drop: continue
            add(L,ent,min(t,3),seen)
    lists[meta['id']]={**meta,'L':L}
def old(i): return [(t,e) for t,s in enumerate(OLD[i]['a']) for e in split(s)]

for f in sorted(glob.glob('[0-9]-*.txt')):
    for block in re.split(r'\n(?=@)',open(f,encoding='utf8').read()):
        if not block.startswith('@'): continue
        ls=block.strip().split('\n');i,t,q,fact=ls[0][1:].split('|',3)
        rows=collections.defaultdict(list);inc=[]
        for l in ls[1:]:
            if l.startswith('+'): inc.append(old(int(l[1:])))
            elif l and l[0]!='#':
                h,b=l.split(':',1);tier={'1':0,'3':1,'8':2,'9':3,'G':4}[h];ent=split(b);rows[tier]+=ent[:1] if tier==4 else ent
        for tier,b in ADD.get(i,{}).items(): rows[tier]+=split(b)
        if i in GEM: rows[4]=split(GEM[i][0]);fact=GEM[i][1]
        finish(dict(id=i,t=t,q=q,f=fact),rows,inc)
lists['yumcha']['q']='Something to order at yum cha'

# extra lists that only widen the first bank
def widen(i,t,q,f,olds,extra,gem):
    rows=collections.defaultdict(list);rows[4]=split(gem)
    for tier,b in extra.items(): rows[tier]+=split(b)
    finish(dict(id=i,t=t,q=q,f=f),rows,[old(o) for o in olds])
widen('actor','show','An actor from Hong Kong films or TV',OLD[27]['f'],[27],{2:"Lau Kong|劉江; Liza Wang|汪明荃; Adam Cheng|鄭少秋; Felix Wong|黃日華; Michael Miu|苗僑偉; Damian Lau|劉松仁; Gallen Lo|羅嘉良; Bobby Au-yeung|歐陽震華; Ada Choi|蔡少芬; Jessica Hsuan|宣萱; Charmaine Sheh|佘詩曼; Myolie Wu|胡杏兒; Tavia Yeung|楊怡; Fala Chen|陳法拉; Linda Chung|鍾嘉欣; Kevin Cheng|鄭嘉穎; Moses Chan|陳豪; Bosco Wong|黃宗澤; Ron Ng|吳卓羲; Wayne Lai|黎耀祥; Sheren Tang|鄧萃雯; Julian Cheung|Chilam|張智霖; Anita Yuen|袁詠儀; Athena Chu|朱茵; Dicky Cheung|張衛健; Shawn Yue|余文樂; Dayo Wong|黃子華; Terrance Lau|劉俊謙; Anson Lo|盧瀚霆; Keung To|姜濤; Michael Hui|許冠文; Sam Hui|許冠傑; Patrick Tam|譚耀文; Philip Keung|姜皓文; Stephy Tang|鄧麗欣; Ruco Chan|陳展鵬; Michael Wong|王敏德; Chin Ka-lok|錢嘉樂; Alex Fong|方中信; Jackie Lui|呂頌賢; Benny Chan|陳浩民; Joe Ma|馬德鐘; Niki Chow|周麗淇; Gigi Leung|梁詠琪; Kelly Chen|陳慧琳; Vivian Chow|周慧敏; Ray Lui|呂良偉; Kenneth Ma|馬國明; Natalie Tong|唐詩詠; Raymond Wong|黃百鳴; Angela Baby|Angelababy|楊穎",3:"Lawrence Ng|吳啟華; Kwok Fung|郭鋒; Lau Dan|劉丹; Lo Hoi-pang|盧海鵬; Ha Yu|夏雨; Lee Heung-kam|李香琴; Louise Lee|李司棋; Michelle Yim|米雪; Barbara Yung|翁美玲; Idy Chan|陳玉蓮; Angie Chiu|趙雅芝; Carol Cheng|鄭裕玲; Kiki Sheung|商天娥; Mimi Chu|朱咪咪; Helena Law|羅蘭; Dick Liu|廖啟智; Liu Kai-chi|廖啟智; Louis Cheung|張繼聰; Kathy Yuen; Karena Lam|林嘉欣; Isabella Leong|梁洛施; Race Wong|黃婉伶; JJ Jia|賈曉晨; Kate Tsui|徐子珊; Nancy Wu|胡定欣; Tracy Chu|朱千雪; Grace Chan|陳凱琳; Rebecca Zhu|朱晨麗; Sisley Choi|蔡思貝; Ali Lee|李佳芯; Benjamin Yuen|袁偉豪; Vincent Wong|王浩信; Edwin Siu|蕭正楠; Pakho Chau|周柏豪; Wong Cho-lam|王祖藍; Louis Yuen|阮兆祥; Johnson Lee|李思捷; Hacken Lee|李克勤; Jan Lamb|林海峰; Cheung Tat-ming|張達明; Vincent Kok|谷德昭; Lam Tze-chung|林子聰; Tin Kai-man|田啟文; Tenky Tin; Yuen King-tan|苑瓊丹; Lee Kin-yan|李健仁; Law Kar-ying|羅家英; Kingdom Yuen|苑瓊丹; Kent Cheng|鄭則士; Michael Chan Wai-man|陳惠敏; Shing Fui-on|成奎安; Roy Cheung|張耀揚; Ben Ng|吳毅將; Lam Ka-tung|林家棟; Bowie Lam|林保怡; Sunny Chan|陳錦鴻; Marco Ngai|魏駿傑; Edmund So|蘇志威; Charine Chan|陳松伶; Esther Kwan|關詠荷; Mariane Chan|陳敏之; Jacqueline Wong|黃心穎; Gloria Yip|葉蘊儀; Joey Wong|王祖賢; Chingmy Yau|邱淑貞; Loletta Lee|李麗珍; Veronica Yip|葉玉卿; Amy Yip|葉子楣; Cherie Chung|鍾楚紅; Do Do Cheng|鄭裕玲; Olivia Cheng|鄭文雅; Sibelle Hu|胡慧中; Tony Wu|胡子彤; Neo Yau|游學修; Tse Kwan-ho|謝君豪; Poon Chan-leung|潘燦良; Hedwig Tam|談善言; Jennifer Yu|余香凝; Fish Liew|廖子妤; Louise Wong|王丹妮; Rachel Leung|梁雍婷; Renci Yeung|楊偲泳; Chung Suet Ying|鍾雪瑩"},"Kwan Tak-hing|關德興")
widen('animal','place','A wild creature you could meet in Hong Kong, on land or at sea',OLD[18]['f'],[18],{2:"Ant|蟻; Bee|蜜蜂; Wasp|黃蜂; Cicada|蟬; Moth|飛蛾; Caterpillar|毛蟲; Snail|蝸牛; Centipede|蜈蚣; Millipede|千足蟲; Scorpion|蠍子; Worm|Earthworm|蚯蚓; Grasshopper|草蜢; Cricket|蟋蟀; Ladybird|甲蟲|瓢蟲; Fly|烏蠅; Termite|白蟻; Bamboo snake|Bamboo pit viper|青竹蛇; Krait|銀腳帶; Rat snake|過樹榕; Crow|烏鴉; Swallow|燕子; Dove|Spotted dove|斑鳩; Duck|鴨; Cormorant|鸕鷀; Seagull|Gull|海鷗; Myna|Crested myna|八哥; Koel|噪鵑; Whale|鯨魚; Stingray|Ray|魔鬼魚; Sea urchin|海膽; Starfish|海星; Sea cucumber|海參; Octopus|八爪魚; Squid|魷魚; Clownfish|小丑魚; Oyster|蠔; Clam|蜆; Barnacle|藤壺; Prawn|Shrimp|蝦; Lobster|龍蝦; Moray eel|海鰻; Garoupa|石斑; Hamster|Vole; Crocodile|鱷魚",3:"Praying mantis|Mantis|螳螂; Stick insect|竹節蟲; Lantern bug|Longan lanternfly|龍眼雞; Longhorn beetle|天牛; Rhinoceros beetle|獨角仙; Bagworm|結草蟲; Kissing bug; Bed bug|木蝨; Tick|牛蜱; Red imported fire ant|Fire ant|紅火蟻; Water strider|水黽; Birdwing|Birdwing butterfly|裳鳳蝶; Paper kite; Common tiger butterfly|虎斑蝶; Skink|石龍子; Changeable lizard|變色樹蜥; Tokay gecko|蛤蚧; Bamboo rat|竹鼠; Shrew|鼩鼱|錢鼠; Bullfrog|田雞; Asian painted frog|花狹口蛙; Newt|Hong Kong newt|香港瘰螈; Big-headed turtle|平胸龜; Red-eared slider|巴西龜; Golden coin turtle|Three-banded box turtle|金錢龜; Many-banded krait|銀腳帶; Banded krait|金腳帶; Sea snake|海蛇; Osprey|魚鷹; Buzzard|鵟; Crested serpent eagle|蛇鵰; Sunbird|太陽鳥; White-eye|相思; Oriental magpie-robin|Magpie robin|鵲鴝|豬屎渣; Blue magpie|紅嘴藍鵲; Tailorbird|長尾縫葉鶯; Laughing thrush|Hwamei|畫眉; Woodpecker|啄木鳥; Drongo|卷尾; Avocet|反嘴鷸; Pelican|鵜鶘; Sandpiper|鷸; Plover|鴴; Whimbrel|Curlew|杓鷸; Night heron|夜鷺; Pond heron|池鷺; Cattle egret|牛背鷺; Moorhen|黑水雞; Alexandrine parakeet|Parakeet|鸚鵡; Bream|鱲魚; Mullet|烏頭; Pufferfish|雞泡魚; Lionfish|獅子魚; Seabream; Parrotfish|鸚哥魚; Nudibranch|海兔|海蛞蝓; Sea anemone|海葵; Hermit crab|寄居蟹; Mantis shrimp|瀨尿蝦; Whale shark|鯨鯊; Bryde's whale|Brydes whale|布氏鯨; Sperm whale|抹香鯨; Bent-winged bat|摺翅蝠; Short-nosed fruit bat|短鼻果蝠; Red fox|狐狸; Crab-eating mongoose|食蟹獴; Yellow-bellied weasel|Weasel|黃腹鼬; Pallas's squirrel|赤腹松鼠; Freshwater crab|溪蟹; Hong Kong Paradise fish|Paradise fish|鬥魚"},"Chinese ferret-badger|Ferret badger|鼬獾")
widen('hike','place','A mountain, trail, country park or reservoir for a Hong Kong hike',"Wong Nai Tun, near Yuen Long, was built for irrigation: farmers needed water after the big reservoirs changed local streams.",[12,14,17],{1:"MacLehose Trail|麥理浩徑; Hong Kong Trail|港島徑; Lantau Trail|鳳凰徑; Wilson Trail|衛奕信徑",2:"Bowen Road|寶雲道; Peak Circle Walk|Lugard Road|盧吉道; Lung Tsai Ng Yuen|龍仔悟園; Tai Tam Reservoir|大潭水塘; Dragon's Back trail; Tung O Ancient Trail|東澳古道; Family Walk|Lamma Family Trail|南丫島家樂徑; Tai Long Wan trail|大浪灣; Bride's Pool Nature Trail|新娘潭; Tai Po Kau Nature Reserve|Tai Po Kau|大埔滘; Ng Tung Chai Waterfall|Ng Tung Chai|梧桐寨瀑布; Tiu Yu Yung|釣魚翁; Hero Peak; Sir Cecil's Ride|金督馳馬徑",3:"Lamma's Mount Stenhouse; Tsz Lo Lan Shan|慈雲山; Unicorn Ridge|雞胸山; Temple Hill|慈雲山; Tung Yeung Shan|東洋山; Shek Nga Shan|石芽山; Cheung Shan|長山; Tai Yue Shan; Keung Shan|羌山; Nei Lak Shan|彌勒山; Lo Fu Tau|Tiger's Head|老虎頭; Lin Fa Shan|蓮花山; Por Lo Shan|菠蘿山; Yuen Tau Shan|圓頭山; Kau Keng Shan|九逕山; Wong Chuk Yeung|黃竹洋; Tai To Yan|大刀屴; Pak Tai To Yan|北大刀屴; Wa Shan|華山; Tiger's Lair; Ping Fung Shan|屏風山; Plover Cove Country Trail|船灣郊遊徑; Luk Keng|鹿頸; Wu Kau Tang|烏蛟騰; Sam A Tsuen|三椏村; Double Haven|印洲塘; Sheung Yiu Family Walk|上窰家樂徑; Luk Wu Country Trail|鹿湖郊遊徑; High Junk Peak Country Trail|釣魚翁郊遊徑; Tai Miu; Pyramid Rock; Sai Wan Shan|西灣山; Tin Mei Shan|田尾山; Cheung Ngau Shan|長牛山; Ngau Ngak Shan|牛押山; Hunch Backs|The Hunch Backs|牛押山; Shek Lung Kung|石龍拱; Yuen Tsuen Ancient Trail|元荃古道; Tai Tong Nature Trail|大棠; Bogong; Crocodile rock"},"Wong Nai Tun Reservoir|Wong Nai Tun|黃泥墩水塘")
widen('coast','place','An island, beach or bay in Hong Kong',"Waglan is the far south-eastern outpost with a lighthouse from 1893, and it keeps the Observatory's exposed wind station.",[11,13],{1:"Hong Kong Island|香港島",2:"Causeway Bay|銅鑼灣; Kowloon Bay|九龍灣; Aberdeen Harbour|香港仔; Tolo Harbour|吐露港; Deep Bay|後海灣; Port Shelter|牛尾海; Joss House Bay|大廟灣; Junk Bay|將軍澳; Mirs Bay|大鵬灣; Sunny Bay|欣澳; Penny's Bay|竹篙灣; Silver Mine Bay|銀礦灣; Mui Wo|梅窩; Tai O|大澳; Lei Yue Mun|鯉魚門; Tsing Lung Tau|青龍頭; Gold Coast|黃金海岸; Rocky Harbour|糧船灣海",3:"Tai Tam Bay|大潭灣; Telegraph Bay|鋼綫灣; Sandy Bay|大口環; Waterfall Bay|瀑布灣; Kellett Bay|奇力灣; Hoi Ha Wan|Hoi Ha|海下灣; Three Fathoms Cove|企嶺下海; Starfish Bay|海星灣; Shuen Wan|船灣; Plover Cove|船灣海; Double Haven|印洲塘; Starling Inlet|沙頭角海; Crooked Harbour|吉澳海; Long Harbour|大灘海; Tai Long Sai Wan|大浪西灣; Little Palm Beach|小棕林; Lobster Bay|龍蝦灣; Tso Wo Hang; Sheung Sze Wan|相思灣; Little Hawaii|小夏威夷; Upper Cheung Sha|上長沙; Lower Cheung Sha|下長沙; Fan Lau|分流; Yi O|二澳; Tai Long Wan Lantau|Shek Pik; Chi Ma Wan|芝麻灣; Yung Shue Wan|榕樹灣; Sok Kwu Wan|索罟灣; Mo Tat Wan|模達灣; Tung O|東澳; Power Station Beach|大灣肚; Tai Kwai Wan|大貴灣; Coral Beach|珊瑚灣; Nam Tam Wan|南氹灣; Tung Wan Tsai|東灣仔; Old Cafeteria Beach|舊咖啡灣; New Cafeteria Beach|新咖啡灣; Hoi Mei Beach|海美灣; Gemini Beach|雙仙灣; Anglers' Beach|釣魚灣; Casam Beach|更生灣; Kiu Tsui Beach|橋咀泳灘; Campers Beach|營仔灣; Sha Ha|沙下; Pak Sha Chau|白沙洲; Tiu Chung Chau|吊鐘洲; Wong Chau; Steep Island|青洲; Shelter Island|牛尾洲; Trio Island|大癩痢; Table Island; Beaufort Island|螺洲; Sung Kong|宋崗; Round Island|銀洲; Magazine Island|火藥洲; Adamasta Rock; Siu A Chau|小鴉洲; Tai A Chau|大鴉洲; The Brothers|Brothers Islands|大小磨刀; Lung Kwu Chau|龍鼓洲; Sha Chau|沙洲; Tree Island; Peaked Hill|雞翼角; Centre Island|丫洲; Ma Shi Chau|馬屎洲; Yim Tin Tsai Tai Po|鹽田仔; Port Island|赤洲; Flat Island|銀洲仔; Moon Island; Hebe Haven|白沙灣; Conic Island|飯甑洲; Wang Chau|橫洲; Kong Tau Pai|光頭排; Tai Tau Chau|大頭洲"},"Waglan Island|Waglan|橫瀾島")
widen('museum','place','A museum, temple, church, theatre or historic building',"Sam Tai Tsz temple in Sham Shui Po honours the child god Na Cha, brought in to fight the plague in the 1890s.",[15,16],{1:"Clock Tower|尖沙咀鐘樓; Hong Kong Cultural Centre|文化中心",2:"Government House|禮賓府; Court of Final Appeal|Old Legco Building|終審法院; St. John's Cathedral|St Johns Cathedral|聖約翰座堂; Kowloon Mosque|九龍清真寺; Western Market|西港城; Central Market|中環街市; Former Marine Police Headquarters|1881 Heritage|前水警總部; Old Wan Chai Post Office|舊灣仔郵政局; The Pawn|Woo Cheong Pawn Shop|和昌大押; Haw Par Mansion|虎豹別墅; King Yin Lei|景賢里; Hong Kong City Hall|大會堂; Xiqu Centre|戲曲中心; Sunbeam Theatre|新光戲院; Yau Ma Tei Theatre|油麻地戲院; State Theatre|皇都戲院; Lui Seng Chun|雷生春; Jamia Mosque|些利街清真寺; St. Joseph's Church; Rosary Church|玫瑰堂; St. Andrew's Church|聖安德烈堂; Cathedral of the Immaculate Conception|聖母無原罪主教座堂; Ohel Leah Synagogue|猶太教莉亞堂; Bethanie|伯大尼; Murray House|美利樓; Observatory|Hong Kong Observatory|天文台; Kat Hing Wai|吉慶圍; Tai Fu Tai|Tai Fu Tai Mansion|大夫第; Tsui Sing Lau Pagoda|Pagoda|聚星樓; Tang Ancestral Hall|鄧氏宗祠; Tsang Tai Uk|曾大屋; Hong Kong Academy for Performing Arts|APA|演藝學院; Fringe Club|藝穗會",3:"Béthanie; Gurdwara; Old Tai Po Police Station|舊大埔警署|Green Hub; Old Tai Po Market Railway Station|舊大埔墟火車站; Sha Tin Town Hall|沙田大會堂; Tuen Mun Town Hall|屯門大會堂; Tsuen Wan Town Hall|荃灣大會堂; Kwai Tsing Theatre|葵青劇院; Ko Shan Theatre|高山劇場; Ngau Chi Wan Civic Centre|牛池灣文娛中心; Sai Wan Ho Civic Centre|西灣河文娛中心; Sheung Wan Civic Centre|上環文娛中心; East Kowloon Cultural Centre|東九文化中心; Hong Kong Arts Centre|香港藝術中心; St. Stephen's College Heritage Trail; Old Stanley Police Station|舊赤柱警署; Old Yau Ma Tei Police Station|油麻地警署; North Kowloon Magistracy|北九龍裁判法院; Mei Ho House|美荷樓; Former French Mission Building|前法國外方傳道會大樓; Tao Fong Shan|道風山; Holy Trinity Cathedral|聖三一座堂; Hop Yat Church|合一堂; Union Church|佑寧堂; Kowloon Union Church|九龍佑寧堂; Chinese Methodist Church|循道衛理聯合教會; Ammar Mosque|愛群清真寺; Kwong Fook Tsz|百姓廟; Tung Wah Museum|東華三院文物館; Kom Tong Hall|甘棠第; Hong Kong House of Stories|香港故事館; Signal Hill|Blackhead Point|訊號山; Tang Lung Chau Lighthouse|燈籠洲燈塔; Cape D'Aguilar Lighthouse|鶴咀燈塔; Waglan Lighthouse|橫瀾燈塔; Tung Chung Fort|東涌炮台; Fan Lau Fort|分流炮台; Lei Yue Mun Fort|鯉魚門炮台; Shing Mun Redoubt|城門棱堡; Yuen Yuen; Hung Shing Temple Wan Chai; Yu Kiu Ancestral Hall|愈喬二公祠; Liu Man Shek Tong|廖萬石堂; King Law Ka Shuk|敬羅家塾; Kun Ting Study Hall|覲廷書室; Sun Yat Sen Historical Trail; YMCA Bridges Street|必列者士街青年會; Ho Tung Gardens|何東花園; Jessville; Euston; Helena May|梅夫人婦女會; Duddell Street gas lamps|都爹利街煤氣燈; Dragon Garden|龍圃; Hong Kong Museum of Education|教育博物館; Stanley Prison|赤柱監獄; Victoria Prison|域多利監獄; Kowloon-Canton Railway Clock Tower; Tai O Heritage Hotel|大澳文物酒店; Watervale House; Stone Houses|石屋; Hong Kong Sheng Kung Hui Compound; Whitfield Barracks"},"Sam Tai Tsz Temple|Sam Tai Tsz|三太子廟")

# ---------- real place names, weighted by how many bus routes serve them ----------
d=json.load(open(sys.argv[1]));S=d['stopList'];use=collections.defaultdict(set)
for r in d['routeList'].values():
    for co,st in r['stops'].items():
        for x in st: use[x].add((co,r['route']))
W=collections.defaultdict(set);Z=collections.defaultdict(collections.Counter);P=collections.defaultdict(list)
def cap(s):
    s=s.strip()
    if s.isupper(): s=re.sub(r"[A-Za-z']+",lambda m:m.group().capitalize(),s)
    s=re.sub(r"O'b","O'B",s);return re.sub(r'\b(And|Of)\b',lambda m:m.group().lower(),s)
BAD=re.compile(r"(?i)outside|\b(near|naer|opp|eastern end|west of|east of|access|toll|opposite|bbi|lay-?by|bus|to|via|before|after|hkfyg|govt|exit|between|entrance|terminus|junction|towards)\b|–|\d")
for x,u in use.items():
    n=S[x]['name'];e,z=[re.sub(r'\s*[\(（][^)）]*[\)）]','',n[l] or '') for l in('en','zh')]
    ep=re.split(r'\s*[,/;]\s*|\s+-\s+',e);zp=re.split(r'\s*[,/;，、]\s*|\s+-\s+',z)
    if len(ep)!=len(zp): continue
    for a,b in zip(ep,zp):
        a=cap(a).replace('’',"'");b=b.strip()
        a=re.sub(r'\bRd\.?$','Road',a);a=re.sub(r'\bSt$','Street',a);a=re.sub(r'^H\.?K\.? |^Hk ','Hong Kong ',a)
        if len(a)<4 or BAD.search(a) or not HAN.search(b): continue
        if re.search(r'\b(Street|Road|Avenue) .*(Street|Road|Estate|Court)$|\b(Court|Estate|Garden) .*(Court|Villas|Estate|Garden)$|^Lau |\bLau .*Tsuen$|Tennis|Detention|Industrial|Riding School|Fire Services|[a-z][A-Z]',a) and not re.search(r'Mc|Mac',a): continue
        if re.search(r'\bHouse .+(Estate|Court)$',a): a=re.sub(r'^.*?\bHouse ','',a);b=''
        W[a]|=u;P[a].append((float(S[x]['location']['lat']),float(S[x]['location']['lng'])))
        if b: Z[a][b]+=len(u)
W={a:w for a,w in W.items() if Z[a]};
def zone(a):
    la=statistics.median(p[0] for p in P[a]);lo=statistics.median(p[1] for p in P[a])
    if la<22.2935 and lo>114.105 and not(la>22.284 and 114.225<lo and lo>114.241): return 'H'
    if 22.283<la<22.352 and 114.135<lo<114.243 and not(la>22.342 and lo<114.150): return 'K'
    return 'N'
pick=lambda pat,no=None,z=None:[a for a in W if re.search(pat,a) and not(no and re.search(no,a)) and(not z or zone(a) in z)]
def place(i,t,q,f,names,top,mid,gem,suffix=None,extra=()):
    """top and mid are hand-picked household names; the rest are ranked by the routes that stop there"""
    names=sorted(set(names),key=lambda a:(-len(W[a]),a));rows=collections.defaultdict(list)
    ent=lambda a:[a]+([Z[a].most_common(1)[0][0]] if a in Z and Z[a] else [])
    rows[4]=split(gem);rows[0]=[ent(x) for x in top];rows[1]=[ent(x) for x in mid]
    rest=[a for a in names if a not in top and a not in mid]
    for j,a in enumerate(rest):
        q_=j/len(rest);rows[2 if q_<.38 else 3].append(ent(a))
    finish(dict(id=i,t=t,q=q,f=f),rows,extra)
ROAD=r"(Road|Street|Avenue|Terrace|Lane|Drive|Path|Crescent|Circuit|Praya|Highway)( (East|West|North|South|Central))?$"
nr=r"^(Tsuen Wan|Kwun Tong|Yuen Long|Tuen Mun) .+(Street|Road) .+Road$|Estate|House|Court"
place('roadH','city','A street or road on Hong Kong Island','Rednaxela is "Alexander" backwards. The story goes that a clerk used to writing Chinese right to left copied it down that way.',pick(ROAD,nr,'H'),["Hennessy Road","Queen's Road Central","King's Road"],["Hollywood Road","Des Voeux Road Central","Lockhart Road","Gloucester Road","Connaught Road Central","Queen's Road East","Queen's Road West","Jaffe Road","Robinson Road","Caine Road","Yee Wo Street","Pedder Street","Pottinger Street","Bonham Road","Pok Fu Lam Road"],'Rednaxela Terrace|Rednaxela|列拿士地臺',extra=[old(24)])
place('roadK','city','A street or road in Kowloon','Nathan Road was nicknamed Nathan\'s Folly in its early days: a grand boulevard with hardly anything on it.',pick(ROAD,nr,'K'),["Nathan Road","Canton Road","Argyle Street"],["Temple Street","Waterloo Road","Salisbury Road","Shanghai Street","Prince Edward Road West","Kwun Tong Road","Boundary Street","Cheung Sha Wan Road","Jordan Road","Austin Road","Chatham Road South","Mong Kok Road","Kimberley Road","Haiphong Road","Lai Chi Kok Road","Dundas Street","Granville Road"],'Yu Chau Street|Bead Street|汝州街',extra=[[(2,split(x)[0]) for x in "Temple Street|廟街;Tung Choi Street|Ladies Market|通菜街;Fa Yuen Street|花園街;Apliu Street|鴨寮街;Portland Street|砵蘭街;Sai Yeung Choi Street|西洋菜街;Dundas Street|登打士街;Fuk Wing Street|福榮街;Ki Lung Street|基隆街;Pei Ho Street|北河街;Knutsford Terrace|諾士佛臺;Mody Road|麼地道;Carnarvon Road|加拿分道;Hankow Road|漢口道;Peking Road|北京道;Parkes Street|白加士街;Woosung Street|吳松街;Ning Po Street|寧波街;Battery Street|炮台街;Kansu Street|甘肅街;Hamilton Street|咸美頓街;Beacon Hill Road|筆架山道;Broadcast Drive|廣播道".split(';')]])
place('roadN','city','A street, road or highway in the New Territories or Lantau','Castle Peak Road runs for more than 50 km, the old coast road from Kowloon to Yuen Long and beyond.',pick(ROAD,nr,'N'),["Castle Peak Road","Tai Po Road","Tuen Mun Road"],["Tolo Highway","Clear Water Bay Road","Fanling Highway","North Lantau Highway","Sai Sha Road","Kam Tin Road","Route Twisk"],'Bride\'s Pool Road|Brides Pool Road|新娘潭路')
EST=r"(Estate|Court|Chuen|Gardens?|Mansions?|Villas?|City|Heights|Towers|Garden City)$"
place('estU','city','A housing estate or residential complex on Hong Kong Island or in Kowloon','Mei Foo Sun Chuen, finished in 1978 with 99 towers, was once the largest private housing estate in the world.',pick(EST,r'High Court|Rest Garden|House','HK'),["Choi Hung Estate","Taikoo Shing","Mei Foo Sun Chuen"],["Whampoa Garden","Lok Fu Estate","Wah Fu Estate","Oi Man Estate","Nam Shan Estate","Laguna City","Amoy Gardens","Telford Gardens","Shek Kip Mei Estate","Ping Shek Estate"],'Model Housing Estate|模範邨',extra=[[(2,split(x)[0]) for x in "Taikoo Shing|太古城;Mei Foo Sun Chuen|Mei Foo|美孚新邨;Whampoa Garden|黃埔花園;Lok Fu Estate|樂富邨;South Horizons|海怡半島;Sorrento|擎天半島;The Belcher's|The Belchers|寶翠園;Residence Bel-Air|貝沙灣;Olympian City|奧海城;The Arch|凱旋門;The Cullinan|天璽;Sceneway Garden|匯景花園;Laguna City|麗港城;Nam Shan Estate|南山邨;Tai Hang Tung Estate|大坑東邨;Pak Tin Estate|白田邨;Lai Tak Tsuen|勵德邨;Kornhill|康怡花園;Heng Fa Chuen|杏花邨;Kai Ching Estate|啟晴邨;Tak Long Estate|德朗邨;Shek Kip Mei Estate|石硤尾邨;So Uk Estate|蘇屋邨;Un Chau Estate|元州邨;Sau Mau Ping Estate|秀茂坪邨;Shun Lee Estate|順利邨;Choi Wan Estate|彩雲邨;Tsz Ching Estate|慈正邨;Chuk Yuen Estate|竹園邨;Wah Fu Estate|華富邨;Lei Tung Estate|利東邨;Chungking Mansions|重慶大廈;Mirador Mansion|美麗都大廈;Yick Cheong Building|Monster Building|益昌大廈|怪獸大廈;Dragon Centre".split(';') if '|' in x]])
place('estN','city','A housing estate or residential complex in the New Territories','Tin Shui Wai was built on reclaimed fish ponds. It went from almost no residents to a new town of over 250,000.',pick(EST,r'Rest Garden|House|Wetland','N'),["City One Shatin","Tin Yiu Estate","Discovery Bay"],["Sha Tin Centre","Kingswood Villas","LOHAS Park","Kwai Fong Estate","Lek Yuen Estate","Wo Che Estate","Tai Yuen Estate","Fu Shin Estate","Butterfly Estate","Yat Tung Estate","Lek Yuen Estate"],'Clague Garden Estate|祈德尊新邨',extra=[[(2,split(x)[0]) for x in "City One Shatin|City One|第一城;Discovery Bay|愉景灣;Kingswood Villas|嘉湖山莊;LOHAS Park|日出康城;Park Island|珀麗灣;Belvedere Garden|麗城花園;Riviera Gardens|海濱花園;Metro City|新都城;Fairview Park|錦綉花園;Hong Lok Yuen|康樂園;Palm Springs|加州花園;Lei Muk Shue Estate|梨木樹邨;Shek Lei Estate|石籬邨;Sha Tin Centre|沙田中心;Fu Shin Estate|富善邨;Butterfly Estate|蝴蝶邨;Tin Yiu Estate|天耀邨;Wang Fuk Court|宏福苑;Shui Chuen O Estate|水泉澳邨".split(';')]])
place('village','place','A village, hamlet or rural spot',"Kat Hing Wai in Kam Tin lost its iron gates to British troops in 1899. They were found in Ireland and came home in 1925.",[a for a in pick(r"(Tsuen|Village|Wai|Uk|Ha|Hang|Tei|Tong|Au|Tau|Kok|Leng|Che|Wo|Po|O|Ping|Chai|Lek|Ho|Tuk|Pai)$",r"(Street|Road|Lane|Path|Estate|Hotel|Mansion|Building|Dai Ha|Park|Garden)|^(Chai Wan|Kowloon)") if zone(a)=='N' or 'Village' in a or 'Tsuen' in a],["Tai O","Kam Tin","Lam Tsuen"],["Tai O Village","Shek O","Stanley Village","Lau Fau Shan","Ping Shan","Fo Tan Village","Tai Hang","Sha Tau Kok","Luk Keng","Nam Chung"],'Kat Hing Wai|Walled village|吉慶圍',extra=[[(2,split(x)[0]) for x in "Tai O|大澳;Kam Tin|錦田;Lam Tsuen|林村;Lai Chi Wo|荔枝窩;Sam Tung Uk|三棟屋;Pok Fu Lam Village|薄扶林村;Shek O Village|石澳;Nga Tsin Wai|衙前圍;Lei Yue Mun|鯉魚門;Sheung Wo Hang|上禾坑;Ma Wan|馬灣;Pak Tam Chung|北潭涌;Sha Tau Kok|沙頭角;Lau Fau Shan|流浮山;Luk Keng|鹿頸;Tai Mei Tuk|大美督".split(';')]])
SC=r"(School|College|University|Academy|Kindergarten)$"
place('school2','life','A school, college or university in Hong Kong',"Ying Wa Girls' School opened in 1900. Queen's College is older still: it opened in 1862, and Sun Yat-sen studied there.",pick(SC,r"^(Tin Kwai|Sau Ming|Hang Hong)|Staff|Church &"),["Queen's College","La Salle College","University of Hong Kong"],["Diocesan Boys' School","Diocesan Girls' School","King's College","St. Joseph's College","Wah Yan College","Ying Wa College","Heep Yunn School","Pui Ching Middle School","Chinese University","Good Hope School"],"Ying Wa Girls' School|Ying Wa Girls School|英華女學校",extra=[old(36),[(2,split(x)[0]) for x in "St. Paul's Co-educational College|SPCC|聖保羅男女中學;St. Paul's College|聖保羅書院;St. Paul's Convent School|聖保祿學校;St. Joseph's College|SJC|聖若瑟書院;Wah Yan College|華仁書院;Heep Yunn School|協恩中學;Diocesan Boys' School|DBS|拔萃男書院;Diocesan Girls' School|DGS|拔萃女書院;St. Mary's Canossian College|嘉諾撒聖瑪利書院;Belilios Public School|庇理羅士女子中學;Maryknoll Convent School|瑪利諾修院學校;Marymount Secondary School|瑪利曼中學;Sacred Heart Canossian College|嘉諾撒聖心書院;St. Stephen's Girls' College|聖士提反女子中學;Kowloon True Light School|九龍真光中學;True Light Girls' College|真光女書院;Pui To Middle School|培道中學;Ho Yu College|可譽中學;Island School|港島中學;King George V School|KGV|英皇佐治五世學校;Sha Tin College|沙田學院;Hong Kong International School|HKIS|香港國際學校;Chinese International School|CIS|漢基國際學校;Harrow International School|Harrow|哈羅;Kellett School|啟歷學校;German Swiss International School|德瑞國際學校;French International School|法國國際學校;Canadian International School|加拿大國際學校;Australian International School;Carmel School;Renaissance College|啟新書院;Tung Wah College|東華學院;Hong Kong Design Institute|HKDI|知專;HKU SPACE;Hong Kong Community College|HKCC;Vocational Training Council|VTC|IVE|職業訓練局;Hong Kong Academy for Performing Arts|APA|演藝學院;Tuen Mun Catholic Secondary School|屯門天主教中學;Baptist Lui Ming Choi Secondary School|浸信會呂明才中學;Sha Tin Tsung Tsin Secondary School|沙田崇真中學;Bishop Hall Jubilee School|何明華會督銀禧中學;SKH Tsang Shiu Tim Secondary School|曾肇添中學;TWGHs Wong Fut Nam College|黃笏南中學;Carmel English School;Munsang College|民生書院;Jockey Club Ti-I College|Ti-I College|體藝中學".split(';')]])
place('public','city','A hospital, park, playground, pool, sports ground or library',"Victoria Park's swimming pool, park and football pitches sit on what used to be the Causeway Bay typhoon shelter.",[a for a in pick(r"(Hospital|Park|Pier|Library|Stadium|Playground|Swimming Pool|Sports Centre|Sports Ground|Promenade|Cemetery|Health Centre)$",r"Estate|Villa|Capitol|Prestige|LOHAS|Lohas|Splendeur|Regal|Science|Sino|Car Park|Wings|Industrial|Hotel|^Water Sports")],["Victoria Park","Queen Mary Hospital","Kowloon Park"],["Hong Kong Central Library","Queen Elizabeth Hospital","Prince of Wales Hospital","Hong Kong Park","Ocean Park","Kwong Wah Hospital","Princess Margaret Hospital","Tuen Mun Hospital","Hong Kong Stadium","Southorn Playground"],"Mouse Island Children's Playground|老鼠洲兒童遊樂場",extra=[[(2,split(x)[0]) for x in "Queen Elizabeth Hospital|伊利沙伯醫院;Hong Kong Stadium|香港大球場;Tin Shui Wai Hospital|天水圍醫院;Kowloon Walled City Park|九龍寨城公園;Sha Tin Park|沙田公園;Tamar Park|添馬公園;Penfold Park|彭福公園;Yuen Long Stadium|元朗大球場;Kwun Tong Promenade|觀塘海濱花園;Tai Po Waterfront Park|大埔海濱公園;Ruttonjee Hospital|律敦治醫院;Canossa Hospital|嘉諾撒醫院;Matilda Hospital|明德醫院;Caritas Medical Centre|明愛醫院;Gleneagles Hospital|港怡醫院;Union Hospital|仁安醫院;Tsim Sha Tsui Promenade|尖沙咀海濱".split(';')]])
place('mall','city','A mall, market, office tower or notable building',"Highcliff in Happy Valley is about 250 m tall but very thin. With The Summit beside it, the pair are called the Chopsticks.",pick(r"(Plaza|Mall|Shopping Centre|Market|Commercial Centre|Tower|Building|Centre|Arcade)$",r"Industrial|Factory|Sports|Reception|Health|Reporting|Training|Data|Care|Management|Laboratory|Tax|Offices|Government|Clearance|Freight|Mail|Rehabilitation|Caritas|Community|Estate|Post Building"),["ICC","IFC","Harbour City"],["Times Square"],"Highcliff|曉廬",extra=[old(7),old(25)])

# rail
st={'mtr':{},'lightRail':{}}
for r in d['routeList'].values():
    for co in st:
        for x in r['stops'].get(co,[]): st[co][S[x]['name']['en']]=S[x]['name']['zh']
T1="Central;Mong Kok;Tsim Sha Tsui;Admiralty;Causeway Bay".split(';');T3="Kowloon Tong;Sha Tin;Wan Chai;Prince Edward;Jordan;Yau Ma Tei;Kwun Tong;Diamond Hill;Tai Wai;Hung Hom;Airport;Disneyland Resort;Tung Chung;Tsuen Wan;Yuen Long;Tuen Mun;Sham Shui Po;Lo Wu;Hong Kong;Kowloon;Ocean Park;North Point;Sheung Wan;Tseung Kwan O;Wong Tai Sin;University;Kennedy Town;Choi Hung".split(';')
rare="AsiaWorld-Expo;Hin Keng;Tai Shui Hang;Heng On;Fo Tan;Tai Wo;Lei Tung;Sha Tin Wai;Shek Mun;Tiu Keng Leng;Sunny Bay;Long Ping;Tai Wo Hau;Kwai Hing;Che Kung Temple;Sung Wong Toi".split(';')
rows=collections.defaultdict(list);rows[4]=[['Racecourse','馬場']]
for a,z in st['mtr'].items(): rows[0 if a in T1 else 1 if a in T3 else 3 if a in rare else 2].append([a,z])
for a,z in st['lightRail'].items():
    if a in st['mtr']: continue
    rows[3].append([a,z]+([re.sub(r' \(.*','',a)] if '(' in a else []))
finish(dict(id='station',t='city',q='An MTR or Light Rail station',f="Racecourse station opens only for race days and special events at Sha Tin, using its own loop of track."),rows)
# buses
rt={}
for r in d['routeList'].values():
    if 'kmb' in r['co'] or 'ctb' in r['co']:
        a,b=[re.sub(r'\s*\(.*?\)|(?i: Station| Bus Terminus| Public Transport Interchange)','',cap(r[k]['en'])) for k in('orig','dest')]
        rt.setdefault(r['route'],f'{a} – {b}')
F1="1;1A;6;2;118;104".split(';');F3="5;9;11;12A;15;40;61X;66X;68X;70X;74X;81;87D;89D;101;102;103;106;111;112;113;115;116;170;171;182;182X;968;960;A21;A11;E23;E11;N21;6X;260;970;8;5B;10;23;25;973;91M;92;64K;1M;80X;272K;A41;A43;8P;603".split(';')
rows=collections.defaultdict(list);rows[4]=[['15C' if '15C' in rt else '1']]
for n,o in rt.items(): rows[0 if n in F1 else 1 if n in F3 else 3 if re.match(r'[NPXRWSH]',n) or re.search(r'[A-Z]$',n) and len(n)>3 or re.search('[PRSX]$',n) else 2].append([n])
fg="Route 15C is the open-top bus between Central Pier and the Peak Tram's lower terminus." if '15C' in rt else ''
finish(dict(id='bus',t='city',q='The number of a KMB or Citybus route',f=fg,n=1),rows)
for e in lists['bus']['L']: e['note']=rt.get(e['k'][0],'')

# ---------- prompts made by filtering whole groups of lists ----------
def union(ids): 
    out=[];seen=set()
    for i in ids:
        for e in lists[i]['L']:
            if not any(key(k) in seen for k in e['k']): out.append((e['t'],e['k'])); 
            seen|={key(k) for k in e['k']}
    return out
FOOD='yumcha cct street noodle dish sweet drink snack'.split();PLACE='station village coast hike outing roadH roadK roadN estU estN'.split()
def derive(i,t,q,f,ids,pat,gem):
    rows=collections.defaultdict(list);rows[4]=split(gem);pool=[(tt,k) for tt,k in union(ids) if re.search(pat,k[0]) and not(t=='place' and re.search(r'picking|fishing|diving|watching|trip$|digging',k[0]))]
    finish(dict(id=i,t=t,q=q,f=f),rows,[pool])
derive('foodC','eat','Hong Kong food or drink starting with C',"Cha jau is milk tea with condensed milk standing in for sugar and evaporated milk, for a rounder, silkier cup.",FOOD,r'(?i)^c','Cha jau|Tea with condensed milk|茶走')
derive('foodS','eat','Hong Kong food or drink starting with S',"Sa yung are egg puffs, light as a doughnut and rolled in sugar while hot. Good ones are getting hard to find.",FOOD,r'(?i)^s','Sa yung|Sugar egg puff|沙翁')
derive('foodP','eat','Hong Kong food or drink starting with B, G or P',"Put chai ko is steamed in little porcelain bowls and eaten off two bamboo sticks.",FOOD,r'(?i)^[bgp]','Put chai ko|Put chai pudding|Red bean pudding|砵仔糕')
place_f={'placeT':('T',"Tung Lung Chau has a 300-year-old fort, sea-cliff climbing and Hong Kong's largest known ancient rock carving.",'Tung Lung Chau|Tung Lung|東龍洲'),'placeS':('S',"Siu A Chau is one of the Soko Islands, south of Lantau, once home to a small fishing community.",'Siu A Chau|小鴉洲'),'placeL':('L',"Lai Chi Wo is a walled Hakka village about 400 years old, now being farmed again after decades nearly empty.",'Lai Chi Wo|荔枝窩'),'placeK':('K',"Kat O, or Crooked Island, was a busy fishing market town near the border and still has its old main street.",'Kat O|Crooked Island|吉澳')}
for i,(c,f,g) in place_f.items(): derive(i,'place',f'Any place, street or station in Hong Kong starting with {c}',f,PLACE,'^'+c,g)
derive('wan','place','A Hong Kong place name with "Wan", "Tsui" or "Kok" in it',"Wan means bay, tsui means point or headland and kok means corner, so the names map a coastline that has often been filled in.",PLACE+['public','mall'],r'\b(Wan|Tsui|Kok)\b','Sham Chung Wan|Ah Kung Wan|亞公灣')
derive('tai','place','A Hong Kong place name with "Tai" or "Siu" in it',"Tai means big and siu means small, which is why so many places come in pairs, such as Tai Sai Wan and Siu Sai Wan.",PLACE+['public','mall'],r'\b(Tai|Siu)\b','Siu Lek Yuen|小瀝源')
derive('star','show','Anyone famous in Hong Kong with the surname Chan, Cheung, Lau, Lee or Leung',"Lee Wai-tong was the star footballer of the 1920s to 40s, hailed as the King of Football, and captained China at the 1936 Olympics.",['singer','actor','figure','sport'],r'\b(Chan|Cheung|Lau|Lee|Leung)\b','Lee Wai-tong|李惠堂')

# ---------- output ----------
JP={}
def jp(s):
    if s not in JP: JP[s]=re.sub(r'[^a-z ]','',(ToJyutping.get_jyutping_text(re.sub(r'[^\u3400-\u9fff\U00020000-\U0003ffff]','',s)) or '').lower())
    return JP[s]
out=[];small=[]
order=list(lists)
for i in order:
    p=lists[i];L=p['L'];assert sum(e['t']==4 for e in L)==1,(i,[e['k'] for e in L if e['t']==4])
    if len(L)<100: small.append((i,len(L)))
    a=[]
    for t in range(5):
        a.append(';'.join('|'.join(k.replace(';',',') for k in e['k'])+('|~'+e['note'] if e.get('note') else '') for e in L if e['t']==t))
    out.append({k:v for k,v in dict(id=i,t=p['t'],q=p['q'],f=p['f'],n=p.get('n'),a=a).items() if v})
    for e in L:
        for k in e['k']:
            if HAN.search(k): jp(k)
oldq=[p['q'] for p in OLD]
import fixes;fixes.fix(out)
with open('../data.js','w',encoding='utf8') as f:
    f.write("// Built by bank/build.py. Edit the lists in bank/, not this file.\n// a: tiers for signals 1, 3, 8, 9 and 10; ';' separates answers, '|' separates accepted spellings, '~' is a note.\n")
    f.write("const TOPICS={eat:'Food & shops',place:'Islands & hills',city:'Streets & transport',show:'Film, TV & song',life:'Growing up'};\nconst PROMPTS=[\n"+',\n'.join(json.dumps(p,ensure_ascii=False) for p in out)+"\n];\n")
    f.write("// questions of the first bank, so results saved before the change still read properly\nconst OLDQ="+json.dumps(oldq,ensure_ascii=False)+";\n// romanised Cantonese for each Chinese spelling\nconst JYUT="+json.dumps(JP,ensure_ascii=False,separators=(',',':'))+";\n")
print(len(out),'prompts',sum(len(lists[i]['L']) for i in order),'answers; under 100:',small)
print({i:[sum(e['t']==t for e in lists[i]['L']) for t in range(5)] for i in order})
print(collections.Counter(p['t'] for p in out))
