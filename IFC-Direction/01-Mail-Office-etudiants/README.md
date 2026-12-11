# Comptes Microsoft 365 des élèves IFC

Gestion des comptes élèves `@ifcxl.com` : création, mots de passe, désactivation et fiches à imprimer.

## Deux dossiers

| Dossier | Accès | Contenu |
|---|---|---|
| `T:\Ecole_IFC_Direction\01 - Mail Office étudiants` (ce dossier) | direction / économat uniquement | registre, scripts, archives, ce README |
| `T:\Ecole_IFC\01. Mail étudiants` | secrétariat | **uniquement** `Fiches_comptes_eleves.html` |

Les scripts écrivent le fichier HTML directement dans le dossier du secrétariat. Ne rien y déposer d'autre.

## Pour le secrétariat

Le secrétariat n'a accès qu'au fichier **`T:\Ecole_IFC\01. Mail étudiants\Fiches_comptes_eleves.html`** (double-clic). Une page A4 par élève, avec identifiant, mot de passe et marche à suivre pour Teams, Outlook et office.com.

- Rechercher un élève dans la barre du haut (nom, prénom ou adresse, sans se soucier des accents).
- Cocher « Imprimer cette fiche » sur les élèves voulus, puis **Imprimer la sélection**.
- Dans la fenêtre d'impression : format A4, cocher **Graphiques d'arrière-plan**.

Le fichier ne se modifie pas à la main. Il est régénéré automatiquement par les scripts.

## Structure

```
01 - Mail Office étudiants\      (dossier Direction)
  README.md / INSTRUCTIONS.md / CONTEXTE.md
  _data\
    registre_comptes.csv         liste de référence : Nom, Prénom, Adresse, MotDePasse, Historique
    nouveaux_eleves.csv          à remplir avant une création (colonnes Nom, Prénom ;
                                 tout format CSV d'Excel accepté)
  _scripts\
    1_Creer_nouveaux_eleves.ps1
    2_Nouveau_mot_de_passe.ps1
    3_Desactiver_eleve.ps1
    Generer_fiches.ps1
    _commun.ps1                  fonctions partagées (ne pas lancer)
    modeles\                     modèle HTML des fiches
  _archives\
    2026-10-07_mise_en_place\    fichiers de l'opération du 07/10/2026
    journaux\                    un journal CSV par opération
```

## Commandes utiles

Ouvrir **Windows PowerShell**, puis :

```powershell
cd "T:\Ecole_IFC_Direction\01 - Mail Office étudiants\_scripts"
Set-ExecutionPolicy -Scope Process Bypass -Force
```

Si PowerShell est lancé **en administrateur**, le lecteur T: n'existe pas. Utiliser alors le chemin réseau :

```powershell
cd "\\xlsvfil01.ixelles.lan\Dept\03_Education_Culture_et_Sport\IP_Ecoles\Ecole_IFC_Direction\01 - Mail Office étudiants\_scripts"
```

### Créer de nouveaux élèves, pas à pas

1. Ouvrir `_data\nouveaux_eleves.csv` dans Excel, remplir Nom (colonne A) et Prénom (colonne B).
2. Enregistrer en CSV (n'importe quel type), fermer Excel.
3. Lancer `.\1_Creer_nouveaux_eleves.ps1`, taper `OUI`.
4. Le script crée les comptes, met à jour le registre, vide la liste et publie les fiches.

| Besoin | Commande |
|---|---|
| Créer des comptes | remplir `_data\nouveaux_eleves.csv`, puis `.\1_Creer_nouveaux_eleves.ps1` |
| Nouveau mot de passe | `.\2_Nouveau_mot_de_passe.ps1 -Adresses "prenom.nom@ifcxl.com"` |
| Désactiver un élève | `.\3_Desactiver_eleve.ps1 -Adresses "prenom.nom@ifcxl.com"` |
| Refaire les fiches | `.\Generer_fiches.ps1` |

Plusieurs adresses : `-Adresses "a@ifcxl.com","b@ifcxl.com"`.

### Si les fiches sont ouvertes au secrétariat

`Generer_fiches.ps1` renomme l'ancienne version (fichier caché `~ancien_...`, supprimé au passage suivant) et publie la nouvelle. Si le fichier est complètement bloqué, la version à jour est publiée sous `Fiches_comptes_eleves_maj.html`. Relancer `.\Generer_fiches.ps1` une fois le fichier fermé partout pour revenir à un seul fichier.

Prérequis (une seule fois par PC, PowerShell fermé puis rouvert avant connexion) :

```powershell
Install-Module Microsoft.Graph.Users, Microsoft.Graph.Users.Actions -Scope CurrentUser -Force
```
