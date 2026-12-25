from PIL import Image, ImageDraw, ImageFilter
C={'crevettes-mangue':(393,302,297),'keftas':(387,304,315),'chili':(413,290,320),'linguine-boulettes':(403,314,280),
   'poulet-courgettes':(377,302,299),'poulet-croustillant':(401,305,282),'poulet-houmous':(356,334,313)}
SS=4
for n,(x,y,r) in C.items():
    im=Image.open(f'/home/user/Solide/public/vente/plat-{n}.webp').convert('RGB')
    r2=r-3; W=2*r2
    big=im.resize((im.width*SS,im.height*SS),Image.LANCZOS)
    m=Image.new('L',big.size,0); ImageDraw.Draw(m).ellipse(((x-r2)*SS,(y-r2)*SS,(x+r2)*SS,(y+r2)*SS),255)
    out=Image.new('RGBA',big.size,(0,0,0,0)); out.paste(big,(0,0),m)
    out=out.crop(((x-r2)*SS,(y-r2)*SS,(x+r2)*SS,(y+r2)*SS))
    out.save(f'bol-{n}.png')
# planche de contrôle
fs=list(C); sheet=Image.new('RGB',(1400,700),(214,191,173))
for i,n in enumerate(fs):
    b=Image.open(f'bol-{n}.png').resize((320,320),Image.LANCZOS); sheet.paste(b,((i%4)*350+15,(i//4)*350+15),b)
sheet.save('planche-bols.jpg')
