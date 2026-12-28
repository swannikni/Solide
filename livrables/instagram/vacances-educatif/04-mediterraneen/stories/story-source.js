// Stories du carrousel méditerranéen : node story-source.js (depuis ce dossier)
const {chromium}=require('playwright');const fs=require('fs');
const b64=f=>fs.readFileSync(f).toString('base64');
const L='data:image/png;base64,'+b64('/home/user/Solide/livrables/instagram/vos-plats-preferes/source/logo-creme.png');
const css=bg=>`*{margin:0}body{width:1080px;height:1920px;position:relative;font-family:Poppins;color:#fff;background:url(data:image/jpeg;base64,${b64(bg)}) center/cover}
.k{position:absolute;left:80px;top:250px;font-weight:600;font-size:30px;letter-spacing:7px;color:#f1d7a4}
.l{position:absolute;right:80px;top:235px;width:110px}
.t{position:absolute;left:76px;right:70px;top:310px;font-weight:900;line-height:.95;letter-spacing:-3px;text-shadow:0 6px 30px rgba(0,0,0,.5)}
em{font-style:normal;color:#f1d7a4}
.s{position:absolute;left:80px;right:90px;font-weight:500;font-size:42px;line-height:1.35;color:#f6efe3;text-shadow:0 4px 20px rgba(0,0,0,.6)}.s b{color:#fff;font-weight:800}`;
const page=(bg,g,body)=>`<!doctype html><html><head><meta charset="utf-8"><link href="https://fonts.googleapis.com/css2?family=Poppins:wght@500;600;800;900&display=block" rel="stylesheet"><style>${css(bg)}</style></head><body><div style="position:absolute;inset:0;background:${g}"></div><div class="k">QUIZ MÉDITERRANÉE</div><img class="l" src="${L}">${body}<script>document.fonts.ready.then(()=>document.body.dataset.ok=1)</script></body></html>`;
const S={
'story-1-quiz.jpg':page('bg-quiz.jpg','linear-gradient(rgba(18,14,10,.8),rgba(18,14,10,.35) 45%,rgba(18,14,10,.1) 60%,rgba(18,14,10,.55))',
 `<div class="t" style="font-size:104px">MANGER<br><em>MÉDITERRANÉEN</em>,<br>ÇA RÉDUIT<br>LES INFARCTUS<br>DE COMBIEN ?</div>`),
'story-2-reponse.jpg':page('bg-reponse.jpg','linear-gradient(rgba(18,14,10,.85),rgba(18,14,10,.6) 55%,rgba(18,14,10,.8))',
 `<div class="t" style="font-size:330px;letter-spacing:-14px;line-height:.85;top:330px">−30<span style="font-size:150px;color:#f1d7a4;margin-left:10px">%</span></div>
  <div class="s" style="top:650px;font-weight:700;font-size:52px">d’infarctus et d’AVC</div>
  <div class="s" style="top:790px">Étude PREDIMED, <b>7 447 personnes</b>. Et ce n’est pas le seul bienfait…<br><br>La bonne nouvelle : <b>c’est déjà la cuisine marocaine</b> 🇲🇦</div>
  <div class="s" style="top:1240px;font-weight:800;font-size:50px;color:#fff">Tout est dans mon dernier post 👇</div>`)};
(async()=>{const br=await chromium.launch();const p=await br.newPage({viewport:{width:1080,height:1920}});
for(const [f,h] of Object.entries(S)){await p.setContent(h,{waitUntil:'networkidle'});await p.waitForSelector('body[data-ok]');await p.screenshot({path:f,type:'jpeg',quality:92});}
await br.close()})();
