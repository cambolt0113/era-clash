"""Leonidas as three rigid pieces: upper body (u), weapon arm (w), leg (l). See README.md"""
import sys,pathlib;HERE=str(pathlib.Path(__file__).parent)+"/";sys.path.insert(0,HERE)
from kit import *
OUT=os.environ.get('OUT','')
random.seed(3)
BR=lin('#e6a634');BRD=lin('#9a5f1c');GO=lin('#f2b632');RED=lin('#b3201a');RDD=lin('#6d0f12');RDH=lin('#f04a2a');SK=lin('#d99a6c');SKD=lin('#b06f48');LE=lin('#5a3018');HAIR=lin('#4a2a18');HAIH=lin('#8a5230')
bronze=lambda y0,y1:(lambda p:mix(BRD,BR,smooth(y0,y1,p[1])))
U=Part('u');W=Part('w');L=Part('l')
g=lambda x,s:exp(-(x/s)**2)
# --- body: a bronze muscle cuirass
def pec(p,a):
    x,y,z=p;f=max(0,cos(a))**.6
    x+=f*(.034*g(y-.655,.05)*(g(z-.085,.07)+g(z+.085,.07))+.014*sum(g(y-q,.022) for q in(.575,.52,.465))*(g(z-.042,.032)+g(z+.042,.032))-.012*g(z,.018)*smooth(.42,.6,y))
    b=max(0,-cos(a));x-=b*(.018*g(y-.67,.07)*(g(z-.11,.06)+g(z+.11,.06)));return[x,y,z]
ys=[.375,.40,.43,.46,.49,.52,.55,.58,.61,.64,.67,.70,.73,.76,.785,.80]
def dim(y):
    k=[(.375,.158,.182),(.44,.140,.165),(.52,.150,.186),(.60,.165,.222),(.67,.172,.246),(.72,.160,.242),(.76,.125,.195),(.80,.082,.105)]
    for (a,b,c),(d,e,f) in zip(k,k[1:]):
        if y<=d:t=smooth(a,d,y);return b+(e-b)*t,c+(f-c)*t
    return k[-1][1:]
add(U,loft('cuirass',[(y,.0,0,*dim(y),2.3) for y in ys],40,pec),bronze(.36,.62),.42,wear=.8)
add(U,path('hem',[(cos(a)*.165,.38,sin(a)*.189) for a in [i/20*2*pi for i in range(21)]],[.017]*21,6,fine=1),GO,wear=.4) if 0 else None
def ring(part,name,y,rx,rz,r,col,seg=22,cs=6,cx=0):
    vs=[];fs=[]
    for i in range(seg):
        a=i/seg*2*pi
        for k in range(cs):b=k/cs*2*pi;q=1+cos(b)*r/((rx+rz)/2);vs.append((cx+cos(a)*rx*q,y+sin(b)*r,sin(a)*rz*q))
    for i in range(seg):
        for k in range(cs):n=(k+1)%cs;m=(i+1)%seg;fs.append((i*cs+k,i*cs+n,m*cs+n,m*cs+k))
    return add(part,obj(name,vs,fs),col,wear=.4)
ring(U,'hem',.385,.156,.180,.016,GO.copy() if 0 else '#f2b632')
# --- red tunic with folds, leather strips over it
def fold(p,a):
    k=1+.10*cos(a*9)*smooth(.38,.2,p[1]);return[p[0]*k,p[1]+.012*cos(a*9+1)*smooth(.3,.17,p[1]),p[2]*k]
add(U,loft('tunic',[(.40,0,0,.145,.165),(.33,0,0,.175,.20),(.26,0,0,.205,.235),(.195,0,0,.232,.262),(.20,0,0,.20,.23)],36,fold),lambda p:mix(RDD,RED,smooth(.17,.36,p[1])),.7,wear=.6)
for i in range(13):
    a=(i+.5)/13*2*pi;c,s=cos(a),sin(a);t=Vector((-s,0,c));vs=[]
    for (y,rx,rz,w) in((.395,.160,.184,.036),(.31,.196,.222,.038),(.235,.228,.256,.040),(.212,.236,.265,.022)):
        for q in(-1,1):
            for d in(0,.016):vs.append((c*(rx+d)+t[0]*w*q,y,s*(rz+d)+t[2]*w*q))
    f=[]
    for j in range(3):
        b=j*4;f+=[(b,b+4,b+6,b+2),(b+1,b+3,b+7,b+5),(b,b+1,b+5,b+4),(b+2,b+6,b+7,b+3)]
    f+=[(0,2,3,1),(12,13,15,14)];add(U,apply(obj('strip',vs,f),('BEVEL',dict(width=.006,segments=1))),'#7a4420' if i%2 else '#8d5226',wear=.9)
    add(U,ball('stud',(c*.248,.245,s*.277),.015,6,4),'#f2b632')
