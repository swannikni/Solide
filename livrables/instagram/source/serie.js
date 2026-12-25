const { chromium } = require('playwright');
const fs = require('fs');
const D = __dirname;
const b64 = f => fs.readFileSync(D + '/' + f).toString('base64');
const logo = fs.readFileSync(D + '/logo.b64', 'utf8');
const bol = n => `data:image/png;base64,${b64('bol-' + n + '.png')}`;
const W = 1080, H = 1440;
const SABLE = '#d7bfae', VERT = '#1c2e1e', OR = '#b9852c';

const base = (inner, extra = '', bg = SABLE) => `<!doctype html><html><head><meta charset="utf-8">
<link href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,500;0,600;1,500&family=DM+Sans:wght@400;500;700&family=DM+Serif+Display:ital@0;1&display=swap" rel="stylesheet">
<style>
*{margin:0;box-sizing:border-box}
body{width:${W}px;height:${H}px;background:${bg};position:relative;overflow:hidden;font-family:'DM Sans',sans-serif;color:${VERT}}
body:before{content:"";position:absolute;inset:0;opacity:.18;pointer-events:none;z-index:5;
 background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='220' height='220'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='2'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)' opacity='.5'/%3E%3C/svg%3E")}
.bol{position:absolute;border-radius:50%;filter:drop-shadow(0 26px 30px rgba(80,50,30,.28)) drop-shadow(0 4px 6px rgba(80,50,30,.18))}
.an{position:absolute;font-family:'Cormorant Garamond',serif;font-weight:500;color:#fff;font-size:38px;line-height:1.05;text-align:center;text-shadow:0 1px 2px rgba(90,60,40,.15)}
svg.fl{position:absolute;inset:0;width:${W}px;height:${H}px;z-index:2}
.serif{font-family:'DM Serif Display',serif;font-weight:400}
.logo{position:absolute;left:50%;transform:translateX(-50%);width:118px;opacity:.95}
.k{font-weight:700;letter-spacing:7px;text-transform:uppercase;font-size:22px}
${extra}
</style></head><body>${inner}</body></html>`;

// flèche courbe fine du label (x1,y1) vers la cible (x2,y2)
function fleche([x1, y1, x2, y2, c = 0.25]) {
  const mx = (x1 + x2) / 2, my = (y1 + y2) / 2, dx = x2 - x1, dy = y2 - y1;
  const cx = mx - dy * c, cy = my + dx * c;
  const a = Math.atan2(y2 - cy, x2 - cx), L = 14;
  const p1 = [x2 - L * Math.cos(a - 0.45), y2 - L * Math.sin(a - 0.45)], p2 = [x2 - L * Math.cos(a + 0.45), y2 - L * Math.sin(a + 0.45)];
  return `<path d="M${x1},${y1} Q${cx},${cy} ${x2},${y2}" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round"/>
  <path d="M${p1} L${x2},${y2} L${p2}" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>`;
}
const annoter = (labels) => `<svg class="fl">${labels.map(l => fleche(l.f)).join('')}</svg>` +
  labels.map(l => `<div class="an" style="left:${l.x}px;top:${l.y}px;width:${l.w || 300}px;margin-left:-${(l.w || 300) / 2}px">${l.t}</div>`).join('');

const visuels = {};

// 1. Bol crevettes annoté (même codes que les posts snacks)
visuels['1-crevettes-mangue'] = () => base(`
<img class="bol" src="${bol('crevettes-mangue')}" style="left:${(W-760)/2}px;top:330px;width:760px">
<div style="position:absolute;top:86px;width:100%;text-align:center">
 <div class="k" style="color:#fff">Fait maison à Marrakech</div>
 <div class="serif" style="font-size:76px;line-height:1;margin-top:18px">Shrimp Mango Bowl</div>
</div>
${annoter([
 {t:'crevettes<br>sautées', x:880, y:300, f:[880,388,770,520,-.3]},
 {t:'citron vert', x:250, y:1150, w:260, f:[250,1145,505,775,.22]},
 {t:'salsa mangue,<br>avocat &amp; tomate', x:185, y:300, f:[185,390,330,560,.3]},
 {t:'riz basmati', x:880, y:1165, f:[880,1160,610,975,.25]},
])}
<img class="logo" src="data:image/png;base64,${logo}" style="bottom:52px;width:96px">`);

// 2. Poulet croustillant annoté
visuels['2-poulet-croustillant'] = () => base(`
<img class="bol" src="${bol('poulet-croustillant')}" style="left:${(W-760)/2}px;top:330px;width:760px">
<div style="position:absolute;top:86px;width:100%;text-align:center">
 <div class="k" style="color:#fff">Fait maison à Marrakech</div>
 <div class="serif" style="font-size:76px;line-height:1;margin-top:18px">Crispy Chicken Bowl</div>
</div>
${annoter([
 {t:'poulet pané<br>croustillant', x:880, y:300, f:[880,388,700,500,-.3]},
 {t:'riz sauté<br>aux oignons nouveaux', x:190, y:300, w:330, f:[190,390,285,850,.18]},
 {t:'œuf au plat', x:200, y:1150, f:[200,1145,400,960,.25]},
 {t:'citron', x:890, y:1110, w:200, f:[890,1105,770,900,.3]},
])}
<img class="logo" src="data:image/png;base64,${logo}" style="bottom:52px;width:96px">`);

