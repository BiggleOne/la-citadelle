from pathlib import Path
import re

p = Path(__file__).with_name('Stages-v1.html')
s = p.read_text(encoding='utf-8')
s = s.replace("const STAGES_VERSION = '2.4.0'", "const STAGES_VERSION = '2.5.0'")
s = s.replace('#epep-stages[data-view="journey"] .view-journey', '#epep-stages[data-view="companies"] .view-companies,\n    #epep-stages[data-view="journey"] .view-journey', 1)
s = s.replace('            <button class="nav-item" type="button" data-app-view="journey">', '            <button class="nav-item" type="button" data-app-view="companies"><span class="nav-dot"></span>Entreprises</button>\n            <button class="nav-item" type="button" data-app-view="journey">', 1)
fields = [('Name','companyName','Titre','Dénomination'),('Sector','companySector',"Secteur d’activité",'Secteur d’activités'),('Address','companyAddressStreet','Adresse','Adresse'),('Postal','companyPostal','Code postal','Code postal'),('City','companyCity','Ville','Ville'),('Phone','companyPhone','Téléphone','Téléphone'),('Email','companyEmail','Email','E-mail'),('Legal','companyLegal','Forme juridique','Forme juridique'),('Onss','companyOnss','N°ONSS/RC','N° ONSS / RC'),('Rep','companyRep','Représentant','Représentant'),('RepFunction','companyRepFunction','Fonction du représentant','Fonction du représentant'),('Insurer','companyInsurer',"Compagnie d’assurance",'Compagnie d’assurance'),('Policy','companyPolicy','N° de police','N° de police')]
inputs = '\n'.join(f'<div class="field"><label for="company{id}">{label}</label><input class="input" id="company{id}" type="{"email" if id=="Email" else "tel" if id=="Phone" else "text"}" {"required" if id=="Name" else ""}></div>' for id,prop,col,label in fields)
view = '''          <form class="visit-form app-view view-companies is-locked" id="companiesForm">
            <div class="form-content">
              <section class="form-section">
                <h2 class="section-title">Choisir une entreprise</h2>
                <p class="section-desc">Retrouvez les lieux de stage et mettez leurs informations à jour.</p>
                <div class="field"><label for="companySelect">Entreprise</label><select class="input" id="companySelect"><option value="">Chargement des entreprises…</option></select></div>
                <p class="field-help" id="companyStatus" role="status">Sélectionnez une entreprise pour consulter sa fiche.</p>
              </section>
              <section class="form-section" id="companyDetails" hidden>
                <h2 class="section-title">Informations de l’entreprise</h2>
                <p class="section-desc">Modifiez les champs nécessaires, puis enregistrez. Les conventions déjà archivées restent inchangées.</p>
                <div class="fields-grid">''' + inputs + '''
                  <div class="field"><label for="companyActive">Statut</label><select class="input" id="companyActive"><option value="true">Active</option><option value="false">Inactive</option></select></div>
                </div>
                <div class="conv-inline"><button class="btn btn-ghost" type="button" id="companyCancel">Annuler les modifications</button><button class="btn btn-primary" type="submit" id="companySave">Enregistrer les modifications</button></div>
              </section>
            </div>
          </form>

'''
s = s.replace('          <form class="evaluation-form', view+'          <form class="evaluation-form',1)
s = s.replace("['visit', 'evaluation', 'convention', 'journey']", "['visit', 'evaluation', 'convention', 'companies', 'journey']")
s = s.replace("if (nextView === 'convention')", "if (nextView === 'convention' || nextView === 'companies')")
s = s.replace("        journey: ['Stages", "        companies: ['Stages · Référentiel', 'Les <em>entreprises</em>', 'Consultez les coordonnées des lieux de stage et actualisez leurs informations.', 'Entreprises'],\n        journey: ['Stages",1)
s = s.replace("      $('#conventionForm').classList.toggle('is-locked', locked);", "      $('#conventionForm').classList.toggle('is-locked', locked);\n      $('#companiesForm').classList.toggle('is-locked', locked);")
s = s.replace('      updateConventionSummaries();\n    }\n\n    function selectedConventionStudent', '      renderCompanyDirectory();\n      updateConventionSummaries();\n    }\n\n    function selectedConventionStudent',1)
extra = '\n'.join(f"          {prop}: String(readCompany(item, '{col}') || '').trim()," for id,prop,col,label in fields if id in ['Address','Postal','City','Phone','Email'])
s = s.replace('          companyName: name,', '          companyName: name,\n'+extra+"\n          companyActive: readCompany(item, 'Actif') !== false,",1)
s = s.replace("companySector: 'Construction', companyLegal:", "companyAddressStreet: \"Rue de l'Exemple 1\", companyPostal: '1000', companyCity: 'Bruxelles', companyPhone: '02 000 00 00', companyEmail: 'contact@exemple.be', companyActive: true, companySector: 'Construction', companyLegal:",1)
s = s.replace("companySector: 'Ameublement', companyLegal:", "companyAddressStreet: 'Chaussée Témoin 200', companyPostal: '1070', companyCity: 'Anderlecht', companyPhone: '02 111 11 11', companyEmail: '', companyActive: false, companySector: 'Ameublement', companyLegal:",1)
s = s.replace('        const record = {\n          companyName:', '        const record = {\n          ...values,\n          companyName:',1)
s = s.replace("            'Actif': true", "            ...(editing ? {} : { 'Actif': true })",1)
s = s.replace("      $('#ccName').value = company.companyName || '';", '\n'.join(f"      $('#cc{id}').value = company.{prop} || '';" for id,prop,col,label in fields if id in ['Address','Postal','City','Phone','Email'])+"\n      $('#ccName').value = company.companyName || '';",1)
mapping = ',\n'.join("      ['%s', '%s', %r]" % (id,prop,col.replace('’',"'")) for id,prop,col,label in fields)
js = '''    const COMPANY_FIELDS = [
MAPPING
    ];
    let companyEditingId = '';
    let companyDirty = false;
    let companySaving = false;

    function renderCompanyDirectory() {
      renderConventionSelect($('#companySelect'), conventionCompanies, conventionCompanies.length ? 'Choisir une entreprise…' : 'Aucune entreprise enregistrée');
      if (!companyDirty && !companySaving) fillCompanyDirectory();
    }

    function fillCompanyDirectory() {
      companyEditingId = $('#companySelect').value;
      const company = conventionCompanies.find(item => item.id === companyEditingId);
      $('#companyDetails').hidden = !company;
      companyDirty = false;
      $('#companyStatus').textContent = company ? 'Vous pouvez modifier les informations ci-dessous.' : 'Sélectionnez une entreprise pour consulter sa fiche.';
      if (!company) return;
      COMPANY_FIELDS.forEach(([id, key]) => { $('#company' + id).value = company[key] || ''; });
      $('#companyActive').value = String(company.companyActive !== false);
    }

    async function saveCompanyDirectory(event) {
      event.preventDefault();
      if (companySaving || (!PREVIEW_MODE && !currentAccount)) return;
      const company = conventionCompanies.find(item => item.id === companyEditingId);
      if (!company || !$('#companiesForm').reportValidity()) return;
      const values = {};
      const changed = {};
      COMPANY_FIELDS.forEach(([id, key, column]) => {
        values[key] = $('#company' + id).value.trim();
        if (values[key] !== (company[key] || '')) changed[column] = values[key];
      });
      if (!values.companyName) { $('#companyName').focus(); showToast('La dénomination est requise.', true); return; }
      values.companyActive = $('#companyActive').value === 'true';
      if (values.companyActive !== (company.companyActive !== false)) changed.Actif = values.companyActive;
      if (!Object.keys(changed).length) { companyDirty = false; $('#companyStatus').textContent = 'Aucune modification à enregistrer.'; return; }
      companySaving = true;
      const controls = Array.from($('#companiesForm').querySelectorAll('input, select, button'));
      controls.forEach(control => { control.disabled = true; });
      $('#companySave').textContent = 'Enregistrement…';
      $('#companyStatus').textContent = 'Enregistrement en cours…';
      try {
        if (!PREVIEW_MODE) {
          // Refuse a partial save when a modified column cannot be mapped.
          await mapFields(CONFIG.entreprisesList, changed, true);
          await updateListItem(CONFIG.entreprisesList, company.id, changed);
        }
        Object.assign(company, values, { label: values.companyName,
          companyAddress: [values.companyAddressStreet, values.companyPostal, values.companyCity, values.companyPhone, values.companyEmail].filter(Boolean).join(' — ')
        });
        companyDirty = false;
        conventionCompanies.sort((a, b) => a.label.localeCompare(b.label, 'fr'));
        renderConventionSelects();
        $('#companyStatus').textContent = PREVIEW_MODE ? 'Modifications enregistrées pour cet aperçu uniquement.' : 'Les modifications ont été enregistrées.';
        showToast('Entreprise mise à jour.');
      } catch (error) {
        $('#companyStatus').textContent = `Enregistrement impossible : ${error.message || error}. Vos modifications sont conservées ; réessayez.`;
        showToast('Entreprise non enregistrée.', true);
      } finally {
        companySaving = false;
        controls.forEach(control => { control.disabled = !PREVIEW_MODE && !currentAccount; });
        $('#companySave').textContent = 'Enregistrer les modifications';
      }
    }

'''.replace('MAPPING',mapping)
s=s.replace('    function toggleConventionPanel(',js+'    function toggleConventionPanel(',1)
s=s.replace('    function bindEvents() {', '''    function bindEvents() {
      $('#companiesForm').addEventListener('submit', saveCompanyDirectory);
      $('#companyDetails').addEventListener('input', () => { companyDirty = true; $('#companyStatus').textContent = 'Modifications non enregistrées.'; });
      $('#companyCancel').addEventListener('click', fillCompanyDirectory);
      $('#companySelect').addEventListener('change', () => {
        if (companyDirty && !window.confirm('Abandonner les modifications non enregistrées de cette entreprise ?')) { $('#companySelect').value = companyEditingId; return; }
        fillCompanyDirectory();
      });
      window.addEventListener('beforeunload', event => { if (companyDirty || companySaving) { event.preventDefault(); event.returnValue = ''; } });''',1)
p.write_text(s,encoding='utf-8')
