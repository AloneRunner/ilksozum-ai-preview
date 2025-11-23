const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..', '..', '..');
const trPath = path.join(root, 'src', 'i18n', 'tr.json');
const trEnPath = path.join(root, 'src', 'i18n', 'tr_en.json');

function walkLeaves(obj, cb) {
  if (obj && typeof obj === 'object' && !Array.isArray(obj)) {
    for (const [k, v] of Object.entries(obj)) walkLeaves(v, cb);
  } else if (typeof obj === 'string') {
    cb(obj);
  }
}

try {
  const tr = JSON.parse(fs.readFileSync(trPath, 'utf8'));
  const trEn = JSON.parse(fs.readFileSync(trEnPath, 'utf8'));

  const trLeaves = new Set();
  walkLeaves(tr, (s) => {
    const trimmed = s.trim();
    if (trimmed) trLeaves.add(trimmed);
  });

  const total = trLeaves.size;
  let covered = 0;
  const missing = [];

  for (const s of trLeaves) {
    if (Object.prototype.hasOwnProperty.call(trEn, s) && trEn[s] && trEn[s].toString().trim()) {
      covered++;
    } else {
      missing.push(s);
    }
  }

  const identical = [];
  const emptyTranslations = [];
  for (const [k, v] of Object.entries(trEn)) {
    if (!v || v.toString().trim() === '') emptyTranslations.push(k);
    else if (k.trim() === v.toString().trim()) identical.push(k);
  }

  console.log('TR leaf strings:', total);
  console.log('Mapped in tr_en.json:', covered);
  console.log('Coverage:', ((covered/total)*100).toFixed(2) + '%');
  console.log('Empty translations in tr_en.json:', emptyTranslations.length);
  console.log('Identical translations (tr==en) count:', identical.length);
  console.log('\nTop 40 missing Turkish strings (samples):');
  missing.slice(0,40).forEach((m, i) => console.log(`${i+1}. ${m}`));

  if (identical.length) {
    console.log('\nSample identical keys (may be OK if intentional):');
    identical.slice(0,20).forEach((k,i) => console.log(`${i+1}. ${k}`));
  }

  if (emptyTranslations.length) {
    console.log('\nSample empty translations:');
    emptyTranslations.slice(0,20).forEach((k,i) => console.log(`${i+1}. ${k}`));
  }

  process.exit(0);
} catch (err) {
  console.error('Error running check:', err);
  process.exit(2);
}
