"""Puts the renders together: for each player color one sheet of bodies and one of legs, and mech.json that says what is where."""
import json, os
from concurrent.futures import ThreadPoolExecutor
import numpy as np
from PIL import Image
COLORS=["#ff4258","#e8b04a","#c98bff","#eadccb","#f0803c","#ff93ae","#8fb7a5","#74b4ff"]
S=320; COLS=8
clips={'body':[('idle',[0]),('run',range(12)),('carry',range(12)),('hold',[0]),('work',range(12)),('down',[12])],
       'legs':[('idle',[0]),('run',range(12)),('work',[0]),('down',[12])]}
os.makedirs('game',exist_ok=True)
load=lambda k,l,m,f: np.asarray(Image.open(f'out/{k}-{l}-{m}-{f}.png').convert('RGBA')).astype(np.float32)/255
info={'size':S,'perMeter':80,'columns':COLS,'colors':COLORS,'facing':'right','strideMeters':2.88,'clips':{}}
for layer,cs in clips.items():
    frames=[(m,f) for m,fs in cs for f in fs]; at=0; info['clips'][layer]={}
    for m,fs in cs: info['clips'][layer][m]=[at,len(fs)]; at+=len(fs)
    rows=-(-at//COLS); base=np.zeros((rows*S,COLS*S,4),np.float32); mask=np.zeros((rows*S,COLS*S,1),np.float32)
    for i,(m,f) in enumerate(frames):
        y,x=i//COLS*S,i%COLS*S; base[y:y+S,x:x+S]=load('color',layer,m,f); mask[y:y+S,x:x+S]=load('mask',layer,m,f)[...,:1]
    def one(i):
        tint=np.array([int(COLORS[i][k:k+2],16)/255 for k in (1,3,5)],np.float32); a=base.copy()
        a[...,:3]=np.clip(a[...,:3]*(1-mask)+a[...,:3]*tint*1.12*mask,0,1)
        Image.fromarray((a*255+.5).astype(np.uint8)).save(f'game/mech-{layer}-{i}.webp',quality=88,method=4)
    with ThreadPoolExecutor(4) as p: list(p.map(one,range(8)))
json.dump(info,open('game/mech.json','w'),indent=1)
print(info['clips'],sum(os.path.getsize('game/'+f) for f in os.listdir('game'))//1024,'KB')
