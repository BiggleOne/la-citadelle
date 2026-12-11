from pathlib import Path

root = Path(__file__).resolve().parent
p = root / 'Plateforme-v2.html'
if 'const EPEP_VERSION = "2.13.0";' in p.read_text(encoding='utf-8'):
    data = p.read_bytes().replace(b'Profils formation et certifications', b'Profils formation et certification')
    p.write_bytes(data)
    for name in ['INSTRUCTIONS.md', 'CONTEXTE.md', 'README.md']:
        f = root / name
        text = f.read_text(encoding='utf-8')
        if name == 'INSTRUCTIONS.md':
            text = text.replace('`2.12.0`', '`2.13.0`').replace('conserver deux espaces distincts : `Ressources de l\'equipe` et `Programme CECP`.', 'conserver trois espaces distincts : `Ressources de l\'equipe`, `Programme CECP` et `Profils formation/certification`.')
            text += '\n- Le dossier racine des profils porte le nom exact `Profils formation et certification` dans `EPEP - Ressources`. Afficher tous ses documents et sous-dossiers par secteur, sans nouvelles colonnes. Exclure son contenu des ressources de l\'equipe. Les exemples `PROFILES_PREVIEW_RESOURCES` restent locaux.\n'
        elif name == 'CONTEXTE.md':
            start = text.index('`2.12.0`')
            end = text.index('\n', start)
            text = text[:start] + '`2.13.0` — 15 septembre 2026. Ajout de Profils formation/certification, connecté au dossier exact `Profils formation et certification` de la bibliothèque existante. Navigation par secteur et sous-dossiers, recherche globale, tous formats de documents. Validation SharePoint et Elementor à effectuer après publication.' + text[end:]
            text = text.replace('|---|---|---|', '|---|---|---|\n| `2.13.0` | 15/09/2026 | Espace Profils formation/certification ; même bibliothèque SharePoint ; dossiers par secteur |', 1)
        else:
            text = text.replace('**`2.12.0`** - 10 septembre 2026', '**`2.13.0`** - 15 septembre 2026')
            text += '\n## Profils de formation et de certification\n\nDans `Ressources pédagogiques`, ouvrir `Profils formation/certification`. Dans la bibliothèque `EPEP - Ressources`, créer le dossier exact `Profils formation et certification`, puis les dossiers par secteur et y déposer les documents. Les sous-dossiers sont pris en charge. Cliquer sur `Actualiser` pour relire SharePoint. Aucun nouveau type ni colonne nécessaire. Le dépôt classé se fait directement dans SharePoint.\n'
        f.write_text(text, encoding='utf-8')
    raise SystemExit(0)
s = p.read_bytes().decode('utf-8')
newline = '\r\n' if '\r\n' in s else '\n'
s = s.replace('\r\n', '\n')
def replace(old, new):
    global s
    assert old in s, old[:100]
    s = s.replace(old, new, 1)