# --- shoulder plates
for z in(-1,1):
    o=ball('pauldron',(-.005,.725,z*.232),(.118,.10,.108),18,10,deform=lambda v:Vector((v[0],max(v[1],-.03),v[2])));add(U,o,bronze(.68,.8),.8,wear=.8)
    R=[(cos(a)*.121-.005,.70,z*.232+sin(a)*.111) for a in[i/14*2*pi for i in range(15)]];add(U,path('edge',R,[.013]*15,5,fine=1),'#f2b632')
# --- the arm that carries the shield
add(U,path('armL',[(0,.71,-.245),(-.01,.63,-.31),(.03,.55,-.325),(.10,.545,-.30),(.20,.57,-.24)],[.080,.088,.064,.070,.048],12),lambda p:mix(SKD,SK,smooth(.5,.68,p[1])),.8,wear=.3)
add(U,path('bracer',[(.075,.545,-.309),(.12,.548,-.293),(.175,.563,-.257)],[.080,.076,.060],12,fine=2),'#e6a634',wear=.8)
add(U,ball('handL',(.215,.575,-.235),(.055,.055,.05),10,7),'#d99a6c')
# --- shield: hammered bowl, red field, big Lambda
TILT=.26;SC=Vector((.285,.60,-.175))
def turn(v):x,y,z=v;c,s=cos(TILT),sin(TILT);return(SC[0]+x*c+z*s,SC[1]+y,SC[2]-x*s+z*c)
def dish(name,prof,seg=36):
    vs=[(x,r*cos(i/seg*2*pi),r*sin(i/seg*2*pi)) for r,x in prof for i in range(seg)];m=len(prof);fs=[(j*seg+i,j*seg+(i+1)%seg,(j+1)*seg+(i+1)%seg,(j+1)*seg+i) for j in range(m-1) for i in range(seg)]
    fs+=[tuple(range(seg)),tuple(range((m-1)*seg,m*seg))[::-1]];return obj(name,vs,fs)
def place(o):
    for v in o.data.vertices:v.co=G(turn(B(v.co)))
    return o
dome=lambda r:.088*sqrt(max(0,1-(r/.285)**2))
prof=[(.003,dome(0))]+[(r,dome(r)) for r in(.07,.14,.20,.245,.272)]
add(U,place(dish('bowl',prof+[(.262,-.012),(.18,.05),(.003,.066)],32)),lambda p:mix(RDD,RED,smooth(.36,.72,p[1])),.75,wear=.5)
add(U,place(dish('rim',[(.262,.022),(.280,.032),(.312,.022),(.325,.004),(.315,-.016),(.268,-.016)],36)),'#d79a34',wear=.9)
if 1:
    # both ends of the rim profile were closed with a lid: take the lids out again
    o=U.obs[-1][0];bm=bmesh.new();bm.from_mesh(o.data);bmesh.ops.delete(bm,geom=[f for f in bm.faces if len(f.verts)>4],context='FACES');bm.to_mesh(o.data);bm.free()
lam=[(-.030,.215),(.030,.215),(.190,-.135),(.200,-.165),(.105,-.165),(.0,.075),(-.105,-.165),(-.200,-.165),(-.190,-.135)]
o=dish('lambda',[(.003,.0),(.255,.0),(.255,dome(.255)+.016)]+[(r,dome(r)+.016) for r in(.2,.14,.07,.003)],32);boole(o,prism('cut',lam,-.2,.3),'INTERSECT');add(U,place(o),'#ffc23a',angle=30,wear=.7)
for i in range(12):a=i/12*2*pi;add(U,ball('rivet',turn((.03,cos(a)*.296,sin(a)*.296)),.013,6,4),'#ffd36a')
# --- head: beard, eyes in the shadow of the helmet
add(U,path('neck',[(0,.76,0),(0,.86,0)],[.085,.08],10),'#c07f55')
add(U,ball('face',(.0,.945,0),(.165,.17,.150),16,12),'#b87950',.6,wear=0)
for z in(-1,1):
    add(U,ball('eye',(.146,.962,z*.074),(.036,.043,.050),10,8),'#fff6e0',wear=0,ao=.25);add(U,ball('pupil',(.178,.956,z*.064),(.012,.024,.022),8,6),'#1b0d08',wear=0,ao=0)
