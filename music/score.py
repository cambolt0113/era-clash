# The theme of Era Clash for solo violin and orchestra. Notes: (start in beats, length, pitch, strength 1-127)
import random
BPM=122;BEAT=60/BPM;BARS=32
rnd=random.Random(4)
MAIN=[(74,1.5),(70,.5),(67,1),(74,1),(72,1.5),(69,.5),(77,2),(79,1.5),(77,.5),(75,1),(70,1),(74,3),(77,1),(75,1),(74,.5),(72,.5),(79,2),(82,1.5),(81,.5),(79,1),(74,1)]
A=[(62,1.5),(58,.5),(55,2),(58,1),(60,1),(62,2),(63,1.5),(62,.5),(58,2),(60,2),(57,1),(60,1),(62,1.5),(58,.5),(67,2),(63,1),(67,1),(72,2),(70,2),(67,1),(63,1),(66,2),(69,1),(72,1)]
B=MAIN+[(72,1),(75,1),(80,2),(78,2),(74,1),(69,.5),(72,.5)]
C=[(77,3),(74,1),(81,2),(77,2),(79,1.5),(77,.5),(75,2),(72,1),(77,1),(81,2),(82,3),(81,1),(77,2),(74,2),(75,1),(79,1),(84,2),(81,2),(78,1),(74,.5),(72,.5)]
D=MAIN+[(80,1),(84,3),(81,1),(78,1),(74,.5),(72,.5),(69,.5),(66,.5)]
Gm,F,Eb,Bb,Cm,Ab,D7,Dm=[43,55,58,62],[41,53,57,60],[39,55,58,63],[46,53,58,62],[36,55,60,63],[44,56,60,63],[38,54,57,60],[38,53,57,62]
CH=[Gm,Gm,Eb,F,Gm,Cm,Eb,D7,Gm,F,Eb,Bb,Cm,Gm,Ab,D7,Bb,Dm,Eb,F,Gm,Bb,Cm,D7,Gm,F,Eb,Bb,Cm,Gm,Ab,D7]
SCALE=[0,2,3,5,7,9,10]  # G minor, seen from G, with E natural left out of runs except over F
def line(seq,at):
    o=[]
    for n,b in seq:o.append((at,b,n));at+=b
    return o
TUNE=line(A,0)+line(B,32)+line(C,64)+line(D,96)
assert sum(b for _,b,_ in TUNE)==128
def under(n,c,gap=3):
    l=[v+k for v in c[1:] for k in(-12,0,12,24) if v+k<=n-gap];return max(l)
def step(n,d):  # the next note of G minor above or below
    s={7,9,10,0,2,3,5};n+=d
    while n%12 not in s:n+=d
    return n
