# INSTRUCTIONS - Pilotage IFC (Gips Dir)

## Regles absolues

- La base officielle `W:\ec262027.mdb` (logiciel FWB promotion sociale) est en **lecture seule**. Ne jamais y ecrire, ne jamais y creer de requete, ne jamais lancer de requete d'action.
- Toujours travailler sur une **copie temporaire** de la base, supprimee apres extraction.
- Ne pas toucher a `W:\ec262027.log`, `W:\ec262027_CipGips.txt` ni a `W:\Backup\`.
- Donnees personnelles (RGPD) : rien ne sort du reseau de l'ecole. Pas de publication en ligne, pas d'artifact.
- Ne jamais extraire : mots de passe (`password`, `PasswordEmail`), numeros nationaux, comptes bancaires, donnees medicales ou sociales sensibles (`Handicap`, `SDF`, `OrigineEtrangere`, etc.) sauf demande explicite.

## Technique

- Lecture de la base : PowerShell **32 bits** (`%windir%\SysWOW64\WindowsPowerShell\v1.0\powershell.exe`), fournisseur `Microsoft.ACE.OLEDB.12.0`, `Mode=Read`. Le PowerShell 64 bits ne trouve pas le fournisseur.
- La page locale ne lit pas directement le MDB. Pour eviter les restrictions de chargement JSON en file://, l'extraction produit data.js (window.DATA).

## Style

- Direction artistique libre, explicitement autorisee le 04/11/2026 : navigation sombre, fond clair, bleu electrique et accents abricot/menthe/lavande. Pas de dependance a la charte Ixelles pour cet outil.
- Textes en francais, simples, pas de tirets longs.
- Utilisateur : le Directeur. Viser le pilotage (effectifs, encadrement, conformite FWB, finances), pas l'economat.

## Regles de maintenance de la version 1

- Source configuree dans Donnees/scripts/source.txt ; autres chemins relatifs au dossier.
- Organisation : a la racine, seulement Pilotage_IFC.html, le lanceur .bat, Donnees et _archives. Tout le reste va dans Donnees ; ce qui est remplace part dans _archives/AAAA-MM-JJ_motif avec un LISEZ-MOI.md.
- Champs selectionnes explicitement, jamais SELECT * sur les tables de personnes.
- Ne jamais remplacer la derniere photographie par une extraction en echec.
- Les references de catalogue manquantes sont signalees ; les inscriptions orphelines bloquent la publication.
- Conserver les artefacts de controle et les exports personnels sur le reseau de l'ecole.
- Aucun chargement de police, script, mesure d'audience ou bibliotheque depuis Internet.

## Fiches de gestion - demande du 06/11/2026

- L’utilisateur demande explicitement les coordonnées (téléphones, adresse, courriels), la date de naissance, les diplômes, titres pédagogiques, fonctions et attributions des enseignants ; ainsi que les coordonnées et inscriptions des étudiants.
- Ces champs sont autorisés dans l’extraction locale sur le réseau. Les exclusions de mots de passe, numéros nationaux, banques et données sociales/médicales restent inchangées.
- Distinguer UE du catalogue et groupe organisé. Chaque organisation conserve ses dates, cours et enseignants.
- Afficher séparément cours, part d’autonomie et périodes supplémentaires. Aucun passage implicite de périodes à des heures de 60 minutes ou à un ETP.
- La durée et le délai restant sont calendaires, calculés à la date de la photographie ; ils ne représentent pas des périodes d’enseignement restantes.
- Les fiches se relient par identifiant, jamais par simple nom. Préserver la navigation de retour entre fiches.