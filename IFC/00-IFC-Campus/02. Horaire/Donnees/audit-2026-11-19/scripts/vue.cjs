// captures « écran réel » : node vue.cjs fichier role WxH sortie 'nav js' 'overlay js' [scrollY]
const path=require('path'),{pathToFileURL}=require('url');const {chromium}=require(path.join(process.env.USERPROFILE,'.codex/tools/playwright-audit/node_modules/playwright'));
const [f,role,fmt,out,navjs,ovjs,sy]=process.argv.slice(2);const [w,h]=fmt.split('x').map(Number);
const PREPA = `(async () => {
  const fx = n => { const fichiers = {}; const fichier = k => fichiers[k] ||= {contenu:'', t:1, kind:'file', name:k, async getFile(){ const f=this; return {lastModified:f.t, text: async()=>f.contenu}; }, async createWritable(){ const f=this; let b=''; return {async write(s){b=s;}, async close(){f.contenu=b; f.t++;}}; }};
    const d = {name:n, kind:'directory', fichiers, async getFileHandle(k){ return fichier(k); }, async getDirectoryHandle(k){ return fx(k); }, async isSameEntry(o){ return o===d; }, async *entries(){}}; return d; };
  const prive = fx('prive'), pub = fx('public'); const fh = await prive.getFileHandle('donnees.js'); fh.contenu = 'window.DONNEES = ' + JSON.stringify(D) + ';';
  Object.assign(ENR, {dossier:prive, fichier:fh, derniere:fh.t, public:pub, etat:'ok', erreur:'', bloque:false, version:0, ecrite:0, chaine:Promise.resolve(true), pubEtat:'aucune', sauvegardeA:0});
  etat.admin = true; etat.encodage = true; rendre(); })()`;
(async()=>{const b=await chromium.launch({channel:'msedge',headless:true});const ctx=await b.newContext({viewport:{width:w,height:h},timezoneId:'Europe/Brussels',hasTouch:w<800,isMobile:w<500});
await ctx.addInitScript(r=>{try{if(r!=='public'&&r!=='profs')sessionStorage.setItem('horaires-index-frise-admin','1')}catch(e){}window.print=()=>{}},role);
const p=await ctx.newPage();const err=[];p.on('pageerror',e=>err.push(e.message));await p.goto(pathToFileURL(path.resolve(f)).href);await p.waitForTimeout(700);
if(role==='encodage'){await p.evaluate(PREPA);await p.waitForTimeout(200)}
await p.evaluate(([n,o,sy])=>{const S=D.sections[0].id;const se=D.seances.find(s=>s.ue&&s.sections.includes(S)&&s.date>=AUJOURDHUI);Object.assign(window,{__S:S,__P:profsNoms()[0],__U:se.ue,__SE:se.id});eval(n);rendre();if(o)eval(o);if(sy)window.scrollTo(0,+sy)},[navjs||'',ovjs||'',sy||0]);await p.waitForTimeout(400);
await p.screenshot({path:out});console.log(out,err);await b.close()})();
