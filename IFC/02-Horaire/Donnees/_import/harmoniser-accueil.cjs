const fs=require('fs');const p='app/index.html';let s=fs.readFileSync(p,'utf8');const a='_archives/accueil-harmonise-'+Date.now();fs.mkdirSync(a);fs.copyFileSync(p,a+'/index.html');s=s.replace("return box.innerHTML;};rendre();}","box.querySelectorAll('.tuiles > div').forEach(e=>{if(!e.textContent.trim())e.remove()});return '<div class=\"accueil-staff\">'+box.innerHTML+'</div>';};rendre();}");s=s.replace('Cours restant cette semaine touchés par une absence sans remplacement. Les cours sans professeur désigné sont exclus. Cette liste ne signifie pas que les étudiants ont déjà été prévenus.','Cette semaine · Absences sans remplacement. Vérifiez les groupes concernés avant de prévenir les étudiants.');s=s.replace('</style>',String.raw`
.accueil-staff{display:flex;flex-direction:column;gap:20px}
.accueil-staff>.maintenant,.accueil-staff>.prevenir,.accueil-staff>.acc-duo{margin:0}
.accueil-staff .maintenant{padding:22px 24px;gap:24px}
.accueil-staff .maintenant .graphe{display:none}
.accueil-staff .chiffres{margin-top:18px;gap:24px}
.accueil-staff .chiffres b{font-size:25px}
.accueil-staff .maintenant h2{font-size:30px}
.accueil-staff .acc-bloc{padding:0 0 8px;border-radius:12px;overflow:hidden}
.accueil-staff .acc-tete{padding:18px 20px 12px;gap:14px}
.accueil-staff .acc-tete h3{font-size:16px;line-height:1.4;flex-wrap:wrap}
.accueil-staff .acc-bloc>.aide{margin:0;padding:0 20px 16px;line-height:1.5;font-size:12px}
.accueil-staff .acc-bloc>.vide-msg{padding:8px 20px 18px;line-height:1.5}
.accueil-staff .prevenir .compte{background:color-mix(in srgb,var(--accent) 12%,var(--surface));color:var(--accent);font-size:12px;padding:3px 9px;border-radius:6px}
.accueil-staff .prevenir-liste{max-height:360px;overflow:auto;scrollbar-gutter:stable}
.accueil-staff .prevenir-ligne{grid-template-columns:155px minmax(0,1fr) auto;padding:16px 20px;gap:20px;border-color:var(--ligne);align-items:center}
.accueil-staff .prevenir-ligne>div:first-child strong{font-size:12px;font-weight:600;line-height:1.5}
.accueil-staff .prevenir-ligne small{font-size:12px;color:var(--gris);line-height:1.5;margin-top:3px}
.accueil-staff .prevenir-ligne .lien{border:0;background:none;padding:0;color:var(--texte);font:600 14px/1.4 inherit;text-align:left;cursor:pointer}
.accueil-staff .prevenir-ligne .lien:hover{text-decoration:underline;color:var(--accent)}
.accueil-staff .prevenir-ligne p{font-size:12px;margin:5px 0;color:var(--gris)}
.accueil-staff .prevenir-ligne .btn{font-size:12px;padding:8px 12px;white-space:nowrap}
.accueil-staff .acc-duo{gap:20px;align-items:start}
.accueil-staff .acc-duo .abs-ligne,.accueil-staff .chg-ligne{padding-left:20px;padding-right:20px}
.accueil-staff .tuiles{display:block}.accueil-staff .tuiles:empty{display:none}
@media(max-width:700px){.accueil-staff{gap:14px}.accueil-staff .maintenant{padding:18px;gap:18px}.accueil-staff .acc-tete{padding:16px}.accueil-staff .prevenir-ligne{grid-template-columns:1fr;gap:8px;padding:14px 16px}.accueil-staff .prevenir-ligne .btn{justify-self:start}.accueil-staff .acc-bloc>.aide{padding:0 16px 14px}.accueil-staff .prevenir-liste{max-height:none}.accueil-staff .acc-duo{gap:14px}}
</style>`);fs.writeFileSync(p,s);
