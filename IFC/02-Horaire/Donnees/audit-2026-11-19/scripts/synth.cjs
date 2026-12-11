const fs=require('fs');const role=process.argv[2];const r=JSON.parse(fs.readFileSync('ec-'+role+'/rapport.json','utf8'));
console.log('== '+role+' : '+r.length+' captures');
const pb=r.filter(x=>x.nav!==true||x.erreursJS.length);if(pb.length)console.log('NAV/JS:',pb.map(x=>x.ecran+' '+x.format+' '+x.nav+' '+x.erreursJS.join(';')).join('\n'));
const groupe=(champ,f)=>{const c={};for(const x of r)if(f(x))(c[x.ecran]||=[]).push(x.format+(x.theme==='sombre'?'s':''));return c};
const show=(t,c)=>{const k=Object.keys(c);if(k.length){console.log('-- '+t);for(const e of k)console.log('  '+e+': '+c[e].join(' '))}};
show('DEBORDEMENT HORIZONTAL DE LA PAGE (>2px)',groupe(0,x=>x.debordePage>2));
show('ELEMENTS HORS ECRAN',groupe(0,x=>x.horsEcran.length));
show('TEXTE COUPE',groupe(0,x=>x.coupes.length));
show('CHEVAUCHEMENTS CLIQUABLES',groupe(0,x=>x.chevauchements.length));
// exemples
const ex=(champ)=>{const m=new Map();for(const x of r)for(const v of x[champ]){const k=x.ecran+' :: '+v.replace(/\[[-0-9→]+\]/,'').replace(/ \d+x\d+$/,'');if(!m.has(k))m.set(k,x.format)}return [...m].slice(0,40)};
for(const c of ['horsEcran','coupes','chevauchements']){const e=ex(c);if(e.length){console.log('-- exemples '+c);e.forEach(([k,f])=>console.log('  ['+f+'] '+k.slice(0,230)))}}
// petites cibles mobile
const mob=r.filter(x=>+x.format.split('x')[0]<500&&x.theme==='clair');console.log('-- cibles <24px (mobile clair) par ecran:',mob.map(x=>x.ecran+':'+x.nbPetitesCibles).join(' '));
const ce=new Map();for(const x of mob)for(const v of x.petitesCibles){const k=v.replace(/«.*»/,'').trim();ce.set(k,(ce.get(k)||0)+1)}console.log('   types:',[...ce].sort((a,b)=>b[1]-a[1]).slice(0,15).map(([k,n])=>k+' x'+n).join(' | '));
// axe
const ax=new Map();for(const x of r)for(const v of (x.axe||[])){const k=v.id;const o=ax.get(k)||{n:0,ecrans:new Set(),aide:v.aide,impact:v.impact,ex:[]};o.n+=v.nb;o.ecrans.add(x.ecran+(x.theme==='sombre'?'(s)':'')+'@'+x.format.split('x')[0]);if(o.ex.length<4)o.ex.push(...v.exemples.slice(0,2));ax.set(k,o)}
console.log('-- AXE');for(const [k,o] of ax){console.log('  '+k+' ['+o.impact+'] '+o.aide+' : '+o.n+' noeuds sur '+o.ecrans.size+' captures');o.ex.slice(0,4).forEach(e=>console.log('     · '+e.slice(0,260)))}
console.log('-- petit texte <12px, max par ecran:',[...new Set(r.map(x=>x.ecran))].map(e=>e+':'+Math.max(...r.filter(x=>x.ecran===e).map(x=>x.petitTexte))).join(' '));
