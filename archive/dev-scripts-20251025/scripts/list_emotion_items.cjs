const fs = require('fs');
const path = require('path');
const dbDir = path.join(__dirname, '..', '..', 'src', 'services', 'database');
const files = fs.readdirSync(dbDir).filter(f => f.startsWith('imageData') && f.endsWith('.ts'));
const rows = [];
for (const file of files) {
  const content = fs.readFileSync(path.join(dbDir, file), 'utf8');
  const regex = /\{[\s\S]*?\"id\"\s*:\s*(\d+),[\s\S]*?\"word\"\s*:\s*\"([^\"]+)\"[\s\S]*?\"tags\"\s*:\s*\{([\s\S]*?)\}\s*\}/g;
  let m;
  while ((m = regex.exec(content)) !== null) {
    const id = Number(m[1]);
    const word = m[2];
    const tags = m[3];
    const emotionMatch = /\"emotion\"\s*:\s*(\[[^\]]*\]|\"[^\"]*\")/.exec(tags);
    if (emotionMatch) {
      const emotionRaw = emotionMatch[1];
      const emotion = emotionRaw.startsWith('[') ? emotionRaw.replace(/\[|\]|\"/g,'') : emotionRaw.replace(/\"/g,'');
      const catMatch = /\"category\"\s*:\s*\"([^\"]+)\"/.exec(tags);
      const category = catMatch ? catMatch[1] : '<<MISSING>>';
      rows.push({ id, word, category, emotion, file });
    }
  }
}
rows.sort((a,b)=>a.id-b.id);
rows.forEach(r=>console.log(r.id.toString().padStart(4),' ',r.word.padEnd(20),' ', r.category.padEnd(40),' ',r.emotion));
console.log('\nTotal emotion items:', rows.length);
