const fs = require('fs');
const source = fs.readFileSync('Stages-v1.html', 'utf8');
const start = source.indexOf('<script data-cookieconsent="ignore">');
const end = source.indexOf('</script>', start);
if (start < 0 || end < 0) throw new Error('Script principal introuvable');
const codeStart = source.indexOf('>', start) + 1;
new Function(source.slice(codeStart, end));
console.log('Syntaxe JavaScript OK');