tuft=lambda t,a:1+.16*cos(a*5+t*3)*(t>.1)
add(U,path('beard',[(.10,.86,0),(.165,.79,0),(.205,.70,0),(.222,.60,0),(.222,.515,0)],[.080,.108,.092,.062,.006],15,flat=.8,mod=tuft),lambda p:mix(HAIH,HAIR,smooth(.56,.80,p[1])),.75,wear=1)
add(U,path('ringB',[(.218,.632,0),(.221,.604,0)],[.077,.070],10,flat=.8,fine=1),'#f2b632')
# --- Corinthian helmet
hr=[(.752,.022,.168,.150),(.80,.012,.186,.170),(.86,.004,.198,.186),(.92,.0,.206,.196),(.985,-.002,.209,.199),(1.04,-.006,.204,.194),(1.085,-.010,.186,.177),(1.125,-.014,.152,.144),(1.155,-.016,.104,.098),(1.172,-.016,.048,.045)]
def face(p,a):
    x,y,z=p;f=max(0,cos(a));x+=f*(.036*g(z,.05)*smooth(1.12,.95,y)+.030*smooth(.92,.76,y)*g(z,.12)+.024*g(y-1.018,.020)*g(abs(z)-.075,.085)-.010*g(y-1.055,.018));y-=.055*f**2*smooth(.86,.75,y);b=max(0,-cos(a));x-=b*.075*smooth(.87,.76,y);z*=1+.10*smooth(.84,.76,y);return[x,y,z]
def shell(k,cx=0):return loft('helmet',[(y if k==1 else y-.012*(y>1),x,0,a*k,b*k,2) for y,x,a,b in hr],48,face)
o=shell(1)
half=[(.0,.862),(.021,.872),(.024,.925),(.028,.958),(.080,1.004),(.152,1.004),(.176,.978),(.130,.926),(.066,.905),(.042,.880),(.034,.842),(.048,.78),(.082,.66)];hole=half+[(-a,b) for a,b in half[:0:-1]]
Hs=tree([o]);boole(o,prism('hole',hole,.03,.5),'DIFFERENCE');add(U,o,bronze(.72,1.0),.8,angle=42,wear=1,ao=.75)
# the gold line round the eyes and the mouth lies on the helmet
def on(z,y):h=Hs.ray_cast(G((.6,y,z)),Vector((-1,0,0)));return B(h[0]) if h[0] is not None else None
line=[]
for (a,b),(c,d) in zip(hole[1:-1],hole[2:]):
    for k in range(3):
        t=k/3;q=on(a+(c-a)*t,b+(d-b)*t)
        if q and q[1]>.735:line.append((q[0]+.002,q[1],q[2]))
add(U,path('trim',line,[.0105]*len(line),5,fine=1),'#ffc94a',.8)
for z in(-1,1):
    pt=[]
    for k in range(15):
        a=k/14*2*pi*1.35;q=.050*(1-k/14*.80);yy=1.0+sin(a)*q-.01;xx=-.055+cos(a)*q;h=Hs.ray_cast(G((xx,yy,z*.6)),Vector((0,z,0)))
        if h[0] is not None:c=B(h[0]);pt.append((c[0],c[1],c[2]+z*.001))
    add(U,path('spiral',pt,[.0125]*(len(pt)-1)+[.018],5,fine=1),'#ffc94a')
# --- crest: one long mane of horse hair in tufts
N=54;vs=[];fs=[];A0,A1=math.radians(38),math.radians(238);cs=[(-.034,0),(-.050,.35),(-.040,.72),(-.012,1),(.012,1),(.040,.72),(.050,.35),(.034,0)];K=len(cs)
for i in range(N+1):
    t=i/N;a=A0+(A1-A0)*t;base=.212+.012*t;q=(t*13)%1;h=(.125+.10*sin(min(1,t*1.25)*pi*.62)+.02*t)*(1-.20*q)*(smooth(-.05,.09,t));sw=.05*q
    for w,k in cs:
        r=base+h*k;b=a+sw*k+.22*k*(1-t)*-.6+.10*k;wd=w*(1+.12*sin(q*pi))*(.75+.25*smooth(0,.15,t));vs.append((-.012+cos(b)*r,.975+sin(b)*r*.985,wd))
