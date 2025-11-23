// Quick script: scan src/services/database/imageData-*.ts and list unique tags.category values and counts
const fs = require('fs');
const path = require('path');

const dir = path.join(__dirname, '..', '..', 'src', 'services', 'database');
const files = fs.readdirSync(dir).filter(f => f.startsWith('imageData') && f.endsWith('.ts'));

const catCounts = new Map();
const wordIndex = new Map();

files.forEach(file => {
  const full = path.join(dir, file);
  const content = fs.readFileSync(full, 'utf8');
  // crude parse: find objects with "id": <num> and extract tags.category and word
  const regex = /\{[\s\S]*?\"id\"\s*:\s*(\d+),[\s\S]*?\"word\"\s*:\s*\"([^\"]+)\"[\s\S]*?\"tags\"\s*:\s*\{([\s\S]*?)\}\s*\}/g;
  let m;
  while ((m = regex.exec(content)) !== null) {
    const id = Number(m[1]);
    const word = m[2];
    const tagsBody = m[3];
    // find category string inside tagsBody
    const catMatch = /\"category\"\s*:\s*\"([^\"]+)\"/.exec(tagsBody);
    const category = catMatch ? catMatch[1] : '<<MISSING>>';
    catCounts.set(category, (catCounts.get(category) || 0) + 1);
    const lower = word.toLowerCase();
    if (!wordIndex.has(lower)) wordIndex.set(lower, []);
    wordIndex.get(lower).push({ id, word, category });
  }
});

console.log('Files scanned:', files.length);
console.log('Unique categories and counts:');
[...catCounts.entries()].sort((a,b)=>b[1]-a[1]).forEach(([cat,count])=>{
  console.log(count.toString().padStart(4),' ',cat);
});

// show entries for 'maymun' and 'yatak' and 'çocuk' as examples
['maymun','yatak','çocuk'].forEach(w=>{
  const list = wordIndex.get(w) || [];
  console.log('\nEntries for word:', w, '-', list.length);
  list.forEach(e=>console.log(' ', e.id, e.word, '->', e.category));
});

// exit code
process.exit(0);
