#!/usr/bin/env python3
"""Dibuja los tres cielos de "Cómo amaneciste" (noche buena, regular y mala) y arma public/cielo.css.

  pip install numpy scipy pillow && python3 scripts/cielos.py
La luna y el sol quedan en (34, 92) y (292, 111.5) de un lienzo de 326 x 170: el arco de nightSky() en app.js termina ahí.
"""
import base64, io, pathlib
from concurrent.futures import ProcessPoolExecutor
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter as gf, zoom
W,H=1304,680
yy,xx=np.mgrid[0:H,0:W].astype(np.float32)
def fbm(seed,sx,sy,oct=6,pers=.52):
  r=np.random.default_rng(seed);o=np.zeros((H,W),np.float32);a=1;t=0
  for i in range(oct):
    nx,ny=max(2,int(sx*2**i)),max(2,int(sy*2**i)); g=r.random((ny+4,nx+4)).astype(np.float32)
    z=zoom(g,(H/ny,W/nx),order=3)[:H,:W]; o+=a*z;t+=a;a*=pers
  o/=t; return (o-o.min())/(o.max()-o.min())
sm=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
C=lambda h:np.array([int(h[i:i+2],16)/255 for i in(1,3,5)],np.float32)**2.2
mix=lambda a,b,t:a*(1-t[...,None])+b*t[...,None]
MX,MY,SX,SY,HZ=136,368,1168,446,520
def make(kind):
  P=dict(bien=dict(top='#080c28',mid='#1d1c52',low='#54407f',d1='#ffb066',d2='#e0607a',star=1.0,sun=1.0,moon=1.0,cl=.60,cd=.55,clit='#ffc7a0',cdark='#3a2f63'),
    regular=dict(top='#0b0f28',mid='#232548',low='#4b4766',d1='#d9a47c',d2='#94687f',star=.35,sun=.62,moon=.8,cl=.47,cd=.8,clit='#cbb0ab',cdark='#34344f'),
    mal=dict(top='#0c0f15',mid='#1c2129',low='#363c47',d1='#6d727c',d2='#454b57',star=0,sun=.16,moon=.35,cl=.25,cd=.97,clit='#646c79',cdark='#0f1319'))[kind]
  v=np.clip(yy/HZ,0,1); base=mix(np.broadcast_to(C(P['top']),(H,W,3)),C(P['mid']),sm(0,.65,v)); base=mix(base,C(P['low']),sm(.5,1.05,v)*.8)
  dx=(xx-SX)/W; dy=(yy-HZ)/H
  g1=np.exp(-((dx/.21)**2+(dy/.36)**2)); g2=np.exp(-((dx/.40)**2+(dy/.46)**2))
  base=mix(base,C(P['d2']),g2*.78); base=mix(base,C(P['d1']),g1*.85)
  img=base.copy()
  # estrellas
  if P['star']:
    r=np.random.default_rng(11); s=np.zeros((H,W,3),np.float32); n=1500
    band=np.exp(-(((yy-60)-(xx-430)*-.28)/95)**2)*fbm(5,7,4)**1.6
    for _ in range(n):
      x,y=r.integers(2,W-2),r.integers(2,HZ-30)
      if r.random()>.35+.9*band[y,x]: continue
      m=min(1.0,.035/(r.random()**.75+.012)); t=r.random(); c=np.array([1,.86+.12*t,.72+.28*t] if t<.4 else [.82,.9,1],np.float32); s[y,x]+=c*m
    s=s*1.0+np.stack([gf(s[...,i],1.0)*7 for i in range(3)],-1)+np.stack([gf(s[...,i],3.2)*10 for i in range(3)],-1)
    fade=(1-np.clip(g2*1.5,0,1))*(1-sm(.62,1,v)); img+=s*(fade*P['star'])[...,None]
    img+=C('#8d86c9')*(band*fade*.16*P['star'])[...,None]
  # luna: esfera con mares y cráteres
  R=43; mx=(xx-MX)/R; my=(yy-MY)/R; rr=mx*mx+my*my; z=np.sqrt(np.clip(1-rr,0,1)); L=np.array([.80,.28,.30]);L/=np.linalg.norm(L)
  tex=fbm(21,26,14,5); mare=sm(.42,.66,fbm(35,34,18,3)); q=np.gradient(gf(tex,1.0)); lam=np.clip(mx*L[0]+my*L[1]+z*L[2]+(q[1]*L[0]+q[0]*L[1])*-1.6,0,1)
  disc=1-sm(.94,1.02,np.sqrt(rr)); lum=(lam**.8)*(1.16-.62*mare)*(0.93+.14*tex)
  moon=(C('#fff6e4')*lum[...,None]*1.55+C('#8fa0d0')*.03)*P['moon']
  halo=np.exp(-np.sqrt(rr)/1.5)*.20+np.exp(-np.sqrt(rr)/4.5)*.07
  img=img*(1-disc[...,None]*np.clip(lum*1.3,0,1)[...,None])+moon*disc[...,None]; img+=C('#c9d2ff')*(halo*(1-disc)*P['moon'])[...,None]
  # sol
  d=np.hypot(xx-SX,yy-SY); s=P['sun']; core=1-sm(38,45,d)
  img+=C('#ffd9a0')*((np.exp(-d/75)*.75+np.exp(-d/210)*.33)*s)[...,None]
  if s>.3: img=img*(1-core[...,None]*s)+np.array([1.0,.93,.70],np.float32)*1.15*core[...,None]*s
  # nubes: ruido deformado, aplastado hacia el horizonte e iluminado desde el sol
  per=1/(.28+np.clip((HZ+60-yy)/H,0,1)); w1=fbm(41,5,6,4)
  a=(fbm(52,4.2,9,7,.55) if kind!='mal' else fbm(58,3,5.5,7,.5)); b=fbm(63,9,20,6,.55); f=.68*a+.32*b+.10*(w1-.5); f=(f-f.min())/(f.max()-f.min())
  dens=sm(P['cl'],P['cl']+(.26 if kind!='mal' else .42),f)
  if kind=='mal': dens=np.clip(dens*.75+.35,0,1)
  if kind=='bien': dens*=sm(.25,.75,v)*.9
  sh=np.pad(gf(dens,5),((10,0),(18,0)),mode='edge')[:H,:W]; lit=np.clip(dens-sh,0,1)*(2.2 if kind!='mal' else 1.1)+.30*(1-gf(dens,14)); near=np.exp(-((dx/.5)**2+((yy-SY)/H/.6)**2))
  cc=mix(np.broadcast_to(C(P['cdark']),(H,W,3)),C(P['clit']),np.clip(lit*(.35+.95*near)+near*.22+(.30*f if kind=='mal' else 0),0,1))
  al=(dens*P['cd'])[...,None]; keep=1-.55*core[...,None]*(kind!='mal'); img=img*(1-al*keep)+cc*al*keep
  if kind=='mal':
    r=np.random.default_rng(3); rain=(r.random((H,W))>.9972).astype(np.float32); 
    k=np.zeros_like(rain)
    for i in range(26): k+=np.roll(rain,(i,-i//4),(0,1))*(1-abs(i-13)/13)
    img+=C('#aab4c4')*(gf(k,.6)*.10*sm(.15,.6,v))[...,None]
  # bruma del horizonte y cerros por capas
  hz=np.exp(-((yy-HZ)/60)**2); img=mix(img,C(P['d1'])*.55+C(P['low'])*.45,hz*.35)
  ground=C('#101114')
  for i,(by,amp,rough,mixv,seed) in enumerate([(498,62,3.2,.60,7),(536,52,4.5,.30,8),(574,40,6,.0,9)]):
    r=np.random.default_rng(seed); x=np.arange(W); h=np.zeros(W); a=1
    for o in range(7):
      n=int(rough*2**o)+3; p=r.random(n+3); h+=a*np.interp(x/W*n,np.arange(n+3),p) if o>1 else a*np.interp(x/W*n,np.arange(n+3),p); a*=.48
    h=gf((h-h.min())/(h.max()-h.min()),1.1 if i else 1.6); top=by-amp*h
    m=sm(-.8,.8,yy-top[None,:]); hazec=img[HZ-26:HZ-20].mean(0)[None,:,:]; hazec=gf(hazec,(0,60,0))
    col=ground*(1-mixv)+hazec*mixv*.62; dep=np.clip((yy-top[None,:])/70,0,1); col=np.broadcast_to(col,(H,W,3))*(1+.35*mixv*dep[...,None]); 
    img=img*(1-m[...,None])+col*m[...,None]
  img=mix(img,ground,sm(560,612,yy))
  r=np.random.default_rng(1); out=np.clip(img,0,None); out=out/(1+out*.12); out=np.clip(out,0,1)**(1/2.2); out+=(r.random((H,W,1))-.5)*(2.2/255)
  return Image.fromarray((np.clip(out,0,1)*255+.5).astype(np.uint8))
if __name__ == '__main__':
  K = ['bien', 'regular', 'mal']; css = '/* Lo genera scripts/cielos.py */\n'
  with ProcessPoolExecutor(3) as e:
    for k, im in zip(K, e.map(make, K)):
      b = io.BytesIO(); im.save(b, 'WEBP', quality=84, method=6)
      css += f'.sky.{k}{{background-image:url(data:image/webp;base64,{base64.b64encode(b.getvalue()).decode()})}}\n'
  p = pathlib.Path(__file__).resolve().parent.parent / 'public' / 'cielo.css'; p.write_text(css); print(p.name, len(css))
