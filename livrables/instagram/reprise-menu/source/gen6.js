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
const N=6, hd=(k,n)=>`<div class="k">${k}</div><div class="p">${n}/${N}</div>`;
const fond=img=>`background-image:url(${bg(img)})`;
const row=(a,b,c)=>`<div style="display:flex;align-items:baseline;gap:26px;margin-bottom:34px"><span style="color:#f1d7a4;font-weight:800;font-size:40px">${a}</span><div><b style="font-size:40px">${b}</b><div style="font-size:29px;color:#f6efe3;font-weight:500;margin-top:4px">${c}</div></div></div>`;
const semaine=(n,k,titre,jours)=>page('',`${hd(k,n)}<div class="h" style="top:130px;font-size:80px">${titre}</div>
<div style="position:absolute;left:72px;right:72px;top:290px">
<div style="display:grid;grid-template-columns:150px 1fr 1fr;gap:0 26px;font-size:23px;font-weight:700;letter-spacing:3px;color:#f1d7a4;padding-bottom:14px;border-bottom:2px solid rgba(241,215,164,.35)"><span></span><span>REPAS 1 · CHAUD 🔥</span><span>REPAS 2 · FROID ❄️</span></div>
${jours.map(([j,a,b])=>`<div style="display:grid;grid-template-columns:150px 1fr 1fr;gap:0 26px;align-items:center;min-height:150px;border-bottom:1px solid rgba(255,255,255,.12)"><span style="font-weight:800;font-size:30px;color:#f1d7a4">${j}</span><span style="font-weight:700;font-size:29px;line-height:1.2">${a}</span><span style="font-weight:700;font-size:29px;line-height:1.2">${b}</span></div>`).join('')}
</div>`);
const S=[
page(fond('cover.jpg'),`<div class="top" style="height:760px"></div><div class="bot" style="height:420px"></div>${hd('REPRISE',1)}<div class="sh" style="position:absolute;left:66px;right:60px;top:130px;font-weight:900;font-size:112px;line-height:1.1;letter-spacing:-4px">ON REPREND<br>LUNDI<br><span style="color:#f1d7a4">4 JANVIER.</span></div><div class="sh" style="position:absolute;left:72px;bottom:90px;right:220px;font-weight:600;font-size:40px;line-height:1.35">Le menu des 2 prochaines semaines →</div>`),
semaine(2,'SEMAINE 1 · 4 → 8 JANVIER','LE MENU <em>SEMAINE 1</em>',[
 ['Lundi','Beef & Cheese Quesadillas','Mediterranean Salmon Bowl'],
 ['Mardi','Coconut Dhal & Grilled Chicken','Honey Sweet Potato & Beef Meatballs'],
 ['Mercredi','Slow Cooked Beef & Fresh Pasta','Mediterranean Chicken Bowl'],
 ['Jeudi','Homemade Cordon Bleu','Asian Shrimp Udon'],
 ['Vendredi','Italian Lasagna Soup','Niçoise Salad']]),
semaine(3,'SEMAINE 2 · 11 → 15 JANVIER','LE MENU <em>SEMAINE 2</em>',[
 ['Lundi','Creamy Chicken Orzo','Shrimp & Avocado Bowl'],
 ['Mardi','Mexican Beef Burrito','Chicken Shawarma Bowl'],
 ['Mercredi','Köfte & Pilaf Rice','Spicy Tuna Pasta Salad'],
 ['Jeudi','Honey Sriracha Chicken Bagel','Teriyaki Salmon Bowl'],
 ['Vendredi','Italian Beef & Parmesan Gnocchi','Greek Chicken']]),
page('',`${hd('AU MENU',4)}<div class="h" style="top:130px;font-size:80px">UN APERÇU <em>👀</em></div>
<div style="position:absolute;left:72px;right:72px;top:290px;display:grid;grid-template-columns:1fr 1fr;gap:24px">
${[['g0.jpg','Niçoise Salad'],['g1.jpg','Coconut Dhal & Grilled Chicken'],['g2.jpg','Chicken Shawarma Bowl'],['g3.jpg','Mediterranean Salmon Bowl']].map(([f,t])=>`<div style="position:relative;height:420px;border-radius:22px;overflow:hidden;background:url(${bg(f)}) center/cover"><div style="position:absolute;inset:auto 0 0 0;padding:60px 22px 18px;background:linear-gradient(transparent,rgba(18,14,10,.9));font-weight:700;font-size:26px;line-height:1.2">${t}</div></div>`).join('')}
</div>`),
page('',`${hd('COMMENT ÇA MARCHE',5)}<div class="h" style="top:130px;font-size:80px">1 OU 2 REPAS<br><em>PAR JOUR.</em></div>
<div style="position:absolute;left:72px;right:72px;top:420px">${row('01','Choisis tes jours et tes repas','Repas 1 chaud, Repas 2 froid, ou les deux')}${row('02','Un seul repas ?','Prends celui qui te fait envie : les deux sont livrés ensemble')}${row('03','On cuisine, on pèse, on livre','Calories et macros sur l’étiquette, livré à Marrakech')}</div>`),
page(fond('fin.jpg'),`<div class="top" style="height:820px"></div><div class="bot" style="height:520px"></div>${hd('À TOI DE JOUER',6)}<div class="sh" style="position:absolute;left:66px;right:60px;top:130px;font-weight:900;font-size:96px;line-height:1.1;letter-spacing:-3px">COMMANDE<br>LA VEILLE<br><span style="color:#f1d7a4">AVANT 22 H.</span></div><div class="sh" style="position:absolute;left:72px;top:530px;right:100px;font-weight:600;font-size:40px;line-height:1.35">Livré le lendemain midi.<br>Dès 1 repas, sans engagement.</div><div class="sh" style="position:absolute;left:72px;bottom:90px;right:220px;font-weight:800;font-size:42px;line-height:1.35">👉 Ton bilan gratuit<br>en 2 min : lien en bio</div>`),
];
const OUT='/home/user/Solide/livrables/instagram/reprise-menu';
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1080,height:1350}});
for(let i=0;i<S.length;i++){await p.setContent(S[i],{waitUntil:'networkidle'});await p.waitForSelector('body[data-ok]');await p.screenshot({path:`${OUT}/slide-${i+1}.jpg`,type:'jpeg',quality:92})}await b.close()})();
