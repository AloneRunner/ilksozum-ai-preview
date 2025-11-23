const fs = require('fs');
const path = require('path');
const idsToFind = [127,378,391,392,450,451,458,500,504,605];
const dbDir = path.join(__dirname, '..', '..', 'src', 'services', 'database');
const files = fs.readdirSync(dbDir).filter(f => f.startsWith('imageData') && f.endsWith('.ts'));
const results = new Map();
for (const file of files) {
  const content = fs.readFileSync(path.join(dbDir, file), 'utf8');
  const regex = /\{[\s\S]*?\"id\"\s*:\s*(\d+),[\s\S]*?\"word\"\s*:\s*\"([^\"]+)\"[\s\S]*?\"tags\"\s*:\s*\{([\s\S]*?)\}\s*\}/g;
  let m;
  while ((m = regex.exec(content)) !== null) {
    const id = Number(m[1]);
    if (!idsToFind.includes(id)) continue;
    const word = m[2];
    const tagsBody = m[3];
    const catMatch = /\"category\"\s*:\s*\"([^\"]+)\"/.exec(tagsBody);
    const category = catMatch ? catMatch[1] : '<<MISSING>>';
    results.set(id, { id, word, category, file });
  }
}

idsToFind.forEach(id => {
  const r = results.get(id);
  if (r) console.log(id, r.word, '->', r.category, '(', r.file, ')');
  else console.log(id, 'NOT FOUND');
});
process.exit(0);
