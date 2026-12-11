/* IFC Campus : garde de la copie de travail (02/12/2026).
   Chargé en premier par chaque page de T:\Ecole_IFC\00. IFC Campus.
   Tant que ACTIF vaut true, une page ouverte depuis T: (file://) :
   - n'écrit aucun fichier (ni dans la copie, ni dans les dossiers d'origine que le navigateur aurait retenus) ;
   - n'envoie rien au site (seules les lectures GET et HEAD passent) ;
   - affiche un bandeau « Copie de travail ».
   Les pages servies par les tests (http://127.0.0.1) ne sont pas concernées.
   À la bascule : passer ACTIF à false (voir Donnees/INSTRUCTIONS.md). */
(function () {
  'use strict';
  var ACTIF = true;
  if (!ACTIF || location.protocol !== 'file:') return;
  window.IFC_COPIE_TRAVAIL = true;

  var chemin = decodeURIComponent(location.pathname).replace(/^\/([A-Za-z]:)/, '$1').replace(/\//g, '\\');
  var m = chemin.match(/\\00\. IFC Campus\\([^\\]+)/i);
  var habituel = m && !/\.html?$/i.test(m[1]) ? 'T:\\Ecole_IFC\\' + m[1] : 'les dossiers habituels de T:\\Ecole_IFC (02 à 05)';
  // 07/12/2026 : un module né dans la copie (06. Présences…) n'a pas encore de dossier habituel.
  var nouveau = m && /^(0[6-9]|[1-9]\d)\./.test(m[1]);
  var conseil = nouveau ? 'Ce module n’est pas encore en service : il sera ouvert à la bascule.' : 'Pour travailler, ouvrez ' + habituel + '.';
  var MSG = 'Copie de travail IFC Campus : rien n’est enregistré ni envoyé. ' + conseil;

  function refus() { return Promise.reject(new DOMException(MSG, 'NotAllowedError')); }
  function bloquer(proto, nom, siOption) {
    if (!proto || typeof proto[nom] !== 'function') return;
    var avant = proto[nom];
    proto[nom] = function (n, o) { return (!siOption || (o && o.create)) ? refus() : avant.apply(this, arguments); };
  }
  try {
    if (window.FileSystemFileHandle) bloquer(FileSystemFileHandle.prototype, 'createWritable');
    if (window.FileSystemDirectoryHandle) {
      bloquer(FileSystemDirectoryHandle.prototype, 'getFileHandle', true);
      bloquer(FileSystemDirectoryHandle.prototype, 'getDirectoryHandle', true);
      bloquer(FileSystemDirectoryHandle.prototype, 'removeEntry');
    }
    if (window.FileSystemHandle) { bloquer(FileSystemHandle.prototype, 'move'); bloquer(FileSystemHandle.prototype, 'remove'); }
  } catch (e) {}

  if (window.fetch) {
    var fetch0 = window.fetch;
    window.fetch = function (entree, init) {
      var methode = String((init && init.method) || (entree && entree.method) || 'GET').toUpperCase();
      return (methode === 'GET' || methode === 'HEAD') ? fetch0.apply(this, arguments) : refus();
    };
  }
  if (navigator.sendBeacon) navigator.sendBeacon = function () { return false; };

  function bandeau() {
    if (!document.body || document.getElementById('ifc-copie-travail')) return;
    var b = document.createElement('div');
    b.id = 'ifc-copie-travail';
    b.setAttribute('role', 'status');
    /* couleurs du bandeau « attention » de la DA IFC (tokens --warn / --warn-bg / --encre) */
    b.style.cssText = 'position:fixed;left:0;right:0;bottom:0;z-index:2147483647;display:flex;gap:10px;align-items:center;justify-content:center;flex-wrap:wrap;padding:8px 16px;background:#FBEFD6;color:#7A5000;border-top:1px solid #0E0E0E;font:500 13px/1.4 "Bricolage Grotesque",system-ui,sans-serif;pointer-events:none';
    var t = document.createElement('strong');
    t.textContent = 'Copie de travail';
    t.style.cssText = 'font-weight:600;color:#0E0E0E';
    var x = document.createElement('span');
    x.textContent = 'Ne pas encoder ici : rien n’est enregistré. ' + conseil;
    b.appendChild(t); b.appendChild(x);
    document.body.appendChild(b);
    document.body.style.paddingBottom = 'calc(' + (getComputedStyle(document.body).paddingBottom || '0px') + ' + 44px)';
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', bandeau); else bandeau();
})();
