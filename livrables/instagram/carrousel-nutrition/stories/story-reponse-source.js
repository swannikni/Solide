const {chromium}=require('playwright');const fs=require('fs');
const bg='data:image/jpeg;base64,'+fs.readFileSync('bg.jpg').toString('base64');
const L='data:image/png;base64,'+fs.readFileSync('/home/user/Solide/livrables/instagram/vos-plats-preferes/source/logo-creme.png').toString('base64');
const h=`<!doctype html><html><head><meta charset="utf-8"><link href="https://fonts.googleapis.com/css2?family=Poppins:wght@500;600;800;900&display=block" rel="stylesheet"><style>*{margin:0}
body{width:1080px;height:1920px;position:relative;font-family:Poppins;color:#fff;background:url(${bg}) center/cover}
.g{position:absolute;inset:0;background:linear-gradient(rgba(18,14,10,.82) 0%,rgba(18,14,10,.55) 55%,rgba(18,14,10,.75) 100%)}
.k{position:absolute;left:80px;top:250px;font-weight:600;font-size:30px;letter-spacing:7px;color:#f1d7a4}
.l{position:absolute;right:80px;top:235px;width:110px}
.n{position:absolute;left:70px;top:330px;font-weight:900;font-size:330px;line-height:.85;letter-spacing:-14px;text-shadow:0 8px 40px rgba(0,0,0,.5)}
.n small{font-size:110px;letter-spacing:-3px;margin-left:10px;font-weight:800;color:#f1d7a4}
.q{position:absolute;left:80px;top:650px;font-weight:700;font-size:52px}
.t{position:absolute;left:80px;right:90px;top:790px;font-weight:500;font-size:42px;line-height:1.35;color:#f6efe3}
.t b{color:#fff;font-weight:800}
.c{position:absolute;left:80px;right:80px;top:1130px;font-weight:800;font-size:50px;line-height:1.2}
.c span{color:#f1d7a4}</style></head><body><div class="g"></div><div class="k">QUIZ NUTRITION</div><img class="l" src="${L}">
<div class="n" style="font-size:165px;letter-spacing:-6px;line-height:1.14">TU AS<br>RÉPONDU<br><span style="color:#f1d7a4">70, 110<br>OU 160 ?</span></div>
<div class="t" style="top:1170px">La réponse est dans <b>mon dernier post</b> (slide 4)…<br>avec <b>4 autres aliments « sains »</b> qui vont te surprendre 😳</div>
<div class="c" style="top:1440px">Va voir 👇</div>
<script>document.fonts.ready.then(()=>document.body.dataset.ok=1)</script></body></html>`;
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1080,height:1920}});await p.setContent(h,{waitUntil:'networkidle'});await p.waitForSelector('body[data-ok]');await p.screenshot({path:'story-reponse-avocat.jpg',type:'jpeg',quality:92});await b.close()})();
