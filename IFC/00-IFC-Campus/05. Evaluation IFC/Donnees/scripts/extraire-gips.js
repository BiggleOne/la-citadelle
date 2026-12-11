// Extraction annuelle minimale de GIPS. Sortie : fichier UTF-8 dans l’espace utilisateur.
var Builder = Java.type('com.healthmarketscience.jackcess.DatabaseBuilder');
var DateTimeType = Java.type('com.healthmarketscience.jackcess.DateTimeType');
var File = Java.type('java.io.File');
var Arrays = Java.type('java.util.Arrays');
var Files = Java.type('java.nio.file.Files');
var Paths = Java.type('java.nio.file.Paths');
var StandardCharsets = Java.type('java.nio.charset.StandardCharsets');
var StandardOpenOption = Java.type('java.nio.file.StandardOpenOption');
var logger = Java.type('java.util.logging.Logger').getLogger('com.healthmarketscience.jackcess');
logger.setLevel(Java.type('java.util.logging.Level').SEVERE);
if (arguments.length !== 3) throw Error('Usage : extraire-gips.js -- <base.mdb> <AAAA-AAAA> <nouveau-fichier.json>');
var source = new File(arguments[0]);
var annee = String(arguments[1]);
if (!/^\d{4}-\d{4}$/.test(annee) || Number(annee.slice(5)) !== Number(annee.slice(0,4))+1) {
  throw Error('L’année scolaire doit être au format AAAA-AAAA, avec deux années consécutives.');
}
var sortie = Paths.get(String(arguments[2])).toAbsolutePath().normalize();
var espace = Paths.get(String(Java.type('java.lang.System').getenv('LOCALAPPDATA')), 'IFC-Evaluations', 'imports-gips').toAbsolutePath().normalize();
if (!sortie.startsWith(espace) || !/\.json$/i.test(String(sortie.getFileName()))) {
  throw Error('Placez le fichier JSON dans LOCALAPPDATA/IFC-Evaluations/imports-gips.');
}
Files.createDirectories(espace);
if (Files.exists(sortie)) throw Error('Le fichier existe déjà. Choisissez un nouvel export.');
var db = new Builder(source).setReadOnly(true).open();
db.setDateTimeType(DateTimeType.LOCAL_DATE_TIME);

function cle(valeur) {
  return valeur === null || valeur === undefined ? '' : String(valeur).trim();
}
function registre() {
  return Object.create(null);
}
function lire(table, colonnes, traiter) {
  var cursor = db.getTable(table).getDefaultCursor();
  var projection = Arrays.asList(Java.to(colonnes,'java.lang.String[]'));
  var row;
  while ((row = cursor.getNextRow(projection)) !== null) traiter(row);
}
function date(row, champ) {
  var valeur = row.get(champ);
  return valeur === null ? null : String(valeur.toLocalDate());
}
function indexer(liste, libelle) {
  var index = registre();
  liste.forEach(function(item) {
    if (!item.id || item.id in index) throw Error('Clé manquante ou dupliquée : ' + libelle + '.');
    index[item.id] = item;
  });
  return index;
}
function textes(table, champs, construire) {
  var liste = [];
  lire(table,champs,function(row){liste.push(construire(row));});
  return liste;
}
function comparer(a,b) {
  return a.id < b.id ? -1 : a.id > b.id ? 1 : 0;
}

