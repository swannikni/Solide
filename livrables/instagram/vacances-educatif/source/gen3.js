const { chromium } = require('playwright'); const fs=require('fs');
const LOGO='data:image/png;base64,'+fs.readFileSync('/home/user/Solide/livrables/instagram/vos-plats-preferes/source/logo-creme.png').toString('base64');
const bg=f=>'data:image/jpeg;base64,'+fs.readFileSync(f).toString('base64');
const FONTS='<link href="https://fonts.googleapis.com/css2?family=Poppins:wght@500;600;700;800;900&display=block" rel="stylesheet">';
const CSS=`*{margin:0;padding:0;box-sizing:border-box}body{width:1080px;height:1350px;overflow:hidden;position:relative;font-family:Poppins;color:#fff;background:#1f1a14 center/cover}
.k{position:absolute;left:72px;top:70px;font-weight:600;font-size:25px;letter-spacing:6px;color:#f1d7a4}
.p{position:absolute;right:72px;top:70px;font-weight:600;font-size:25px;letter-spacing:3px;opacity:.75}
.l{position:absolute;right:64px;bottom:62px;width:120px;opacity:.95}
.sh{text-shadow:0 6px 30px rgba(0,0,0,.55),0 2px 6px rgba(0,0,0,.35)}
.h{position:absolute;left:72px;right:72px;top:150px;font-weight:900;font-size:96px;line-height:1.16;letter-spacing:-3px}
.h em{font-style:normal;color:#f1d7a4}
.t{position:absolute;left:72px;right:110px;font-weight:500;font-size:38px;line-height:1.4;color:#f6efe3}
.t b{color:#fff;font-weight:700}.t i{font-style:normal;color:#f1d7a4;font-weight:700}
.big{position:absolute;left:66px;font-weight:900;font-size:260px;line-height:.8;letter-spacing:-10px}
.big small{font-size:84px;letter-spacing:-2px;margin-left:12px;font-weight:800;color:#f1d7a4}
.src{position:absolute;left:72px;right:240px;bottom:66px;font-size:19px;line-height:1.45;opacity:.6}
.grain{position:absolute;inset:0;pointer-events:none;opacity:.05;background-image:url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='200' height='200'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='.9'/></filter><rect width='100%' height='100%' filter='url(%23n)'/></svg>")}`;
const page=(style,body)=>`<!doctype html><html><head><meta charset="utf-8">${FONTS}<style>${CSS}</style></head><body style="${style}">${body}<img class="l" src="${LOGO}"><div class="grain"></div><script>document.fonts.ready.then(()=>document.body.dataset.ok=1)</script></body></html>`;
const hd=(k,n,N)=>`<div class="k">${k}</div><div class="p">${n}/${N}</div>`;
const cover=(img,k,N,title,sub)=>page(img?`background-image:url(${bg(img)})`:'',`${img?'<div style="position:absolute;inset:0;background:linear-gradient(rgba(18,14,10,.7),rgba(18,14,10,.15) 55%,rgba(18,14,10,.75))"></div>':''}${hd(k,1,N)}
<div class="sh" style="position:absolute;left:66px;right:60px;top:130px;font-weight:900;font-size:126px;line-height:1.14;letter-spacing:-5px">${title}</div>
<div class="sh" style="position:absolute;left:72px;bottom:90px;font-weight:600;font-size:40px">${sub}</div>`);
const save=N=>`<div style="position:absolute;left:72px;right:72px;top:960px;padding-top:34px;border-top:2px solid rgba(241,215,164,.4);font-weight:800;font-size:46px">Enregistre ce post 📌<div style="font-weight:500;font-size:28px;color:#f6efe3;margin-top:10px">Et envoie-le à quelqu’un qui démarre l’année avec un objectif.</div></div>`;
const row=(a,b,c)=>`<div style="display:flex;align-items:baseline;gap:26px;margin-bottom:34px"><span style="color:#f1d7a4;font-weight:800;font-size:40px">${a}</span><div><b style="font-size:42px">${b}</b><div style="font-size:30px;color:#f6efe3;font-weight:500;margin-top:4px">${c}</div></div></div>`;

