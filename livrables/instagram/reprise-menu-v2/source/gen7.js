// Carrousel « menu de la reprise », version lumineuse (crème + photos), 1080×1350.
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const P = '/home/user/Solide/livrables/instagram/photos/', SITE = '/home/user/Solide/livrables/chef2box-site/images/';
const img = (f) => 'data:image/' + (f.endsWith('.webp') ? 'webp' : f.endsWith('.png') ? 'png' : 'jpeg') + ';base64,' + fs.readFileSync(f).toString('base64');
const LOGO = img('/home/user/Solide/public/logo-fiche.png');
const ph = {
  crevettes: img(P + '02-crevettes-salsa-mangue.jpg'), nicoise: img(P + '03-salade-nicoise-thon.jpg'),
  orzo: img(P + '11-poulet-orzo-mais-avocat.jpg'), fin: img(P + (process.env.FIN || '36-box-etiquettes-bowl-falafel.jpg')), shawarma: img(P + '15-poulet-riz-jaune-sauce-blanche.jpg'),
  dhal: img(P + '25-brochette-poulet-dahl-lentilles.jpg'), cordon: img(P + '28-cordon-bleu-pommes-de-terre-epinards.jpg'),
  saumon: img(P + '31-bowl-saumon-quinoa-avocat-patate-douce.jpg'),
  lasagne: img(SITE + 'plat-soupe-lasagne.webp'), quesa: img(SITE + 'plat-quesadillas.webp'),
};
const N = 6;
const css = `*{margin:0;padding:0;box-sizing:border-box}
body{width:1080px;height:1350px;overflow:hidden;position:relative;background:#fcf3e8;color:#173a2e;font-family:Montserrat,sans-serif}
.num{position:absolute;right:64px;top:60px;font-weight:800;font-size:24px;letter-spacing:2px;color:#c98f3b;z-index:5}
.logo{position:absolute;width:118px;z-index:5}
.pill{display:inline-block;background:#173a2e;color:#fcf3e8;font-weight:800;font-size:24px;letter-spacing:3px;padding:12px 26px;border-radius:40px}
.pill.or{background:#c98f3b;color:#fff}
h1{font-weight:900;letter-spacing:-2px;line-height:.98}
.or{color:#c98f3b}
.ph{background-size:cover;background-position:center;border-radius:28px;position:relative;overflow:hidden;box-shadow:0 14px 30px rgba(23,58,46,.18)}
.ph span{position:absolute;left:0;right:0;bottom:0;padding:46px 20px 16px;color:#fff;font-weight:800;font-size:24px;line-height:1.15;background:linear-gradient(transparent,rgba(10,20,14,.78))}
.jour{display:grid;grid-template-columns:200px 1fr;gap:18px;padding:25px 0;border-bottom:2px solid #ecd9bc;align-items:center}
.jour:last-child{border:0}
.jour b{font-weight:900;font-size:32px;color:#c98f3b;letter-spacing:.5px}
.plat{display:flex;align-items:center;gap:14px;font-weight:800;font-size:31px;line-height:1.15;margin:5px 0}
.plat i{flex-shrink:0;font-style:normal;font-size:19px;font-weight:800;letter-spacing:1px;padding:6px 12px;border-radius:20px}
.c{background:#f6dfba;color:#8a5a12}.f{background:#d6e8ee;color:#2d5f78}`;
const page = (n, corps) => `<!doctype html><html><head><meta charset="utf-8">
<link href="https://fonts.googleapis.com/css2?family=Montserrat:wght@600;700;800;900&display=swap" rel="stylesheet"><style>${css}</style></head>
<body><div class="num">${n}/${N}</div>${corps}</body></html>`;

