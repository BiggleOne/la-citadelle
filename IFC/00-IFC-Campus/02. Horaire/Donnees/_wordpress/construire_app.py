"""Construit l'appli de consultation des enseignants dans l'extension WordPress :
   _wordpress\\horaires-ifc\\app\\index.html        (copie adaptée de app\\index.html)
   _wordpress\\horaires-ifc\\app\\redirection.html  (page de retour de la connexion Microsoft)

Ce qui change par rapport à app\\index.html (qui n'est pas modifié) :
  - raccourcis de test retirés (même règle que preparer_installation.py) ;
  - plus de donnees.js ni etudiants.js : connexion Microsoft (MSAL), puis lecture des
    horaires auprès de l'extension avec le jeton ; l'application démarre ensuite comme avant ;
  - menu Étudiants et bloc des absences masqués, pas d'accès admin (données marquées « publique »).
À relancer après chaque modification de app\\index.html : python _wordpress\\construire_app.py
"""
import re
import sys
from pathlib import Path

RACINE = Path(__file__).parent.parent
sys.path.insert(0, str(RACINE / '_import'))
from preparer_installation import html_livrable  # noqa: E402

DEST = Path(__file__).parent / 'horaires-ifc' / 'app'

# ---------- charte d'Ixelles, commune aux deux pages du site (profs et public) ; l'appli admin garde « Calme » ----------
POLICES = '<link href="https://fonts.googleapis.com/css2?family=Expletus+Sans:wght@400;700&family=Montserrat:ital,wght@0,300;0,400;0,500;0,600;0,700;1,300&display=swap" rel="stylesheet">'
PALETTE = "['#00928E','#C2913F','#5B7DB1','#B5654A','#7A9A4E','#8E6BA8','#3E7F9C','#C47A93','#6B8E7F','#A08A5A','#4F6D8A','#B07B3A']"