// ---------- 1 janvier : 3 réflexes ----------
const R=6, reflexe=(n,num,titre,big,unit,sous,txt)=>page('',`${hd('RÉFLEXE '+num,n,R)}
<div class="h" style="font-size:88px">${titre}</div>
<div class="big" style="top:470px">${big}<small>${unit}</small></div>
<div style="position:absolute;left:72px;top:710px;font-weight:700;font-size:40px">${sous}</div>
<div class="t" style="top:830px">${txt}</div>`);
const reflexes=[
cover('c-reflexes.jpg','NUTRITION',R,'3 RÉFLEXES<br>POUR BIEN<br>DÉMARRER<br><span style="color:#f1d7a4">2027.</span>','Pas de régime. Des habitudes →'),
page('',`${hd('AVANT DE COMMENCER',2,R)}<div class="h">PAS BESOIN<br>DE TOUT<br>CHANGER<br><em>EN JANVIER.</em></div>
<div class="t" style="top:720px">Les régimes stricts tiennent rarement plus de quelques semaines.<br><br><b>3 petits réflexes, tenus toute l’année</b>, font beaucoup plus de différence.</div>`),
reflexe(3,'01','DES PROTÉINES<br><em>À CHAQUE REPAS.</em>','31','g','dans 100 g de blanc de poulet cuit','À calories égales, les protéines <b>rassasient plus</b> que les glucides et les graisses. Un repas sans protéines, c’est souvent <i>une fringale 2 h après.</i>'),
reflexe(4,'02','COMPTE CE QUE<br><em>TU BOIS.</em>','112','kcal','1 verre de jus d’orange (25 cl)','Un soda de 33 cl : <b>139 kcal</b>. Ces calories ne calent pas : <i>on mange autant après.</i> Eau, thé, café sans sucre : 0 kcal.'),
reflexe(5,'03','DORS AU MOINS<br><em>7 HEURES.</em>','+385','kcal','en plus par jour, quand on dort trop peu','Le manque de sommeil <b>augmente la faim</b> et l’envie de sucré le lendemain. Dormir fait partie du plan, <i>ce n’est pas du temps perdu.</i>'),
page('',`${hd('À RETENIR',6,R)}<div class="h">LES 3 RÉFLEXES.</div>
<div style="position:absolute;left:72px;right:72px;top:330px">${row('01','Des protéines à chaque repas','Poulet, œufs, poisson, lentilles, yaourt grec')}${row('02','Compte ce que tu bois','Jus et sodas : des calories qui ne calent pas')}${row('03','Dors au moins 7 h','Moins de sommeil = plus de faim le lendemain')}</div>${save()}
<div class="src">Sources : USDA FoodData Central (poulet cuit 31 g prot./100 g ; jus d’orange 45 kcal/100 g ; cola 42 kcal/100 ml). Al Khatib et al., Eur J Clin Nutr, 2017 (+385 kcal/jour après restriction de sommeil).</div>`),
];

