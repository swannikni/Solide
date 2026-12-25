const { chromium } = require('playwright'); const fs=require('fs');
const C=[['livraison','<small>LA</small><br>LIVRAISON.'],['marrakech','<small>MADE IN</small><br>MARRAKECH.'],['menu','LE<br>MENU.'],['marche','COMMENT<br>ÇA MARCHE.'],['avis','VOS<br>AVIS.'],['cuisine','EN<br>CUISINE.'],['ambassadeurs','<small>LES</small><br>AMBASSADEURS.']];
const H=(k,t)=>`<!doctype html><html><head><meta charset="utf-8"><link href="https://fonts.googleapis.com/css2?family=Poppins:wght@800;900&display=block" rel="stylesheet">
<style>*{margin:0}body{width:1080px;height:1920px;background:url(data:image/jpeg;base64,${fs.readFileSync('bg-'+k+'.jpg').toString('base64')});display:flex;align-items:center;justify-content:center}
h1{font-family:Poppins;font-weight:900;color:#fff;text-align:center;font-size:${t.includes('AMBASS')?118:t.includes('<small>')?128:t.length>18?138:190}px;line-height:.9;letter-spacing:-4px;text-shadow:0 6px 30px rgba(0,0,0,.55),0 2px 6px rgba(0,0,0,.4)}h1 small{font-size:1.35em}</style></head>
<body><h1>${t}</h1><script>document.fonts.ready.then(()=>document.body.dataset.ok=1)</script></body></html>`;
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1080,height:1920}});
for(const [k,t] of C){await p.setContent(H(k,t),{waitUntil:'networkidle'});await p.waitForSelector('body[data-ok]');await p.screenshot({path:`couverture-${k}.jpg`,type:'jpeg',quality:92})}
// aperçu façon profil Instagram
const L=[['livraison','Livraison','🛵'],['marrakech','Marrakech','🌿'],['menu','Menu','🍽️'],['marche','Comment ça marche','📦'],['avis','Avis','💬'],['cuisine','En cuisine','👨‍🍳'],['ambassadeurs','Ambassadeurs','🤝']];
const img=k=>'data:image/jpeg;base64,'+fs.readFileSync('couverture-'+k+'.jpg').toString('base64');
await p.setViewportSize({width:1640,height:330});
await p.setContent(`<html><body style="margin:0;background:#fff;font-family:-apple-system,Helvetica;display:flex;gap:34px;justify-content:center;padding-top:40px">${L.map(([k,n,e])=>`<div style="text-align:center;width:170px"><div style="width:156px;height:156px;border-radius:50%;border:2px solid #dbdbdb;padding:5px;margin:auto"><div style="width:156px;height:156px;border-radius:50%;background:url(${img(k)}) center/cover"></div></div><div style="margin-top:12px;font-size:17px;font-weight:600">${e}</div><div style="font-size:14px;color:#555;margin-top:4px">${n}</div></div>`).join('')}</body></html>`,{waitUntil:'networkidle'});
await p.screenshot({path:'apercu-stories-a-la-une.jpg',type:'jpeg',quality:92});await b.close()})();
