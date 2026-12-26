const { chromium } = require('playwright'); const fs=require('fs');
const LOGO='data:image/png;base64,'+fs.readFileSync('/home/user/Solide/livrables/instagram/vos-plats-preferes/source/logo-creme.png').toString('base64');
const bg=f=>'data:image/jpeg;base64,'+fs.readFileSync(f+'.jpg').toString('base64');
const FONTS='<link href="https://fonts.googleapis.com/css2?family=Poppins:wght@500;600;700;800;900&display=block" rel="stylesheet">';
const CSS=`*{margin:0;padding:0;box-sizing:border-box}body{width:1080px;height:1350px;overflow:hidden;position:relative;font-family:Poppins;color:#fff;background:#1f1a14 center/cover}
.k{position:absolute;left:72px;top:70px;font-weight:600;font-size:25px;letter-spacing:6px;color:#f1d7a4}
.p{position:absolute;right:72px;top:70px;font-weight:600;font-size:25px;letter-spacing:3px;opacity:.75}
.l{position:absolute;right:64px;bottom:62px;width:120px;opacity:.95}
.sh{text-shadow:0 6px 30px rgba(0,0,0,.55),0 2px 6px rgba(0,0,0,.35)}
.fade{position:absolute;left:0;right:0;bottom:0;height:640px;background:linear-gradient(transparent,rgba(18,14,10,.85))}
.top{position:absolute;left:0;right:0;top:0;height:380px;background:linear-gradient(rgba(18,14,10,.55),transparent)}
.big{position:absolute;left:66px;bottom:330px;font-weight:900;font-size:300px;line-height:.8;letter-spacing:-12px}
.big small{font-size:90px;letter-spacing:-2px;margin-left:14px;font-weight:800}
.q{position:absolute;left:72px;bottom:250px;font-weight:700;font-size:44px}
.tip{position:absolute;left:72px;right:240px;bottom:72px;font-weight:500;font-size:31px;line-height:1.35;color:#f6efe3}
.tip b{color:#f1d7a4;font-weight:700}
.grain{position:absolute;inset:0;pointer-events:none;opacity:.05;background-image:url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='200' height='200'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='.9'/></filter><rect width='100%' height='100%' filter='url(%23n)'/></svg>")}`;
const page=(style,body)=>`<!doctype html><html><head><meta charset="utf-8">${FONTS}<style>${CSS}</style></head><body style="${style}">${body}<div class="grain"></div><script>document.fonts.ready.then(()=>document.body.dataset.ok=1)</script></body></html>`;
const food=(n,f,nom,kcal,qte,tip)=>page(`background-image:url(${bg(f)})`,`<div class="top"></div><div class="fade"></div>
<div class="k">${nom}</div><div class="p">${n}/9</div>
<div class="big sh">${kcal}<small>kcal</small></div><div class="q sh">${qte}</div>
<div class="tip">💡 ${tip}</div><img class="l" src="${LOGO}">`);
const S=[
page(`background-image:url(${bg('cover')})`,`<div class="top" style="height:700px;background:linear-gradient(rgba(18,14,10,.6),transparent)"></div><div class="fade" style="height:420px"></div>
<div class="k">NUTRITION</div><div class="p">1/9</div>
<div class="sh" style="position:absolute;left:66px;right:60px;top:130px;font-weight:900;font-size:142px;line-height:.9;letter-spacing:-5px">CHAQUE<br>PORTION<br>A UN COÛT.</div>
<div class="sh" style="position:absolute;left:72px;bottom:90px;font-weight:600;font-size:40px">Les calories qu'on ne voit pas →</div><img class="l" src="${LOGO}">`),
page(``,`<div class="k">AVANT DE COMMENCER</div><div class="p">2/9</div>
<div style="position:absolute;left:72px;right:72px;top:250px;font-weight:900;font-size:104px;line-height:.95;letter-spacing:-3px">AUCUN<br>ALIMENT<br>N'EST<br><span style="color:#f1d7a4">INTERDIT.</span></div>
<div style="position:absolute;left:72px;right:120px;top:830px;font-weight:500;font-size:40px;line-height:1.4;color:#f6efe3">Mais chaque portion a un coût en calories.<br><b style="color:#fff;font-weight:700">Le connaître, c'est garder le contrôle</b>, sans te priver.</div><img class="l" src="${LOGO}">`),
food(3,'huile','L\'HUILE D\'OLIVE',119,'1 cuillère à soupe (13,5 g)','Le « petit filet » dans la poêle, c\'est souvent 3 cuillères. <b>Mesure à la cuillère.</b>'),
food(4,'avocat','L\'AVOCAT',160,'½ avocat (100 g)','Plein de bons gras. <b>¼ d\'avocat</b> suffit souvent dans un bowl.'),
food(5,'parmesan','LE PARMESAN',118,'30 g, une petite poignée','Râpé très fin, <b>15 g</b> donnent autant de goût.'),
food(6,'granola','LE GRANOLA',283,'Un bol de 60 g, sans le lait','<b>Pèse ta portion une fois</b> : tu sauras à quoi elle ressemble.'),
food(7,'amandes','LES AMANDES',174,'Une poignée (30 g)','Un super snack… <b>une poignée, pas le paquet.</b>'),
page(``,`<div class="k">LE PIÈGE</div><div class="p">8/9</div>
<div style="position:absolute;left:72px;right:72px;top:150px;font-weight:900;font-size:92px;line-height:.95;letter-spacing:-3px">4 EXTRAS « SAINS »<br><span style="color:#f1d7a4">ET TON DÉFICIT<br>S'ENVOLE.</span></div>
<div style="position:absolute;left:72px;right:72px;top:530px;font-size:30px;font-weight:500;color:#f6efe3">Exemple : pour perdre du poids, tu vises <b style="color:#fff">−500 kcal</b> par jour.</div>
<div style="position:absolute;left:100px;top:640px;width:880px;height:260px">
 <div style="position:absolute;left:0;top:0;width:676.9230769230769px;height:120px;border:3px dashed #f1d7a4;border-radius:12px;color:#f1d7a4;font-weight:800;font-size:34px;display:flex;align-items:center;padding-left:28px">Ton déficit visé : −500 kcal</div>
 <div style="position:absolute;left:0;top:150px;width:880px;height:120px"><div style="position:absolute;left:0px;top:0;width:157.1076923076923px;height:120px;background:#d9a94f;border-radius:10px;color:#1f1a14;font-weight:800;font-size:24px;padding:14px 12px;line-height:1.1">Huile<br><span style="font-size:30px">119</span></div><div style="position:absolute;left:161.1076923076923px;top:0;width:212.61538461538464px;height:120px;background:#8fa35a;border-radius:10px;color:#1f1a14;font-weight:800;font-size:24px;padding:14px 12px;line-height:1.1">½ avocat<br><span style="font-size:30px">160</span></div><div style="position:absolute;left:377.723076923077px;top:0;width:155.75384615384615px;height:120px;background:#e8d6a8;border-radius:10px;color:#1f1a14;font-weight:800;font-size:24px;padding:14px 12px;line-height:1.1">Parmesan<br><span style="font-size:30px">118</span></div><div style="position:absolute;left:537.4769230769232px;top:0;width:231.56923076923078px;height:120px;background:#c47a4a;border-radius:10px;color:#1f1a14;font-weight:800;font-size:24px;padding:14px 12px;line-height:1.1">Amandes<br><span style="font-size:30px">174</span></div></div>
</div>
<div style="position:absolute;left:776.9230769230769px;top:620px;width:4px;height:320px;background:#f1d7a4"></div>
<div style="position:absolute;left:72px;right:72px;top:990px;font-size:40px;font-weight:600;line-height:1.3">Extras : <b>+571 kcal</b> → bilan du jour : <b style="color:#f1d7a4">+71 kcal.</b><div style="font-size:30px;font-weight:500;color:#f6efe3;margin-top:12px">Ton déficit est effacé, sans un seul « aliment interdit ».</div></div>
<img class="l" src="${LOGO}">`),
page(``,`<div class="k">À RETENIR</div><div class="p">9/9</div>
<div style="position:absolute;left:72px;top:150px;font-weight:900;font-size:96px;line-height:.95;letter-spacing:-3px">3 RÉFLEXES.</div>
<div style="position:absolute;left:72px;right:72px;top:330px;font-size:40px;line-height:1.3;font-weight:600">
<div style="margin-bottom:38px"><span style="color:#f1d7a4;font-weight:800">01</span>&nbsp; Pèse une fois pour <b>apprendre à voir</b> une portion</div>
<div style="margin-bottom:38px"><span style="color:#f1d7a4;font-weight:800">02</span>&nbsp; Les matières grasses <b>à la cuillère</b>, jamais « à l'œil »</div>
<div><span style="color:#f1d7a4;font-weight:800">03</span>&nbsp; <b>Lis les étiquettes</b> : les kcal sont pour 100 g, pas pour le paquet</div></div>
<div style="position:absolute;left:72px;right:72px;top:930px;padding-top:34px;border-top:2px solid rgba(241,215,164,.4);font-weight:800;font-size:46px">Enregistre ce post 📌<div style="font-weight:500;font-size:28px;color:#f6efe3;margin-top:10px">Chez Chef2Box, chaque portion est pesée en cuisine.</div></div>
<div style="position:absolute;left:72px;right:240px;bottom:66px;font-size:19px;line-height:1.4;opacity:.6">Sources : USDA FoodData Central (valeurs pour 100 g : huile d'olive 884 kcal · avocat 160 · parmesan 392 · granola 471 · amandes 579). Valeurs arrondies.</div>
<img class="l" src="${LOGO}">`),
];
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1080,height:1350}});
for(let i=0;i<S.length;i++){await p.setContent(S[i],{waitUntil:'networkidle'});await p.waitForSelector('body[data-ok]');await p.screenshot({path:`slide-${i+1}.jpg`,type:'jpeg',quality:92})}await b.close()})();