// ---------- 2 janvier : protéines ----------
const P=9, prot=(n,nom,g,qte,kcal,ratio,tip)=>page('',`${hd(nom,n,P)}
<div class="big" style="top:230px;font-size:300px">${g}<small>g</small></div>
<div style="position:absolute;left:72px;top:540px;font-weight:700;font-size:44px">de protéines</div>
<div style="position:absolute;left:72px;top:610px;font-weight:500;font-size:36px;color:#f6efe3">${qte} · <b style="color:#fff">${kcal} kcal</b></div>
<div style="position:absolute;left:72px;right:72px;top:760px;padding:34px 38px;border:2px solid rgba(241,215,164,.45);border-radius:22px;font-size:34px;font-weight:600">Soit <span style="color:#f1d7a4;font-weight:800;font-size:46px">${ratio} g</span> de protéines pour 100 kcal</div>
<div class="t" style="top:1000px;right:240px;font-size:32px">💡 ${tip}</div>`);
const proteines=[
cover(null,'NUTRITION',P,'TES<br>PROTÉINES,<br>TU LES<br><span style="color:#f1d7a4">TROUVES OÙ ?</span>','5 aliments du quotidien, décortiqués →'),
page('',`${hd('COMBIEN T’EN FAUT-IL ?',2,P)}<div class="h" style="font-size:88px">ÇA DÉPEND<br><em>DE TON POIDS.</em></div>
<div class="t" style="top:430px"><b>Minimum pour un adulte :</b> 0,83 g par kg et par jour.<br><br><b>Quand on cherche à perdre du poids</b> en gardant ses muscles, on vise souvent <i>1,2 à 1,6 g par kg.</i></div>
<div style="position:absolute;left:72px;right:72px;top:930px;padding:34px 38px;background:rgba(241,215,164,.12);border-radius:22px;font-size:36px;font-weight:600">Exemple : 70 kg → <span style="color:#f1d7a4;font-weight:800">84 à 112 g</span> par jour,<br>soit environ <b>30 g par repas.</b></div>`),
prot(3,'LE BLANC DE POULET',31,'100 g cuit',165,'18,8','La référence. <b>Pèse-le cuit</b> : cru, il pèse environ 25 % de plus.'),
prot(4,'LE THON AU NATUREL',26,'100 g égoutté',116,'22,4','Le plus « rentable » de la liste. Choisis-le <b>au naturel, pas à l’huile.</b>'),
prot(5,'LE YAOURT GREC 0 %',10,'100 g, nature',59,'17,5','Un pot de 150 g = <b>15 g</b>. Parfait au petit déj ou en collation.'),
prot(6,'LES ŒUFS',13,'2 œufs (100 g)',143,'8,8','Très complets, mais <b>2 œufs ne suffisent pas</b> à faire un repas protéiné.'),
prot(7,'LES LENTILLES',9,'100 g cuites',116,'7,8','Riches en fibres, mais il en faut <b>beaucoup</b> : 300 g cuites pour 27 g.'),
page('',`${hd('LE CLASSEMENT',8,P)}<div class="h" style="font-size:84px">PROTÉINES<br><em>POUR 100 KCAL.</em></div>
<div style="position:absolute;left:72px;right:72px;top:390px">${[['Thon au naturel',22.4],['Blanc de poulet',18.8],['Yaourt grec 0 %',17.5],['Œufs',8.8],['Lentilles',7.8]].map(([n,v])=>`<div style="margin-bottom:40px"><div style="display:flex;justify-content:space-between;font-size:34px;font-weight:700;margin-bottom:12px"><span>${n}</span><span style="color:#f1d7a4">${String(v).replace('.',',')} g</span></div><div style="height:26px;border-radius:13px;background:rgba(255,255,255,.1)"><div style="height:26px;border-radius:13px;width:${v/22.4*100}%;background:#f1d7a4"></div></div></div>`).join('')}</div>
<div class="t" style="top:1060px;right:240px;font-size:30px">Plus le chiffre est haut, plus tu as de protéines <b>pour peu de calories.</b></div>`),
page('',`${hd('À RETENIR',9,P)}<div class="h">3 RÉFLEXES.</div>
<div style="position:absolute;left:72px;right:72px;top:330px">${row('01','Environ 30 g par repas','Plutôt que tout le soir')}${row('02','Pèse la viande cuite','Les valeurs changent entre cru et cuit')}${row('03','Varie les sources','Animales et végétales, les deux comptent')}</div>${save()}
<div class="src">Sources : USDA FoodData Central (pour 100 g : poulet cuit 31 g/165 kcal ; thon au naturel 25,5 g/116 kcal ; yaourt grec 0 % 10,3 g/59 kcal ; œuf 12,6 g/143 kcal ; lentilles cuites 9 g/116 kcal). ANSES (0,83 g/kg/j). Jäger et al., ISSN, 2017. Valeurs arrondies.</div>`),
];