P={k:[] for k in 'solo vln1 vln2 vla cel bas harp horn tpt tbn tuba timp snare bd cym flute choir pizz'.split()}
def add(p,t,d,n,v):P[p].append((t,d,n,max(1,min(127,int(v)))))
for t,b,n in TUNE:
    sec=int(t//32);c=CH[int(t//4)];on=t%4==0
    acc=6 if on else 3 if t%2==0 else 0
    # solo violin: the tune, an octave higher in the last part, with grace notes and a trill as a fiddler would play them
    up=12 if sec==3 else 0;m=n+up;s=t;d=b
    if b>=1.5 and t%8 in(0,4) and sec in(0,1,3):add('solo',t-.09,.1,step(m,1) if sec else step(m,-1),88)
    if sec in(1,3) and b==2 and int(t//4)%4==1:   # trill, resting on the note first and closing with a turn
        q=.55;add('solo',t,q,m,104);k=0
        while q<b-.3:add('solo',t+q,.13,step(m,1) if k%2==0 else m,86);q+=.125;k+=1
        add('solo',t+q,b-q,m,92)
    else:add('solo',s,d,m,(92,102,100,110)[sec]+acc)
    if sec==1:add('vln1',t,b,n,88+acc);add('vln2',t,b,under(n,c),72+acc);add('horn',t,b,n-12,80+acc) if b>=1 else None
    if sec==2:add('vln1',t,b,under(n,c),62);add('flute',t,b,n+12 if n<79 else n,70) if t>=80 else None
    if sec==3:add('vln1',t,b,n,102+acc);add('vln2',t,b,under(n,c),90+acc);add('tpt',t,b,n if n<=79 else under(n,c),96+acc);add('horn',t,b,n-12,96+acc)
for bar,c in enumerate(CH):
    b0=bar*4;sec=bar//8;i=bar%8;root=c[0];f=root+7 if root<43 else root-5
    top=[v for v in c[1:]]
    # low strings
    if sec==0:
        add('cel',b0,4,root+12 if root<43 else root,58+i*3);add('bas',b0,4,root if root>=40 else root,54+i*3)
        if i>=2:add('vla',b0,4,c[1],50+i*3);add('vln2',b0,4,c[2],46+i*3)
        if i>=4:add('vln1',b0,4,c[3],44+i*3)
        for k,x in enumerate([0,1,2,3,2,3,2,1]):add('harp',b0+k/2,1.2,([root]+[v+12 for v in top])[x]+(0 if x else 12*(root<40)),70 if k==0 else 56+i)
    elif sec in(1,3):
        v=84 if sec==1 else 98
        for q in range(4):
            for u,dd,g in((0,.42,1),(.5,.2,.74),(.75,.2,.8)):
                add('cel',b0+q+u,dd,root+12 if root<41 else root,v*g+(6 if q==0 and u==0 else 0))
                add('vla',b0+q+u,dd,c[1+(q%2)],v*g*.86)
            add('bas',b0+q,.5,root,v*(.95 if q%2==0 else .75))
        if sec==1:
            for q in(1,3):add('pizz',b0+q,.4,c[3],84)
        for n in c[1:]:add('choir',b0,4,n+(12 if sec==3 else 0),50 if sec==1 else 78) if sec==3 else None
    else:
        add('bas',b0,3.9,root,76);seq=[root+12 if root<43 else root,c[1],c[2],c[3],c[2],c[3],c[2],c[1]]
        for k,n in enumerate(seq):add('cel',b0+k/2,.62,n,82 if k==0 else 68)
        add('vla',b0,4,c[1],64);add('vln2',b0,4,c[2]+(12 if i>=4 else 0),62)
        for n in c[1:]:add('choir',b0,4,n,58+i*3)
        for k in range(8):add('harp',b0+k/2,1,([v+12 for v in top]+[c[1]+24])[[0,1,2,3,2,1,2,3][k]],62)
        # horns answer the violin with a slow line of their own
        h=[c[3],c[2]] if i%2==0 else [c[2],c[3]];add('horn',b0,2,h[0],72+i*2);add('horn',b0+2,2,h[1],76+i*2)
    if sec==3:
        for n in(c[1],c[3]):add('tbn',b0,1.4,n,96);add('tbn',b0+1.5,.45,n,84);add('tbn',b0+2,1.8,n,92)
        add('tuba',b0,1.8,root if root>=34 else root+12,96);add('tuba',b0+2,1.8,root,88)
        add('flute',b0,4,c[3]+24,66) if i%2 else None
    # timpani on root and fifth
    r=root if root>=40 else root+12;r=r if r<=48 else r-12;fi=r+7 if r+7<=52 else r-5
    if sec==0 and i in(0,4):add('timp',b0,2,r,46+i*3)
    if sec==0 and i==7:
        for k in range(16):add('timp',b0+2+k/8,.2,38 if False else 50,34+k*4)
    if sec in(1,3):
        k=0 if sec==1 else 12
        add('timp',b0,1,r,84+k);add('timp',b0+2,.5,fi,66+k);add('timp',b0+3.5,.5,r,60+k)
        if sec==3 or i in(3,7):add('timp',b0+3,.5,r,66+k)
    if sec==2 and i%2==0:add('timp',b0,2,r,62)
    if sec==2 and i==7:
        for k in range(20):add('timp',b0+1.5+k/8,.2,50,38+k*4)
    # field drum and bass drum
    if sec in(1,3):
        k=1 if sec==3 else .84
        for u,g in((0,92),(.5,46),(.75,52),(1,84),(1.75,46),(2,88),(2.5,48),(2.75,54),(3,86),(3.25,44),(3.5,60),(3.75,56)):
            add('snare',b0+u,.2,38,g*k)
        add('bd',b0,1,36,(88 if i%2==0 else 72)*k);add('bd',b0+2,1,36,62*k) if sec==3 else None
        if i in(0,4) and(sec==3 or i==0):add('cym',b0,3,59 if i==0 else 57,96 if sec==3 else 82)
    if sec==0 and i>=6:
        for k in range(8 if i==6 else 16):add('snare',b0+(k/2 if i==6 else k/4),.1,38,22+(k*1.5 if i==6 else 10+k*3.2))
    if sec==2:
        add('bd',b0,1,36,58) if i%2==0 else None
        if i==0:add('cym',b0,3,57,70)
        if i==7:
            for k in range(12):add('snare',b0+1+k/4,.1,38,26+k*5)
# name: bank, program, seconds early (slow bows speak late), loudness to aim at (dB), left-right, how far away (reverb), long notes swell
INS={'solo':(0,40,.0,-13.5,-.08,.24,1),'vln1':(20,48,.03,-22,-.5,.34,1),'vln2':(25,48,.03,-25,-.25,.36,1),'vla':(30,48,.03,-25,.22,.36,1),'cel':(40,48,.03,-22.5,.42,.32,1),'bas':(50,48,.03,-23,.5,.3,1),
 'harp':(0,46,0,-25,-.4,.4,0),'horn':(0,60,.03,-23,-.3,.5,1),'tpt':(0,56,.01,-23,.28,.45,1),'tbn':(0,57,.02,-24.5,.42,.45,1),'tuba':(0,58,.02,-26,.5,.4,1),'timp':(0,47,0,-22,.08,.5,0),
 'snare':(128,48,0,-26,.05,.45,0),'bd':(128,48,0,-25,0,.45,0),'cym':(128,48,0,-29,.1,.5,0),'flute':(0,73,.02,-27,-.12,.45,1),'choir':(0,52,.06,-28,0,.6,1),'pizz':(20,45,0,-28,-.4,.4,0)}