for i in range(N):
    for k in range(K-1):fs.append((i*K+k,(i+1)*K+k,(i+1)*K+k+1,i*K+k+1))
    fs.append((i*K+K-1,(i+1)*K+K-1,(i+1)*K,i*K))
fs+=[tuple(range(K)),tuple(range(N*K,(N+1)*K))[::-1]]
def mane(p):r=sqrt((p[0]+.012)**2+(p[1]-.975)**2);return mix(mix(RDD,RED,smooth(.21,.29,r)),RDH,smooth(.30,.44,r))
add(U,obj('crest',vs,fs),mane,.8,angle=32,wear=1)
R=[(-.012+cos(a)*.212,.975+sin(a)*.210,0) for a in[A0-.12+(A1-A0+.1)*i/16 for i in range(17)]];add(U,path('ridge',R,[.034]*17,6,fine=1,flat=1,up=(0,0,1)),'#f2b632',wear=.8)
# --- cloak: heavy cloth blown back
vs=[];fs=[];X,Y=22,13
for j in range(Y):
    v=j/(Y-1)
    for i in range(X):
        u=i/(X-1)*2-1;wd=.255+.17*v;fo=cos(u*8.5+.6)*.035*v**.8;x=-.115-.045*(1-u*u)-.36*v**1.55+fo+.10*u*v*v;y=.775-.045*abs(u)**2-.62*v+.05*v*v*sin(u*4+1)+.10*v**3;vs.append((x,y,u*wd+.02*v))
fs=[(j*X+i,j*X+i+1,(j+1)*X+i+1,(j+1)*X+i) for j in range(Y-1) for i in range(X-1)]
o=apply(obj('cloak',vs,fs),('SOLIDIFY',dict(thickness=.02,offset=0)));add(U,o,lambda p:mix(RDD,mix(RED,RDH,.18),smooth(.10,.75,p[1])),.75,wear=1)
hem=[vs[(Y-1)*X+i] for i in range(X)];add(U,path('hemC',hem,[.017]*X,5,fine=1),'#f2b632',.8)
add(U,path('collar',[(-.10,.785,-.20),(.03,.80,-.155),(.115,.765,-.05),(.125,.755,.05),(.05,.79,.15),(-.09,.795,.21),(-.165,.79,.08),(-.165,.79,-.08),(-.10,.785,-.20)],[.036,.040,.040,.040,.040,.040,.042,.042,.036],8,fine=3,mod=lambda t,a:1+.14*cos(t*60+a)),'#c42a20',.8,wear=1)
add(U,apply(ball('clasp',(.095,.79,.135),(.026,.036,.036),10,6)),'#ffd36a')
# --- weapon arm; its own zero is the chest at height .66
add(W,path('armR',[(0,.05,.225),(-.075,-.005,.30),(-.095,-.01,.325),(.0,.03,.325),(.115,.075,.285)],[.082,.092,.068,.070,.046],12),lambda p:mix(SKD,SK,smooth(-.08,.08,p[1])),.8,wear=.3)
add(W,path('bracerR',[(-.035,.012,.33),(.03,.042,.318),(.085,.064,.298)],[.081,.075,.059],12,fine=2),'#e6a634',wear=.8)
S=(.08,.28)
add(W,path('shaft',[(-.60,*S),(-.2,*S),(.3,*S),(.93,*S)],[.021,.027,.027,.021],8,fine=1),'#7a4a24',wear=1)
for i in range(4):add(W,path('wrap',[(.0+i*.056,*S),(.03+i*.056,*S)],[.034,.034],8,fine=1),'#4a2412' if i%2 else '#5f3018')
for i in range(4):
    x=.085+i*.031;add(W,path('finger',[(x,S[0]+.012,S[1]-.040),(x,S[0]+.047,S[1]-.010),(x,S[0]+.040,S[1]+.032),(x,S[0]-.004,S[1]+.050),(x,S[0]-.040,S[1]+.026)],[.019]*5,6,fine=1,up=(1,0,0)),'#d99a6c',wear=.4)