STYLE_IXELLES = """<style>
/* Pages du site (profs et public) - règles d'affichage du 14/10/2026 :
   un horaire est un tableau à lire. Traits fins, angles droits, aucune ombre, aucune animation.
   Couleur du cours = fond pâle de la case. Local en gras sur sa propre ligne. Charte d'Ixelles. */
:root,:root[data-theme]{
  --fond:#F7F5F2; --surface:#FFFFFF; --lateral:#004A47;
  --ligne:#D9D9D6; --ligne-forte:#BDBDB8;
  --encre:#2C2C2C; --texte:#2C2C2C; --gris:#6B6B6B; --doux:#9A9A96;
  --voile:#F0EFEC; --charbon:#006B68; --charbon-2:#004A47;
  --accent:#00928E; --accent-pale:#E0F4F3;
  --rayon:0px; --rayon-s:3px;
}
body{font-family:Montserrat,system-ui,sans-serif;font-size:14px}
h1,h2,h3{font-family:Montserrat,system-ui,sans-serif;font-weight:600;letter-spacing:0}
.entete h2,.maintenant h2,.prog h3,#hifc-porte h1{font-family:"Expletus Sans",Montserrat,sans-serif!important;font-weight:700!important;letter-spacing:0!important}
.theme,.etu-menu,.pastille-titre,#bImprimer{display:none!important}
#app>*{animation:none!important}
*{box-shadow:none!important}
.carte,.fiche,.tuile,.prog,.acc-bloc{border-radius:0!important;background:#fff!important}

/* barre latérale : vert nuit, texte simple */
body>header{background:#004A47!important;border-color:#004A47!important}
.menu{background:transparent!important}
.logo{color:#fff}
.logo::before{display:none}
.logo small{color:#9FC4C2}
.menu button{color:#CFE3E1;border:0!important;border-radius:0;padding:8px 10px}
.menu button svg{opacity:.8}
.menu button:hover{background:rgba(255,255,255,.07)}
.menu button.actif{background:transparent!important;color:#fff!important;font-weight:600;border-left:3px solid #fff!important;padding-left:7px}
.recherche input{background:rgba(255,255,255,.08)!important;border:1px solid rgba(255,255,255,.25)!important;border-radius:3px!important;color:#fff!important}
.recherche input::placeholder{color:#B9D3D1!important}
.recherche svg{stroke:#fff}
.recherche::after{display:none}
.site-retour{color:#CFE3E1!important;text-decoration:none}
.actions .btn.clair{background:transparent;border:1px solid rgba(255,255,255,.35);color:#fff}

/* boutons et liens */
.btn{border-radius:3px;background:#006B68;border-color:#006B68}
.btn:hover{background:#004A47}
.btn.clair{background:#fff;color:#006B68;border:1px solid #006B68}
.btn.clair:hover{background:#F0F7F6}
a[data-nav]{text-decoration:none}
.fil,.fil a{color:#6B6B6B;text-decoration:none}

/* bandeau de mise à jour */
.bandeau{background:#F7F5F2;color:#6B6B6B;border-bottom:1px solid var(--ligne)}

/* en-tête de fiche */
.entete{margin-bottom:0;padding-bottom:0}
.entete h2{font-size:30px;color:#004A47}
.entete .sous{margin-top:4px;color:#6B6B6B}
.entete .sous b{color:#2C2C2C}
.entete .droite{width:100%;margin-left:0;gap:24px;border-bottom:1px solid var(--ligne);margin-top:10px}
.vue-choix,.semaine{background:none!important;border:0!important;border-radius:0!important;padding:0!important}
.vue-choix button{border-radius:0!important;padding:9px 0!important;margin-right:20px;color:#6B6B6B;font-weight:500;background:none!important;border-bottom:2px solid transparent!important}
.vue-choix button.actif{color:#2C2C2C!important;font-weight:600;border-bottom-color:#00928E!important}
.semaine button{border-radius:0!important;color:#6B6B6B}
.semaine span{font-weight:600;color:#2C2C2C;min-width:0}
.semaine button[data-sem="0"]{color:#006B68;font-weight:600}
.semaine input{display:none}
.imp-fiche{margin-left:auto}
.entete+.carte,.mjours+.carte,#app .carte-table{margin-top:16px}

/* grille de la semaine */
.carte-table{border:1px solid var(--ligne)}
.grille th{font-weight:600;font-size:13.5px;color:#2C2C2C;background:#fff;border-left:1px solid var(--ligne)}
.grille th small{color:#6B6B6B;font-size:11.5px}
.grille th.auj{background:#fff!important;color:#2C2C2C!important;box-shadow:inset 0 -3px 0 #00928E!important}
.grille th.auj small{color:#6B6B6B!important}
.grille th:first-child{width:62px}
.grille td{padding:0;height:74px;border-color:var(--ligne)}
.grille td.heure{padding:9px 8px;font-size:12.5px;color:#6B6B6B;line-height:1.4;background:#fff}
.grille td.heure::first-line{font-weight:600;color:#2C2C2C}
.grille td[style*="--c"]{background:color-mix(in srgb,var(--c) 16%,#fff)}
.grille td.conge,.grille td.rien{background:#FBFAF8;color:#6B6B6B;font-style:italic;text-align:center;vertical-align:middle}
.seance{border:0!important;border-radius:0;background:none!important;padding:8px 10px;margin:0;font-size:12px;cursor:pointer}
.seance+.seance{border-top:1px solid rgba(0,0,0,.08)!important}
.seance::before{display:none}
.seance:hover{background:rgba(0,0,0,.03)!important}
.seance b{font-weight:600;font-size:13px;line-height:1.3;color:#2C2C2C}
.seance .l2{display:flex;gap:8px;align-items:baseline;margin-top:5px}
.seance .loc{font-weight:700;font-size:13.5px;color:#004A47}
.seance .code{display:inline;margin:0 0 0 auto;font-size:11px;color:#6B6B6B;font-weight:400}
.seance .qui{font-size:11.5px;color:#4A4A4A;margin-top:1px}
.seance .qui a[data-nav]{color:#4A4A4A;font-weight:400}
.seance .hl{color:#2C2C2C;font-size:11.5px;font-weight:600}
.prog .loc,.prog .local{border-radius:3px}
.badge{display:block;background:none!important;border:0!important;padding:0;margin:0 0 2px;font-size:10.5px;font-weight:600;text-transform:uppercase;letter-spacing:.04em;color:#6B6B6B}
.badge.annule{color:#A33D1E}
.seance.annulee b{text-decoration:line-through}

/* vue toute l'année */
.annee th{color:#2C2C2C;font-weight:600;background:#fff}
.annee td{border-color:var(--ligne)}
.annee tr.courante td{background:#F3F9F8}
.annee tr.courante td.sem{box-shadow:inset 3px 0 0 #00928E!important}
.mini{border-radius:0;background:color-mix(in srgb,var(--c) 16%,#fff)!important}
.mini::before{display:none}
.mini .l{background:none;color:#004A47;font-weight:700;padding:0}

/* liste des sections */
.cartes{gap:0;border-top:1px solid var(--ligne);border-left:1px solid var(--ligne)}
.fiche{border:0!important;border-right:1px solid var(--ligne)!important;border-bottom:1px solid var(--ligne)!important;padding:14px 16px}
.fiche:hover{background:#F3F9F8!important}
.fiche b{font-weight:600;font-size:15.5px;color:#004A47}
.fiche b::before{display:none}
.fiche .l3{color:#2C2C2C}

/* accueil des profs : sobre, sans effet */
.maintenant{background:#fff!important;color:#2C2C2C;border:1px solid var(--ligne);border-radius:0}
.maintenant::after,.graphe,.flux h3 .direct{display:none!important}
.maintenant h2{color:#004A47!important}
.maintenant .quand,.chiffres span,.flux .rang .h,.flux .vide{color:#6B6B6B!important}
.chiffres b{color:#2C2C2C!important;font-weight:600}
.flux h3{color:#2C2C2C!important;font-weight:600}
.flux .rang{border-top:1px solid var(--ligne)}
.flux .rang:hover{color:inherit;background:#F7F5F2}
.flux .rang .loc,.ligne .loc{background:none!important;border:0!important;color:#004A47!important;font-weight:700;padding:0}
.flux .rang .sec,.puce.sec::before{display:none}
.puce{border-radius:3px}
.jours button{border-radius:0}
.jours button.actif{background:#fff;color:#2C2C2C;border-color:var(--ligne);box-shadow:inset 0 -3px 0 #00928E!important}
.jours button.actif b{color:#2C2C2C}

/* téléphone */
@media (max-width:700px){
  .menu{background:#004A47!important;border-top:1px solid #006B68!important}
  .menu button.actif{border-left:0!important;padding-left:2px;box-shadow:inset 0 3px 0 #fff!important}
  .entete h2{font-size:24px}
  .entete .droite{gap:8px}
  .imp-fiche{display:none}
  .mjours{background:var(--fond);border-bottom:1px solid var(--ligne);gap:0;padding:0}
  .mjours button{border:0!important;border-radius:0!important;background:none!important;color:#6B6B6B!important;font:600 13px Montserrat,sans-serif}
  .mjours button.actif{color:#2C2C2C!important;box-shadow:inset 0 -3px 0 #00928E!important}
  .mjours button.actif small{color:#6B6B6B!important}
  .grille td{height:auto}
  .grille td.vide{height:44px}
  .seance{padding:10px 12px}
  .seance b{font-size:14.5px}
}

/* impression A4 paysage */
@media print{
  .grille th.auj{box-shadow:none!important}
  .grille td{height:66px}
  .seance{padding:6px 8px}
  .seance b{font-size:11px}
  .seance .loc{font-size:11px}
  .seance .code,.seance .qui{font-size:9px}
  .badge{font-size:8px}
}
</style>"""

