---
name: Standards visuels et texte EPEP
description: Palette Ixelles obligatoire, skill humanizer sur tout texte, standards Excel stricts
type: feedback
originSessionId: afe56161-ddc8-40b2-9709-aeac8dfa9c2c
modified: 2026-09-10T22:27:07.511Z
---
Toujours appliquer la palette Ixelles sur tous les documents visuels et HTML :
- Principale Teal `#00928E`, Profond `#006B68`, Nuit `#004A47`, Pâle `#E0F4F3`
- Fond page `#F7F5F2`, Texte `#2C2C2C`, Gris `#6B6B6B`, Accent sable `#E8DCC8`
- Typographie : Expletus Sans (titres), Montserrat (corps/données)

**Why:** C'est la charte graphique de l'EPEP Ixelles, à respecter sur tous les livrables.

**How to apply:** Aucune autre palette ou police. Vérifier chaque fichier HTML/CSS/Excel avant livraison.

---

Appliquer le skill `humanizer` obligatoirement sur tout texte produit.

**Why:** Les textes à destination des parents, de la direction ou de l'administration ne doivent pas sonner "IA".

**How to apply:** Double-pass final ("Ça sonne IA ?", corriger si oui). Phrases courtes, ton adapté au destinataire.

---

Ne jamais utiliser le tiret cadratin `—` (ni `–`), ni les points de suspension `…`. Vaut pour les livrables (Excel, HTML, docs) ET les réponses dans le chat.

**Why:** L'utilisateur n'aime pas ce caractère et le trouve trop "IA".

**How to apply:** Remplacer par un tiret simple `-`, deux-points, parenthèses, ou reformuler. Écrire `...` si vraiment nécessaire. Scanner les fichiers générés avant livraison.

---

Standards Excel :
- Formules plutôt que valeurs saisies
- Format montants `#,##0.00`, dates `JJ/MM/AAAA`
- Filtres activés, première ligne figée
- Mise en forme conditionnelle palette Ixelles
- Vérifier chaque formule avant livraison