try {
  var classes = indexer(textes('T Classes',['No-Cl','Form-Cl','Lib-Cl','CodeUF-Cl'],function(row) {
    return {id:cle(row.get('No-Cl')),formation:cle(row.get('Form-Cl')),intitule:cle(row.get('Lib-Cl')),codePedagogique:cle(row.get('CodeUF-Cl'))};
  }), 'classes GIPS');
  // Promotion de l’organisation (TB1, AUXI4, CESS SOIR…), saisie dans le commentaire GIPS.
  // Seuls les commentaires de 20 caractères au plus sont lus : un texte libre plus long n’est jamais extrait.
  var promotions = registre();
  lire('T Organisations',['NoFormOrg-Org','Comment-Org'],function(row) {
    var texte = cle(row.get('Comment-Org'));
    promotions[cle(row.get('NoFormOrg-Org'))] = texte.length <= 20 ? texte : '';
  });
  var groupes = textes('T Groupes',['OrgClasGrp-Grp','Clas-Grp','FormOrg-Grp','DatDéb-Grp','DatFin-Grp'],function(row) {
    var classe = cle(row.get('Clas-Grp'));
    var description = classes[classe];
    var organisation = cle(row.get('FormOrg-Grp'));
    return {id:cle(row.get('OrgClasGrp-Grp')),classe:classe,organisation:organisation,promotion:promotions[organisation] || '',
      intitule:description ? description.intitule : '',formation:description ? description.formation : '',
      codePedagogique:description ? description.codePedagogique : '',debut:date(row,'DatDéb-Grp'),fin:date(row,'DatFin-Grp')};
  });
  var indexGroupes = indexer(groupes,'groupes GIPS');
  var libellesCours = indexer(textes('T Cours',['No-Cours','Lib-Cours'],function(row) {
    return {id:cle(row.get('No-Cours')),intitule:cle(row.get('Lib-Cours'))};
  }), 'cours GIPS');
  var cours = textes('T OrgClasGrp Cours',['Id-OCGC','OrgClasGrp-OCGC','Cours-OCGC'],function(row) {
    var code = cle(row.get('Cours-OCGC'));
    return {id:cle(row.get('Id-OCGC')),groupe:cle(row.get('OrgClasGrp-OCGC')),code:code,intitule:libellesCours[code] ? libellesCours[code].intitule : ''};
  });
  var indexCours = indexer(cours,'cours organisés');
  var elevesAttendus = registre(), profsAttendus = registre();
  var inscriptions = textes('T Inscription',['OrgClasGrp','Id_Etud','DatIns','Date de sortie','Statut'],function(row) {
    var id = cle(row.get('Id_Etud'));
    if (id) elevesAttendus[id] = true;
    var statut = cle(row.get('Statut'));
    return {etudiant:id,groupe:cle(row.get('OrgClasGrp')),inscrit:date(row,'DatIns'),sorti:date(row,'Date de sortie'),
      statut:/^[\w .-]{0,24}$/.test(statut) ? statut : ''};
  });
  var attributions = textes('T Attributions',['No_Att','Id_OCGC','Id_Prof','DbPérOccup','FinPérOccup','Presté','Remplacement'],function(row) {
    var id = cle(row.get('Id_Prof'));
    if (id) profsAttendus[id] = true;
    return {id:cle(row.get('No_Att')),cours:cle(row.get('Id_OCGC')),enseignant:id,
      debut:date(row,'DbPérOccup'),fin:date(row,'FinPérOccup'),preste:row.get('Presté') === true,remplacement:!!cle(row.get('Remplacement'))};
  });
  indexer(attributions,'attributions');
  var etudiants = [], enseignants = [];
  lire('T Etudiants',['Id_Etud','NomEtud','PréEtud'],function(row) {
    var id = cle(row.get('Id_Etud'));
    if (id in elevesAttendus) etudiants.push({id:id,nom:cle(row.get('NomEtud')),prenom:cle(row.get('PréEtud'))});
  });
  lire('T Professeurs',['Id_Prof','NomProf','PréProf'],function(row) {
    var id = cle(row.get('Id_Prof'));
    if (id in profsAttendus) enseignants.push({id:id,nom:cle(row.get('NomProf')),prenom:cle(row.get('PréProf'))});
  });
  var indexEleves = indexer(etudiants,'étudiants présents dans les inscriptions');
  var indexProfs = indexer(enseignants,'enseignants présents dans les attributions');
  var controle = {
    groupes:groupes.length,cours:cours.length,etudiants:etudiants.length,enseignants:enseignants.length,
    inscriptions:inscriptions.length,attributions:attributions.length,
    groupesSansClasse:groupes.filter(function(g){return !(g.classe in classes);}).length,
    coursSansGroupe:cours.filter(function(c){return !(c.groupe in indexGroupes);}).length,
    coursSansIntitule:cours.filter(function(c){return !c.intitule;}).length,
    inscriptionsSansGroupe:inscriptions.filter(function(i){return !(i.groupe in indexGroupes);}).length,
    inscriptionsSansFiche:inscriptions.filter(function(i){return !(i.etudiant in indexEleves);}).length,
    attributionsSansCours:attributions.filter(function(a){return !(a.cours in indexCours);}).length,
    attributionsSansFiche:attributions.filter(function(a){return !(a.enseignant in indexProfs);}).length
  };
  var resultat = {format:'ifc-gips/1',annee:annee,source:String(source.getName()),extraitLe:new Date().toISOString(),
    groupes:groupes.sort(comparer),cours:cours.sort(comparer),etudiants:etudiants.sort(comparer),
    enseignants:enseignants.sort(comparer),inscriptions:inscriptions,attributions:attributions.sort(comparer),controle:controle};
  var octets = new (Java.type('java.lang.String'))(JSON.stringify(resultat)).getBytes(StandardCharsets.UTF_8);
  Files.write(sortie,octets,StandardOpenOption.CREATE_NEW,StandardOpenOption.WRITE);
  print(JSON.stringify(controle,null,2));
} finally {
  db.close();
}
