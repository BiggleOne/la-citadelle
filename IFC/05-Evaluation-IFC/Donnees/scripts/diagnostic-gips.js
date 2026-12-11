// Java 8/Nashorn et Jackcess. Ce rapport ne publie aucun identifiant individuel.
var Builder = Java.type('com.healthmarketscience.jackcess.DatabaseBuilder');
var DateTimeType = Java.type('com.healthmarketscience.jackcess.DateTimeType');
var File = Java.type('java.io.File');
var Arrays = Java.type('java.util.Arrays');
var LocalDate = Java.type('java.time.LocalDate');
var logger = Java.type('java.util.logging.Logger').getLogger('com.healthmarketscience.jackcess');
logger.setLevel(Java.type('java.util.logging.Level').SEVERE);

if (arguments.length !== 2 && arguments.length !== 4) {
  throw Error('Usage : diagnostic-gips.js -- <base.mdb> <code UE ou classe> [<code groupe> <AAAA-MM-JJ>]');
}
var classeCherchee = normaliser(arguments[1]);
var groupeCible = arguments.length === 4 ? cle(arguments[2]).toUpperCase() : null;
var reference = groupeCible ? LocalDate.parse(String(arguments[3])) : null;
var db = new Builder(new File(arguments[0])).setReadOnly(true).open();
db.setDateTimeType(DateTimeType.LOCAL_DATE_TIME);

