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
const N=7, hd=(k,n)=>`<div class="k">${k}</div><div class="p">${n}/${N}</div>`;
const fond=img=>`background-image:url(${bg(img)})`;
const slide=(n,k,img,titre,corps,top=780)=>page(fond(img),`<div class="top"></div><div class="bot"></div>${hd(k,n)}<div class="h sh">${titre}</div><div class="t sh" style="top:${top}px">${corps}</div>`);
const row=(a,b,c)=>`<div style="display:flex;align-items:baseline;gap:26px;margin-bottom:30px"><span style="color:#f1d7a4;font-weight:800;font-size:40px">${a}</span><div><b style="font-size:40px">${b}</b><div style="font-size:29px;color:#f6efe3;font-weight:500;margin-top:4px">${c}</div></div></div>`;
const S=[
page(fond('m-1.jpg'),`<div style="position:absolute;inset:0;background:linear-gradient(rgba(18,14,10,.75),rgba(18,14,10,.25) 55%,rgba(18,14,10,.75))"></div>${hd('NOTRE CUISINE',1)}
<div class="sh" style="position:absolute;left:66px;right:60px;top:130px;font-weight:900;font-size:100px;line-height:1.14;letter-spacing:-4px">POURQUOI<br>ON CUISINE<br><span style="color:#f1d7a4">MÉDITERRANÉEN&nbsp;?</span></div>
<div class="sh" style="position:absolute;left:72px;bottom:90px;right:240px;font-weight:600;font-size:38px;line-height:1.35">Pas un régime. Une façon de manger →</div>`),
slide(2,'RAISON 01','m-2.jpg','LE GOÛT<br><em>D’ABORD.</em>',
 `Huile d’olive, citron, ail, herbes fraîches, épices : <b>le goût vient des ingrédients</b>, pas d’un excès de sauce, de sucre ou de friture.<div class="chips"><span>Huile d’olive</span><span>Citron</span><span>Cumin · paprika</span><span>Coriandre · persil</span></div>`),
slide(3,'RAISON 02','m-3.jpg','RECONNUE<br><em>POUR LA SANTÉ.</em>',
 `C’est l’une des façons de manger <b>les plus étudiées au monde.</b><div style="margin-top:18px">Dans l’étude PREDIMED (7 447 personnes), elle a réduit d’<i>environ 30 %</i> les infarctus et AVC, par rapport à un régime pauvre en graisses.</div>`),
slide(4,'RAISON 03','m-4.jpg','AUCUN INTERDIT,<br><em>BEAUCOUP<br>DE VARIÉTÉ.</em>',
 `Légumes, légumineuses, céréales, poisson, volaille, œufs, laitages… <b>Plus c’est varié, plus tu couvres tes besoins</b>, et moins tu te lasses.<div class="chips"><span>Lentilles · pois chiches</span><span>Poisson · poulet</span><span>Légumes à volonté</span></div>`,820),
slide(5,'RAISON 04','m-5.jpg','AU RYTHME<br><em>DES SAISONS.</em>',
 `Un légume de saison a <b>plus de goût</b>, il est plus frais et coûte moins cher.<div style="margin-top:18px">En hiver au Maroc : <i>oranges, clémentines, carottes, navets, fenouil, chou-fleur.</i></div>`),
slide(6,'RAISON 05','m-6.jpg','ET ÇA VIENT<br><em>D’ICI.</em>',
 `En 2010, <b>le Maroc</b> fait partie des pays qui ont fait inscrire la diète méditerranéenne au <b>patrimoine immatériel de l’UNESCO.</b><div style="margin-top:18px"><i>Huile d’olive, pois chiches, lentilles, épices :</i> c’est déjà notre cuisine.</div>`),
page('',`${hd('À RETENIR',7)}<div class="h">5 RAISONS.</div>
<div style="position:absolute;left:72px;right:72px;top:320px">${row('01','Le goût','Il vient des ingrédients, pas des excès')}${row('02','La santé','L’une des façons de manger les plus étudiées')}${row('03','La variété','Aucun interdit, tous les groupes d’aliments')}${row('04','Les saisons','Plus de goût, plus frais, moins cher')}${row('05','Nos racines','Le Maroc, terre méditerranéenne')}</div>
<div style="position:absolute;left:72px;right:72px;top:1040px;padding-top:26px;border-top:2px solid rgba(241,215,164,.4);font-weight:800;font-size:44px">Enregistre ce post 📌</div>
<div class="src">Sources : Estruch et al., New England Journal of Medicine, 2018 (étude PREDIMED) ; UNESCO, Liste du patrimoine culturel immatériel, 2010 (diète méditerranéenne).</div>`),
];
const OUT='/home/user/Solide/livrables/instagram/vacances-educatif/04-mediterraneen';
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1080,height:1350}});fs.mkdirSync(OUT,{recursive:true});
for(let i=0;i<S.length;i++){await p.setContent(S[i],{waitUntil:'networkidle'});await p.waitForSelector('body[data-ok]');await p.screenshot({path:`${OUT}/slide-${i+1}.jpg`,type:'jpeg',quality:92})}await b.close()})();
