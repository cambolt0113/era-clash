"""Small modelling kit on top of Blender: game coordinates (x forward, y up, z right) go in and come out"""
import bpy,bmesh,math,random,json
from math import sin,cos,pi,exp,sqrt,atan2
from mathutils import Vector
from mathutils.bvhtree import BVHTree
bpy.ops.wm.read_factory_settings(use_empty=True)
G=lambda p:Vector((p[0],-p[2],p[1])); B=lambda v:(v[0],v[2],-v[1])
def lin(h):
    h=h.lstrip('#');o=[]
    for i in(0,2,4):
        v=int(h[i:i+2],16)/255;o.append(v/12.92 if v<=.04045 else((v+.055)/1.055)**2.4)
    return o
mix=lambda a,b,t:[x+(y-x)*max(0,min(1,t)) for x,y in zip(a,b)]
smooth=lambda a,b,x:(lambda t:t*t*(3-2*t))(max(0,min(1,(x-a)/(b-a))))
class Part:
    """one rigid piece of the figure"""
    def __init__(s,name):s.name=name;s.obs=[]
def obj(name,verts,faces):
    me=bpy.data.meshes.new(name);me.from_pydata([G(v) for v in verts],[],faces);me.validate();o=bpy.data.objects.new(name,me);bpy.context.collection.objects.link(o)
    bm=bmesh.new();bm.from_mesh(me);bmesh.ops.remove_doubles(bm,verts=bm.verts,dist=1e-5);bmesh.ops.recalc_face_normals(bm,faces=bm.faces);bm.to_mesh(me);bm.free();return o
def apply(o,*mods):
    for t,kw in mods:
        m=o.modifiers.new(t,t)
        for k,v in kw.items():setattr(m,k,v)
        with bpy.context.temp_override(object=o,active_object=o,selected_objects=[o]):bpy.ops.object.modifier_apply(modifier=m.name)
    return o
import os
SLIM=float(os.environ.get('SLIM','1'))
def add(part,o,col,ratio=1,angle=38,wear=.5,ao=1):
    """col: a color or a function of the place"""
    n=len(o.data.polygons);ratio*=SLIM if n>24 else 1
    if ratio<1:apply(o,('DECIMATE',dict(ratio=ratio)))
    o['wear']=wear;o['ao']=ao;o['angle']=angle;part.obs.append((o,col if callable(col) else (lambda p,c=lin(col):c)));return o
def loft(name,rings,seg=24,deform=None,n=2,close=True,start=0,frames=None):
    """rings: (y, center x, center z, half depth x, half width z)"""
    vs=[];fs=[]
    for r in rings:
        y,cx,cz,rx,rz=r[:5];e=2/(r[5] if len(r)>5 else n)
        for i in range(seg):
            a=start+i/seg*2*pi;c,s=cos(a),sin(a);p=[cx+rx*math.copysign(abs(c)**e,c),y,cz+rz*math.copysign(abs(s)**e,s)]
            vs.append(deform(p,a) if deform else p)
    m=len(rings)
    for j in range(m-1):
        for i in range(seg):k=(i+1)%seg;fs.append((j*seg+i,j*seg+k,(j+1)*seg+k,(j+1)*seg+i))
    if close:fs.append(tuple(range(seg)));fs.append(tuple(range((m-1)*seg,m*seg))[::-1])
    return obj(name,vs,fs)
def path(name,pts,rad,seg=12,flat=1,up=(0,1,0),fine=4,mod=None):
    """a limb or a cord: points with a radius each, smoothed (Catmull-Rom)"""
    P=[Vector(p) for p in pts];R=list(rad);S=[]
    for i in range(len(P)-1):
        a,b,c,d=P[max(0,i-1)],P[i],P[i+1],P[min(len(P)-1,i+2)];ra,rb,rc,rd=R[max(0,i-1)],R[i],R[i+1],R[min(len(P)-1,i+2)]
        for k in range(fine):
            t=k/fine;h=lambda a,b,c,d:(2*b+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t*t*t)*.5
            S.append((h(a,b,c,d),max(.001,h(ra,rb,rc,rd))))
    S.append((P[-1],R[-1]));vs=[];fs=[];u=Vector(up)
    for i,(p,r) in enumerate(S):
        d=(S[min(i+1,len(S)-1)][0]-S[max(i-1,0)][0]).normalized();x=d.cross(u);x=x.normalized() if x.length>1e-4 else Vector((1,0,0));y=x.cross(d).normalized();u=y
        for k in range(seg):
            a=k/seg*2*pi;q=r*(mod(i/(len(S)-1),a) if mod else 1);v=p+x*(cos(a)*q)+y*(sin(a)*q*flat);vs.append(tuple(v))
    m=len(S)
    for j in range(m-1):
        for i in range(seg):k=(i+1)%seg;fs.append((j*seg+i,j*seg+k,(j+1)*seg+k,(j+1)*seg+i))
    fs.append(tuple(range(seg)));fs.append(tuple(range((m-1)*seg,m*seg))[::-1]);return obj(name,vs,fs)
