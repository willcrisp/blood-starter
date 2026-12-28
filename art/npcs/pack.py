"""pack.py FROM TO: a .webp for each picture that render.js made in FROM, and npcs.json, which says how to place them in the game."""
import glob, json, os, sys
from PIL import Image
IN = sys.argv[1] + '/'; D = sys.argv[2] + '/'; L = {}
FAMILY={'raider':'raiders','sentinel':'sentinels','mine':'sentinels','shieldback':'sentinels','skiff':'raiders','missile':'raiders','scrap1':'places','scrap2':'places','scrap3':'places','asteroid1':'rocks','asteroid2':'rocks','asteroid3':'rocks','pod':'places','drum':'places',**{f'relic{n}':'places' for n in range(1,7)},**{n:'places' for n in ('sawlink','sawlinkred','sawtooth','sawtoothhot','sawarm')}}
# in the model's own measure, y up: turned into deck units with y down below
SPOTS={'raider':{'heat':(-5.45,2.45,1.1),'core':(-3.75,0,.5),'muzzles':[(2.8,.05),(4.3,2.2),(6.8,-1.4)],'flames':[(-8.5,2.45,.75),(-6.65,-.42,.34),(-6.65,.42,.34)]},
 'sentinel':{'heat':(-2.1,0,.95),'eye':(.12,0,.44),'muzzles':[(3.95,0)]},'mine':{'eye':(0,0,.25)},'tick':{'mouth':(2.8,0)},'tick-fed':{'heat':(-.5,0,1.0),'mouth':(2.8,0)},'maw':{'heat':(0,0,.7)},'maw-asleep':{},'leviathan':{}}
for f in sorted(glob.glob(IN + '*.json')):
    n = os.path.basename(f)[:-5]; i = json.load(open(f)); k = i['units'] / i['length']
    e={'family':FAMILY.get(n,'hungry'),'units':i['units'],'scale':round(i['px']/k,3)}
    def pic(p): q=i['parts'][p]; im=Image.open(f'{IN}{p}.png').convert('RGBA'); im.save(D+p+'.webp',quality=88,method=6); assert list(im.size)==q['size'],(p,im.size,q); return {'picture':p+'.webp','size':q['size'],'origin':[round(v,1) for v in q['origin']]}
    if n=='leviathan':
        e['parts']={p.split('-')[1]:pic(p) for p in i['parts'] if 'whole' not in p}; pic('leviathan-whole')
        back=[(1.55+2.75*(j+.5))*k for j in range(10)]
        e['order']=['body0','body1','body2','body3','body0','body3','body0','body3','body0','tail']; e['behind']=[round(b,1) for b in back]; e['smaller']=[round(1-.025*j,3) for j in range(10)]
        e['heat']={'part':'body1','x':round(-.1*k,2),'y':0,'radius':round(1.1*k,2)}; e['mouth']=[round(3.2*k,1),0]
    else: e.update(pic(n))
    for a,v in SPOTS.get(n,{}).items():
        if isinstance(v,tuple): o={'x':round(v[0]*k,2),'y':round(-v[1]*k,2)}; o.update({'radius':round(v[2]*k,2)} if len(v)>2 else {})
        else: o=[{'x':round(q[0]*k,2),'y':round(-q[1]*k,2),**({'half':round(q[2]*k,2)} if len(q)>2 else {})} for q in v]
        e[a]=o
    L[n]=e
json.dump({'about':"NPCs and dangers from straight above, front to the right. Everything is in deck units from the origin, x ahead and y down the screen. origin is the pixel to turn a picture around, scale is pixels for one deck unit. Mirror y (scale(1, -1)) to show the other side. heat is the weak spot. The leviathan's parts: draw order from the tail to the head; each part's middle lies `behind` units back along the path of the head, turned along it, `smaller` times as large.",'npcs':L},open(D+'npcs.json','w'),indent=1)
