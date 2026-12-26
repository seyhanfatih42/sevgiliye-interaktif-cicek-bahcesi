import json,glob,sys,colorsys,math,random,numpy as np
from PIL import Image,ImageDraw,ImageFilter
from scipy import ndimage as nd
C=512; N=8
# id, dosya, gece paleti (koyu, orta, parlak, kenar), dondur
H=lambda s:np.array([int(s[i:i+2],16)/255 for i in(0,2,4)],np.float32)
PINK=('3a0540','ff1f8f','ffd0f0','a020ff'); RED=('38000f','ff1a45','ffb3a0','ff2f9a'); ORG=('3d0a10','ff5a1c','ffe59a','ff2a8a')
WHT=('0a1a4a','5fa8ff','f4fdff','4fe0ff'); PUR=('1c0450','a62bff','f3ccff','4060ff'); YEL=('3a1500','ffa51c','fff6b8','ff5a70'); BLU=('03124a','2a78ff','c4f3ff','8a50ff'); GRN=('02201c','0fa070','a8ffd8','20d0ff'); PEA=('400818','ff5a78','ffe2b8','c040ff')
L=[('gul1','redrose_b4ab3d773078bf05',RED),('gul2','redrose_edf8350053263327',RED),('gul3','redrose_5ca380612937d5d0',RED),('gul4','redrose_9dc9121d019f76fc',PINK),('gul5','camellia_12',PINK),('gul6','camellia_19',ORG),('gul7','camellia_2',PEA),('gul8','gardenia_5',WHT),
('gul9','rose_2',PINK),('gul10','rose_19',WHT),('sakayik1','peony_9',PINK),('sakayik2','peony_6',PINK),('dugun1','ranunculus_14',PEA),('dugun2','ranunculus_15',YEL),('dugun3','ranunculus_18',PEA),('dalya1','dahlia_0',PINK),
('dalya2','dahlia_2',PUR),('dalya3','dahlia_13',PUR),('dalya4','dahlia_11',PEA),('kozmos1','cosmos_2',PUR),('kozmos2','cosmos_11',WHT),('zambak1','lily_16',WHT),('zambak2','lily_15',ORG),('zambak3','lily_2',ORG),
('ortanca1','hydrangea_1',BLU),('ortanca2','hydrangea_2',PINK),('lale1','tulip_1',RED),('lale2','tulip_0',ORG),('kadife1','marigold_18',ORG),('kadife2','marigold_13',YEL),('aycicegi','sunflower_5',YEL),('papatya','daisy_16',WHT),
('gerbera','gerbera_15',PINK),('orkide','orchid_8',PINK),('hibiskus','hibiscus_7',PINK),('gelincik','poppy_3',YEL),('nilufer1','lotus_9',PINK),('nilufer2','lotus_3',PUR),('manolya','blossom_2',PUR),('plumeria','frangipani_14',WHT),
('lavanta','lavender_0',BLU),('kiraz','blossom_16',('30082a','ff6fb0','fff0fa','c060ff')),('egrelti1','fern_0',GRN),('egrelti2','fern_14',GRN),('kelebek1','butterfly_17',BLU),('kelebek2','butterfly_19',BLU),('yaprak1',None,GRN),('yaprak2',None,GRN)]
def leafsprig(seed,broad):
    S=1024; rnd=random.Random(seed); im=Image.new('RGBA',(S,S))
    def leaf(x,y,ang,ln,w,shade):
        T=Image.new('RGBA',(S,S)); p=[];q=[]
        for i in range(41):
            t=i/40; r=w*math.sin(math.pi*t**.8)**.9*(1+.05*(i%2)*(not broad)); p.append((t*ln,-r)); q.append((t*ln,r))
        ca,sa=math.cos(ang),math.sin(ang); curve=lambda px,py:(px,py+.12*ln*(px/ln)**2)
        R=lambda P:[(x+ca*a-sa*b,y+sa*a+ca*b) for a,b in (curve(*z) for z in P)]
        d=ImageDraw.Draw(T); base=np.array([52,118,38])*shade
        d.polygon(R(p+q[::-1]),fill=tuple(int(v) for v in base)+(255,)); d.polygon(R(p+[(t*ln/40,0) for t in range(40,-1,-1)]),fill=tuple(int(min(255,v*1.28)) for v in base)+(255,))
        d.line(R([(t*ln/20,0) for t in range(21)]),fill=(170,205,120,255),width=5)
        for k in range(2,17):
            t=k/18; r=w*math.sin(math.pi*t**.8)*.86
            for s in(-1,1): d.line(R([(t*ln,0),(t*ln+r*.75,s*r)]),fill=tuple(int(min(255,v*1.5)) for v in base)+(255,),width=2)
        im.alpha_composite(T.filter(ImageFilter.GaussianBlur(.8)))
    if broad:
        for k in range(9): a=-math.pi/2+(k-4)*.27*(1 if k%2 else .9); leaf(S/2+(k-4)*9,S-20,a+rnd.uniform(-.08,.08),rnd.uniform(560,900),rnd.uniform(75,110),rnd.uniform(.7,1.15))
    else:
        for b in range(5):
            a=-math.pi/2+(b-2)*.42; x,y=S/2,S-10; d=ImageDraw.Draw(im); ln=rnd.uniform(520,720); d.line([(x,y),(x+math.cos(a)*ln,y+math.sin(a)*ln)],fill=(70,110,45,255),width=9)
            for j in range(3,7):
                t=j/7; px,py=x+math.cos(a)*ln*t,y+math.sin(a)*ln*t
                for s in(-1,1): leaf(px,py,a+s*rnd.uniform(.7,1.),rnd.uniform(170,240),rnd.uniform(48,66),rnd.uniform(.72,1.2))
            leaf(x+math.cos(a)*ln*.9,y+math.sin(a)*ln*.9,a,230,62,1.15)
    return im