STYLE = POLICES + STYLE_IXELLES + """<style>
.etu-menu{display:none!important}
section.acc-bloc:has([data-abs-ajout]){display:none!important}
#hifc-porte{position:fixed;inset:0;z-index:9999;display:flex;align-items:center;justify-content:center;background:#004A47;font:15px/1.5 Montserrat,system-ui,sans-serif;color:#2C2C2C}
#hifc-porte .boite{background:#F7F5F2;border-radius:14px;padding:36px 40px;max-width:420px;width:calc(100% - 32px);box-shadow:0 20px 60px rgba(0,0,0,.35);border-top:6px solid #00928E}
#hifc-porte h1{font:700 30px/1.15 "Expletus Sans",Montserrat,sans-serif;margin:0 0 6px;color:#004A47}
#hifc-porte p{margin:0 0 22px;color:#6B6B6B}
#hifc-porte button{font:600 15px Montserrat,system-ui,sans-serif;background:#00928E;color:#fff;border:0;border-radius:8px;padding:12px 18px;cursor:pointer;width:100%}
#hifc-porte button:hover{background:#006B68}
#hifc-porte button.clair{background:transparent;color:#6B6B6B;margin-top:10px;font-weight:500}
#hifc-porte .msg{font-size:14px;color:#A33D1E;margin-top:14px;min-height:1em}
</style>"""

