const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const D = __dirname;
const b64 = f => 'data:image/png;base64,' + fs.readFileSync(path.join(D, f)).toString('base64');
const LOGO = b64('logo-creme.png'), MASC = b64('mascotte-creme.png');
const size = f => { const b = fs.readFileSync(path.join(D, f)); return [b.readUInt32BE(16), b.readUInt32BE(20)]; };

const S = [
 { f:'melt', n:1, bg:'#c4876a', t:['MELT AU BŒUF','EFFILOCHÉ'], w:600, left:-40, bottom:1350, foot:'Portions adaptées à tes besoins',
   L:[['r',560,'Pickles','maison',.42,.3],['r',740,'Bœuf','effiloché',.72,.36],['r',920,'Cheddar','fondant',.84,.46],['r',1080,'Pain','toasté',.85,.62]] },
 { f:'saumonbowl', n:2, bg:'#8d9f88', t:['BOWL SAUMON','ŒUF MOLLET'], w:640, cx:540, bottom:1350, foot:'Valeurs pour cette portion',
   L:[['l',560,'Énergie','720 kcal',.25,.28],['r',820,'Protéines','42 g',.82,.45],['l',820,'Glucides','58 g',.28,.58],['r',560,'Lipides','34 g',.62,.33]] },
 { f:'quesa', n:3, bg:'#c6a066', t:['QUESADILLAS','& PATATE DOUCE'], w:640, cx:500, top:600, foot:'Portions adaptées à tes besoins',
   L:[['r',560,'Quesadilla','bœuf & fromage',.62,.33],['l',600,'Sauce','avocat',.17,.4],['l',900,'Patate douce','rôtie',.2,.62],['r',1000,'Potatoes','maison',.45,.83]] },
 { f:'lasagne', n:4, bg:'#bd8e8a', t:['SOUPE DE','LASAGNE'], w:820, left:260, top:560, footL:1, foot:'Valeurs pour cette portion',
   L:[['l',600,'Glucides','80 g',.09,.3],['l',760,'Énergie','740 kcal',.45,.4],['l',920,'Lipides','26 g',.3,.52],['l',1080,'Protéines','46 g',.62,.68]] },
 { f:'linguine', n:5, bg:'#97986f', t:['LINGUINE','BURRATA'], w:640, cx:540, bottom:1350, foot:'Portions adaptées à tes besoins',
   L:[['r',560,'Poulet','grillé',.85,.3],['l',560,'Tomates','rôties',.17,.25],['r',840,'Burrata','crémeuse',.55,.43],['l',820,'Pesto','& pignons',.35,.34]] },
 { f:'bourgui', n:6, bg:'#8496a2', t:['BŒUF BOURGUIGNON','& PURÉE MAISON'], w:700, cx:540, bottom:1350, foot:'Valeurs pour cette portion',
   L:[['l',560,'Énergie','660 kcal',.3,.3],['r',560,'Protéines','50 g',.6,.26],['r',820,'Glucides','46 g',.78,.58],['l',820,'Lipides','30 g',.42,.68]] },
];

