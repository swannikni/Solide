// Image du menu de la semaine (1080×1920), style des menus Chef2Box.
const { chromium } = require('playwright');
const path = require('path');
const LOGO = 'data:image/png;base64,' + require('fs').readFileSync(path.resolve(__dirname, 'logo.png')).toString('base64');
const S = {
  '2027-01-04': ['DU 4 AU 8 JANVIER', [
    ['LUNDI', ['Beef & Cheese Quesadillas', 'Tortillas garnies de bœuf haché épicé & fromage fondant.'],
              ['Mediterranean Salmon Bowl', 'Saumon rôti, œuf mollet, quinoa, patate douce, avocat, feta & vinaigrette citronnée aux herbes.']],
    ['MARDI', ['Coconut Dhal & Grilled Chicken', 'Dhal de lentilles corail au lait de coco & brochettes de poulet mariné.'],
              ['Honey Sweet Potato & Beef Meatballs', 'Patates douces rôties au miel, feta rôtie aux herbes, noix, herbes fraîches & boulettes de bœuf aux épices.']],
    ['MERCREDI', ['Slow Cooked Beef & Fresh Pasta', 'Bœuf longuement mijoté, carottes, champignons & pâtes fraîches.'],
                 ['Mediterranean Chicken Bowl', 'Poulet grillé, riz noir, légumes rôtis, houmous maison & sauce crémeuse au yaourt.']],
    ['JEUDI', ['Homemade Cordon Bleu', 'Cordon bleu maison, purée de pommes de terre onctueuse & salade à l’ail.'],
              ['Asian Shrimp Udon', 'Nouilles udon sautées aux crevettes, légumes croquants & sauce asiatique au soja, gingembre et sésame.']],
    ['VENDREDI', ['Italian Lasagna Soup', 'Bœuf mijoté à la tomate, petits légumes, pâtes façon lasagne, ricotta crémeuse & parmesan.'],
                 ['Niçoise Salad', 'Thon, œuf mollet, pommes de terre grenaille, haricots verts, tomates cerises, olives & vinaigrette maison.']],
  ]],
  '2027-01-11': ['DU 11 AU 15 JANVIER', [
    ['LUNDI', ['Creamy Chicken Orzo', 'Orzo crémeux, poulet grillé, tomates séchées, épinards & parmesan.'],
              ['Shrimp & Avocado Bowl', 'Crevettes marinées au citron vert, quinoa, salsa de mangue, avocat & vinaigrette aux herbes fraîches.']],
    ['MARDI', ['Mexican Beef Burrito', 'Patate douce rôtie, haricots rouges, bœuf haché, cheddar & guacamole maison.'],
              ['Chicken Shawarma Bowl', 'Poulet mariné aux épices orientales, riz jaune parfumé, crudités, pickles d’oignons & sauce blanche maison.']],
    ['MERCREDI', ['Köfte & Pilaf Rice', 'Köfte de bœuf aux épices orientales, riz pilaf parfumé & salade fattouche aux herbes fraîches.'],
                 ['Spicy Tuna Pasta Salad', 'Pâtes, crème de thon légèrement épicée, tomates cerises, concombre, avocat & oignons rouges.']],
    ['JEUDI', ['Honey Sriracha Chicken Bagel', 'Bagel au sésame, poulet croustillant laqué au miel et à la sriracha, chou rouge & pickles de concombre, accompagné de frites de patates douces.'],
              ['Teriyaki Salmon Bowl', 'Saumon laqué façon teriyaki, riz, brocolis, edamame & graines de sésame.']],
    ['VENDREDI', ['Italian Beef & Parmesan Gnocchi', 'Gnocchis fondants, boulettes de bœuf, sauce tomate mijotée, burrata & basilic frais.'],
                 ['Greek Chicken', 'Poulet mariné aux herbes méditerranéennes, boulgour citronné, courgettes rôties, feta & tzatziki maison.']],
  ]],
};
const html = (titre, jours) => `<!doctype html><html><head><meta charset="utf-8">
<link href="https://fonts.googleapis.com/css2?family=Montserrat:wght@700;800;900&family=Open+Sans:wght@500&display=swap" rel="stylesheet">
<style>
*{margin:0;padding:0;box-sizing:border-box}
body{width:1080px;height:1920px;background:#fcf3e8;font-family:Montserrat,sans-serif;color:#173a2e;padding:60px 96px 0;position:relative}
.logo{display:block;width:130px;margin:0 auto 16px}
h1{text-align:center;font-weight:900;font-size:46px;letter-spacing:1px;line-height:1}
.dates{text-align:center;font-weight:700;font-size:27px;letter-spacing:3px;margin:12px 0 30px}
.jour{border-bottom:2px solid #e3c79d;padding:0 0 12px;margin-bottom:14px}
.jour.fin{border:0}
.j{color:#c98f3b;font-weight:900;font-size:38px;letter-spacing:.5px;margin-bottom:6px}
.l{display:flex;gap:28px;margin-bottom:10px;align-items:flex-start}
.p{flex-shrink:0;width:128px;height:42px;border-radius:21px;background:#bfdcbf;color:#173a2e;font-weight:800;font-size:19px;letter-spacing:1.5px;
 display:flex;align-items:center;justify-content:center;margin-top:2px}
.n{font-weight:900;font-size:35px;line-height:1.1}
.d{font-family:'Open Sans',sans-serif;font-weight:500;font-size:22.5px;line-height:1.25;margin-top:3px}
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