// 3. Promesse : grande typo + bol coupé par le bord
visuels['3-dejeuner-sain'] = () => base(`
<img class="bol" src="${bol('poulet-courgettes')}" style="left:${W-640}px;top:${H-700}px;width:820px">
<div style="position:absolute;left:84px;top:120px;width:860px">
 <div class="k" style="color:#fff">Marrakech · livré chaque midi</div>
 <div class="serif" style="font-size:112px;line-height:.98;margin-top:34px">Ton déjeuner<br>sain, <em style="color:#fff">sans</em><br><em style="color:#fff">cuisiner.</em></div>
 <div style="font-size:31px;line-height:1.45;margin-top:40px;max-width:470px;color:#3d3027">Des produits frais et variés, cuisinés chaque matin. Toi, tu ouvres ta box à midi.</div>
 <div style="margin-top:46px;display:inline-block;background:${VERT};color:#fff;border-radius:999px;padding:20px 34px;font-size:26px;font-weight:700">Dès 1 repas · sans engagement</div>
</div>
<img class="logo" src="data:image/png;base64,${logo}" style="left:84px;transform:none;bottom:70px;width:110px">`);

// 4. Comment ça marche
visuels['4-comment-ca-marche'] = () => base(`
<div style="position:absolute;top:110px;width:100%;text-align:center">
 <div class="k" style="color:#fff">Simple comme bonjour</div>
 <div class="serif" style="font-size:92px;line-height:1;margin-top:22px">Comment ça marche</div>
</div>
${[
 ['1','Tu choisis tes repas','Sur ton lien perso, la veille avant 22 h. Un seul repas ou toute la semaine.','linguine-boulettes'],
 ['2','On cuisine le matin','Produits frais, fait maison, une cuisine saine et maîtrisée.','crevettes-mangue'],
 ['3','Tu reçois ta box','Livrée pour ton déjeuner, au bureau ou à la maison.','poulet-croustillant'],
].map(([n,t,d,b],i)=>`
<div style="position:absolute;left:84px;right:84px;top:${370+i*320}px;height:280px;background:rgba(255,255,255,.38);border-radius:36px;display:flex;align-items:center;padding:0 44px;gap:36px">
 <img src="${bol(b)}" style="width:200px;height:200px;border-radius:50%;filter:drop-shadow(0 12px 14px rgba(80,50,30,.25));flex:none">
 <div>
  <div class="serif" style="font-size:30px;color:${OR}">Étape ${n}</div>
  <div class="serif" style="font-size:52px;line-height:1.05;margin-top:4px">${t}</div>
  <div style="font-size:26px;line-height:1.4;margin-top:12px;color:#4a3b31">${d}</div>
 </div>
</div>`).join('')}
<div style="position:absolute;bottom:62px;width:100%;text-align:center;font-size:27px;font-weight:700;color:${VERT}">Commande via le lien en bio ↗</div>`);

// 5. Mosaïque variété
visuels['5-chaque-semaine'] = () => base(`
<img class="bol" src="${bol('keftas')}" style="left:-150px;top:-190px;width:640px">
<img class="bol" src="${bol('linguine-boulettes')}" style="left:640px;top:40px;width:520px">
<img class="bol" src="${bol('poulet-courgettes')}" style="left:-110px;top:${H-560}px;width:600px">
<img class="bol" src="${bol('poulet-croustillant')}" style="left:620px;top:${H-520}px;width:560px">
<div style="position:absolute;left:0;right:0;top:560px;text-align:center;z-index:3">
 <div style="display:inline-block;background:${VERT};color:#fff;border-radius:40px;padding:46px 66px;box-shadow:0 20px 40px rgba(28,46,30,.25)">
  <div class="k" style="color:#e8c98f;font-size:20px">Chef2Box</div>
  <div class="serif" style="font-size:72px;line-height:1.02;margin-top:14px">Un nouveau menu<br><em style="color:#e8c98f">chaque semaine.</em></div>
  <div style="font-size:26px;margin-top:20px;opacity:.85">Bowls, pâtes, saveurs du monde : tu ne te lasses jamais.</div>
 </div>
</div>`);

// 6. Reprise 4 janvier
visuels['6-reprise-4-janvier'] = () => base(`
<img class="bol" src="${bol('keftas')}" style="left:${(W-760)/2}px;top:${H-560}px;width:760px">
<div style="position:absolute;top:130px;width:100%;text-align:center">
 <img src="data:image/png;base64,${logo}" style="width:150px">
 <div class="k" style="color:#fff;margin-top:50px">On rallume les fourneaux</div>
 <div class="serif" style="font-size:112px;line-height:.98;margin-top:26px">De retour<br><em style="color:#fff">lundi 4 janvier</em></div>
 <div style="font-size:31px;line-height:1.45;margin:36px auto 0;max-width:720px;color:#3d3027">Les commandes sont ouvertes : choisis tes repas de la semaine dès maintenant.</div>
</div>`);

(async () => {
  const only = process.argv[2];
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: W, height: H } });
  for (const [n, f] of Object.entries(visuels)) {
    if (only && !n.startsWith(only)) continue;
    await p.setContent(f(), { waitUntil: 'networkidle' }); await p.waitForTimeout(300);
    await p.screenshot({ path: `${D}/out-${n}.jpg`, type: 'jpeg', quality: 93 });
    console.log(n);
  }
  await b.close();
})();
