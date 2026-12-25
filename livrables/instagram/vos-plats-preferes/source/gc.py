import cv2, numpy as np
from PIL import Image
P={
 'saumonbowl':((618,762,495),[(330,1150),(560,1230),(560,1600),(80,1600),(110,1300)]),
 'quesa':((609,989,459),[(230,1370),(540,1400),(560,1600),(230,1600)]),
 'lasagne':((705,924,591),[(130,1420),(480,1420),(480,1600),(130,1600)]),
 'linguine':((652,935,469),[(280,1320),(660,1320),(640,1600),(280,1600)]),
 'bourgui':((804,998,652),[(250,1560),(760,1600),(720,2000),(40,2000),(60,1800)]),
}
for f,((x,y,r),poly) in P.items():
    rgb=np.array(Image.open(f+'.jpg').convert('RGB')); H,W=rgb.shape[:2]
    mask=np.full((H,W),cv2.GC_BGD,np.uint8)
    pm=np.zeros((H,W),np.uint8); cv2.fillPoly(pm,[np.array(poly,np.int32)],1)
    hum=np.array(Image.open(f+'-u2net_human_seg.png'))[:,:,3]>100
    mask[pm==1]=cv2.GC_PR_BGD
    mask[(pm==1)&hum]=cv2.GC_PR_FGD
    circ=np.zeros((H,W),np.uint8); cv2.circle(circ,(x,y),r-3,1,-1)
    mask[circ==1]=cv2.GC_FGD
    s=0.5; sm=cv2.resize(rgb,None,fx=s,fy=s); mk=cv2.resize(mask,(sm.shape[1],sm.shape[0]),interpolation=cv2.INTER_NEAREST)
    bg=np.zeros((1,65));fg=np.zeros((1,65))
    cv2.grabCut(cv2.cvtColor(sm,cv2.COLOR_RGB2BGR),mk,None,bg,fg,6,cv2.GC_INIT_WITH_MASK)
    m=((mk==1)|(mk==3)).astype(np.uint8); m=cv2.resize(m,(W,H),interpolation=cv2.INTER_LINEAR)
    m=cv2.morphologyEx(m,cv2.MORPH_OPEN,np.ones((9,9),np.uint8))
    n,lab,st,_=cv2.connectedComponentsWithStats(m)
    k=lab[y,x]; m=((lab==k)|(circ==1)).astype(np.uint8)
    a=cv2.GaussianBlur(m*255,(5,5),0)
    im=Image.fromarray(np.dstack([rgb,a])); im=im.crop(im.getbbox()); im.save(f+'-main.png'); print(f,im.size)
