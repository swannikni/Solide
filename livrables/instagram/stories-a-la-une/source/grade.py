import sys, numpy as np
from PIL import Image, ImageFilter
P='/home/user/Solide/livrables/instagram/photos/'
# fichier, centre x, centre y (fractions), zoom
C={'marrakech':('35-olives-texture.jpg',.5,.5,1.25),
   'petitdej':('34-granola-texture.jpg',.5,.5,1.4),
   'menu':('33-avocats-planche-texture.jpg',.46,.27,2.3),
   'marche':('36-box-etiquettes-bowl-falafel.jpg',.5,.55,.8),
   'avis':('10-sandwich-boeuf-effiloche-cheddar.jpg',.5,.45,1.15),
   'cuisine':('32-tomates-cerises-roties-texture.jpg',.5,.5,1.7),
   'ambassadeurs':('14-linguine-pesto-poulet-burrata.jpg',.52,.6,1.15)}
rng=np.random.default_rng(7)
for k,v in C.items():
    f,cx,cy,z=v[:4]
    im=Image.open(P+f).convert('RGB'); W,H=im.size
    if len(v)>4: im=im.rotate(v[4]); cx,cy=1-cx,1-cy
    s=1920*z/H; im=im.resize((int(W*s),int(H*s)),Image.LANCZOS); W,H=im.size
    x=int(min(max(cx*W-540,0),W-1080))
    if H<1920:
        bg=im.resize((int(W*1920/H*1.05),int(1920*1.05))).filter(ImageFilter.GaussianBlur(40))
        canvas=bg.crop((0,0,W,1920)) if bg.width>=W else bg.resize((W,1920))
        yo=int(960-cy*H); canvas.paste(im,(0,yo)); im=canvas.crop((x,0,x+1080,1920))
    else:
        y=int(min(max(cy*H-960,0),H-1920)); im=im.crop((x,y,x+1080,y+1920))
    a=np.asarray(im).astype(np.float32)/255
    # rendu argentique : courbe en S, noirs relevés, chaleur, légère désaturation
    a=a*a*(3-2*a)*.55+a*.45
    a=.04+a*.93
    a[...,0]*=1.06; a[...,1]*=1.01; a[...,2]*=.88
    g=a.mean(2,keepdims=True); a=g+(a-g)*.9
    a*=.92
    yy,xx=np.mgrid[0:1920,0:1080]; v=1-.35*(((xx-540)/760)**2+((yy-960)/1100)**2); a*=np.clip(v,0,1)[...,None]
    n=rng.normal(0,.045,(1920,1080,1)); a=a+n
    out=Image.fromarray((np.clip(a,0,1)*255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(.6))
    out.save(f'bg-{k}.jpg',quality=95); print(k)