def ball(name,c,r,seg=16,rings=10,rot=None,deform=None):
    r=(r,r,r) if not hasattr(r,'__len__') else r;vs=[];fs=[]
    for j in range(1,rings):
        b=j/rings*pi
        for i in range(seg):
            a=i/seg*2*pi;v=Vector((cos(a)*sin(b)*r[0],cos(b)*r[1],sin(a)*sin(b)*r[2]))
            if deform:v=Vector(deform(v))
            if rot:v.rotate(rot)
            vs.append(tuple(v+Vector(c)))
    for j in range(rings-2):
        for i in range(seg):k=(i+1)%seg;fs.append((j*seg+i,j*seg+k,(j+1)*seg+k,(j+1)*seg+i))
    for q,s in((Vector((0,r[1],0)),0),(Vector((0,-r[1],0)),(rings-2)*seg)):
        if deform:q=Vector(deform(q))
        if rot:q.rotate(rot)
        vs.append(tuple(q+Vector(c)));t=len(vs)-1
        for i in range(seg):fs.append((s+i,s+(i+1)%seg,t))
    return obj(name,vs,fs)
def prism(name,pts,d0,d1,axis='x'):
    """outline given in (z,y) and pulled along x, or in (x,y) and pulled along z"""
    f=(lambda a,b,d:(d,b,a)) if axis=='x' else (lambda a,b,d:(a,b,d));n=len(pts);vs=[f(a,b,d0) for a,b in pts]+[f(a,b,d1) for a,b in pts]
    return obj(name,vs,[tuple(range(n)),tuple(range(n,2*n))[::-1]]+[(i,(i+1)%n,n+(i+1)%n,n+i) for i in range(n)])
def boole(o,cut,op):
    apply(o,('BOOLEAN',dict(operation=op,object=cut,solver='EXACT')));bpy.data.objects.remove(cut);return o
def tree(objs):
    vs=[];fs=[]
    for o in objs:
        n=len(vs);vs+=[o.matrix_world@v.co for v in o.data.vertices];fs+=[tuple(n+i for i in p.vertices) for p in o.data.polygons]
    return BVHTree.FromPolygons(vs,fs)
def fan(n):
    """directions spread evenly over a ball"""
    return [Vector((sqrt(1-(1-2*(i+.5)/n)**2)*cos(i*2.399963),sqrt(1-(1-2*(i+.5)/n)**2)*sin(i*2.399963),1-2*(i+.5)/n)) for i in range(n)]
def bake(parts,moved,out,rays=96,reach=.42):
    """painted light: soft shadow in corners, bright worn edges, lighter from above. moved: pieces at the place they stand in, only for the shadow"""
    T=tree([o for p in parts for o,_ in p.obs]+moved);D=fan(rays);res={};tot=0
    for p in parts:
        P=[];N=[];C=[]
        for o,col in p.obs:
            me=o.data;bm=bmesh.new();bm.from_mesh(me);bmesh.ops.triangulate(bm,faces=bm.faces);bm.to_mesh(me);bm.free()
            for f in me.polygons:f.use_smooth=True
            me.set_sharp_from_angle(angle=math.radians(o['angle']));near={}
            for e in me.edges:a,b=e.vertices;near.setdefault(a,[]).append(b);near.setdefault(b,[]).append(a)
            sh=[]
            for v in me.vertices:
                n=v.normal;q=v.co+n*.004;hit=w=0
                for d in D:
                    k=n.dot(d)
                    if k<=.05:continue
                    w+=k;h=T.ray_cast(q,d,reach)
                    if h[0] is not None:hit+=k*(1-.6*h[3]/reach)
                a=1-hit/w if w else 1;cv=sum(n.dot((me.vertices[j].co-v.co).normalized()) for j in near.get(v.index,[]))/max(1,len(near.get(v.index,[])))
                c=col(B(v.co));k=(1-o['ao'])+o['ao']*(.34+.66*a**1.05);k*=.9+.1*n[2];c=[x*k for x in c];g=max(0,min(1,-cv*1.5))*o['wear'];c=[x+(min(1,x*1.7+.06)-x)*g for x in c];g=max(0,min(1,cv*1.4))*o['wear'];sh.append([x*(1-.45*g) for x in c])
            cn=me.corner_normals
            for f in me.polygons:
                for li in f.loop_indices:
                    vi=me.loops[li].vertex_index;P+=[round(x,4) for x in B(me.vertices[vi].co)];N+=[round(x,3) for x in B(cn[li].vector)];C+=[round(x,4) for x in sh[vi]]
        res[p.name]=dict(p=P,n=N,c=C);print(p.name,len(P)//9,'triangles',', '.join(f'{o.name} {len(o.data.polygons)}' for o,_ in sorted(p.obs,key=lambda q:-len(q[0].data.polygons))[:9]));tot+=len(P)//9
    json.dump(res,open(out,'w'),separators=(',',':'));return tot