PORTE = """<div id="hifc-porte"><div class="boite">
  <h1>Horaires IFC</h1>
  <p id="hifc-texte">Accès réservé au personnel de l’IFC.</p>
  <button id="hifc-connexion" hidden>Se connecter avec Microsoft</button>
  <button id="hifc-autre" class="clair" hidden>Changer de compte</button>
  <div class="msg" id="hifc-msg"></div>
</div></div>"""

CHARGEUR = r"""<script src="msal-browser.min.js"></script>
<script>
/* Horaires IFC, version enseignants : connexion Microsoft puis lecture des horaires auprès de l'extension.
   Le jeton d'identité est vérifié par le serveur (signature, application, groupe du personnel). */
(async () => {
  const racine = location.pathname.split('/wp-content/')[0];
  const api = chemin => location.origin + racine + '/?rest_route=/horaires-ifc/v1/' + chemin;
  const $ = id => document.getElementById(id);
  const texte = t => { $('hifc-texte').textContent = t; };
  const erreur = t => { $('hifc-msg').textContent = t || ''; };
  const SCOPES = ['openid', 'profile'];

  let conf;
  try { conf = await (await fetch(api('config'), {cache: 'no-store'})).json(); } catch (e) {}
  if (!conf || !conf.tenant || !conf.client) { texte('Horaires pas encore configurés sur ce site.'); return; }

  const appli = new msal_PLACEHOLDER.PublicClientApplication({
    auth: { clientId: conf.client, authority: 'https://login.microsoftonline.com/' + conf.tenant,
            redirectUri: new URL('redirection.html', location.href).href },
    cache: { cacheLocation: 'localStorage' }
  });
  await appli.initialize();

  async function charger(jeton) {
    texte('Chargement des horaires…'); erreur('');
    const r = await fetch(api('donnees'), { headers: { 'X-Horaires-Jeton': jeton }, cache: 'no-store' });
    if (!r.ok) {
      let m = 'Accès refusé.';
      try { m = (await r.json()).erreur || m; } catch (e) {}
      texte('Accès réservé au personnel de l’IFC.'); erreur(m);
      $('hifc-connexion').hidden = true; $('hifc-autre').hidden = false;
      return;
    }
    window.DONNEES = await r.json();
    const s = document.createElement('script');
    s.textContent = document.getElementById('hifc-app').textContent;
    document.body.appendChild(s);
    $('hifc-porte').remove();
  }

  async function connexion(choisirCompte) {
    erreur('');
    try {
      const rep = await appli.loginPopup({ scopes: SCOPES, prompt: choisirCompte ? 'select_account' : undefined });
      appli.setActiveAccount(rep.account);
      await charger(rep.idToken);
    } catch (e) {
      erreur(/popup_window_error|empty_window/.test(e.errorCode || '') ? 'La fenêtre de connexion a été bloquée : autorisez les fenêtres surgissantes pour ce site.' : (e.errorCode === 'user_cancelled' ? '' : 'Connexion impossible : ' + (e.errorMessage || e.message)));
    }
  }
  $('hifc-connexion').onclick = () => connexion(false);
  $('hifc-autre').onclick = async () => {
    const c = appli.getActiveAccount() || appli.getAllAccounts()[0];
    if (c) await appli.clearCache({ account: c });
    connexion(true);
  };

  const compte = appli.getActiveAccount() || appli.getAllAccounts()[0];
  if (compte) {
    try {
      const rep = await appli.acquireTokenSilent({ scopes: SCOPES, account: compte });
      await charger(rep.idToken);
      return;
    } catch (e) { /* session expirée : on redemande */ }
  }
  texte('Accès réservé au personnel de l’IFC. Connectez-vous avec votre compte Microsoft de l’école.');
  $('hifc-connexion').hidden = false;
})();
</script>""".replace('msal_PLACEHOLDER', 'msal')

