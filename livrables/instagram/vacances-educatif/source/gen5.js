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
const big=(t,sub)=>`<div class="sh" style="position:absolute;left:66px;right:60px;top:130px;font-weight:900;font-size:104px;line-height:1.14;letter-spacing:-4px">${t}</div><div class="sh" style="position:absolute;left:72px;bottom:90px;right:240px;font-weight:600;font-size:40px;line-height:1.35">${sub}</div>`;
const S=[
page(fond('m-2.jpg'),`<div style="position:absolute;inset:0;background:linear-gradient(rgba(18,14,10,.8),rgba(18,14,10,.15) 60%,rgba(18,14,10,.75))"></div>${hd('MÉDITERRANÉE',1)}${big('LE RÉGIME<br>LE PLUS ÉTUDIÉ<br>AU MONDE<br><span style="color:#f1d7a4">EST AUSSI MAROCAIN.</span>','Et tu le manges peut-être déjà →')}`),
slide(2,'01 · LE GRAS N’EST PAS L’ENNEMI','m-1.jpg','TU AS DROIT<br><em>À L’HUILE<br>D’OLIVE.</em>',
 `Dans la grande étude PREDIMED, des familles recevaient <b>1 litre d’huile d’olive par semaine.</b><div style="margin-top:18px">Résultat : <i>environ 30 % d’infarctus et d’AVC en moins</i> que le groupe à qui l’on avait conseillé de manger moins gras.</div>`,820),
slide(3,'02 · LE GOÛT, C’EST LA RÈGLE','m-6.jpg','ICI, MANGER<br>SAIN N’EST<br><em>JAMAIS FADE.</em>',
 `Citron, cumin, coriandre, ail, paprika, une pointe de ras el hanout…<div style="margin-top:18px"><b>Le plaisir n’est pas un écart :</b> c’est ce qui te fait tenir. <i>On garde longtemps ce qu’on aime manger.</i></div>`,820),
slide(4,'03 · RIEN N’EST INTERDIT','m-4.jpg','PAIN, FROMAGE,<br><em>VIANDE ?<br>OUI.</em>',
 `Pas de liste noire, juste <b>un ordre de priorité :</b><div style="margin-top:16px;font-size:33px">→ <b>Tous les jours :</b> légumes, légumineuses, céréales, huile d’olive<br>→ <b>Souvent :</b> poisson, volaille, œufs, laitages<br>→ <b>Parfois :</b> viande rouge, sucreries</div>`,820),
slide(5,'04 · C’EST DÉJÀ TA CUISINE','m-5.jpg','TU NE CHANGES<br>PAS DE CUISINE.<br><em>TU LA REMETS<br>AU CENTRE.</em>',
 `<div class="chips" style="margin-top:0"><span>Zaalouk</span><span>Harira</span><span>Salade marocaine</span><span>Tajine de légumes</span><span>Lentilles</span><span>Pois chiches</span></div><div style="margin-top:22px">Le Maroc a fait inscrire la diète méditerranéenne au <b>patrimoine de l’UNESCO</b> en 2010.</div>`,880),
slide(6,'05 · LE MARCHÉ DÉCIDE','m-3.jpg','DE SAISON,<br><em>C’EST MEILLEUR.<br>ET MOINS CHER.</em>',
 `Cueilli à maturité, un produit de saison a <b>plus de goût</b> et voyage moins.<div style="margin-top:18px">En ce moment au Maroc : <i>avocats, oranges, clémentines, carottes, fenouil, chou-fleur.</i></div>`,860),
page('',`${hd('PAR OÙ COMMENCER',7)}<div class="h" style="font-size:84px">CETTE SEMAINE,<br><em>ESSAIE ÇA :</em></div>
<div style="position:absolute;left:72px;right:72px;top:400px">${row('01','Huile d’olive à la place du beurre','Pour cuire, assaisonner, finir un plat')}${row('02','Des légumes à chaque repas','Crus, cuits, en salade, en tajine')}${row('03','Des légumineuses 2 fois','Lentilles, pois chiches, haricots')}${row('04','Du poisson 1 à 2 fois','Sardines, thon, merlan')}</div>
<div style="position:absolute;left:72px;right:240px;top:1000px;padding-top:24px;border-top:2px solid rgba(241,215,164,.4);font-weight:800;font-size:40px;line-height:1.3">Pas un régime de 3 semaines.<br><span style="color:#f1d7a4">Une façon de manger pour la vie.</span></div>
<div class="src" style="bottom:56px">Sources : Estruch et al., NEJM, 2018 (PREDIMED) ; UNESCO, patrimoine culturel immatériel, 2010.</div>`),
];
const OUT='/home/user/Solide/livrables/instagram/vacances-educatif/04-mediterraneen';
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1080,height:1350}});fs.mkdirSync(OUT,{recursive:true});
for(let i=0;i<S.length;i++){await p.setContent(S[i],{waitUntil:'networkidle'});await p.waitForSelector('body[data-ok]');await p.screenshot({path:`${OUT}/slide-${i+1}.jpg`,type:'jpeg',quality:92})}await b.close()})();
