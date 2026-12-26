const {chromium}=require('playwright');const fs=require('fs');
const bg='data:image/jpeg;base64,'+fs.readFileSync('bg.jpg').toString('base64');
const L='data:image/png;base64,'+fs.readFileSync('/home/user/Solide/livrables/instagram/vos-plats-preferes/source/logo-creme.png').toString('base64');
const h=`<!doctype html><html><head><meta charset="utf-8"><link href="https://fonts.googleapis.com/css2?family=Poppins:wght@600;900&display=block" rel="stylesheet"><style>*{margin:0}
body{width:1080px;height:1920px;position:relative;font-family:Poppins;color:#fff;background:url(${bg}) center/cover}
.g{position:absolute;left:0;right:0;top:0;height:900px;background:linear-gradient(rgba(18,14,10,.75),transparent)}
.k{position:absolute;left:80px;top:250px;font-weight:600;font-size:30px;letter-spacing:7px;color:#f1d7a4}
.t{position:absolute;left:76px;right:70px;top:310px;font-weight:900;font-size:118px;line-height:.92;letter-spacing:-4px;text-shadow:0 6px 30px rgba(0,0,0,.5)}
.l{position:absolute;right:80px;top:235px;width:110px}</style></head><body><div class="g"></div><div class="k">QUIZ NUTRITION</div><img class="l" src="${L}">
<div class="t">COMBIEN DE<br>CALORIES<br>DANS ½<br>AVOCAT ?</div><script>document.fonts.ready.then(()=>document.body.dataset.ok=1)</script></body></html>`;
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1080,height:1920}});await p.setContent(h,{waitUntil:'networkidle'});await p.waitForSelector('body[data-ok]');await p.screenshot({path:'story-quiz-avocat.jpg',type:'jpeg',quality:92});await b.close()})();
