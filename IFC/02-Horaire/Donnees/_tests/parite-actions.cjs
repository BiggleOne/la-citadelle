const [a,b]=process.argv.slice(2);const o=require('./'+a+'.json'),n=require('./'+b+'.json');
const norm=s=>s.replace(/^txt:.*@.*$/,'txt:(email)');const ko=new Set(Object.keys(o.actions).map(norm)),kn=new Set(Object.keys(n.actions).map(norm));
console.log(`== ${a} (${o.nbEtats} écrans) -> ${b} (${n.nbEtats} écrans)`);
console.log('-- Dans l’ancienne, introuvables dans la nouvelle :');for(const [k,v] of Object.entries(o.actions))if(!kn.has(norm(k)))console.log('  ✗ '+k+'  «'+v.libelle+'»  vu: '+v.ou[0].slice(0,200));
console.log('-- Nouveautés :');console.log('  '+[...kn].filter(k=>!ko.has(k)).join('  '));
console.log('-- Écrans de l’ancienne :');o.etats.forEach(e=>console.log('  '+e.cle.slice(0,150)));
console.log('-- Écrans de la nouvelle :');n.etats.forEach(e=>console.log('  '+e.cle.slice(0,150)));