// ---------- 3 janvier : déficit ----------
const D=7, bar=(lab,v,max,col,txt='#1f1a14')=>`<div style="margin-bottom:30px"><div style="font-size:30px;font-weight:600;margin-bottom:10px;color:#f6efe3">${lab}</div><div style="height:96px;width:${v/max*100}%;background:${col};border-radius:14px;display:flex;align-items:center;padding-left:28px;font-weight:800;font-size:42px;color:${txt}">${String(v).replace(/(\d)(\d{3})$/,"$1 $2")} kcal</div></div>`;
const deficit=[
cover('c-deficit.jpg','NUTRITION',D,'LE DÉFICIT<br>CALORIQUE,<br><span style="color:#f1d7a4">EXPLIQUÉ<br>SIMPLEMENT.</span>','Sans jargon, promis →'),
page('',`${hd('C’EST QUOI ?',2,D)}<div class="h" style="font-size:84px">TU MANGES<br><em>UN PEU MOINS<br>QUE TU NE DÉPENSES.</em></div>
<div style="position:absolute;left:72px;right:72px;top:500px">${bar('Ce que ton corps dépense',2200,2200,'#f1d7a4')}${bar('Ce que tu manges',1700,2200,'#8fa35a')}</div>
<div class="t" style="top:930px;right:240px">La différence, <i>500 kcal</i>, ton corps va la chercher <b>dans ses réserves.</b> C’est tout.</div>`),
page('',`${hd('TA DÉPENSE',3,D)}<div class="h" style="font-size:84px">OÙ PARTENT<br><em>TES CALORIES ?</em></div>
<div style="position:absolute;left:72px;right:72px;top:420px;height:110px;display:flex;border-radius:16px;overflow:hidden;font-weight:800;font-size:36px;color:#1f1a14"><div style="width:65%;background:#f1d7a4;display:flex;align-items:center;padding-left:24px">~65 %</div><div style="width:10%;background:#c47a4a;display:flex;align-items:center;justify-content:center;font-size:26px">10 %</div><div style="width:25%;background:#8fa35a;display:flex;align-items:center;padding-left:20px">~25 %</div></div>
<div style="position:absolute;left:72px;right:72px;top:600px">${row('<span style="display:inline-block;width:30px;height:30px;border-radius:8px;background:#f1d7a4"></span>','Le métabolisme de repos','Respirer, faire battre ton cœur… même allongé')}${row('<span style="display:inline-block;width:30px;height:30px;border-radius:8px;background:#c47a4a"></span>','La digestion','Digérer coûte de l’énergie (plus pour les protéines)')}${row('<span style="display:inline-block;width:30px;height:30px;border-radius:8px;background:#8fa35a"></span>','Le mouvement','Sport, mais surtout marche et activité du quotidien')}</div>
<div class="t" style="top:1130px;right:240px;font-size:28px">Ordres de grandeur moyens, ils varient selon les personnes.</div>`),
page('',`${hd('POURQUOI −500 ?',4,D)}<div class="big" style="top:200px">−500<small>kcal</small></div>
<div style="position:absolute;left:72px;top:440px;font-weight:700;font-size:40px">par jour</div>
<div class="t" style="top:560px">= environ <b>3 500 kcal par semaine</b><br>= de l’ordre de <i>0,4 à 0,5 kg</i> par semaine.</div>
<div class="t" style="top:860px;right:240px">Assez pour voir des résultats, <b>assez doux pour tenir</b> sans avoir faim toute la journée.</div>`),
page('',`${hd('ET POURQUOI PAS −1 000 ?',5,D)}<div class="h" style="font-size:88px">PLUS VITE…<br><em>MAIS MOINS<br>LONGTEMPS.</em></div>
<div style="position:absolute;left:72px;right:72px;top:560px">${row('😩','Plus de faim','Et plus de craquages')}${row('🪫','Moins d’énergie','Fatigue, entraînements plus durs')}${row('💪','Perte de muscle','Surtout sans assez de protéines')}${row('🔁','Abandon','Et l’effet yo-yo derrière')}</div>`),
page('',`${hd('LA BALANCE',6,D)}<div class="h" style="font-size:88px">ELLE BOUGE<br><em>TOUS LES JOURS.</em><br>C’EST NORMAL.</div>
<div class="t" style="top:600px">L’eau, le sel, les glucides et la digestion font varier ton poids de <b>1 à 2 kg</b> d’un jour à l’autre.</div>
<div style="position:absolute;left:72px;right:72px;top:900px;padding:34px 38px;background:rgba(241,215,164,.12);border-radius:22px;font-size:36px;font-weight:600">👉 Regarde <span style="color:#f1d7a4;font-weight:800">la moyenne de la semaine</span>,<br>pas le chiffre du matin.</div>`),
page('',`${hd('À RETENIR',7,D)}<div class="h">3 RÉFLEXES.</div>
<div style="position:absolute;left:72px;right:72px;top:330px">${row('01','Un petit déficit, tenu longtemps','Autour de −500 kcal par jour')}${row('02','Garde tes protéines','Pour perdre du gras, pas du muscle')}${row('03','Juge sur la semaine','Pas sur une pesée isolée')}</div>${save()}
<div class="src">Sources : Hall et al., The Lancet, 2011 (dynamique de perte de poids) ; NIH Body Weight Planner ; répartition de la dépense : ordres de grandeur classiques (métabolisme de repos 60–70 %, effet thermique ~10 %). Estimations, varient selon les personnes.</div>`),
];

(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1080,height:1350}});
for(const [dir,S] of [['01-janv-3-reflexes',reflexes],['02-janv-proteines',proteines],['03-janv-deficit',deficit]]){fs.mkdirSync(dir,{recursive:true});
for(let i=0;i<S.length;i++){await p.setContent(S[i],{waitUntil:'networkidle'});await p.waitForSelector('body[data-ok]');await p.screenshot({path:`${dir}/slide-${i+1}.jpg`,type:'jpeg',quality:92})}}
await b.close()})();