REDIRECTION = """<!doctype html>
<html lang="fr"><head><meta charset="utf-8"><title>Connexion</title></head>
<body style="font:15px system-ui;color:#6B6862;padding:24px">Connexion en cours…</body></html>
"""


# ---------- page publique « Horaires des sections » : sans connexion, sans aucun nom, charte d'Ixelles ----------
STYLE_PUBLIC = POLICES + STYLE_IXELLES + """<style>
#hifc-porte{position:fixed;inset:0;z-index:9999;display:flex;align-items:center;justify-content:center;background:#F7F5F2;font:15px Montserrat,system-ui,sans-serif;color:#6B6B6B}
</style>"""

PORTE_PUBLIC = '<div id="hifc-porte"><p id="hifc-texte">Chargement des horaires…</p></div>'

CHARGEUR_PUBLIC = r"""<script>
/* Horaires des sections (page publique) : aucune connexion ; la version reçue ne contient aucun nom de prof (tri fait par l'extension). */
(async () => {
  const racine = location.pathname.split('/wp-content/')[0];
  try {
    const r = await fetch(location.origin + racine + '/?rest_route=/horaires-ifc/v1/public');
    if (!r.ok) throw new Error(r.status);
    window.DONNEES = await r.json();
  } catch (e) { document.getElementById('hifc-texte').textContent = 'Les horaires ne sont pas disponibles pour le moment. Réessayez un peu plus tard.'; return; }
  const s = document.createElement('script');
  s.textContent = document.getElementById('hifc-app').textContent;
  document.body.appendChild(s);
  document.getElementById('hifc-porte').remove();
})();
</script>"""


def assembler(html, porte, chargeur, style):
    ancien = '<script src="donnees.js"></script>\n<script src="etudiants.js"></script>\n<script>'
    if html.count(ancien) != 1:
        sys.exit('ERREUR : chargement de donnees.js / etudiants.js introuvable dans app\\index.html (structure changée ?).')
    html = html.replace(ancien, porte + '\n' + chargeur + '\n<script type="text/plain" id="hifc-app">')
    if html.count('</head>') != 1:
        sys.exit('ERREUR : </head> introuvable.')
    html = html.replace('</head>', style + '\n</head>')
    for ancienne in ("D.sections.forEach((s, i) => s.bord = ['#D65F36', '#6FAEE8', '#8C88EA', '#E3AE45', '#79AA86', '#D98AA0', '#5E9C9A', '#B99B6B', '#6C7FA3', '#A675B5', '#9A9A55', '#C0785A']",
                     "const PAL_COURS = ['#D65F36','#6FAEE8','#8C88EA','#E3AE45','#79AA86','#D98AA0','#5E9C9A','#B99B6B','#6C7FA3','#A675B5','#9A9A55','#C0785A']"):
        if html.count(ancienne) != 1:
            sys.exit('ERREUR : palette introuvable : ' + ancienne[:40])
        html = html.replace(ancienne, ancienne.split('[')[0] + PALETTE)
    html = re.sub(r"/\* mot de passe admin :.*?\*/\r?\nconst EMPREINTE_DEFAUT = '[0-9a-f]{64}';", "const EMPREINTE_DEFAUT = '';", html)
    for interdit in ('donnees.js"', 'etudiants.js"', '@test-admin', 'IFC2026'):
        if interdit in html.replace('Fichier <b>donnees.js</b>', ''):
            sys.exit(f'ERREUR : « {interdit} » encore présent.')
    return html


def construire():
    html = html_livrable()
    DEST.mkdir(parents=True, exist_ok=True)
    (DEST / 'index.html').write_text(assembler(html, PORTE, CHARGEUR, STYLE), encoding='utf-8')
    (DEST / 'public.html').write_text(assembler(html, PORTE_PUBLIC, CHARGEUR_PUBLIC, STYLE_PUBLIC), encoding='utf-8')
    (DEST / 'redirection.html').write_text(REDIRECTION, encoding='utf-8')
    if not (DEST / 'msal-browser.min.js').exists():
        sys.exit('ERREUR : msal-browser.min.js manquant dans ' + str(DEST))
    print('Prêt :', DEST.relative_to(RACINE))
    for f in sorted(DEST.iterdir()):
        print(f'  {f.name}  {f.stat().st_size // 1024} Ko')


if __name__ == '__main__':
    construire()
