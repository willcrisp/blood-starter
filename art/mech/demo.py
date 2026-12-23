"""A mock-up, not the game: mechs on a plain deck, drawn from the sheets the way the game's canvas would."""
import json,math,subprocess
from concurrent.futures import ProcessPoolExecutor
from PIL import Image,ImageDraw,ImageFilter
I=json.load(open('game/mech.json')); W,H,PX,FPS,SECS=1280,720,48,30,12; T=I['strideMeters']; S=I['size']; Z=PX/I['perMeter']; R=round(S*Z)
cache={}
def cell(layer,color,clip,p):
    a,n=I['clips'][layer][clip]; i=a+int(p*n)%n; k=(layer,color,i)
    if k not in cache:
        if (layer,color) not in cache: cache[layer,color]=Image.open(f'game/mech-{layer}-{color}.webp').convert('RGBA')
        x,y=i%8*S,i//8*S; cache[k]=cache[layer,color].crop((x,y,x+S,y+S)).resize((R,R),Image.LANCZOS)
    return cache[k]
def deck():
    im=Image.new('RGB',(W,H),'#22252c'); d=ImageDraw.Draw(im)
    for x in range(0,W,96):
        for y in range(0,H,96):
            k=(x*7+y*13)//96%5; d.rectangle([x+1,y+1,x+94,y+94],fill=(38+k*2,41+k*2,49+k*2)); [d.ellipse([x+a,y+b,x+a+3,y+b+3],fill='#1a1c22') for a in (6,86) for b in (6,86)]
    d.rectangle([0,0,W-1,H-1],outline='#5a5f6b',width=14); return im
def paths(t):
    """each: color, x, y, legs' angle, body's angle, clip, phase"""
    out=[]; far=lambda f,t:sum(math.dist(f(k/60),f((k+1)/60)) for k in range(int(t*60)))
    loops=[(0,lambda t:(13.3+11.0*math.cos(.62*t),7.5+5.4*math.sin(.62*t))),(1,lambda t:(13.3+9.5*math.cos(-.55*t+2),7.4+3.9*math.sin(-1.1*t+1))),(2,lambda t:(7+3.6*math.cos(1.25*t),10.2+2.2*math.sin(1.25*t))),(4,lambda t:(20+3.4*math.cos(-1.1*t),4.6+2.4*math.sin(-1.1*t)))]
    for c,f in loops:
        (x,y),(u,v)=f(t),f(t+.02); a=math.atan2(v-y,u-x); out.append((c,x,y,a,a,'run',far(f,t)/T))
    g=lambda t:(13.3+4.6*math.sin(.7*t),7.4+1.5*math.sin(1.4*t)); (x,y),(u,v)=g(t),g(t+.02); a=math.atan2(v-y,u-x); ph=far(g,t)/T
    for c,s in ((5,-1),(6,1)): out.append((c,x+s*1.85,y,a,math.pi if s>0 else 0,'carry',ph))
    out.append((7,2.9,4.0,-math.pi/2,-math.pi/2,'work',t*1.6)); out.append((3,23.6,12.2,2.4,2.4,'down',0)); return out,(x,y)
def frame(i):
    t=i/FPS; im=deck().convert('RGBA'); ms,(cx,cy)=paths(t); sh=Image.new('RGBA',(W,H)); d=ImageDraw.Draw(sh)
    for _,x,y,*_ in ms: d.ellipse([(x-1.0)*PX,(y-.75)*PX,(x+1.0)*PX,(y+1.15)*PX],fill=(0,0,0,150))
    im.alpha_composite(sh.filter(ImageFilter.GaussianBlur(7)))
    gl=Image.new('RGBA',(W,H)); ImageDraw.Draw(gl).ellipse([(cx-1.2)*PX,(cy-1.2)*PX,(cx+1.2)*PX,(cy+1.2)*PX],fill=(217,67,31,120)); im.alpha_composite(gl.filter(ImageFilter.GaussianBlur(16)))
    d=ImageDraw.Draw(im); [d.ellipse([(cx-r)*PX,(cy-r)*PX,(cx+r)*PX,(cy+r)*PX],fill=f) for r,f in ((.7,'#1d1f26'),(.55,'#d9431f'),(.33,'#ffd9a0'))]
    for c,x,y,la,ba,clip,p in ms:
        for layer,a,k in (('legs',la,{'carry':'run'}.get(clip,clip)),('body',ba,clip)):
            s=cell(layer,c,k,p%1).rotate(-math.degrees(a),Image.BICUBIC); im.alpha_composite(s,(max(0,round(x*PX-R/2)),max(0,round(y*PX-R/2))))
    return im.convert('RGB').tobytes()
def lineup():
    im=Image.new('RGBA',(1920,1080),'#22252c')
    for i in range(8):
        x,y=240+i%4*480,280+i//4*520
        for l in ('legs','body'):
            c=Image.open(f'game/mech-{l}-{i}.webp').convert('RGBA'); a=I['clips'][l]['run' if i%2 else 'idle'][0]+(1 if i%2 else 0); s=c.crop((a%8*S,a//8*S,a%8*S+S,a//8*S+S)).rotate(90).resize((480,480),Image.LANCZOS); im.alpha_composite(s,(x-240,y-240))
    im.convert('RGB').save('wftl-mech-colors.png')
if __name__=='__main__':
    lineup()
    p=subprocess.Popen(['ffmpeg','-y','-loglevel','error','-f','rawvideo','-pix_fmt','rgb24','-s',f'{W}x{H}','-r',str(FPS),'-i','-','-c:v','libx264','-crf','20','-pix_fmt','yuv420p','-movflags','+faststart','wftl-mech-demo.mp4'],stdin=subprocess.PIPE)
    with ProcessPoolExecutor(6) as e:
        for b in e.map(frame,range(FPS*SECS),chunksize=15): p.stdin.write(b)
    p.stdin.close(); print('ffmpeg',p.wait())
    Image.frombytes('RGB',(W,H),frame(75)).save('still.png')