function normaliser(input) {
  return String(input || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
}
function cle(value) {
  return String(value || '').trim();
}
function registre() {
  return Object.create(null);
}
function lire(table,colonnes,traiter) {
  var curseur = db.getTable(table).getDefaultCursor();
  var projection = Arrays.asList(Java.to(colonnes,'java.lang.String[]'));
  curseur.beforeFirst();
  var row;
  while ((row = curseur.getNextRow(projection)) !== null) traiter(row);
}
function compte(registre) {
  return Object.keys(registre).length;
}
function date(row, nom) {
  var valeur = row.get(nom);
  return valeur === null ? null : valeur.toLocalDate();
}
function iso(value) {
  return value === null ? null : String(value);
}
function candidats() {
  var classes = registre();
  var intitulésProches = [];
  lire('T Classes',['No-Cl','CodeUF-Cl','Lib-Cl'],function(row) {
    var libelle = cle(row.get('Lib-Cl'));
    if (/accueil.*enfant|base.*m[eé]thodolog/i.test(libelle)) {
      intitulésProches.push({classe:cle(row.get('No-Cl')),code:cle(row.get('CodeUF-Cl')),intitule:libelle});
    }
    if (normaliser(row.get('CodeUF-Cl')) === classeCherchee || normaliser(row.get('No-Cl')) === classeCherchee) {
      classes[cle(row.get('No-Cl'))] = true;
    }
  });
  var groupes = registre();
  lire('T Groupes',['OrgClasGrp-Grp','Clas-Grp','DatDéb-Grp','DatFin-Grp'],function(row) {
    if (!classes[cle(row.get('Clas-Grp'))]) return;
    var id = cle(row.get('OrgClasGrp-Grp'));
    if (groupeCible && id.toUpperCase() !== groupeCible) return;
    groupes[id] = {ligne:0, debut:date(row,'DatDéb-Grp'), fin:date(row,'DatFin-Grp'), cours:registre()};
  });
  return {classes:classes,groupes:groupes,intitulesProches:intitulésProches};
}

function diagnostic(resultat) {
  var groupes = resultat.groupes;
  if (groupeCible && compte(groupes) !== 1) throw Error('Le groupe demandé ne correspond pas à la classe vérifiée.');
  var eleves = registre();
  var diagnosticInscription = {
    lignes:0, identifiantsDistincts:0, fichesSansRattachement:0, lignesSansIdentifiant:0,
    lignesEnDouble:0, sortiesAvantOuLeJour:0, datesInscriptionFutures:0, datesInscriptionAbsentes:0,
    datesContradictoires:0, statutsRenseignes:0, lignesCandidatesSelonDates:0, personnesCandidatesSelonDates:0
  };
  lire('T Inscription',groupeCible ? ['OrgClasGrp','Id_Etud','DatIns','Date de sortie','Statut'] : ['OrgClasGrp'],function(row) {
    var groupe = groupes[cle(row.get('OrgClasGrp'))];
    if (!groupe) return;
    groupe.ligne++;
    if (!groupeCible) return;
    diagnosticInscription.lignes++;
    var id = cle(row.get('Id_Etud'));
    var fin = date(row,'Date de sortie');
    var debut = date(row,'DatIns');
    var sorti = fin !== null && !fin.isAfter(reference);
    var futur = debut !== null && debut.isAfter(reference);
    var incoherent = debut !== null && fin !== null && fin.isBefore(debut);
    if (sorti) diagnosticInscription.sortiesAvantOuLeJour++;
    if (futur) diagnosticInscription.datesInscriptionFutures++;
    if (debut === null) diagnosticInscription.datesInscriptionAbsentes++;
    if (incoherent) diagnosticInscription.datesContradictoires++;
    if (cle(row.get('Statut'))) diagnosticInscription.statutsRenseignes++;
    if (!id) {
      diagnosticInscription.lignesSansIdentifiant++;
      return;
    }
    if (eleves[id]) diagnosticInscription.lignesEnDouble++;
    var entree = eleves[id] || {rattache:false,candidat:false};
    if (debut !== null && !sorti && !futur && !incoherent) {
      diagnosticInscription.lignesCandidatesSelonDates++;
      entree.candidat = true;
    }
    eleves[id] = entree;
  });
  if (groupeCible) {
    lire('T Etudiants',['Id_Etud'],function(row) {
      var entree = eleves[cle(row.get('Id_Etud'))];
      if (entree) entree.rattache = true;
    });
    diagnosticInscription.identifiantsDistincts = compte(eleves);
    Object.keys(eleves).forEach(function(id) {
      if (!eleves[id].rattache) diagnosticInscription.fichesSansRattachement++;
      if (eleves[id].rattache && eleves[id].candidat) diagnosticInscription.personnesCandidatesSelonDates++;
    });
  }
  var libelles = registre();
  lire('T Cours',['No-Cours','Lib-Cours'],function(row) {
    libelles[cle(row.get('No-Cours'))] = cle(row.get('Lib-Cours'));
  });
  var coursGroupes = registre();
  lire('T OrgClasGrp Cours',['Id-OCGC','OrgClasGrp-OCGC','Cours-OCGC'],function(row) {
    var groupe = groupes[cle(row.get('OrgClasGrp-OCGC'))];
    if (!groupe) return;
    var cours = cle(row.get('Cours-OCGC'));
    var id = cle(row.get('Id-OCGC'));
    var info = {libelle:libelles[cours] || '',attributions:0};
    if (groupeCible) {
      info.attributionsCompatiblesSelonDates = 0;
      info.attributionsSansPeriodeComplete = 0;
      info.attributionsAvecRemplacement = 0;
      info.attributionsMarqueesPrestees = 0;
      info.attributionsSansFicheEnseignant = 0;
      info.identifiantsEnseignants = registre();
    }
    coursGroupes[id] = info;
    groupe.cours[id] = info;
  });
  var enseignants = registre();
  lire('T Attributions',groupeCible ? ['Id_OCGC','Id_Prof','DbPérOccup','FinPérOccup','Presté','Remplacement'] : ['Id_OCGC'],function(row) {
    var cours = coursGroupes[cle(row.get('Id_OCGC'))];
    if (!cours) return;
    cours.attributions++;
    if (!groupeCible) return;
    var id = cle(row.get('Id_Prof'));
    var debut = date(row,'DbPérOccup');
    var fin = date(row,'FinPérOccup');
    if (!debut || !fin) cours.attributionsSansPeriodeComplete++;
    if (cle(row.get('Remplacement'))) cours.attributionsAvecRemplacement++;
    if (row.get('Presté') === true) cours.attributionsMarqueesPrestees++;
    if (!id) {
      cours.attributionsSansFicheEnseignant++;
      return;
    }
    cours.identifiantsEnseignants[id] = (cours.identifiantsEnseignants[id] || 0) + 1;
    if (debut && fin && !debut.isAfter(reference) && !fin.isBefore(reference)) {
      cours.attributionsCompatiblesSelonDates++;
      enseignants[id] = false;
    }
  });
  if (groupeCible) {
    var fichesProfs = registre();
    Object.keys(coursGroupes).forEach(function(idCours) {
      Object.keys(coursGroupes[idCours].identifiantsEnseignants).forEach(function(id) { fichesProfs[id] = false; });
    });
    lire('T Professeurs',['Id_Prof'],function(row) {
      var id = cle(row.get('Id_Prof'));
      if (id in fichesProfs) fichesProfs[id] = true;
      if (id in enseignants) enseignants[id] = true;
    });
    Object.keys(coursGroupes).forEach(function(id) {
      var cours = coursGroupes[id];
      Object.keys(cours.identifiantsEnseignants).forEach(function(prof) {
        if (!fichesProfs[prof]) cours.attributionsSansFicheEnseignant += cours.identifiantsEnseignants[prof];
      });
      // Les identifiants utilisés pour les rapprochements restent en mémoire.
      delete cours.identifiantsEnseignants;
    });
  }
  var rapport = {code:classeCherchee,intitulesProches:resultat.intitulesProches,classes:Object.keys(resultat.classes),
    groupes:Object.keys(groupes).map(function(id) {
      var groupe = groupes[id];
      return {groupe:id,debut:iso(groupe.debut),fin:iso(groupe.fin),lignesInscription:groupe.ligne,
        cours:Object.keys(groupe.cours).sort().map(function(cours) { return groupe.cours[cours]; })};
    })};
  if (groupeCible) {
    rapport.dateDeReference = String(reference);
    rapport.inscriptions = diagnosticInscription;
    rapport.enseignantsDistinctsRattachesSelonDates = Object.keys(enseignants).filter(function(id){return enseignants[id];}).length;
  }
  return rapport;
}
try {
  print(JSON.stringify(diagnostic(candidats()),null,2));
} finally {
  db.close();
}
