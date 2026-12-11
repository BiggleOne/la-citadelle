// Extrait le catalogue pédagogique GIPS en lecture seule. Aucun nom ni matricule n'est écrit dans ce catalogue.
var Builder=Java.type('com.healthmarketscience.jackcess.DatabaseBuilder');
var File=Java.type('java.io.File');
var Files=Java.type('java.nio.file.Files');
var Paths=Java.type('java.nio.file.Paths');
var Arrays=Java.type('java.util.Arrays');
var IO=Java.type('java.nio.file.StandardOpenOption');
var UTF8=Java.type('java.nio.charset.StandardCharsets').UTF_8;
var JavaString=Java.type('java.lang.String');
Java.type('java.util.logging.Logger').getLogger('com.healthmarketscience.jackcess').setLevel(Java.type('java.util.logging.Level').SEVERE);
if(arguments.length!==3)throw Error('Usage : catalogue-ue-gips.js -- <base.mdb> <AAAA-AAAA> <nouveau-catalogue.js>');
var annee=String(arguments[1]);
if(!/^\d{4}-\d{4}$/.test(annee)||Number(annee.slice(5))!==Number(annee.slice(0,4))+1)throw Error('Année scolaire invalide.');
var sortie=Paths.get(String(arguments[2]));
if(!/\.js$/.test(String(sortie.getFileName())))throw Error('Le catalogue doit avoir l’extension .js.');
var db=new Builder(new File(arguments[0])).setReadOnly(true).open();
function cle(v){return v===null?'':String(v).trim();}
function nombre(v){return v===null?null:Number(v);}
function registre(){return Object.create(null);}
function lire(t,cols,traiter){
  var c=db.getTable(t).getDefaultCursor(),p=Arrays.asList(Java.to(cols,'java.lang.String[]')),r;
  while((r=c.getNextRow(p))!==null)traiter(r);
}
function ajoute(set,cle,val){
  if(!set[cle])set[cle]=[];
  set[cle].push(val);
}
function comparer(a,b){return a.code<b.code?-1:a.code>b.code?1:0;}

try{
 var nomsCours=registre(),sections=registre(),classSect=registre(),institut=registre();
 lire('T Cours',['No-Cours','Lib-Cours'],function(r){
   var id=cle(r.get('No-Cours'));if(id)nomsCours[id]=cle(r.get('Lib-Cours'));
 });
 lire('T Sections',['No-Sect','Intit-Sect'],function(r){sections[cle(r.get('No-Sect'))]=cle(r.get('Intit-Sect'));});
 lire('T Unités',['Section-Un','Clas-Un'],function(r){
   var titre=sections[cle(r.get('Section-Un'))];
   var cl=cle(r.get('Clas-Un'));
   if(cl&&titre)ajoute(classSect,cl,titre);
 });
 // T Bibli Form relie la formation GIPS au code officiel du dossier pédagogique et au numéro administratif.
 var bibli=registre();
 lire('T Bibli Form',['No-BF','NoAdm-BF','Code-BF'],function(r){
   var id=cle(r.get('No-BF'));
   if(id)bibli[id]={officiel:cle(r.get('Code-BF')).replace(/\s+/g,'').toUpperCase(),adm:nombre(r.get('NoAdm-BF'))};
 });
 lire('T Classes',['No-Cl','Form-Cl','Lib-Cl','CodeUF-Cl','PérAn-Cl','PérAuto-Cl'],function(r){
   var code=cle(r.get('No-Cl'));
   if(!code)return;
   if(code in institut)throw Error('Deux fiches catalogue portent le même code GIPS.');
   var formation=cle(r.get('Form-Cl'));
   var libelle=cle(r.get('Lib-Cl'));
   var intitules=[];
   (classSect[code]||[]).forEach(function(t){if(intitules.indexOf(t)<0)intitules.push(t);});
   var biblio=bibli[formation]||{};
   institut[code]={code:code,formation:formation,sections:intitules,titre:libelle||code,pedagogique:cle(r.get('CodeUF-Cl')),
     codeOfficiel:biblio.officiel||'',adm:biblio.adm===undefined?null:biblio.adm,
     periodesGips:nombre(r.get('PérAn-Cl')),autonomie:nombre(r.get('PérAuto-Cl')),cours:[],groupes:[]};
 });
 lire('T Classes Cours',['Clas-CC','Cours-CC','NbPér-CC'],function(r){
   var ue=institut[cle(r.get('Clas-CC'))];
   if(!ue)return;
   var code=cle(r.get('Cours-CC'));
   ue.cours.push({code:code,titre:nomsCours[code]||code,periodes:nombre(r.get('NbPér-CC'))});
 });
 var groupes=registre();
 lire('T Groupes',['OrgClasGrp-Grp','Clas-Grp'],function(r){
   var ue=institut[cle(r.get('Clas-Grp'))];
   var code=cle(r.get('OrgClasGrp-Grp'));
   if(!code||!ue)return;
   var groupe={code:code,cours:[]};
   groupes[code]=groupe;
   ue.groupes.push(groupe);
 });
 var periodesParCours=registre();
 lire('T OrgClasGrp Cours',['OrgClasGrp-OCGC','Cours-OCGC','NbPér-OCGC','Id-OCGC'],function(r){
   var g=groupes[cle(r.get('OrgClasGrp-OCGC'))];
   if(!g)return;
   var code=cle(r.get('Cours-OCGC'));
   var ligne={code:code,titre:nomsCours[code]||code,periodes:nombre(r.get('NbPér-OCGC')),autonomieAttribuee:null,lignesAttribution:0};
   periodesParCours[cle(r.get('Id-OCGC'))]=ligne;
   g.cours.push(ligne);
 });
 lire('T Attributions',['Id_OCGC','NbPérAuto'],function(r){
   var c=periodesParCours[cle(r.get('Id_OCGC'))];
   if(!c)return;
   c.lignesAttribution++;
   var p=nombre(r.get('NbPérAuto'));
   if(p!==null)c.autonomieAttribuee=(c.autonomieAttribuee===null?0:c.autonomieAttribuee)+p;
 });
 var ues=Object.keys(institut).map(function(code){return institut[code];}).sort(comparer);
 var disponible=ues.filter(function(u){return u.cours.length>0;});
 var acte={format:'ifce-catalogue-gips/1',annee:annee,source:new File(arguments[0]).getName().toString(),
   date:new Date().toISOString().slice(0,10),ues:ues};
 Files.write(sortie,new JavaString('window.IFCCatalogueGIPS = '+JSON.stringify(acte)+';\n').getBytes(UTF8),IO.CREATE_NEW,IO.WRITE);
 var cible=institut['4AESC'];
 var compte={fichesCatalogue:ues.length,fichesAvecCours:disponible.length,coursCatalogue:disponible.reduce(function(n,u){return n+u.cours.length;},0),
   fichesOrganisees:ues.filter(function(u){return u.groupes.length>0;}).length,
   fichesAvecCodePedagogique:ues.filter(function(u){return u.pedagogique;}).length};
 print(JSON.stringify({compte:compte,pilote:cible?{periodesGips:cible.periodesGips,autonomie:cible.autonomie,cours:cible.cours,
   groupe:cible.groupes.filter(function(g){return g.code==='024AESCA';})}:null},null,2));
}finally{db.close();}
