# The theme of Era Clash for solo violin and orchestra, in G minor. Notes: (start in beats, length, pitch, strength 1-127)
# The hook: the violin keeps coming back to one low note while the melody climbs away from it, by a sixth, a seventh and an octave (Bb d C d | D). The answer comes down again.
# 44 bars: 2 harp, 8 the tune low on the violin, 8 an octave higher with an answer in the cellos, 8 a middle part in major, 8 everybody, 8 everybody with the hook a fourth higher and the highest note of the piece, 2 to come to rest
import random,bisect
BARS=44
# bar: chord by name, inner voices, bass
V={'Gm':([55,58,62],43),'Eb':([55,58,63],39),'Bb':([53,58,62],46),'F':([53,57,60],41),'Cm':([55,60,63],36),'GmB':([55,58,62],46),'Ds':([55,57,62],38),'D':([54,57,60],38),'Bd':([53,58,65],38)}
V.update({'GmD':([55,58,62],38),'FA':([53,57,60],45),'EbC':([55,58,63],36)})
# chords, two for every bar
A=[('Gm','F'),('Bb','Bb'),('FA','FA'),('Eb','Eb'),('Cm','GmB'),('Eb','Eb')]
A1c=A+[('GmD','D'),('Gm','Gm')];A3c=A+[('GmD','Ds'),('D','D')];A4c=A[:4]+[('Cm','Bb'),('Eb','EbC'),('GmD','D'),('Gm','Gm')];Bc=[(c,c) for c in('Eb','F','Gm','Bd','Cm','F','Eb','D')]
CH=[('Gm','Gm')]*2+A1c+A1c+Bc+A3c+A4c+[('Eb','Eb'),('Ds','D')]
def at(t):return CH[min(BARS-1,int(t//4))][int(t%4//2)]
hook=[(82,1.5),(74,.5),(84,1.5),(74,.5),(86,3),(84,.5),(82,.5),(84,1.5),(77,.5),(81,1.5),(77,.5),(79,3)]
climb=[(84,1.5),(79,.5),(86,1.5),(79,.5),(87,3),(86,.5),(84,.5)]
home=[(82,1.5),(79,.5),(81,1.5),(78,.5)]
t1=[(79,.5),(81,.5)]+hook+[(79,.5),(81,.5)]+climb+home+[(79,2),(82,.5),(86,.5),(91,.5),(93,.5)]
t2=hook+[(79,.5),(81,.5)]+climb+home+[(79,4)]
t3=hook+[(79,.5),(81,.5)]+climb+[(82,1.5),(79,.5),(81,1.5),(79,.5),(78,3),(81,1)]
t4=hook+[(82,.5),(84,.5),(87,1.5),(79,.5),(89,1.5),(79,.5),(91,3),(89,.5),(87,.5),(86,1.5),(82,.5),(84,1.5),(78,.5),(79,4)]
mid=[(82,2),(79,1),(82,1),(84,2),(81,1),(84,1),(86,2),(82,1),(86,1),(89,3),(86,1),(87,1.5),(86,.5),(84,1),(82,1),(84,1.5),(82,.5),(81,1),(77,1),(82,1.5),(81,.5),(79,1),(75,1),(78,1),(81,1),(84,1),(81,1)]
def line(seq,at,tr=0):
    o=[]
    for n,b in seq:o.append((at,b,n+tr));at+=b
    return o
S0={'a1':8,'a2':40,'b':72,'a3':104,'a4':136,'out':168}
TUNE=[('a1',x) for x in line(t1,7,-12)]+[('a2',x) for x in line(t2,40)]+[('b',x) for x in line(mid,72)]+[('a3',x) for x in line(t3,104)]+[('a4',x) for x in line(t4,136)]
# the answer of cellos and horns: it moves while the violin holds a note
AN=[[(62,2),(60,2)],[(58,1),(60,1),(62,1),(65,1)],[(65,2),(60,2)],[(58,1),(60,1),(63,1),(62,1)],[(63,2),(62,2)],[(58,1),(60,1),(63,1),(67,1)],[(62,2),(60,2)]]
AB=[[(63,4)],[(65,4)],[(67,4)],[(70,2),(65,2)],[(67,2),(63,2)],[(65,2),(60,2)],[(63,2),(58,2)],[(57,1),(60,1),(62,2)]]
ANS=[None,None]+AN+[[(58,4)]]+AN+[[(58,1),(60,1),(62,1),(63,1)]]+AB+AN[:6]+[[(62,2),(62,2)],[(57,1),(60,1),(62,2)]]+AN+[[(58,4)]]+[[(58,1),(57,1),(55,2)],[(55,2),(54,2)]]
# speed: it breathes. (beat, beats a minute)
TEMPO=[(0,80),(7,76),(9,84),(13,80),(16,85),(34,84),(38,68),(40.5,84),(44,87),(66,88),(70.5,78),(73,88),(92,95),(101,92),(103.5,78),(105,95),(130,97),(135,82),(137,97),(151,99),(155.5,86),(157,82),(159,93),(163,88),(167,68),(172,68),(176,62)]
def bpm(b):
    i=max(0,min(len(TEMPO)-2,bisect.bisect_right([t for t,_ in TEMPO],b)-1));(a,x),(c,y)=TEMPO[i:i+2];return x+(y-x)*max(0,min(1,(b-a)/(c-a)))
G=64;_T=[0.]
for _i in range(BARS*4*G):_T.append(_T[-1]+60/bpm((_i+.5)/G)/G)
LEN=_T[-1]
def sec(b):  # beat to seconds
    if b<0:return b*60/TEMPO[0][1]
    x=b*G;i=int(x)
    return LEN+(b-BARS*4)*60/TEMPO[-1][1] if i>=len(_T)-1 else _T[i]+(_T[i+1]-_T[i])*(x-i)
def under(n,c,gap=3):return max(v+k for v in c for k in(-12,0,12,24,36) if v+k<=n-gap)
P={k:[] for k in 'solo vln1 vln2 vla cel ans bas harp horn tpt tbn tuba timp snare bd cym bell flute choir ooh'.split()}
def add(p,t,d,n,v):P[p].append((t,d,n,max(1,min(127,int(v)))))
SLIDE=set()  # leaps the hand slides into
prev=None
for s,(t,b,n) in TUNE:
    c=V[at(t)][0];k=dict(a1=84,a2=94,b=92,a3=104,a4=112)[s];big=b>=1.5
    add('solo',t,b,n,k+(5 if big else 0)-(6 if b<=.5 else 0))
    if prev and n-prev>=8 and b>=3:SLIDE.add(round(t,3))
    prev=n
    if s=='b' and t>=88:add('vln1',t,b,n,74+(t-88)*.7);add('flute',t,b,n,60)
    if s in('a3','a4'):
        k2=0 if s=='a3' else 8
        add('vln1',t,b,n,96+k2);add('vln2',t,b,under(n,c),86+k2)
        add('tpt',t,b,n-12,84+k2)
        if s=='a4':add('flute',t,b,n,78)
def low(r,hi=43):return r-12 if r>hi and r-12>=28 else r
for i,two in enumerate(CH):
    b0=i*4;s='in' if i<2 else 'a1' if i<10 else 'a2' if i<18 else 'b' if i<26 else 'a3' if i<34 else 'a4' if i<42 else 'out';j=i-(S0[s]//4 if s!='in' else 0);same=two[0]==two[1];c0,r=V[two[0]]
    # held notes last the whole bar when the chord does not change
    for h in((0,) if same else (0,1)):
        c,R=V[two[h]];t=b0+h*2;d=4 if same else 2
        if s=='in':add('cel',t,d,43,34+i*8)
        if s=='a1':
            add('cel',t,d,R if R>=36 else R+12,50+j);add('vla',t,d,c[0],40+j*2)
            if j>=2:add('vln2',t,d,c[1],38+j*2)
            if j>=4:add('vln1',t,d,c[2],36+j*2);add('bas',t,d,low(R,40),46)
        if s in('a2','b'):
            add('bas',t,d-.1,low(R),64+j);add('vla',t,d,c[0],56+j);add('vln2',t,d,c[2],54+j)
            if s=='a2' or j<4:add('vln1',t,d,c[1]+12,48+j)
            if s=='b':
                for n in c:add('ooh',t,d,n,52+j*3)
        if s in('a3','a4'):
            k=0 if s=='a3' else 8
            for n in(c if s=='a3' else c+[c[1]+12]):add('choir',t,d,n+(12 if s=='a4' else 0),(62 if s=='a3' else 82)+(j if s=='a4' else 0))
            for n in(c[0]-12 if c[0]>=54 else c[0],c[2]-12):
                add('tbn',t,d if s=='a3' or d==2 else 2,n,76+k)
                if s=='a4' and same:add('tbn',t+2,1.9,n,70+k)
            add('tuba',t,d-.2,low(R),74+k)
        if s=='out':
            add('cel',t,d,R if R>=36 else R+12,46);add('bas',t,d,low(R,40),44)
            for p,n in zip(('vla','vln2','vln1'),c):add(p,t,d,n+(12 if p=='vln1' else 0),44-(i-42)*8)
    for h in(0,1):
        c,R=V[two[h]];t=b0+h*2;R1=R if R>=40 else R+12
        # harp: broken chords, up in one bar half, back in the other
        if s in('in','a1','a2','b','out'):
            up=[R1,c[0],c[1],c[2]] if h==0 or not same else [c[0]+12,c[2],c[1],c[0]]
            if s=='b':up=[R1,c[1],c[2],c[0]+12] if h==0 else [c[1]+12,c[0]+12,c[2],c[1]]
            for q,n in enumerate(up):add('harp',t+q/2,1.6,n,(66 if q==0 and h==0 else 58 if q==0 else 51)+(6 if s in('a2','b') else 0))
        if s=='b':
            for q,n in enumerate([R if R>=36 else R+12,c[0],c[1],c[2]] if h==0 else [c[1],c[2],c[1],c[0]]):add('cel',t+q/2,.62,n,(70 if q==0 else 58)+j*2)
        if s in('a3','a4'):
            k=0 if s=='a3' else 8;L=low(R,45);L=L+12 if L<36 else L;hi=L+12;q5=min(c,key=lambda v:abs(v-(L+19)))
            for q,n in enumerate([L,hi,q5,hi]):add('cel',t+q/2,.5,n,(92 if q==0 else 74)+k)
            for q in range(4):add('vla',t+q/2,.5,c[[0,1,2,1][q]],(78 if q==0 else 64)+k)
            add('bas',t,1.9,low(R),(88 if h==0 else 78)+k)
    # the answer
    if ANS[i] and s!='a1':
        t=b0
        for n,d in ANS[i]:
            if s in('a2','b'):add('ans',t,d,n-(0 if s=='b' else 0),70+(6 if d<=1 else 0)+(j if s=='b' else 0))
            if s in('b','a3','a4') and not(s=='b' and j<4):add('horn',t,d,n,(66 if s=='b' else 90 if s=='a3' else 100)+(5 if d<=1 else 0))
            if s=='out':add('horn',t,d,n,52)
            t+=d
    # drums: far away at first, a march when everybody plays
    rt=r if 38<=r<=50 else r+12
    if s=='a2' and j in(0,4):add('timp',b0,2,rt,44)
    if s=='b' and j<7 and j%2==0:add('timp',b0,2,rt,48+j*3)
    if s=='b' and j>=4:
        for q,g in((0,40),(1.5,26),(1.75,28),(2,36),(3,34),(3.5,26),(3.75,28)):add('snare',b0+q,.1,38,g+(j-4)*7)
    if (s=='b' or s=='a3') and j==7:
        for q in range(24):add('timp',b0+1+q/8,.2,50,34+q*(3 if s=='b' else 2.4))
        for q in range(12):add('snare',b0+1+q/4,.1,38,34+q*4.5)
    if s in('a3','a4'):
        k=0 if s=='a3' else 9
        add('timp',b0,1.4,rt,82+k);add('timp',b0+2,.8,rt,62+k) if j%2 or s=='a4' else None
        if j%4==3 and j!=7:
            for q,g in((3,60),(3.5,70)):add('timp',b0+q,.4,rt,g+k)
        add('bd',b0,1,36,76+k)
        if not(s=='a4' and j==7):
            for q,g in((0,74),(1,58),(1.5,36),(1.75,40),(2,68),(3,60),(3.25,34),(3.5,46),(3.75,44)):add('snare',b0+q,.15,38,(g+k)*.92)
        if j==0 or s=='a4' and j==4:add('cym',b0,4,59 if s=='a3' or j==4 else 57,92+k if j==0 else 104)
        if j in(0,4):add('bell',b0,4,67 if j==0 else 72,66+k)
# the violin alone at the very end, an echo of the hook deep down
for t,b,n in((168,1.5,70),(169.5,.5,62),(170,1.5,67),(171.5,.5,62),(172,3,57)):add('solo',t,b,n,66)
# bank, program, seconds early (slow bows speak late), loudness to aim at (dB), left-right, how far away (reverb), long notes swell
INS={'solo':(0,40,.0,-13.2,-.06,.3,1),'vln1':(20,49,.05,-22,-.5,.4,1),'vln2':(25,49,.05,-24.5,-.25,.42,1),'vla':(30,48,.03,-26,.22,.42,1),'cel':(40,48,.03,-23.5,.42,.38,1),'ans':(40,49,.05,-20.5,.35,.36,1),'bas':(50,49,.05,-24,.5,.34,1),
 'harp':(0,46,0,-24,-.4,.45,0),'horn':(0,60,.03,-21.5,-.28,.55,1),'tpt':(0,56,.01,-25.5,.28,.55,1),'tbn':(0,57,.02,-27,.42,.5,1),'tuba':(0,58,.02,-28,.5,.45,1),'timp':(0,47,0,-23,.08,.55,0),
 'snare':(128,48,0,-31,.05,.55,0),'bd':(128,48,0,-26,0,.5,0),'cym':(128,48,0,-29,.1,.55,0),'bell':(0,14,0,-31,-.15,.6,0),'flute':(0,73,.02,-29,-.12,.5,1),'choir':(0,52,.06,-25.5,0,.65,1),'ooh':(0,53,.06,-28,0,.65,1)}
