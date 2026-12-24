"""Helpers for the murti made from photographs: soft shapes for the depth, clean edges, and matte skin.
How to run (needs Python with numpy and torch, ffmpeg, and Google Chrome for webp):
  photos/src.jpg and photos/p2/src.jpg are the two photographs, m1.png beside each is the mask from seg.swift (macOS).
  They stay on this computer and are not in the repository.
  cd tools/maa/photos && python3 ../cut.py && python3 ../maa.py && python3 ../mahishasur.py && node ../webp.mjs"""
import numpy as np, struct, os, cut
from cut import blur, mx, rd, wr, poly, T
class Relief:
    def __init__(s): s.L=[]; s.y,s.x=np.mgrid[:cut.H,:cut.W].astype(np.float32)
    def ball(s,cx,cy,rx,ry,rz,off): q=1-((s.x-cx)/rx)**2-((s.y-cy)/ry)**2; s.L.append(np.where(q>0,off+rz*np.sqrt(np.maximum(q,0)),0))
    def limb(s,pts,r0,mask=None):
        # inside `mask` (a hand or an arm) the depth carries on to the very edge, so it keeps its full width from the side
        for (x0,y0,z0),(x1,y1,z1) in zip(pts,pts[1:]):
            dx,dy=x1-x0,y1-y0; t=np.clip(((s.x-x0)*dx+(s.y-y0)*dy)/(dx*dx+dy*dy),0,1); d=np.hypot(s.x-x0-dx*t,s.y-y0-dy*t); v=z0+(z1-z0)*t+r0*.75*np.sqrt(np.maximum(0,1-(d/(r0*1.35))**2)); s.L.append(np.where((d<r0*1.35)|((mask if mask is not None else False)&(d<r0*2.6)),v,0))
    def barrel(s,y0,y1,c0,c1,w0,w1,z0,z1,off=0): t=np.clip((s.y-y0)/(y1-y0),0,1); q=1-((s.x-(c0+(c1-c0)*t))/(w0+(w1-w0)*t))**2; s.L.append(np.where((s.y>=y0)&(s.y<=y1)&(q>0),off+(z0+(z1-z0)*t)*np.sqrt(np.maximum(q,0)),0))
    def bump(s,cx,cy,sx,sy,h): return h*np.exp(-((s.x-cx)/sx)**2-((s.y-cy)/sy)**2)
    def join(s,a,k=9,soft=5): d=np.log(np.exp(np.stack(s.L)/k).sum(0))*k-np.log(len(s.L))*k*.55; i=(a>.5).astype(np.float32); return blur(d*i,soft)/np.maximum(blur(i,soft),.03)
def bleed(col,a):
    core=(-mx(-a,2)>.98).astype(np.float32); c2=col*core[...,None]; w=core.copy()
    for q in (1.5,3,7,18,40):
        bw=blur(w,q); f=np.stack([blur(c2[...,c],q) for c in range(3)],-1)/np.maximum(bw,1e-6)[...,None]; m=(w<.5)&(bw>1e-4); c2[m]=f[m]; w[m]=1
    return c2
def finish(name,c2,a,d,box,S,flat=None):
    e=np.zeros_like(a); m=(a>.5).astype(np.float32)
    for k in range(16): e+=m; m=-mx(-m,1)
    curl=.80+.20*np.sqrt(np.clip(e/16,0,1)); curl=np.where(flat,1,curl) if flat is not None else curl; d=np.maximum(d*curl,1)
    X0,X1,Y0,Y1=box; gx=np.arange(X0,X1,S); gy=np.arange(Y0,Y1+1,S); im=(a>.3).astype(np.float32); ds=(blur(d*im,2.2)/np.maximum(blur(im,2.2),.02))[np.ix_(gy,gx)]; al=mx(a,S+1)[np.ix_(gy,gx)]>.02
    h=np.where(al,np.clip(np.round(ds*100),1,65535),0).astype(np.uint16); out=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../public/maa')
    open(f'{out}/{name}.bin','wb').write(struct.pack('<4H',len(gx),len(gy),S,0)+h.tobytes()); wr(name+'.png',c2[Y0:Y1,X0:X1]); wr(name+'-alpha.png',(a[Y0:Y1,X0:X1]*255)[...,None])
    t=a[...,None]; wr(name+'-check.jpg',c2*t+np.array([20,110,70])*(1-t)); wr(name+'-depth.jpg',np.dstack([d*a]*3)); print(name,h.shape,(h>0).sum(),round(float(d.max())))
W3=np.array([.3,.59,.11],np.float32)
def luma(c): return c[...,0]*.3+c[...,1]*.59+c[...,2]*.11
def limbs(x,y,parts,k=5):
    """rounded limbs from tapering pieces (x0,y0,r0,z0, x1,y1,r1,z1): their height, and how far inside the outline each pixel is"""
    e=np.zeros_like(x); cov=np.full_like(x,-99)
    for x0,y0,r0,z0,x1,y1,r1,z1 in parts:
        dx,dy=x1-x0,y1-y0; t=np.clip(((x-x0)*dx+(y-y0)*dy)/(dx*dx+dy*dy),0,1); d=np.hypot(x-x0-dx*t,y-y0-dy*t); r=r0+(r1-r0)*t; cov=np.maximum(cov,r-d)
        e+=np.exp((np.where(d<r,z0+(z1-z0)*t+np.sqrt(np.maximum(r*r-d*d,0)),-40))/k)
    return k*np.log(e+1e-9),cov
def clay(H,tone,lo=.60,hi=.46,crease=.045,L=(-.34,-.46,.82)):
    """soft light on a shape: no shine, darker in the folds"""
    gy,gx=np.gradient(blur(H.astype(np.float32),1.0)); n=1/np.sqrt(gx*gx+gy*gy+1); s=lo+hi*np.maximum(0,(-gx*L[0]-gy*L[1]+L[2])*n); s*=1-np.clip((blur(H.astype(np.float32),3)-H)*crease,0,.35)
    rng=np.random.default_rng(5); g=blur(rng.normal(size=H.shape).astype(np.float32),1.1)*.05+blur(rng.normal(size=H.shape).astype(np.float32),7)*.25; return np.array(tone,np.float32)*(s+g)[...,None]
def matte(c,w,sig=7,pos=.25,neg=.75):
    """takes the shine out of the photograph where w is 1; fine lace is left alone"""
    l=luma(c); ww=np.clip(w,0,1).astype(np.float32); e=blur(np.abs(l-blur(l,1.6)),4); ww=ww*np.clip((13-e)/5,0,1); b=blur(l*(ww+.02),sig)/blur(ww+.02,sig); d=l-b; t=b+np.where(d>0,d*pos,d*neg); return c*(1-ww[...,None])+c*(t/np.maximum(l,3))[...,None]*ww[...,None]
def ell(x,y,cx,cy,rx,ry,soft=.25): return np.clip((1-np.hypot((x-cx)/rx,(y-cy)/ry))/soft+.5,0,1)

def steady(x,y,d,cx,cy,rx,ry,k=.36):
    """a head with little depth keeps its shape from every side, as a painted portrait does"""
    w=1/(1+np.exp((np.hypot((x-cx)/rx,(y-cy)/ry)-1)*9)); m=float((d*(w>.6)).sum()/(w>.6).sum()); return d*(1-w)+(m+(d-m)*k)*w
