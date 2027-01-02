// Image du menu de la semaine (1080×1920), style des menus Chef2Box.
const { chromium } = require('playwright');
const path = require('path');
const LOGO = 'data:image/png;base64,' + require('fs').readFileSync(path.resolve(__dirname, 'logo.png')).toString('base64');
const S = {
  '2027-01-04': ['DU 4 AU 8 JANVIER', [
    ['LUNDI', ['Beef & Cheese Quesadillas', 'Tortillas grillées, bœuf haché épicé, cheddar fondant, crudités & sauce maison.'],
              ['Mediterranean Salmon Bowl', 'Saumon, riz, légumes rôtis, concombre, feta & sauce yaourt citronnée.']],
    ['MARDI', ['Coconut Dhal & Grilled Chicken', 'Dhal de lentilles corail au lait de coco, poulet grillé & riz basmati.'],
              ['Honey Sweet Potato & Beef Meatballs', 'Boulettes de bœuf, patate douce rôtie au miel & légumes verts.']],
    ['MERCREDI', ['Slow Cooked Beef & Fresh Pasta', 'Bœuf mijoté longuement, pâtes fraîches & parmesan.'],
                 ['Mediterranean Chicken Bowl', 'Poulet grillé, légumes rôtis, taboulé, houmous & tzatziki maison.']],
    ['JEUDI', ['Homemade Cordon Bleu', 'Cordon bleu maison pané au fromage fondant, purée & légumes.'],
              ['Asian Shrimp Udon', 'Nouilles udon, crevettes, légumes croquants & sauce soja-sésame.']],
    ['VENDREDI', ['Italian Lasagna Soup', 'Soupe tomatée au bœuf, pâtes à lasagne, ricotta & basilic.'],
                 ['Niçoise Salad', 'Thon, œuf, haricots verts, pommes de terre, tomates & olives.']],
  ]],
  '2027-01-11': ['DU 11 AU 15 JANVIER', [
    ['LUNDI', ['Creamy Chicken Orzo', 'Orzo crémeux, poulet, épinards & parmesan.'],
              ['Shrimp & Avocado Bowl', 'Crevettes, avocat, riz, crudités & sauce citronnée.']],
    ['MARDI', ['Mexican Beef Burrito', 'Tortilla garnie de bœuf épicé, riz, haricots rouges, cheddar & salsa.'],
              ['Chicken Shawarma Bowl', 'Poulet mariné façon shawarma, riz, crudités & sauce à l’ail.']],
    ['MERCREDI', ['Köfte & Pilaf Rice', 'Köfte de bœuf aux épices, riz pilaf & sauce yaourt.'],
                 ['Spicy Tuna Pasta Salad', 'Salade de pâtes au thon, sauce relevée & légumes croquants.']],
    ['JEUDI', ['Honey Sriracha Chicken Bagel', 'Bagel, poulet au miel-sriracha, crudités & sauce crémeuse.'],
              ['Teriyaki Salmon Bowl', 'Saumon laqué teriyaki, riz, edamame, légumes & sésame.']],
    ['VENDREDI', ['Italian Beef & Parmesan Gnocchi', 'Gnocchis, sauce tomate au bœuf mijoté & parmesan.'],
                 ['Greek Chicken', 'Poulet mariné citron-origan, salade grecque, feta & tzatziki.']],
  ]],
};
const html = (titre, jours) => `<!doctype html><html><head><meta charset="utf-8">
<link href="https://fonts.googleapis.com/css2?family=Montserrat:wght@700;800;900&family=Open+Sans:wght@500&display=swap" rel="stylesheet">
<style>
*{margin:0;padding:0;box-sizing:border-box}
body{width:1080px;height:1920px;background:#fcf3e8;font-family:Montserrat,sans-serif;color:#173a2e;padding:70px 96px 0;position:relative}
.logo{display:block;width:130px;margin:0 auto 16px}
h1{text-align:center;font-weight:900;font-size:46px;letter-spacing:1px;line-height:1}
.dates{text-align:center;font-weight:700;font-size:27px;letter-spacing:3px;margin:12px 0 30px}
.jour{border-bottom:2px solid #e3c79d;padding:0 0 16px;margin-bottom:18px}
.jour.fin{border:0}
.j{color:#c98f3b;font-weight:900;font-size:38px;letter-spacing:.5px;margin-bottom:8px}
.l{display:flex;gap:28px;margin-bottom:12px;align-items:flex-start}
.p{flex-shrink:0;width:128px;height:42px;border-radius:21px;background:#bfdcbf;color:#173a2e;font-weight:800;font-size:19px;letter-spacing:1.5px;
 display:flex;align-items:center;justify-content:center;margin-top:2px}
.n{font-weight:900;font-size:35px;line-height:1.1}
.d{font-family:'Open Sans',sans-serif;font-weight:500;font-size:23px;line-height:1.28;margin-top:3px}
.pied{position:absolute;left:96px;right:96px;bottom:70px;display:flex;align-items:center;gap:26px;font-family:'Open Sans',sans-serif;font-weight:700;font-size:28px;white-space:nowrap}
.pied i{flex:1;height:2px;background:#e3c79d}
</style></head><body>
<img class="logo" src="${LOGO}">
<h1>LE MENU</h1><div class="dates">${titre}</div>
${jours.map(([j,a,b],i)=>`<div class="jour${i===jours.length-1?' fin':''}"><div class="j">${j}</div>
${[a,b].map((x,k)=>`<div class="l"><div class="p">REPAS ${k+1}</div><div><div class="n">${x[0]}</div><div class="d">${x[1]}</div></div></div>`).join('')}</div>`).join('')}
<div class="pied"><i></i>@chef2box_ &nbsp;•&nbsp; +212 660 831 640<i></i></div>
</body></html>`;
(async () => {
  const b = await chromium.launch(); const pg = await b.newPage({ viewport: { width: 1080, height: 1920 } });
  for (const [lundi, [titre, jours]] of Object.entries(S)) {
    await pg.setContent(html(titre, jours), { waitUntil: 'networkidle' });
    await pg.evaluate(() => document.fonts.ready);
    const h = await pg.evaluate(() => document.querySelector('.jour.fin').getBoundingClientRect().bottom);
    console.log(lundi, 'bas du contenu', Math.round(h));
    await pg.screenshot({ path: path.resolve(__dirname, `../menu-${lundi}.jpg`), type: 'jpeg', quality: 90 });
  }
  await b.close();
})();