replace('const EPEP_VERSION = "2.12.0";', 'const EPEP_VERSION = "2.13.0";')
replace('.resource-mode-switch{display:inline-flex;', '.resource-mode-switch{display:inline-flex;flex-wrap:wrap;max-width:100%;')
replace('const CECP_PREVIEW_RESOURCES = [', '''// Exemples locaux uniquement : aucun envoi vers SharePoint.
const PROFILES_PREVIEW_RESOURCES = [
{ id:"profiles-root", title:"Profils formation et certifications", isFolder:true, folderPath:"/EPEP - Ressources" },
{ id:"profiles-bois", title:"Bois", isFolder:true, folderPath:"/EPEP - Ressources/Profils formation et certifications" },
{ id:"profiles-vente", title:"Vente", isFolder:true, folderPath:"/EPEP - Ressources/Profils formation et certifications" },
{ id:"profiles-cert", title:"Certifications", isFolder:true, folderPath:"/EPEP - Ressources/Profils formation et certifications/Bois" },
{ id:"profiles-pdf", title:"Exemple - Profil de formation.pdf", isFolder:false, folderPath:"/EPEP - Ressources/Profils formation et certifications/Bois", webUrl:"#" },
{ id:"profiles-doc", title:"Exemple - Profil de certification.docx", isFolder:false, folderPath:"/EPEP - Ressources/Profils formation et certifications/Bois/Certifications", webUrl:"#" },
];
const CECP_PREVIEW_RESOURCES = [''')
replace('window.EPEP_PREVIEW_MODE ? CECP_PREVIEW_RESOURCES : []', 'window.EPEP_PREVIEW_MODE ? [...CECP_PREVIEW_RESOURCES, ...PROFILES_PREVIEW_RESOURCES] : []')
replace('const CECP_ROOT_NAME = "Programme CECP";', '''const PROFILE_ROOT_NAME = "Profils formation et certifications";
const isProfilesMode = resourceMode === "profiles";
const CECP_ROOT_NAME = isProfilesMode ? PROFILE_ROOT_NAME : "Programme CECP";
const browserLabel = isProfilesMode ? "Profils formation/certification" : "Programme CECP";
const selectResourceMode = (mode) => { setResourceMode(mode); setCecpPath([]); setCecpSearch(""); };''')
replace('const isCecpResource = (resource) => {\nif (normalizeResourceKey(resource.title) === cecpRootKey) return true;\nreturn splitResourcePath(resource.folderPath).some(segment => normalizeResourceKey(segment) === cecpRootKey);\n};', '''const belongsToRoot = (resource, rootName) => {
const key = normalizeResourceKey(rootName);
return (resource.isFolder && normalizeResourceKey(resource.title) === key) || splitResourcePath(resource.folderPath).some(segment => normalizeResourceKey(segment) === key);
};
const isCecpResource = (resource) => belongsToRoot(resource, CECP_ROOT_NAME);''')
replace('!resource.isFolder && isPdfResource(resource)', '!resource.isFolder && (isProfilesMode || isPdfResource(resource))')
replace('!isCecpResource(r) && !RESERVED_RESOURCE_TYPES', '!belongsToRoot(r, "Programme CECP") && !belongsToRoot(r, PROFILE_ROOT_NAME) && !RESERVED_RESOURCE_TYPES')
replace('const cleanCecpTitle = (title) => String(title || "")', 'const cleanCecpTitle = (title) => isProfilesMode ? String(title || "") : String(title || "")')
s = s.replace('onClick={() => setResourceMode("team")}', 'onClick={() => selectResourceMode("team")}').replace('onClick={() => setResourceMode("cecp")}', 'onClick={() => selectResourceMode("cecp")}')
replace('Programme CECP <span>{cecpFiles.length || "—"}</span>', 'Programme CECP <span>{resources.filter(r => belongsToRoot(r, "Programme CECP") && !r.isFolder && isPdfResource(r)).length || "—"}</span>')
replace('Programme CECP <span>{resources.filter(r => belongsToRoot(r, "Programme CECP") && !r.isFolder && isPdfResource(r)).length || "—"}</span>\n</button>', '''Programme CECP <span>{resources.filter(r => belongsToRoot(r, "Programme CECP") && !r.isFolder && isPdfResource(r)).length || "—"}</span>
</button>
<button type="button" role="tab" aria-selected={isProfilesMode} className={isProfilesMode ? "active" : ""} onClick={() => selectResourceMode("profiles")}>
<Icon.Folder size={18} /> Profils formation/certification <span>{resources.filter(r => belongsToRoot(r, PROFILE_ROOT_NAME) && !r.isFolder).length || "—"}</span>
</button>''')
replace('aria-label="Explorateur du Programme CECP"', 'aria-label={`Explorateur : ${browserLabel}`}')
replace('}}>Programme CECP</button>', '}}>{browserLabel}</button>')
replace('placeholder="Rechercher une séquence dans tout le programme…" aria-label="Rechercher dans le Programme CECP"', 'placeholder={isProfilesMode ? "Rechercher un profil ou un secteur…" : "Rechercher une séquence dans tout le programme…"} aria-label={`Rechercher dans ${browserLabel}`}')
replace('Connectez-vous pour parcourir le dossier Programme CECP.', 'Connectez-vous pour parcourir le dossier {CECP_ROOT_NAME}.')
replace('Aucune séquence trouvée', '{isProfilesMode ? "Aucun profil trouvé" : "Aucune séquence trouvée"}')
replace('Essayez un mot du titre, une matière ou un niveau.', '{isProfilesMode ? "Essayez un mot du titre ou le nom du secteur." : "Essayez un mot du titre, une matière ou un niveau."}')
replace('|| "Récapitulatifs"}', '|| (isProfilesMode ? "Profils" : "Récapitulatifs")}')
replace('Dossier Programme CECP introuvable', 'Dossier {CECP_ROOT_NAME} introuvable')
replace('{cecpFolderFileCount(folder)} PDF', '{cecpFolderFileCount(folder)} {isProfilesMode ? "document(s)" : "PDF"}')
replace('{cecpPath.length ? "Documents" : "Récapitulatifs"}', '{cecpPath.length || isProfilesMode ? "Documents" : "Récapitulatifs"}')
replace('{cecpCurrentFiles.length} PDF', '{cecpCurrentFiles.length} {isProfilesMode ? "document(s)" : "PDF"}')
replace('<small>Document PDF{resource.dateAdded', '<small>{isProfilesMode ? "Document" : "Document PDF"}{resource.dateAdded')
replace("Aucun PDF n'est disponible à cet emplacement.", '{isProfilesMode ? "Aucun document disponible dans ce dossier." : "Aucun PDF disponible à cet emplacement."}')
replace('<Modal onClose={() => setShowWhatsNew(false)} title="Nouveautés de la plateforme">', '''<Modal onClose={() => setShowWhatsNew(false)} title="Nouveautés de la plateforme">
<div style={{ marginBottom: 20 }}><strong>15/09/2026 — Profils de formation et de certification</strong><p>Dans Ressources pédagogiques, le nouvel espace « Profils formation/certification » permet de parcourir les dossiers par secteur et de rechercher un document.</p></div>''')
p.write_bytes(s.replace('\n', newline).encode('utf-8'))