function html(s) {
  const [iw, ih] = size('w-' + s.f + '.png'); const h = s.w * ih / iw;
  const left = s.left ?? s.cx - s.w / 2; const top = s.top ?? s.bottom - h;
  const lab = s.L.map(([side, y, a, b, fx, fy]) => {
    const ax = left + fx * s.w, ay = top + fy * h;
    const x0 = side === 'l' ? 250 : 830;
    return { side, y, a, b, ax, ay, x0 };
  });
  const svg='';
  const txt = lab.map(l => `<div class="lab ${l.side}" data-ax="${l.ax}" data-ay="${l.ay}" style="top:${l.y - 44}px"><div class="a">${l.a}</div><div class="b">${l.b}</div></div>`).join('');
  return `<!doctype html><html><head><meta charset="utf-8">
<link href="https://fonts.googleapis.com/css2?family=Titan+One&family=DM+Sans:wght@500;700;800&display=block" rel="stylesheet">
<style>*{margin:0;padding:0;box-sizing:border-box}
body{width:1080px;height:1350px;overflow:hidden;background:${s.bg};position:relative;font-family:'DM Sans'}
.vig{position:absolute;inset:0;background:radial-gradient(ellipse at 50% 55%,rgba(255,255,255,.10),rgba(0,0,0,.16) 85%)}
.masc{position:absolute;width:1050px;left:120px;top:250px;opacity:.13;transform:rotate(-8deg)}
h1{position:absolute;top:58px;left:0;right:0;text-align:center;font-family:'Titan One';color:#fbf1df;line-height:.98;
   text-shadow:0 4px 0 rgba(0,0,0,.10),0 10px 30px rgba(0,0,0,.12)}
h1 span{display:inline-block;white-space:nowrap}
.tag{position:absolute;left:44px;top:${s.tagTop||350}px;font-weight:800;font-size:27px;line-height:1.15;letter-spacing:.5px}
.tag .g{color:#f6dca5}.tag .w{color:#fff}
.dish{position:absolute;left:${left}px;top:${top}px;width:${s.w}px;filter:drop-shadow(0 26px 30px rgba(0,0,0,.28))}
svg{position:absolute;inset:0}
.lab{position:absolute;width:max-content;max-width:240px;text-shadow:0 2px 10px rgba(0,0,0,.22)}
.lab.l{left:28px;text-align:left}.lab.r{right:28px;text-align:right}
.lab .a{color:#f6dca5;font-weight:700;font-size:25px}
.lab .b{color:#fff;font-weight:800;font-size:33px;line-height:1.08}
.foot{position:absolute;${s.footL?'left':'right'}:40px;bottom:34px;text-align:center;color:#fbf1df}
.foot .s{font-size:19px;font-weight:500;opacity:.95;margin-bottom:8px}
.foot img{width:150px;display:block;margin:0 auto}
.foot .m{font-size:15px;letter-spacing:6px;font-weight:700;margin-top:4px}
.grain{position:absolute;inset:0;opacity:.06;background-image:url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='200' height='200'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='.9'/></filter><rect width='100%' height='100%' filter='url(%23n)'/></svg>")}
</style></head><body>
<div class="vig"></div><img class="masc" src="${MASC}">
<h1>${s.t.map(x => `<span>${x}</span>`).join('<br>')}</h1>
<div class="tag"><span class="g">Vos plats préférés</span><br><span class="w">N°${s.n}</span></div>
<img class="dish" src="${b64('w-' + s.f + '.png')}">
<svg width="1080" height="1350">${svg}</svg>${txt}
<div class="foot"><div class="s">${s.foot}</div><img src="${LOGO}"><div class="m">MARRAKECH</div></div>
<div class="grain"></div>
<script>document.fonts.ready.then(()=>{for(const sp of document.querySelectorAll('h1 span')){let fs=138;sp.style.fontSize=fs+'px';while(sp.offsetWidth>990&&fs>40){fs-=2;sp.style.fontSize=fs+'px'}}
const h=document.querySelector('h1');document.querySelector('.tag').style.top=(h.offsetTop+h.offsetHeight+18)+'px';const NS='http://www.w3.org/2000/svg',sv=document.querySelector('svg');
for(const l of document.querySelectorAll('.lab')){const r=l.getBoundingClientRect(),ax=+l.dataset.ax,ay=+l.dataset.ay;
 const x0=l.classList.contains('l')?r.right+14:r.left-14,y0=r.top+r.height*.62;
 const mk=(t,a)=>{const e=document.createElementNS(NS,t);for(const k in a)e.setAttribute(k,a[k]);sv.appendChild(e)};
 mk('line',{x1:x0,y1:y0,x2:ax,y2:ay,stroke:'#f3d79d','stroke-width':2.5});mk('circle',{cx:x0,cy:y0,r:4,fill:'#f3d79d'});
 mk('circle',{cx:ax,cy:ay,r:9,fill:'#f3d79d',stroke:'#fff8ea','stroke-width':3})}
document.body.dataset.ok=1})</script>
</body></html>`;
}
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1080, height: 1350 } });
  const out = process.argv[2] || D;
  for (const s of S) {
    await p.setContent(html(s), { waitUntil: 'networkidle' }); await p.waitForSelector('body[data-ok]');
    await p.screenshot({ path: path.join(out, `vos-plats-preferes-${s.n}-${s.f}.jpg`), type: 'jpeg', quality: 92 });
  }
  await b.close();
})();
