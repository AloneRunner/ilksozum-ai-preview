const fs = require('fs');
const path = require('path');
const categoryToFind = process.argv[2] || 'İçecekler';
const repoRoot = path.resolve(__dirname, '..', '..');
const dbDir = path.join(repoRoot, 'src', 'services', 'database');
const files = fs.readdirSync(dbDir).filter(f => /^imageData-.*\.ts$/.test(f)).map(f=>path.join(dbDir,f));
const ids = [];
for(const file of files){
  const text = fs.readFileSync(file,'utf8');
  const re = /\{\s*"id"\s*:\s*(\d+)[\s\S]*?"category"\s*:\s*"([^"]+)"/g;
  let m;
  while((m=re.exec(text))!==null){
    const id = Number(m[1]);
    const cat = m[2];
    if(cat === categoryToFind) ids.push({id, file: path.basename(file)});
  }
}
console.log('Found', ids.length, 'items for category', categoryToFind);
ids.forEach(i=>console.log(i.id, i.file));
