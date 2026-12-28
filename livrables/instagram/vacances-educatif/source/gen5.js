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
.chips{display:flex;flex-wrap:wrap;gap:16px;margin-top:22px}.cs span{font-size:26px!important;padding:8px 20px!important}.chips span{border:2px solid rgba(241,215,164,.6);border-radius:40px;padding:10px 24px;font-size:30px;font-weight:600;color:#fff}
.ph{position:absolute;left:90px;right:90px;top:500px;height:240px;border:3px dashed rgba(241,215,164,.55);border-radius:24px;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;color:#f1d7a4;font-size:30px;font-weight:600;gap:10px;background:repeating-linear-gradient(45deg,rgba(255,255,255,.03) 0 20px,transparent 20px 40px)}
.ph b{font-size:56px}
.src{position:absolute;left:72px;right:240px;bottom:66px;font-size:19px;line-height:1.45;opacity:.6}
.grain{position:absolute;inset:0;pointer-events:none;opacity:.05;background-image:url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='200' height='200'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='.9'/></filter><rect width='100%' height='100%' filter='url(%23n)'/></svg>")}`;
const page=(style,body)=>`<!doctype html><html><head><meta charset="utf-8">${FONTS}<style>${CSS}</style></head><body style="${style}">${body}<img class="l" src="${LOGO}"><div class="grain"></div><script>document.fonts.ready.then(()=>document.body.dataset.ok=1)</script></body></html>`;
const N=10, hd=(k,n)=>`<div class="k">${k}</div><div class="p">${n}/${N}</div>`;
const fond=img=>`background-image:url(${bg(img)})`;
const slide=(n,k,img,titre,corps,top=780)=>page(fond(img),`<div class="top"></div><div class="bot"></div>${hd(k,n)}<div class="h sh">${titre}</div><div class="t sh" style="top:${top}px">${corps}</div>`);
const row=(a,b,c)=>`<div style="display:flex;align-items:baseline;gap:26px;margin-bottom:30px"><span style="color:#f1d7a4;font-weight:800;font-size:40px">${a}</span><div><b style="font-size:40px">${b}</b><div style="font-size:29px;color:#f6efe3;font-weight:500;margin-top:4px">${c}</div></div></div>`;
const big=(t,sub)=>`<div class="sh" style="position:absolute;left:66px;right:60px;top:130px;font-weight:900;font-size:104px;line-height:1.14;letter-spacing:-4px">${t}</div><div class="sh" style="position:absolute;left:72px;bottom:90px;right:240px;font-weight:600;font-size:40px;line-height:1.35">${sub}</div>`;
const stat=(n,l)=>`<div style="font-weight:900;font-size:150px;line-height:1;letter-spacing:-5px;color:#f1d7a4">${n}</div><div style="font-weight:700;font-size:40px;margin:6px 0 22px">${l}</div>`;
const S=[
page(fond('m-2.jpg'),`<div style="position:absolute;inset:0;background:linear-gradient(rgba(18,14,10,.8),rgba(18,14,10,.15) 60%,rgba(18,14,10,.75))"></div>${hd('MÉDITERRANÉE',1)}${big('LE RÉGIME<br>LE PLUS ÉTUDIÉ<br>AU MONDE<br><span style="color:#f1d7a4">EST AUSSI<br>MAROCAIN.</span>','Voici ce que la science a trouvé →')}`),
slide(2,'POURQUOI ON L’ÉTUDIE','m-1.jpg','TOUT A COMMENCÉ<br><em>PAR UNE<br>ÉNIGME.</em>',
 `Dans les années 1950, des chercheurs remarquent que <b>les peuples de la Méditerranée font beaucoup moins d’infarctus</b>, avec une cuisine pourtant riche en huile.<div style="margin-top:18px">Depuis, des milliers d’études. Sur <b>1,5 million de personnes</b>, ceux qui mangent le plus méditerranéen <i>vivent plus longtemps.</i></div>`,800),
slide(3,'BIENFAIT 01 · LE CŒUR','m-3.jpg','',
 `${stat('−30 %','d’infarctus et d’AVC')}Étude PREDIMED, 7 447 personnes : méditerranéen avec huile d’olive ou noix, <b>contre</b> un régime pauvre en graisses.<div style="margin-top:16px"><i>Les bonnes graisses protègent le cœur</i> au lieu de l’abîmer.</div>`,560),
slide(4,'BIENFAIT 02 · LA GLYCÉMIE','m-7.jpg','',
 `${stat('−52 %','de diabète de type 2')}Dans un groupe de 418 personnes de l’étude PREDIMED, suivi 4 ans, <b>sans régime hypocalorique.</b><div style="margin-top:16px"><i>Fibres, légumineuses et céréales complètes</i> font monter le sucre dans le sang plus doucement.</div>`,560),
slide(5,'BIENFAIT 03 · LE POIDS','m-4.jpg','',
 `${stat('4,4 kg','perdus en 2 ans')}Étude DIRECT : le groupe méditerranéen a perdu <b>plus que le groupe « pauvre en graisses » (2,9 kg).</b><div style="margin-top:16px"><i>Rassasiant et bon :</i> on le tient sur la durée, c’est ça qui compte.</div>`,560),
page('',`${hd('POURQUOI ÇA MARCHE',6)}<div class="h" style="font-size:84px">4 SECRETS<br><em>DANS L’ASSIETTE.</em></div>
<div style="position:absolute;left:72px;right:72px;top:420px">${row('01','Des fibres','Légumes, légumineuses : rassasient et régulent le sucre')}${row('02','De bonnes graisses','Huile d’olive, poissons, noix : bonnes pour le cholestérol')}${row('03','Des antioxydants','Huile d’olive vierge, légumes, épices, herbes')}${row('04','Peu d’ultra-transformé','Des produits bruts, cuisinés maison')}</div>`),
slide(7,'DANS L’ASSIETTE · PROTÉINES','m-9.jpg','DE LA BONNE<br><em>VIANDE.</em>',
 `Méditerranéen ne veut pas dire sans viande. <b>Les protéines sont ce qui rassasie le plus</b> et elles entretiennent tes muscles.<div class="chips"><span>100 g de poulet = 31 g</span><span>2 œufs = 13 g</span><span>100 g de lentilles = 9 g</span></div><div style="margin-top:20px"><i>Volaille et poisson souvent, viande rouge de qualité</i> en portion raisonnable.</div>`,760),
slide(8,'DANS L’ASSIETTE · GLUCIDES','m-10.jpg','DES FÉCULENTS<br><em>SANS<br>CULPABILITÉ.</em>',
 `Pommes de terre, semoule, boulgour, riz : <b>l’énergie de ta journée</b> et de tes entraînements.<div style="margin-top:18px">La pomme de terre cuite à l’eau est même <i>l’aliment le plus rassasiant</i> sur 38 testés.</div><div style="margin-top:18px">Le piège, ce n’est pas le féculent : <b>c’est la friture et les sauces trop riches.</b></div>`,800),
slide(9,'C’EST DÉJÀ TA CUISINE','m-5.jpg','TU NE CHANGES<br>PAS DE CUISINE.<br><em>TU LA REMETS<br>AU CENTRE.</em>',
 `<div class="chips" style="margin-top:0"><span>Zaalouk</span><span>Harira</span><span>Tajine de légumes</span><span>Salade marocaine</span></div><div style="margin-top:22px;font-size:33px">Le Maroc l’a fait inscrire au <b>patrimoine de l’UNESCO</b> en 2010. <i>C’est sur cette cuisine qu’on a construit Chef2Box.</i> Dans nos plats, les mêmes ingrédients :</div><div class="chips cs" style="margin-top:16px;gap:12px"><span>Pois chiches</span><span>Lentilles</span><span>Pommes de terre</span><span>Semoule</span><span>Boulgour</span><span>Tomates</span><span>Courgettes</span><span>Citron</span><span>Grenade</span><span>Coriandre</span><span>Persil</span><span>Cumin</span></div>`,690),
page('',`${hd('PAR OÙ COMMENCER',10)}<div class="h" style="font-size:84px">CETTE SEMAINE,<br><em>ESSAIE ÇA :</em></div>
<div style="position:absolute;left:72px;right:72px;top:400px">${row('01','Huile d’olive à la place du beurre','Pour cuire, assaisonner, finir un plat')}${row('02','Des légumes à chaque repas','Crus, cuits, en salade, en tajine')}${row('03','Des légumineuses 2 fois','Lentilles, pois chiches, haricots')}${row('04','Du poisson 1 à 2 fois','Sardines, thon, merlan')}</div>
<div style="position:absolute;left:72px;right:240px;top:990px;padding-top:24px;border-top:2px solid rgba(241,215,164,.4);font-weight:800;font-size:40px;line-height:1.3">Pas un régime de 3 semaines.<br><span style="color:#f1d7a4">Une façon de manger pour la vie.</span></div>
<div class="src" style="bottom:40px;font-size:17px">Sources : Keys, Seven Countries Study (1958) ; Sofi et al., BMJ 2008 ; Estruch et al., NEJM 2018 (PREDIMED) ; Salas-Salvadó et al., Diabetes Care 2011 ; Shai et al., NEJM 2008 (DIRECT) ; Holt et al., EJCN 1995 ; USDA FoodData Central ; UNESCO 2010.</div>`),
];
const OUT='/home/user/Solide/livrables/instagram/vacances-educatif/04-mediterraneen';
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1080,height:1350}});fs.mkdirSync(OUT,{recursive:true});
for(let i=0;i<S.length;i++){await p.setContent(S[i],{waitUntil:'networkidle'});await p.waitForSelector('body[data-ok]');await p.screenshot({path:`${OUT}/slide-${i+1}.jpg`,type:'jpeg',quality:92})}await b.close()})();
