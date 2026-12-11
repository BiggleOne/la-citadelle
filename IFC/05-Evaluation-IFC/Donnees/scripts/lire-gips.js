// Une seule machine Java pour les trois lectures GIPS (organisation, contacts des enseignants, catalogue des UE).
// Chaque script garde son propre espace et ses propres arguments, comme s’il était lancé seul.
// Usage : lire-gips.js -- <base.mdb> <AAAA-AAAA> <extrait.json> <contacts.json> <catalogue.js>
if (arguments.length !== 5) throw Error('Usage : lire-gips.js -- <base.mdb> <AAAA-AAAA> <extrait.json> <contacts.json> <catalogue.js>');
var a = arguments;
loadWithNewGlobal(__DIR__ + 'extraire-gips.js', a[0], a[1], a[2]);
loadWithNewGlobal(__DIR__ + 'contacts-enseignants-gips.js', a[0], a[3]);
loadWithNewGlobal(__DIR__ + 'catalogue-ue-gips.js', a[0], a[1], a[4]);
