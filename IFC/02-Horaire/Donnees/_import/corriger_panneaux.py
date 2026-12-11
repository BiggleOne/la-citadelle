from pathlib import Path

path = Path(__file__).resolve().parent.parent / 'app/index.html'
s = path.read_text(encoding='utf-8')
s = s.replace('anneeRepere:null}', 'anneeRepere:null, reperes:{}}')
s = s.replace('draggable="${mod}"', 'draggable="false" data-plan-mobile="${mod}"')
s = s.replace("${etat.vue==='annee'?`<span class=\"plan-jour\">${jj(j)}</span> `:''}", '')
start = s.index('    ${PLAN.double ? choixPlan(')
end = s.index('function seancesPlan()', start)
s = s[:start] + '''    ${editable?`<button class="btn clair" data-plan-deplacer ${PLAN.selection.size?'':'disabled'}>Déplacer ${PLAN.selection.size ? PLAN.selection.size+' séance'+(PLAN.selection.size>1?'s':'') : 'la sélection'}</button><button class="btn discret" data-plan-effacer ${PLAN.selection.size?'':'disabled'}>Désélectionner</button>${PLAN.dernier && PLAN.dernier.version===ENR.version?'<button class="btn clair" data-plan-annuler>Annuler le déplacement</button>':''}`:''}</div>
    <p class="plan-aide">${editable?'Glissez un cours sur une heure. Pendant le déplacement, utilisez la roulette ou maintenez le pointeur au bord du panneau. Pour une date lointaine, cochez le cours puis choisissez le mois de destination.':'Chaque panneau se consulte et défile indépendamment. Passez en mode encodage pour déplacer les cours.'}</p>
    <div class="plan-selection-resume" role="status" aria-live="polite" id="planStatut">${resumeSelectionPlan()}</div>
    ${editable?'<div class="plan-legende"><span class="libre">Disponible pour la sélection</span><span class="occupe">Conflit à vérifier</span></div>':''}
    <div class="plan-panneaux${PLAN.double?' plan-double':''}">`;
  for(const [t,v] of panneaux){
    const parDate={};D.seances.filter(filtreDe(t,v)).forEach(s=>(parDate[s.date] ||= []).push(s));
    Object.values(parDate).forEach(l=>l.sort((a,b)=>a.debut.localeCompare(b.debut)));
    h+=`<section class="plan-panneau" data-plan-panneau="${t}" aria-label="${t==='section'?'Section':'Professeur'} : ${esc(nomEntite(t,v))}">
      <div class="plan-panneau-outils">${choixPlan(t,v)}${annuel?`<label>Mois <select data-plan-mois="${t}" aria-label="Mois du panneau ${t==='section'?'section':'professeur'}"><option value="">Choisir un mois</option>${mois.map(m=>`<option value="${m}">${Maj(MOIS[d(m).getMonth()])} ${d(m).getFullYear()}</option>`).join('')}</select></label>`:''}</div>
      <div class="plan-cadre" data-plan-cadre="${t}" tabindex="0" aria-label="Horaire ${t==='section'?'de la section':'du professeur'}, défilement indépendant"><table class="plan-table${annuel?' plan-annuel':''}">`;
    h+=annuel?'<colgroup><col style="width:72px"><col><col><col></colgroup><thead><tr><th>Jour</th><th>Matin</th><th>Après-midi</th><th>Soir</th></tr></thead><tbody>':`<colgroup><col style="width:60px">${'<col>'.repeat(5)}</colgroup><thead><tr><th>Créneau</th>${[0,1,2,3,4].map(k=>`<th>${Maj(JOURS[k]).slice(0,3)}<small>${jj(plus(etat.semaine,k))}</small></th>`).join('')}</tr></thead><tbody>`;
    const debut=annuel?lundi(ANNEE.du):etat.semaine, fin=annuel?ANNEE.au:etat.semaine;
    for(let l=debut;l<=fin;l=plus(l,7)){
      if(annuel){
        h+=`<tr class="plan-semaine" data-plan-semaine="${l}"><td colspan="4">Semaine du ${date(l)} · ${Maj(MOIS[d(l).getMonth()])}</td></tr>`;
        for(let k=0;k<5;k++){
          const j=plus(l,k);
          h+=`<tr class="plan-jour-ligne${k%2?' plan-alterne':''}" data-plan-jour="${j}"><th scope="row"><strong>${Maj(JOURS[k]).slice(0,3)}</strong><span>${jj(j)}</span></th>${[[0,1],[2,3],[4]].map(g=>`<td>${g.map(li=>zonePlan(j,li,parDate[j]||[],t,heures)).join('')}</td>`).join('')}</tr>`;
        }
      }else for(let li=0;li<5;li++){
        h+=`<tr><td class="plan-heure">${['Matin','Matin','Après-midi','Après-midi','Soir'][li]}<br>${hh(heures[li].debut)}</td>${[0,1,2,3,4].map(k=>{const j=plus(l,k);return `<td>${zonePlan(j,li,parDate[j]||[],t,heures)}</td>`;}).join('')}</tr>`;
      }
    }
    h+='</tbody></table></div></section>';
  }
  return h+'</div></section>';
}
''' + s[end:]
start=s.index('function semaineVisiblePlan(')
end=s.index('function candidatsPlan(',start)
s=s[:start]+'''function semaineVisiblePlan(cadre=$('.plan-cadre')){
  if(!cadre)return etat.semaine;
  const limite=cadre.getBoundingClientRect().top+45;
  const lignes=[...cadre.querySelectorAll('[data-plan-semaine]')];
  return lignes.filter(l=>l.getBoundingClientRect().top<=limite).at(-1)?.dataset.planSemaine || lignes[0]?.dataset.planSemaine || etat.semaine;
}
function allerSemainePlan(semaine,type){
  const cadres=type?[document.querySelector(`[data-plan-cadre="${type}"]`)]:[...document.querySelectorAll('.plan-cadre')];
  cadres.filter(Boolean).forEach(cadre=>{
    const ligne=cadre.querySelector(`[data-plan-semaine="${semaine}"]`);
    if(ligne)cadre.scrollTop+=ligne.getBoundingClientRect().top-cadre.getBoundingClientRect().top-40;
  });
}
function changerVuePlan(vue){
  if($('.plan-annuel'))document.querySelectorAll('.plan-cadre').forEach(c=>PLAN.reperes[c.dataset.planCadre]=semaineVisiblePlan(c));
  etat.vue=vue;rendre();
  if($('.plan-annuel'))document.querySelectorAll('.plan-cadre').forEach(c=>allerSemainePlan(PLAN.reperes[c.dataset.planCadre]||etat.semaine,c.dataset.planCadre));
}
''' + s[end:]
start=s.index('function rafraichirPlan(')
end=s.index('function repererPlan(',start)
s=s[:start]+'''function rafraichirPlan(){
  const positions=[...document.querySelectorAll('.plan-cadre')].map(c=>({type:c.dataset.planCadre,top:c.scrollTop,left:c.scrollLeft}));
  const selectionActive=document.activeElement?.dataset.planSelection;
  const panneauActif=document.activeElement?.closest('[data-plan-panneau]')?.dataset.planPanneau;
  rendre();
  document.querySelectorAll('.plan-cadre').forEach(c=>{
    const p=positions.find(p=>p.type===c.dataset.planCadre);
    if(p){c.scrollTop=p.top;c.scrollLeft=p.left;}
    else if($('.plan-annuel'))allerSemainePlan(PLAN.reperes[c.dataset.planCadre]||etat.semaine,c.dataset.planCadre);
  });
  if(selectionActive)document.querySelector(`${panneauActif?`[data-plan-panneau="${panneauActif}"] `:''}[data-plan-selection="${selectionActive}"]`)?.focus({preventScroll:true});
}
''' + s[end:]
s=s.replace('PLAN.anneeRepere=e.target.value;allerSemainePlan(e.target.value);', 'PLAN.reperes[e.target.dataset.planMois]=e.target.value;allerSemainePlan(e.target.value,e.target.dataset.planMois);')
start=s.index("document.addEventListener('dragstart',e=>{",s.index('const PLAN ='))
end=s.index('/* ---------------- démarrage',start)
s=s[:start]+'''// Déplacement au pointeur : la roulette reste disponible, contrairement au glisser natif.
let gestePlan=null, animationPlan=0, clicPlanBloque=0;
function ciblePointeurPlan(){
  if(!gestePlan)return null;
  return document.elementFromPoint(gestePlan.x,gestePlan.y);
}
function survolPointeurPlan(){
  const cible=ciblePointeurPlan(),cadre=cible?.closest('.plan-cadre');
  const zone=cadre?cible.closest('.plan-zone'):null;
  const valide=zone&&!zone.classList.contains('plan-invalide')?zone:null;
  if(PLAN.zone!==valide){PLAN.zone?.classList.remove('plan-survol');PLAN.zone=valide;valide?.classList.add('plan-survol');}
  return cadre;
}
function defilerPointeurPlan(){
  if(!gestePlan||!PLAN.glisse)return;
  const cadre=survolPointeurPlan();
  if(cadre){
    const r=cadre.getBoundingClientRect(),haut=Math.max(r.top+40,0),bas=Math.min(r.bottom,innerHeight);
    const y=gestePlan.y;
    const vitesse=y<haut+48?-Math.min(18,Math.max(0,(haut+48-y)/3)):y>bas-48?Math.min(18,Math.max(0,(y-bas+48)/3)):0;
    cadre.scrollTop+=vitesse;
    if(gestePlan.x<r.left+28)cadre.scrollLeft-=10;
    else if(gestePlan.x>Math.min(r.right,innerWidth)-28)cadre.scrollLeft+=10;
  }
  animationPlan=requestAnimationFrame(defilerPointeurPlan);
}
function terminerGestePlan(annuler=false){
  if(!gestePlan)return;
  const geste=gestePlan,glisse=PLAN.glisse;
  if(glisse)survolPointeurPlan();
  const destination=!annuler&&PLAN.zone?{jour:PLAN.zone.dataset.planDate,heure:PLAN.zone.dataset.planDebut}:null;
  gestePlan=null;PLAN.glisse=false;cancelAnimationFrame(animationPlan);
  PLAN.zone?.classList.remove('plan-survol');PLAN.zone=null;
  geste.fantome?.remove();document.body.classList.remove('plan-en-glisse');
  if(geste.el.hasPointerCapture(geste.id))geste.el.releasePointerCapture(geste.id);
  if(glisse){clicPlanBloque=performance.now()+400;rafraichirPlan();if(destination)proposerPlan(destination.jour,destination.heure);}
}
document.addEventListener('pointerdown',e=>{
  const el=e.target.closest('[data-plan-cours][data-plan-mobile="true"]');
  if(!el||e.button!==0||e.target.closest('[data-plan-selection]')||e.pointerType==='touch'||!planningEditable()||ENR.bloque||['attente','encours','echec'].includes(ENR.etat))return;
  gestePlan={el,id:e.pointerId,x:e.clientX,y:e.clientY,departX:e.clientX,departY:e.clientY};
});
document.addEventListener('pointermove',e=>{
  if(!gestePlan||gestePlan.id!==e.pointerId)return;
  const g=gestePlan;g.x=e.clientX;g.y=e.clientY;
  if(!PLAN.glisse&&Math.hypot(g.x-g.departX,g.y-g.departY)<6)return;
  e.preventDefault();
  if(!PLAN.glisse){
    const id=+g.el.dataset.planCours;
    if(!PLAN.selection.has(id))PLAN.selection=new Set([id]);
    PLAN.ancre=id;PLAN.glisse=true;g.el.setPointerCapture(e.pointerId);
    g.fantome=document.createElement('div');g.fantome.className='plan-fantome';g.fantome.textContent=`${PLAN.selection.size>1?PLAN.selection.size+' séances : ':''}${nomCours(D.seances.find(s=>s.id===id))}`;
    g.fantome.setAttribute('aria-hidden','true');document.body.append(g.fantome);document.body.classList.add('plan-en-glisse');
    document.querySelectorAll('[data-plan-cours]').forEach(c=>c.classList.toggle('plan-selection',PLAN.selection.has(+c.dataset.planCours)));
    repererPlan();animationPlan=requestAnimationFrame(defilerPointeurPlan);
  }
  g.fantome.style.left=Math.min(g.x+16,innerWidth-240)+'px';g.fantome.style.top=Math.min(g.y+18,innerHeight-50)+'px';
  survolPointeurPlan();
},{passive:false});
document.addEventListener('wheel',e=>{
  if(!PLAN.glisse||!gestePlan)return;
  const cadre=survolPointeurPlan();if(!cadre)return;
  e.preventDefault();const unite=e.deltaMode===1?20:e.deltaMode===2?cadre.clientHeight:1;
  cadre.scrollTop+=e.deltaY*unite;cadre.scrollLeft+=e.deltaX*unite;survolPointeurPlan();
},{passive:false,capture:true});
document.addEventListener('pointerup',e=>{if(gestePlan?.id===e.pointerId)terminerGestePlan();});
document.addEventListener('pointercancel',()=>terminerGestePlan(true));
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&gestePlan){e.preventDefault();e.stopImmediatePropagation();terminerGestePlan(true);}},true);
document.addEventListener('click',e=>{if(performance.now()<clicPlanBloque){e.preventDefault();e.stopImmediatePropagation();}},true);
window.addEventListener('blur',()=>terminerGestePlan(true));
''' + s[end:]
css='''
/* Panneaux indépendants et année compacte : une ligne par jour. */
.plan-panneaux{display:grid;grid-template-columns:minmax(0,1fr);gap:16px}
.plan-panneaux.plan-double{grid-template-columns:repeat(2,minmax(0,1fr))}
.plan-panneau{min-width:0}
.plan-panneau-outils{display:flex;gap:10px;align-items:center;flex-wrap:wrap;padding:10px 0}
.plan-panneau-outils label{display:flex;align-items:center;gap:6px;font-size:13px}
.plan-panneau-outils select{max-width:180px;min-width:0;background:var(--surface);color:var(--encre);border:1px solid var(--ligne-forte);border-radius:5px;padding:6px}
.plan-cadre{height:62vh;max-height:720px;overscroll-behavior:contain}
.plan-table{min-width:570px}
.plan-table.plan-annuel{min-width:420px}
.plan-table thead th,.plan-table thead tr:not(.plan-group) th{top:0;height:40px;padding:7px 5px}
.plan-table .plan-semaine td{position:static;background:var(--encre);color:var(--surface);padding:7px 8px;font-size:12px}
.plan-annuel .plan-jour-ligne>th{position:static;font-size:12px;padding:10px 6px;border-bottom:1px solid var(--ligne-forte);background:var(--voile)}
.plan-jour-ligne>th strong,.plan-jour-ligne>th span{display:block;white-space:nowrap}
.plan-annuel .plan-jour-ligne>td{border-bottom:1px solid var(--ligne-forte);padding:3px}
.plan-annuel .plan-alterne>td{background:var(--fond)}
.plan-annuel .plan-zone{min-height:24px;padding:1px}
.plan-annuel .plan-zone+.plan-zone{margin-top:3px}
.plan-annuel .plan-cours{margin:2px 0;padding:3px;display:flex;align-items:flex-start;gap:3px}
.plan-annuel .plan-cours .plan-details{min-width:0;flex:1;order:0}
.plan-annuel .plan-cours .plan-selectionner{flex:0 0 28px;order:1;float:none;margin:0}
.plan-annuel .plan-cours .plan-titre{display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;line-height:1.35}
.plan-annuel .plan-cours small{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.plan-cours[data-plan-mobile="true"],.plan-details[data-plan-mobile="true"]{cursor:grab;user-select:none;-webkit-user-select:none}
.plan-en-glisse,.plan-en-glisse *{cursor:grabbing!important;user-select:none!important}
.plan-fantome{position:fixed;z-index:90;pointer-events:none;width:220px;padding:10px;background:var(--encre);color:var(--surface);border-radius:6px;font-size:12px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
@media(max-width:900px){.plan-panneaux.plan-double{grid-template-columns:minmax(0,1fr)}.plan-cadre{height:56vh}}
@media(pointer:coarse){.plan-annuel .plan-cours .plan-selectionner{flex-basis:44px}}
@media print{.plan-panneaux.plan-double{display:block}.plan-panneau-outils,.plan-fantome{display:none!important}.plan-cadre{height:auto;max-height:none}.plan-table.plan-annuel{min-width:0}.plan-annuel .plan-cours .plan-titre,.plan-annuel .plan-cours small{white-space:normal;overflow:visible}.plan-panneau{break-before:auto}}
'''
pos=s.index('</style>',s.index('/* Planification :'))
s=s[:pos]+css+s[pos:]
path.write_text(s,encoding='utf-8')
print('Panneaux indépendants, année par jour et déplacement au pointeur préparés.')
