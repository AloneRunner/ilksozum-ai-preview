const fs = require('fs');
const path = require('path');
const vm = require('vm');

const files = fs.readdirSync(path.join('src','services','database')).filter(name => name.startsWith('imageData-') && name.endsWith('.ts'));
let data = [];
for (const fileName of files) {
  const fullPath = path.join('src','services','database', fileName);
  const text = fs.readFileSync(fullPath, 'utf8');
  const match = text.match(/export const [^=]+ = \[(.*)\];/s);
  if (!match) continue;
  const arr = vm.runInNewContext('[' + match[1] + ']');
  data = data.concat(arr);
}
const emotionItems = data.filter(item => item.tags && item.tags.emotion);
console.log('count', emotionItems.length);
console.log(emotionItems.map(item => ({id:item.id, word:item.word, emotion:item.tags.emotion})).sort((a,b)=>a.id-b.id));
