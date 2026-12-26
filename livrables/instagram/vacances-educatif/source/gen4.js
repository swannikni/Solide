const { chromium } = require('playwright'); const fs=require('fs');
const LOGO='data:image/png;base64,'+fs.readFileSync('/home/user/Solide/livrables/instagram/vos-plats-preferes/source/logo-creme.png').toString('base64');
const bg=f=>'data:image/jpeg;base64,'+fs.readFileSync(f).toString('base64');
const FONTS='<link href="https://fonts.googleapis.com/css2?family=Poppins:wght@500;600;700;800;900&display=block" rel="stylesheet">';
const CSS=`*{margin:0;padding:0;box-sizing:border-box}body{width:1080px;height:1350px;overflow:hidden;position:relative;font-family:Poppins;color:#fff;background:#1f1a14 center/cover}
.k{position:absolute;left:72px;top:70px;font-weight:600;font-size:25px;letter-spacing:6px;color:#f1d7a4;z-index:2}
.p{position:absolute;right:72px;top:70px;font-weight:600;font-size:25px;letter-spacing:3px;opacity:.75;z-index:2}
.l{position:absolute;right:64px;bottom:62px;width:120px;opacity:.95;z-index:2}
.sh{text-shadow:0 6px 30px rgba(0,0,0,.55),0 2px 6px rgba(0,0,0,.35)}
.top{position:absolute;left:0;right:0;top:0;height:640px;background:linear-gradient(rgba(18,14,10,.82),rgba(18,14,10,.45) 60%,transparent)}
.bot{position:absolute;left:0;right:0;bottom:0;height:760px;background:linear-gradient(transparent,rgba(18,14,10,.88) 45%,rgba(18,14,10,.95))}
.h{position:absolute;left:72px;right:72px;top:150px;font-weight:900;font-size:92px;line-height:1.14;letter-spacing:-3px;z-index:2}
.h em{font-style:normal;color:#f1d7a4}
.t{position:absolute;left:72px;right:72px;font-weight:500;font-size:36px;line-height:1.4;color:#f6efe3;z-index:2}
.t b{color:#fff;font-weight:700}.t i{font-style:normal;color:#f1d7a4;font-weight:700}
.chips{display:flex;flex-wrap:wrap;gap:16px;margin-top:22px}.chips span{border:2px solid rgba(241,215,164,.6);border-radius:40px;padding:10px 24px;font-size:30px;font-weight:600;color:#fff}
.ph{position:absolute;left:90px;right:90px;top:500px;height:240px;border:3px dashed rgba(241,215,164,.55);border-radius:24px;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;color:#f1d7a4;font-size:30px;font-weight:600;gap:10px;background:repeating-linear-gradient(45deg,rgba(255,255,255,.03) 0 20px,transparent 20px 40px)}
.ph b{font-size:56px}
.src{position:absolute;left:72px;right:240px;bottom:66px;font-size:19px;line-height:1.45;opacity:.6}
.grain{position:absolute;inset:0;pointer-events:none;opacity:.05;background-image:url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='200' height='200'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='.9'/></filter><rect width='100%' height='100%' filter='url(%23n)'/></svg>")}`;
const page=(style,body)=>`<!doctype html><html><head><meta charset="utf-8">${FONTS}<style>${CSS}</style></head><body style="${style}">${body}<img class="l" src="${LOGO}"><div class="grain"></div><script>document.fonts.ready.then(()=>document.body.dataset.ok=1)</script></body></html>`;
const N=6, hd=(k,n)=>`<div class="k">${k}</div><div class="p">${n}/${N}</div>`;
const fond=(img,ph)=>img?`background-image:url(${bg(img)})`:'background:linear-gradient(160deg,#3a3026,#1f1a14)';
const slide=(n,k,img,ph,titre,corps)=>page(fond(img),`${img?'<div class="top"></div><div class="bot"></div>':`<div class="ph"><b>📷</b>Photo à venir<br><span style="color:#fff">${ph}</span></div>`}${hd(k,n)}<div class="h sh">${titre}</div><div class="t sh" style="top:780px;right:${img?72:72}px">${corps}</div>`);
const row=(a,b,c)=>`<div style="display:flex;align-items:baseline;gap:26px;margin-bottom:34px"><span style="color:#f1d7a4;font-weight:800;font-size:40px">${a}</span><div><b style="font-size:40px">${b}</b><div style="font-size:29px;color:#f6efe3;font-weight:500;margin-top:4px">${c}</div></div></div>`;
const S=[
page(fond('r-1.jpg'),`<div style="position:absolute;inset:0;background:linear-gradient(rgba(18,14,10,.72),rgba(18,14,10,.2) 55%,rgba(18,14,10,.7))"></div>${hd('NUTRITION',1)}
<div class="sh" style="position:absolute;left:66px;right:60px;top:130px;font-weight:900;font-size:120px;line-height:1.12;letter-spacing:-4px">4 RÉFLEXES<br>NUTRITION<br>POUR BIEN<br>DÉMARRER <span style="color:#f1d7a4">2027.</span></div>
<div class="sh" style="position:absolute;left:72px;bottom:90px;font-weight:600;font-size:40px">Sans régime, sans interdit →</div>`),
slide(2,'RÉFLEXE 01','r-2.jpg','Œufs au plat dans une poêle en fonte','DES PROTÉINES<br><em>À CHAQUE REPAS.</em>',
 `Elles rassasient le plus. Vise <i>environ 30 g par repas</i>, réparties sur la journée plutôt que tout le soir.<div class="chips"><span>100 g de poulet = 31 g</span><span>2 œufs = 13 g</span><span>1 yaourt grec = 15 g</span></div>`),
slide(3,'RÉFLEXE 02','r-3.jpg','Une table avec plusieurs petites assiettes','2 REPAS OU 5 ?<br><em>C’EST TOI<br>QUI CHOISIS.</em>',
 `Pour le poids, <b>c’est le total de la journée qui compte</b>, pas le nombre de repas.<div style="margin-top:22px;font-size:32px">→ Faim souvent ? <b>Petits repas réguliers.</b><br>→ Tu préfères moins souvent ? <b>2 à 3 vrais repas.</b></div><div style="margin-top:18px"><i>Choisis le rythme que tu peux tenir.</i></div>`),
slide(4,'RÉFLEXE 03','r-4.jpg','','N’ATTENDS PAS<br><em>D’ÊTRE AFFAMÉ.</em>',
 `Le craquage arrive souvent quand <b>la faim est trop forte.</b> Plus de 5 h entre deux repas ? <i>Prévois une collation :</i><div class="chips"><span>Yaourt grec</span><span>Œuf dur</span><span>Fruit + poignée d’amandes</span></div>`),
slide(5,'RÉFLEXE 04','r-5.jpg','Une main qui écrit une liste, avec un café','DÉCIDE AVANT<br><em>D’AVOIR FAIM.</em>',
 `Quand on choisit affamé, au dernier moment, on prend <b>le plus rapide, pas le plus adapté.</b><div style="margin-top:18px"><i>10 minutes le dimanche</i> pour prévoir tes repas de la semaine = moins de décisions sous pression.</div>`),
page('',`${hd('À RETENIR',6)}<div class="h">LES 4 RÉFLEXES.</div>
<div style="position:absolute;left:72px;right:72px;top:320px">${row('01','Des protéines à chaque repas','Environ 30 g, réparties sur la journée')}${row('02','Ton rythme, tes règles','2 repas ou 5 : c’est le total qui compte')}${row('03','N’attends pas d’être affamé','Une collation prévue évite le craquage')}${row('04','Décide avant d’avoir faim','10 minutes le dimanche pour la semaine')}</div>
<div style="position:absolute;left:72px;right:72px;top:1010px;padding-top:28px;border-top:2px solid rgba(241,215,164,.4);font-weight:800;font-size:44px">Enregistre ce post 📌</div>
<div class="src">Sources : USDA FoodData Central ; Schoenfeld et al., Nutrition Reviews, 2015 (fréquence des repas) ; Schoenfeld & Aragon, JISSN, 2018 (répartition des protéines) ; Ducrot et al., IJBNPA, 2017 (NutriNet-Santé, planification des repas).</div>`),
];
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1080,height:1350}});fs.mkdirSync('reflexes-v2',{recursive:true});
for(let i=0;i<S.length;i++){await p.setContent(S[i],{waitUntil:'networkidle'});await p.waitForSelector('body[data-ok]');await p.screenshot({path:`reflexes-v2/slide-${i+1}.jpg`,type:'jpeg',quality:92})}await b.close()})();
