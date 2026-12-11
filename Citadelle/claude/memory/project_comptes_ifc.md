---
name: project-comptes-ifc
description: "Gestion comptes Microsoft 365 élèves @ifcxl.com via PowerShell Graph, dossier admin T:\\Ecole_IFC_Direction\\01 - Mail Office étudiants"
metadata:
  node_type: memory
  type: project
  originSessionId: 7c62eed6-5aa4-4ae1-9795-1b4ab182b37f
  modified: 2026-10-07T10:09:15.641Z
---

Comptes élèves IFC (@ifcxl.com) gérés par Microsoft Graph PowerShell. Dossier projet (admin, accès réservé à l'utilisateur) : `T:\Ecole_IFC_Direction\01 - Mail Office étudiants` (lire INSTRUCTIONS/CONTEXTE/README). Le secrétariat n'a accès qu'à `T:\Ecole_IFC\01. Mail étudiants`, qui ne doit contenir QUE `Fiches_comptes_eleves.html` (généré par `_scripts\Generer_fiches.ps1` depuis `_data\registre_comptes.csv`).

**Why:** remise à plat le 07/10/2026 (584 désactivés, 285 créés, 169 réinitialisés). L'utilisateur veut que le secrétariat ne voie que le HTML.
**How to apply:** passer par les scripts du dossier admin ; ne jamais déposer registre/scripts dans le dossier secrétariat ; jamais toucher Muriel.ngoie@, comptes english/user/utilisateur, numerique@, pasrepondre@. Connexion Graph nécessite le scope User-PasswordProfile.ReadWrite.All pour les mots de passe.