const semaine = (n, titre, dates, photos, jours) => page(n, `
<div style="position:absolute;left:64px;top:54px"><span class="pill">${titre}</span></div>
<h1 style="position:absolute;left:64px;top:128px;font-size:76px">${dates}</h1>
<div style="position:absolute;left:64px;right:64px;top:236px;display:grid;grid-template-columns:repeat(${photos.length},1fr);gap:18px">
${photos.map(([p, t]) => `<div class="ph" style="height:300px;background-image:url(${p})"><span>${t}</span></div>`).join('')}</div>
<div style="position:absolute;left:64px;right:64px;top:574px">
${jours.map(([j, a, b]) => `<div class="jour"><b>${j}</b><div><div class="plat"><i class="c">1 🔥</i>${a}</div><div class="plat"><i class="f">2 ❄️</i>${b}</div></div></div>`).join('')}</div>`);

const S = [
  // 1. Couverture
  page(1, `<div class="ph" style="position:absolute;left:0;right:0;top:0;height:930px;border-radius:0;box-shadow:none;background-image:url(${ph.saumon});background-size:1084px auto;background-position:center -221px"></div>
  <div style="position:absolute;left:64px;top:872px"><span class="pill or">LE MENU DE LA REPRISE · DÈS LUNDI 4 JANV.</span></div>
  <h1 style="position:absolute;left:64px;top:968px;font-size:94px">20 PLATS.<br>2 SEMAINES.<br><span class="or">ZÉRO CUISINE.</span></h1>
  <div style="position:absolute;right:64px;bottom:52px;font-weight:800;font-size:26px">Swipe →</div>`),
  // 2. Semaine 1
  semaine(2, 'SEMAINE 1', '4 → 8 JANVIER', [[ph.dhal, 'Coconut Dhal & Grilled Chicken'], [ph.cordon, 'Homemade Cordon Bleu'], [ph.nicoise, 'Niçoise Salad']], [
    ['LUNDI', 'Beef & Cheese Quesadillas', 'Mediterranean Salmon Bowl'],
    ['MARDI', 'Coconut Dhal & Grilled Chicken', 'Honey Sweet Potato & Beef Meatballs'],
    ['MERCREDI', 'Slow Cooked Beef & Fresh Pasta', 'Mediterranean Chicken Bowl'],
    ['JEUDI', 'Homemade Cordon Bleu', 'Asian Shrimp Udon'],
    ['VENDREDI', 'Italian Lasagna Soup', 'Niçoise Salad']]),
  // 3. Semaine 2
  semaine(3, 'SEMAINE 2', '11 → 15 JANVIER', [[ph.crevettes, 'Shrimp & Avocado Bowl'], [ph.shawarma, 'Chicken Shawarma Bowl']], [
    ['LUNDI', 'Creamy Chicken Orzo', 'Shrimp & Avocado Bowl'],
    ['MARDI', 'Mexican Beef Burrito', 'Chicken Shawarma Bowl'],
    ['MERCREDI', 'Köfte & Pilaf Rice', 'Spicy Tuna Pasta Salad'],
    ['JEUDI', 'Honey Sriracha Chicken Bagel', 'Teriyaki Salmon Bowl'],
    ['VENDREDI', 'Italian Beef & Parmesan Gnocchi', 'Greek Chicken']]),
  // 4. Galerie
  page(4, `<h1 style="position:absolute;left:64px;top:70px;font-size:80px">TU COMMENCES<br><span class="or">PAR LEQUEL ?</span> 👀</h1>
  <div style="position:absolute;left:64px;right:64px;top:290px;bottom:64px;display:grid;grid-template-columns:1fr 1fr;grid-template-rows:1.15fr 1fr;gap:20px">
    <div class="ph" style="grid-column:span 2;background-image:url(${ph.quesa})"><span style="font-size:30px">Beef &amp; Cheese Quesadillas · lundi 4</span></div>
    <div class="ph" style="grid-column:span 2;background-image:url(${ph.lasagne})"><span style="font-size:30px">Italian Lasagna Soup · vendredi 8</span></div>
  </div>`),
  // 5. Comment ça marche : le bilan d'abord
  page(5, `<h1 style="position:absolute;left:64px;top:70px;font-size:80px">D'ABORD<br><span class="or">TON BILAN.</span></h1>
  <div style="position:absolute;left:64px;right:64px;top:300px;display:grid;gap:28px">
  ${[['📊', 'Ton bilan nutrition', 'En 2 min : on calcule tes besoins et la portion qui colle à ton objectif.', true],
     ['🗓️', 'Tu choisis tes jours', 'Repas 1 chaud, Repas 2 froid, ou les deux. Même 1 seul repas pour tester.'],
     ['🏷️', 'Cuisiné à ta portion', 'Pesé et étiqueté : calories et macros sur chaque boîte.'],
     ['🛵', 'Livré le midi à Marrakech', 'Sans engagement. Paiement à la livraison ou par virement.']]
    .map(([e, t, d, top], k) => `<div style="background:${top ? '#173a2e' : '#fff'};color:${top ? '#fcf3e8' : '#173a2e'};border-radius:28px;padding:${top ? '46px' : '36px'} 34px;display:flex;gap:24px;align-items:center;box-shadow:0 8px 22px rgba(23,58,46,${top ? '.25' : '.07'});position:relative">
      <div style="font-weight:900;font-size:30px;color:#c98f3b;width:34px;flex-shrink:0">${k + 1}</div>
      <div style="font-size:56px;width:76px;text-align:center;flex-shrink:0">${e}</div>
      <div><div style="font-weight:900;font-size:${top ? 40 : 35}px">${t}</div><div style="font-weight:600;font-size:26px;line-height:1.35;color:${top ? 'rgba(252,243,232,.85)' : '#4d5f56'};margin-top:6px">${d}</div></div>
      ${top ? '<span style="position:absolute;top:-16px;right:28px;background:#c98f3b;color:#fff;font-weight:900;font-size:20px;letter-spacing:2px;padding:7px 16px;border-radius:20px">GRATUIT</span>' : ''}</div>`).join('')}
  </div><img class="logo" src="${LOGO}" style="right:64px;bottom:52px;width:104px">`),
  // 6. Appel à l'action
  page(6, `<div class="ph" style="position:absolute;inset:0;border-radius:0;box-shadow:none;background-image:url(${ph.fin});background-position:center 75%"></div>
  <div style="position:absolute;inset:0;background:linear-gradient(180deg,rgba(252,243,232,.97) 0%,rgba(252,243,232,.93) 36%,rgba(252,243,232,0) 58%,rgba(10,20,14,0) 70%,rgba(10,20,14,.7) 100%)"></div>
  <h1 style="position:absolute;left:64px;top:90px;font-size:96px">COMMANDE<br>LA VEILLE<br><span class="or">AVANT 22 H.</span></h1>
  <div style="position:absolute;left:64px;top:420px;font-weight:700;font-size:32px;line-height:1.35">Livré le lendemain midi.<br>Dimanche 22 h pour lundi.</div>
  <div style="position:absolute;left:64px;right:64px;bottom:64px;display:flex;align-items:center;justify-content:space-between">
    <div style="background:#c98f3b;color:#fff;font-weight:900;font-size:34px;padding:26px 38px;border-radius:60px;box-shadow:0 12px 28px rgba(0,0,0,.3)">Ton bilan gratuit → lien en bio</div>
  </div>
  <img class="logo" src="${LOGO}" style="right:64px;top:64px;width:104px">`),
];
S[5] = S[5].replace('<div class="num">6/6</div>', '');
const OUT = path.resolve(__dirname, '..');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1080, height: 1350 } });
  for (let i = (process.env.SEULE ? 5 : 0); i < S.length; i++) {
    await p.setContent(S[i], { waitUntil: 'networkidle' }); await p.evaluate(() => document.fonts.ready);
    await p.screenshot({ path: (process.env.SORTIE || `${OUT}/slide-${i + 1}.jpg`), type: 'jpeg', quality: 92 });
  }
  await b.close();
})();
