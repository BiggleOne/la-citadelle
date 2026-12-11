---
name: project_inscription
description: "Formulaire de renseignements élève EPEP — version Word à remplir + scripts, dans E:\\Inscription"
metadata: 
  node_type: memory
  type: project
  originSessionId: 6aec755c-a8fa-421a-a72a-96857ac32cec
  modified: 2026-08-28T13:17:21.656Z
---

Dossier `E:\Inscription\` : chantier « formulaire de renseignements confidentiels élève »
(4 volets : signalétique / pédagogique / psychologique / médical + signature).

État au 2026-08-28 :
- `Formulaire-Inscription (dernière version 21-04) (1).pdf` : original plat, sans champs (référence, ne pas toucher).
- **`Formulaire-Inscription-A-REMPLIR.docx` : livrable principal.** Word, 180 contrôles de contenu (69 champs texte extensibles type RichText + 111 cases à cocher `w14:checkbox`), palette Ixelles (teal). Le **texte saisi s'affiche en vert #00928E** (couleur posée dans le `<w:rPr>` du `<w:sdtPr>` → héritée à la frappe). Placeholder = 6 espaces (pas de texte « Cliquez ici ») → un champ vide n'imprime rien ; les repères sont les traits (paragraphe souligné), cellules et cadres. Rempli sur ordinateur dans Word par l'équipe. Choisi plutôt que le PDF car les zones s'agrandissent → aucune réponse coupée (vrai souci du user avec le PDF à champs fixes). ~5 pages à vide, pagination variable. Pas verrouillé → toujours travailler sur copie.
- `_outils/generer_word.py` : génère le `.docx` (structure du formulaire codée en dur, transcrite du PDF original ; helpers python-docx + oxml pour les SDT/checkbox).
- `_outils/creer_copies.py` : lit un `.xlsx` (colonnes Nom/Prénom auto-détectées), crée `_exports/NOM_Prénom.docx` par élève avec nom+prénom pré-remplis (remplit les content controls p1_nom/p1_prenom via XML). Option `--vierge N`.
- `LISEZ-MOI.md` : mode d'emploi équipe.
- Version PDF PyMuPDF abandonnée le 2026-08-28 (générateur `build_form.py` dans le scratchpad de session) : zones fixes → texte tronqué sur ~6 champs étroits. Le Word résout ça.

Tags des 180 contrôles : nommage sémantique (`p1_nom`, `p3_tr_dyslexie`, `p5_peurs_prec`, `p1_fratrie1_col3`…) → extraction de données possible plus tard sans retravail.

**Incident 2026-08-28 :** `E:` est un lecteur amovible qui s'est déconnecté en pleine écriture → `_outils/`, `LISEZ-MOI.md`, `_archives/` perdus sur E:, restaurés depuis snapshot. Sauvegarde zip dans `~/Documents/Inscription-sauvegarde-AAAAMMJJ.zip`. **E: instable → toujours faire un backup hors E: après modif.**

**Outillage de vérif (pas de LibreOffice/pandoc sur ce poste) :** conversion docx→pdf via Word COM en PowerShell (`New-Object -ComObject Word.Application`, SaveAs format 17). Word 2013 installé (`C:\Program Files (x86)\Microsoft Office\Office15\WINWORD.EXE`). python-docx 1.2, openpyxl, pymupdf dispos.

**Contexte :** ~40 nouveaux inscrits à traiter, remplissage par un membre de l'équipe (ne maîtrise pas Excel — le script lit l'Excel, pas eux). Document strictement confidentiel (données médicales/psy) → stockage à accès restreint, pas d'e-mail non protégé.

Réutilisable chaque rentrée. Voir [[feedback_standards]] (palette/humanizer) et [[user_role]].
