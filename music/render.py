# Plays score.py with fluidsynth, mixes it in a hall and writes theme.wav. Needs fluidsynth, musescore-general-soundfont, mido, numpy, scipy.
# 'render.py mix' only mixes again. Then: ffmpeg -i theme.wav -codec:a libmp3lame -b:a 112k theme.mp3
import sys,os,subprocess,numpy as np,wave
import mido
from scipy import signal
from concurrent.futures import ThreadPoolExecutor
from score import *
R=44100;PRE=1.0;TAIL=4.0;SF='/usr/share/sounds/sf3/MuseScore_General.sf3';TPS=1000
def stem(k):
    bank,prog,early,db,pan,rev,sw=INS[k];ch=9 if bank==128 else 0;r=random.Random(k);ev=[]
    ns=sorted(P[k])
    for j,(t,d,n,v) in enumerate(ns):
        s=PRE+sec(t)-early+(r.gauss(0,.007) if t%4 else r.gauss(0,.003));L=sec(t+d)-sec(t)
        nxt=[q[0] for q in ns[j+1:j+6] if q[0]>t+.01]
        if sw and d>=.4:L+= .04 if nxt and nxt[0]-(t+d)<.02 else -.02
        ev.append((s,2,mido.Message('note_on',channel=ch,note=n,velocity=max(1,min(127,v+r.randint(-3,3))))));ev.append((s+max(.06,L),1,mido.Message('note_off',channel=ch,note=n)))
        if sw and k in('solo','flute','horn','tpt','ans') :
            # one bow, one breath: it grows into a long note and lets go at the end. The hand starts to shake after the note has begun
            if k=='solo':
                for q in np.arange(0,1.01,.1):ev.append((s-.03+q*.13,0,mido.Message('pitchwheel',channel=ch,pitch=int(-4600*(1-q)**1.5) if round(t,3) in SLIDE else 0)))
            for q in np.arange(0,1.0001,.05 if d>=2 else .1):
                e=108 if d<1 else 92+30*np.sin(np.pi*min(1,q*1.15)**.8);ev.append((s+q*L,0,mido.Message('control_change',channel=ch,control=11,value=int(min(127,e)))))
                if k=='solo':ev.append((s+q*L,0,mido.Message('control_change',channel=ch,control=1,value=int(0 if d<1 else 58*max(0,min(1,(q*L-.16)/.3))))))
    m=mido.MidiFile(ticks_per_beat=500);tr=mido.MidiTrack();m.tracks.append(tr);tr.append(mido.MetaMessage('set_tempo',tempo=500000,time=0))
    if bank!=128:tr.append(mido.Message('control_change',channel=ch,control=0,value=bank,time=0))
    tr.append(mido.Message('program_change',channel=ch,program=prog,time=0));now=0
    for s,_,msg in sorted(ev,key=lambda e:(e[0],e[1])):
        q=round(s*TPS);tr.append(msg.copy(time=max(0,q-now)));now=max(now,q)
    tr.append(mido.MetaMessage('end_of_track',time=int(TAIL*TPS)));os.makedirs('st',exist_ok=True);m.save(f'st/{k}.mid')
    if 'mix' not in sys.argv:subprocess.run(['fluidsynth','-ni','-q','-R','0','-C','0','-g','.5','-r',str(R),'-o','synth.midi-bank-select=gs','-o','synth.polyphony=512','-F',f'st/{k}.wav',SF,f'st/{k}.mid'],check=True,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
    w=wave.open(f'st/{k}.wav');x=np.frombuffer(w.readframes(w.getnframes()),np.int16).reshape(-1,2).astype(float)/32768
    N=int((PRE+LEN+TAIL)*R);y=np.zeros((N,2));y[:min(N,len(x))]=x[:N]
    return k,y
with ThreadPoolExecutor(4) as ex:S=dict(ex.map(stem,INS))
LOW={'bas','bd','timp','tuba','cel','tbn'}
def lev(x,k=''):
    e=signal.sosfilt(signal.butter(2,[60 if k in LOW else 250,6000],'band',fs=R,output='sos'),x.mean(1));n=int(.4*R);p=np.array([(e[i:i+n]**2).mean() for i in range(0,len(e)-n,n)]);p=p[p>p.max()*.02];return 10*np.log10(p.mean()+1e-12)
# the hall: early echoes from the walls, then a tail that loses its brightness first
rg=np.random.default_rng(3);n=int(2.3*R);t=np.arange(n)/R;ir=np.zeros((n,2))
for c in(0,1):
    a=rg.standard_normal(n);lo=signal.sosfilt(signal.butter(1,900,'low',fs=R,output='sos'),a);hi=a-lo
    ir[:,c]=(lo*1.5*np.exp(-t/.42)+hi*.55*np.exp(-t/.23))*np.minimum(1,t/.03)
    for q,g in((.013,.5),(.021,.42),(.029,.36),(.041,.3),(.057,.22)):ir[int((q+c*.0017)*R),c]+=g*14
ir/=np.sqrt((ir**2).sum(0));ir=np.vstack([np.zeros((int(.018*R),2)),ir])
dry=0;wet=0;info=[];solo=None
for k,(b,p,e,db,pan,rev,sw) in INS.items():
    x=S[k];g=10**((db-lev(x,k))/20);x=x*g;m=x.mean(1);w=.35;x=np.stack([m+(x[:,0]-m)*w,m+(x[:,1]-m)*w],1)
    a=(pan+1)*np.pi/4;x=x*np.array([np.cos(a),np.sin(a)])*2**.5
    if k=='solo':x=x-.3*signal.sosfilt(signal.butter(2,[1800,4200],'band',fs=R,output='sos'),x,axis=0)
    if k=='solo':solo=x.mean(1)
    info.append(f'{k} {20*np.log10(g):+.0f}dB');dry=dry+x*(1-rev*.45);wet=wet+x*rev
wet=np.stack([signal.fftconvolve(wet[:,c],ir[:,c]) for c in(0,1)],1)*1.05
N=len(dry);mix=dry;mix=np.vstack([mix,np.zeros((len(wet)-N,2))])+wet
mix=signal.sosfiltfilt(signal.butter(2,32,'high',fs=R,output='sos'),mix,axis=0)
# round the loop: what comes before the first beat and rings after the last is laid over the other end
i0=int(PRE*R);n=round(LEN*R);o=np.zeros((n,2))
for i in range(-1,3):
    a=i0+i*n;lo,hi=max(0,a),min(len(mix),a+n)
    if hi>lo:o[lo-a:hi-a]+=mix[lo:hi]
np.save('loop.npy',o)
# master: a little air, gentle limiting, and a bit of the loop before and after itself, so a player can go round without a gap
o=o+.06*signal.sosfiltfilt(signal.butter(1,3500,'high',fs=R,output='sos'),o,axis=0)
o=o/np.sqrt((o**2).mean())*.108;env=np.abs(o).max(1);w=int(.004*R);from scipy.ndimage import maximum_filter1d,uniform_filter1d
G=np.minimum(1,.89/np.maximum(uniform_filter1d(maximum_filter1d(env,w*2+1,mode='wrap'),w,mode='wrap'),1e-6));print('limiter works %.2f%% of the time, at most %.1f dB'%((G<.99).mean()*100,20*np.log10(G.min())));o=np.clip(o*G[:,None],-.97,.97)
m=int(.5*R);out=np.vstack([o[-m:],o,o[:m]]);W=wave.open('theme.wav','wb');W.setnchannels(2);W.setsampwidth(2);W.setframerate(R);W.writeframes((out*32767).astype(np.int16).tobytes());W.close();print('loop from .5 s, length %.4f s'%(n/R))
f=signal.butter(2,[300,5000],'band',fs=R,output='sos');a=signal.sosfilt(f,solo);z=signal.sosfilt(f,dry.mean(1)-solo);bb=lambda v,i:np.sqrt((v[i0+int(sec(i*4)*R):i0+int(sec(i*4+4)*R)]**2).mean())+1e-9
print('loudness by bar',' '.join('%.0f'%(20*np.log10(np.sqrt((o[int(sec(i*4)*R):int(sec(i*4+4)*R)]**2).mean()))) for i in range(BARS)))
print('violin against everybody else, dB by bar',' '.join('%+.0f'%(20*np.log10(bb(a,i)/bb(z,i))) for i in range(BARS)));o=np.load('loop.npy');print(' '.join(info));print('peak %.2f'%np.abs(o).max())
