// Cas fictifs issus de Donnees/INSTRUCTIONS.md. Aucun chargement des donnees Gips.
const fs=require('fs'),path=require('path'),vm=require('vm'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'../..');
const html=fs.readFileSync(path.join(root,fs.readdirSync(root).find(n=>n.endsWith('.html'))),'utf8');
function bloc(debut,fin){const a=html.indexOf(debut),b=html.indexOf(fin,a);assert(a>=0&&b>a);return html.slice(a,b);}
const ctx={};vm.createContext(ctx);
vm.runInContext("const SUCCES=new Set(['F','S','D','GD','LPGD']);const ANNEE='2026-2027',AUJ='2026-11-19';"+bloc('function resultat(t)', 'function construire()')+bloc('const racine =','const RANG ='),ctx);
const base={source:'inscription',annee:'2025-2026',code:'123456789D3',d1:true,d2:true};
let echecs=0,total=0;
function test(n,f){total++;try{f();console.log('OK '+n)}catch(e){echecs++;console.error('ECHEC '+n+' : '+e.message)}}
function resultat(t){return ctx.resultat({...base,...t});}
for(const code of ['F','S','D','GD','LPGD'])test('Mention '+code,()=>assert.equal(resultat({s1:code}).etat,'reussie'));
test('Seconde session reussie apres ajournement',()=>assert.equal(resultat({s1:'Aj',s2:'S'}).etat,'reussie'));
test('Refus de seconde session prioritaire sur reussite de premiere',()=>assert.equal(resultat({s1:'S',s2:'R'}).etat,'refus'));
test('Session non deliberee ignoree',()=>assert.equal(resultat({s1:'R',d1:false}).etat,'sans'));
test('Abandon historique prioritaire sur case reussite',()=>assert.equal(resultat({source:'historique',s1:'Ab',ea:{s1:'Ab',reussite:true}}).etat,'abandon'));
test('Contradiction inscription/historique ne valide rien',()=>assert(!['reussie','refus','abandon'].includes(resultat({s1:'Ab',ea:{s1:'S',reussite:true}}).etat)));
test('Historique Aj ne contredit pas seconde session reussie',()=>assert.equal(resultat({s1:'Aj',s2:'S',ea:{s1:'Aj',reussite:false}}).etat,'reussie'));
test('Resultat absent jamais classe en echec',()=>{const t={...base,r:resultat({})};assert.notEqual(ctx.statut({tentatives:[t]},base.code).etat,'echec')});
test('Sortie future ne signifie pas abandon actuel',()=>assert.notEqual(resultat({annee:'2026-2027',sortie:'2027-06-01'}).etat,'abandon'));
test('Sortie passee sans code',()=>assert.equal(resultat({sortie:'2025-10-01'}).etat,'abandon'));
test('Code inconnu et case reussite historique',()=>assert.equal(resultat({source:'historique',s1:'66',ea:{s1:'66',reussite:true}}).etat,'reussie'));
test('Correspondance exacte',()=>assert.equal(ctx.lien('123456789D3',{code:'123456789D3'}),'exact'));
test('Version distincte signalee',()=>assert.equal(ctx.lien('123456789D3',{code:'123456789D2'}),'version'));
test('UE differente non rapprochee',()=>assert.equal(ctx.lien('123456789D3',{code:'987654321D3'}),null));
test('Langue generique',()=>assert.equal(ctx.lien('73XX56789D3',{code:'731256789D3'}),'langue'));
console.log(`${total-echecs}/${total} cas conformes ; ${echecs} ecart(s).`);process.exitCode=echecs?1:0;