add(W,ball('palm',(.13,S[0]-.008,S[1]-.022),(.062,.046,.038),10,7),'#c98a5e')
add(W,path('thumb',[(.10,S[0]+.02,S[1]-.045),(.155,S[0]+.050,S[1]-.022),(.19,S[0]+.050,S[1]+.012)],[.022,.022,.016],6,fine=1),'#d99a6c')
add(W,path('socket',[(.88,*S),(.94,*S),(1.0,*S)],[.044,.034,.022],8,fine=1),'#f2b632',wear=.9)
bl=[(0,.020),(.05,.030),(.11,.088),(.17,.092),(.26,.060),(.36,.004)];vs=[];fs=[]
for x,w in bl:vs+=[(.97+x,S[0]+w,S[1]),(.97+x,S[0],S[1]+.026*(1-x/.40)),(.97+x,S[0]-w,S[1]),(.97+x,S[0],S[1]-.026*(1-x/.40))]
for j in range(len(bl)-1):
    for k in range(4):fs.append((j*4+k,j*4+(k+1)%4,j*4+4+(k+1)%4,j*4+4+k))
n=len(vs);fs+=[(0,1,2,3),(n-4,n-3,n-2,n-1)];add(W,obj('blade',vs,fs),lambda p:mix(lin('#b4c0cc'),lin('#ffffff'),smooth(0,.07,abs(p[1]-.08))),angle=12,wear=.3)
add(W,path('butt',[(-.58,*S),(-.64,*S),(-.70,*S),(-.80,*S)],[.030,.040,.028,.003],8,fine=1),'#f2b632',wear=.8)
for k in range(5):
    a=k/5*2*pi;add(W,path('tassel',[(.88,S[0]+cos(a)*.03,S[1]+sin(a)*.03),(.84,S[0]+cos(a)*.05-.02,S[1]+sin(a)*.05),(.79,S[0]+cos(a)*.05-.07,S[1]+sin(a)*.055)],[.020,.024,.003],5,fine=1),'#d0281c',wear=1)
# --- leg; its own zero is the hip
add(L,path('thigh',[(0,.02,0),(.008,-.06,0),(.012,-.13,0),(.0,-.19,0)],[.090,.098,.080,.064],12),lambda p:mix(SKD,SK,smooth(-.18,-.04,p[1])),.8,wear=.2)
def shin(p,a):
    f=max(0,cos(a));b=max(0,-cos(a));return[p[0]+f*(.018*g(p[1]+.145,.03)+.012*g(p[2],.02))-b*.02*g(p[1]+.215,.05),p[1]+f*.028*smooth(-.17,-.11,p[1]),p[2]]
add(L,loft('greave',[(-.115,.012,0,.070,.070),(-.145,.012,0,.082,.078),(-.18,.006,0,.074,.072),(-.215,.002,0,.076,.074),(-.26,.0,0,.066,.064),(-.305,.002,0,.056,.055),(-.325,.004,0,.062,.060)],18,shin),bronze(-.36,-.12),.75,wear=1)
def foot(p,a):
    k=smooth(.02,.15,p[0]);return[p[0],p[1]-(.032*k if p[1]>-.33 else 0),p[2]*(1+.18*k)]
add(L,loft('foot',[(-.305,-.005,0,.045,.045),(-.335,.030,0,.092,.056),(-.358,.045,0,.118,.064),(-.372,.045,0,.118,.064)],18,foot),'#cf9166',.8,wear=.3)
add(L,loft('sole',[(-.366,.045,0,.130,.074,2.6),(-.392,.045,0,.130,.074,2.6)],18,lambda p,a:[p[0],p[1],p[2]*(1+.16*smooth(.02,.15,p[0]))]),'#3a1e10',wear=.6)
for x in(.03,.085):add(L,path('strap',[(x,-.372,-.068),(x+.004,-.338+(-.012 if x>.05 else .008),-.045),(x+.006,-.322+(-.022 if x>.05 else .006),0),(x+.004,-.338+(-.012 if x>.05 else .008),.045),(x,-.372,.068)],[.011]*5,5,fine=2,flat=1),'#5a3018')
# the pieces where they stand, for the shadows between them
mv=[]
for p,(dx,dy,dz) in((W,(0,.66,0)),(L,(0,.38,.1)),(L,(0,.38,-.1))):
    for o,_ in p.obs:
        c=o.copy();c.data=o.data.copy();c.matrix_world.identity();bpy.context.collection.objects.link(c)
        for v in c.data.vertices:v.co+=G((dx,dy,dz))
        mv.append(c)
print('all',bake([U],mv,HERE+OUT+'leo_u.json')+bake([W],[],HERE+OUT+'leo_w.json')+bake([L],[],HERE+OUT+'leo_l.json'))
