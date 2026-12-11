const path=require('path'),{pathToFileURL}=require('url');
const {chromium}=require(path.join(process.env.USERPROFILE,'.codex/tools/playwright-audit/node_modules/playwright'));
(async()=>{const b=await chromium.launch({channel:'msedge',headless:true});const p=await b.newPage();await p.addInitScript(()=>{const req=()=>{const r={};setTimeout(()=>{r.result={transaction:()=>({objectStore:()=>({get:()=>{const q={};setTimeout(()=>{q.result=null;q.onsuccess&&q.onsuccess()});return q},put:()=>{const q={};setTimeout(()=>q.onsuccess&&q.onsuccess());return q}})}),createObjectStore(){}};r.onsuccess&&r.onsuccess()});return r};Object.defineProperty(window,'indexedDB',{value:{open:req}});});const err=[];p.on('pageerror',e=>err.push(e.message));p.on('console',m=>{if(m.type()==='error')err.push(m.text())});
await p.goto(pathToFileURL(path.join(__dirname,'../app/index.html')).href);
const txt=require('fs').readFileSync(path.join(__dirname,'../app/donnees.js'),'utf8');
const r=await p.evaluate(async(txt)=>{
 const faux=(nom,fichiers={})=>{const d={nom,kind:'directory',fichiers,sous:{},
  async requestPermission(){return 'granted'},async queryPermission(){return 'granted'},
  async getFileHandle(n,o){if(!fichiers[n]){if(!(o&&o.create))throw new DOMException('absent','NotFoundError');fichiers[n]={c:'',t:1}}const f=fichiers[n];return{kind:'file',async getFile(){return{lastModified:f.t,text:async()=>f.c}},async createWritable(){let b='';return{async write(s){b=s},async close(){f.c=b;f.t++}}}}},
  async getDirectoryHandle(n){return d.sous[n]||=faux(n)},async isSameEntry(o){return o===d},async *entries(){}};return d;};
 const prive=faux('app',{'donnees.js':{c:txt,t:1}}), pub=faux('public');
 let n=0; window.showDirectoryPicker=async()=>(n++===0?prive:pub);
 etat.admin=true; rendre();
 const promesse=activerEncodage();
 await new Promise(r=>setTimeout(r,600));
 const q=document.querySelector('#fenetre')?.innerText.slice(0,200);
 for(let i=0;i<3;i++){const oui=document.querySelector('#cOui'); if(oui) oui.click(); await new Promise(r=>setTimeout(r,300));}
 await promesse;
 return {question:q,encodage:etat.encodage,fenetre:document.querySelector('#fenetre').innerText.slice(0,300),pub:Object.keys(pub.fichiers)};
},txt);
console.log(JSON.stringify(r,null,1));console.log('erreurs:',err);await b.close();})();