def load(n,f):
    if f is None: return leafsprig(3,n=='yaprak2')
    im=Image.open(glob.glob(f'cuti/{f}*.png')[0]).convert('RGBA')
    if n=='egrelti1': im=im.transpose(Image.FLIP_TOP_BOTTOM)
    if n=='lavanta': im=im.rotate(-43,Image.BICUBIC,expand=True)
    return im
def smooth(x,a,b): t=np.clip((x-a)/(b-a),0,1); return t*t*(3-2*t)
R=-(-len(L)//N); day=np.zeros((R*C,N*C,3),np.float32); night=day.copy(); mask=np.zeros((R*C,N*C),np.float32); info=[]
yy,xx=np.mgrid[0:C,0:C]/C-.5
def one(k):
    n,f,pal=L[k]
    im=load(n,f); A=np.asarray(im.getchannel('A'),np.float32)/255
    a=smooth(A,.62,.97) if n in('gul2','dugun3') else smooth(A,.3,.8); lab,cnt=nd.label(a>.4)
    if cnt>1:
        sz=nd.sum(a>.4,lab,range(1,cnt+1)); keep=np.isin(lab,1+np.where(sz>(.03 if n in('lavanta','kiraz','egrelti1','egrelti2') else .6)*sz.max())[0]); a*=nd.binary_dilation(keep,iterations=3)
    ys,xs=np.where(a>.3); y0,y1,x0,x1=ys.min(),ys.max()+1,xs.min(),xs.max()+1
    rgb=np.asarray(im.convert('RGB'),np.float32)/255
    core=nd.binary_erosion(a>.92,iterations=3) if f and not n.startswith(('egrelti','kelebek','lavanta')) else a>.8
    idx=nd.distance_transform_edt(~core,return_distances=False,return_indices=True); rgb=np.where((a>.97)[...,None]&core[...,None],rgb,rgb[idx[0],idx[1]])
    # pad'li kare kesit
    h,w=y1-y0,x1-x0; s=max(h,w); P=int(s*.03)+2; S=s+2*P; cx,cy=(x0+x1)//2,(y0+y1)//2
    bottom=n.startswith(('egrelti','yaprak','lavanta')) 
    oy=(y1+P-S) if bottom else cy-S//2; ox=cx-S//2
    q=lambda M:np.pad(M,((S,S),(S,S))+((0,0),)*(M.ndim-2),mode='edge' if M.ndim==3 else 'constant')[oy+S:oy+2*S,ox+S:ox+2*S]
    rz=lambda M:np.asarray(Image.fromarray((np.clip(M,0,1)*255).astype(np.uint8)).resize((C,C),Image.LANCZOS),np.float32)/255
    c=rz(q(rgb)); m=rz(q(a)); inn=m>.8
    lum=c@np.array([.3,.59,.11],np.float32); lo,hi=np.percentile(lum[inn],[1.5,98.5]); g=1. if n.startswith('kelebek') else min(1.35,.93/max(hi,.2))
    d=np.clip(c*g,0,1); mm=d.mean(-1,keepdims=True); d=np.clip(mm+(d-mm)*1.10,0,1); d=d+.12*(d-np.stack([nd.gaussian_filter(d[...,i],3) for i in range(3)],-1)); d=np.clip(d,0,1)
    # gece
    mx=c.max(-1); lo,hi=np.percentile(mx[inn],[2,98]) if pal[0]!='0a1a4a' else np.percentile(lum[inn],[3,99]); v=mx if pal[0]!='0a1a4a' else lum
    v=.55*np.clip((v-lo)/(hi-lo+1e-4),0,1)+.45*np.clip((lum-np.percentile(lum[inn],2))/(np.ptp(np.percentile(lum[inn],[2,98]))+1e-4),0,1)
    w8=lambda s:nd.gaussian_filter(v*m,s)/(nd.gaussian_filter(m,s)+1e-3)
    loc=np.clip(.5+(v-w8(26))*1.9,0,1); vv=np.clip(.45*v+.6*loc-.03,0,1)
    ridge=smooth(v-w8(5),.035,.17)+.5*smooth(v-w8(2),.03,.12)
    D,M,B,E=[H(p) for p in pal]; t=vv[...,None]
    n1=np.where(t<.55,D+(M-D)*smooth(t,.05,.55),M+(B-M)*smooth(t,.6,1.05)*.85)
    sat=c/(c.max(-1,keepdims=True)+1e-3); sat=np.clip(sat**1.7,0,1)*(vv[...,None]**1.1)
    keepc=.55 if n in('kozmos1','kozmos2','papatya','zambak1','zambak2','zambak3','nilufer1','nilufer2','aycicegi','orkide','hibiskus','gelincik','plumeria','lale2','kiraz','kelebek1','kelebek2') else .3
    col=n1*(1-keepc)+sat*keepc*1.15
    dist=nd.distance_transform_edt(m>.5); rimw=np.exp(-dist/15.); r=np.hypot(xx,yy)*2
    col=col*(1-.45*rimw[...,None])+E*(rimw*.55)[...,None]
    line=np.exp(-((dist-3.2)/1.7)**2); col=col+(E*.35+B*.65)*(line*.75)[...,None]
    col=col+B*(ridge*.55)[...,None]
    if not bottom and not n.startswith('kelebek'): col=col+np.array([1,.78,.35],np.float32)*(np.exp(-(r/.33)**2)*smooth(vv,.25,.8)*.55)[...,None]
    rs=np.random.RandomState(k); sp=np.zeros((C,C),np.float32); py,px=np.where(m>.95); z=rs.randint(0,len(py),46); sp[py[z],px[z]]=rs.uniform(.4,1,46); sp=nd.gaussian_filter(sp,1.3)*11+nd.gaussian_filter(sp,5)*30; col=col+np.array([1,.93,.8],np.float32)*sp[...,None]
    valley=smooth(w8(14)-v,.02,.16)*np.exp(-(r/.62)**2)
    if not bottom and not n.startswith('kelebek'): col=col+(np.array([1,.62,.18],np.float32)*.55+M*.35)*valley[...,None]
    ll=col@np.array([.3,.59,.11],np.float32); col=np.clip(ll[...,None]+(col-ll[...,None])*1.55,0,None)
    mxc=col.max(-1,keepdims=True)+1e-4; tm=1-np.exp(-1.9*mxc**1.25); col=col/mxc*tm; hot=smooth(mxc,1.05,2.1)*.6; col=np.clip(col*(1-hot)+hot*(.35*col+.65),0,1)
    return k,d,col,m
import multiprocessing as mp
with mp.get_context('fork').Pool(4) as p:
    for k,d,col,m in p.imap_unordered(one,range(len(L))):
        y,x=k//N*C,k%N*C; day[y:y+C,x:x+C]=d; night[y:y+C,x:x+C]=col; mask[y:y+C,x:x+C]=m
info=[l[0] for l in L]
S=lambda M,p,**kw:Image.fromarray((np.clip(M,0,1)*255).astype(np.uint8)).save(p,**kw)
o='../img/'
S(day,o+'gunduz.webp',quality=86,method=5); S(night,o+'gece.webp',quality=86,method=5); S(mask,o+'maske.webp',quality=90,method=5)
bg=np.array([.10,.11,.2]); S(np.concatenate([day*mask[...,None]+(1-mask[...,None])*np.array([.25,.4,.18]),night*mask[...,None]+(1-mask[...,None])*bg])[::3,::3],'sheets/atlas.jpg',quality=88)
S((night*mask[...,None]+(1-mask[...,None])*bg)[:1024,:2048],'sheets/nightzoom.jpg',quality=88)
d=json.load(open('oi/cand.json'))['meta']; O=json.load(open('oi/order.json')); cr=[]
for n,f,_ in L:
    if f:
        s,i=f.split('_'); i=O[s][int(i)] if len(i)<6 else i; cr.append(dict(ad=n,yazar=d[i]['author'],baslik=d[i]['title'],url=d[i]['url']))
json.dump(cr,open('credits.json','w'),ensure_ascii=False); json.dump(info,open('names.json','w')); print(len(L),R)
