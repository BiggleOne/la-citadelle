// Produit le fichier privé de rapprochement des seuls enseignants attribués.
var B=Java.type('com.healthmarketscience.jackcess.DatabaseBuilder'),F=Java.type('java.io.File');
var P=Java.type('java.nio.file.Paths'),Files=Java.type('java.nio.file.Files'),A=Java.type('java.util.Arrays');
var O=Java.type('java.nio.file.StandardOpenOption'),U=Java.type('java.nio.charset.StandardCharsets').UTF_8,S=Java.type('java.lang.String');
Java.type('java.util.logging.Logger').getLogger('com.healthmarketscience.jackcess').setLevel(Java.type('java.util.logging.Level').SEVERE);
if(arguments.length!==2)throw Error('Usage : contacts-enseignants-gips.js -- <base.mdb> <nouveau-fichier.json>');
var espace=P.get(String(Java.type('java.lang.System').getenv('LOCALAPPDATA')),'IFC-Evaluations','imports-gips').toAbsolutePath().normalize();
var sortie=P.get(String(arguments[1])).toAbsolutePath().normalize();
if(!sortie.getParent().equals(espace)||!/\.json$/i.test(String(sortie.getFileName())))throw Error('Utilisez le dossier local imports-gips.');
Files.createDirectories(espace);
var db=new B(new F(arguments[0])).setReadOnly(true).open();
function cle(v){return v===null?'':String(v).trim();}
function lire(t,keys,f){var c=db.getTable(t).getDefaultCursor(),p=A.asList(Java.to(keys,'java.lang.String[]')),r;while((r=c.getNextRow(p))!==null)f(r);}
try{
 var ids=Object.create(null), lignes=[];
 lire('T Attributions',['Id_Prof'],function(r){var id=cle(r.get('Id_Prof'));if(id)ids[id]=true;});
 lire('T Professeurs',['Id_Prof','NomProf','PréProf','EmailEcole'],function(r){
  var id=cle(r.get('Id_Prof'));if(!ids[id])return;
  var mail=cle(r.get('EmailEcole')).toLowerCase();
  lignes.push({id:id,nom:cle(r.get('NomProf')),prenom:cle(r.get('PréProf')),adresse:/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(mail)?mail:''});
 });
 lignes.sort(function(a,b){return a.id<b.id?-1:a.id>b.id?1:0;});
 if(lignes.length!==Object.keys(ids).length||lignes.some(function(x,i){return i>0&&lignes[i-1].id===x.id;})){
  throw Error('Les attributions doivent être rapprochées avant la génération des contacts.');
 }
 Files.write(sortie,new S(JSON.stringify({format:'ifce-contacts-gips/1',enseignants:lignes})).getBytes(U),O.CREATE_NEW,O.WRITE);
 print(JSON.stringify({enseignants:lignes.length,avecAdresse:lignes.filter(function(p){return p.adresse;}).length}));
}finally{db.close();}

