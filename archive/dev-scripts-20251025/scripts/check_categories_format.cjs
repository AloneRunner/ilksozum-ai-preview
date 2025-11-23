const fs = require('fs');
const path = require('path');

const repoRoot = path.join(__dirname, '..', '..', '..');
const canonicalFile = path.join(repoRoot, 'scripts', 'project_categories.txt');
const dbDir = path.join(repoRoot, 'src', 'services', 'database');

if (!fs.existsSync(canonicalFile)) {
  console.error('Canonical categories file not found:', canonicalFile);
  process.exit(2);
}
const canonical = fs.readFileSync(canonicalFile, 'utf8')
  .split(/\r?\n/)
  .map(s=>s.trim())
  .filter(Boolean);
const canonicalSet = new Set(canonical);

const files = fs.readdirSync(dbDir).filter(f => f.startsWith('imageData') && f.endsWith('.ts'));
const found = new Map();

files.forEach(file => {
  const full = path.join(dbDir, file);
  const content = fs.readFileSync(full, 'utf8');
  const regex = /\{[\s\S]*?\"id\"\s*:\s*(\d+),[\s\S]*?\"word\"\s*:\s*\"([^\"]+)\"[\s\S]*?\"tags\"\s*:\s*\{([\s\S]*?)\}\s*\}/g;
  let m;
  while ((m = regex.exec(content)) !== null) {
    const id = Number(m[1]);
    const word = m[2];
    const tagsBody = m[3];
    const catMatch = /\"category\"\s*:\s*\"([^\"]+)\"/.exec(tagsBody);
    const category = catMatch ? catMatch[1] : '<<MISSING>>';
    if (!canonicalSet.has(category)) {
      if (!found.has(category)) found.set(category, []);
      found.get(category).push({ id, word, file });
    }
  }
});

if (found.size === 0) {
  console.log('All categories conform to canonical list.');
  process.exit(0);
}

console.log('Found', found.size, 'non-canonical category values:\n');
[...found.entries()].sort((a,b)=>b[1].length-a[1].length).forEach(([cat,arr])=>{
  console.log('Category:', JSON.stringify(cat), '-', arr.length, 'occurrences');
  const sample = arr.slice(0,10).map(o=>`${o.id} (${o.word}) in ${o.file}`);
  sample.forEach(s=>console.log('  ', s));
  console.log('');
});

process.exit(0);
