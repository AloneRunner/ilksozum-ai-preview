const fs = require('fs');
const path = require('path');

function readConstants(constantsPath) {
  const text = fs.readFileSync(constantsPath, 'utf8');
  const start = text.indexOf('OBJECT_CATEGORIES');
  if (start === -1) return {};
  const arrStart = text.indexOf('[', start);
  const arrEnd = text.indexOf('];', arrStart);
  const slice = text.slice(arrStart, arrEnd + 1);
  const objRegex = /\{[^}]*?id\s*:\s*['`\"]([^'`\"]+)['`\"][^}]*?title\s*:\s*['`\"]([^'`\"]+)['`\"][^}]*?\}/gms;
  const map = {};
  let m;
  while ((m = objRegex.exec(slice)) !== null) {
    const id = m[1].trim();
    const title = m[2].trim();
    map[id] = title;
  }
  return map;
}

function listImageDataFiles(dbDir) {
  return fs.readdirSync(dbDir)
    .filter(f => /^imageData-.*\.ts$/.test(f))
    .map(f => path.join(dbDir, f));
}

function extractCategoriesFromFile(filePath) {
  const text = fs.readFileSync(filePath, 'utf8');
  const result = [];
  const re = /["']category["']\s*:\s*["']([^"']+)["']/g;
  let m;
  while ((m = re.exec(text)) !== null) {
    result.push({ raw: m[1], file: path.basename(filePath) });
  }
  return result;
}

function normalize(s) {
  if (!s) return '';
  let n = s.normalize('NFKC');
  try { n = n.toLocaleLowerCase('tr'); } catch (e) { n = n.toLowerCase(); }
  n = n.replace(/\s+/g, ' ').trim();
  n = n.replace(/\b(lar|ler)$/,'');
  n = n.replace(/[&\/:,()\-–—"'`\.]/g, ' ');
  n = n.replace(/\s+/g,' ').trim();
  return n;
}

function main() {
  const repoRoot = path.resolve(__dirname, '..', '..');
  const constantsPath = path.join(repoRoot, 'src', 'constants.ts');
  const dbDir = path.join(repoRoot, 'src', 'services', 'database');

  if (!fs.existsSync(constantsPath)) {
    console.error('constants.ts not found at', constantsPath);
    process.exit(2);
  }
  if (!fs.existsSync(dbDir)) {
    console.error('database dir not found at', dbDir);
    process.exit(2);
  }

  const canonical = readConstants(constantsPath);
  const canonicalNormToId = {};
  for (const id of Object.keys(canonical)) {
    canonicalNormToId[normalize(canonical[id])] = id;
  }

  const files = listImageDataFiles(dbDir);
  const rawEntries = [];
  for (const f of files) {
    const cats = extractCategoriesFromFile(f);
    for (const c of cats) rawEntries.push(c);
  }

  const countsById = {};
  const countsByRawNorm = {};
  const rawToSamples = {};
  for (const rawRec of rawEntries) {
    const r = rawRec.raw;
    const rn = normalize(r);
    countsByRawNorm[rn] = (countsByRawNorm[rn] || 0) + 1;
    rawToSamples[rn] = rawToSamples[rn] || { raw: r, files: new Set() };
    rawToSamples[rn].files.add(rawRec.file);
    const mappedId = canonicalNormToId[rn] || null;
    if (mappedId) {
      countsById[mappedId] = (countsById[mappedId] || 0) + 1;
    }
  }

  for (const id of Object.keys(canonical)) if (!countsById[id]) countsById[id] = 0;

  const outCsv = [ 'canonical_id,title,count' ];
  for (const id of Object.keys(canonical)) {
    outCsv.push(`${id},"${canonical[id].replace(/"/g,'""')}",${countsById[id]}`);
  }
  const csvPath = path.join(__dirname, 'category_smoke_report.csv');
  fs.writeFileSync(csvPath, outCsv.join('\n'), 'utf8');

  const rawList = Object.keys(countsByRawNorm).map(rn => ({ norm: rn, count: countsByRawNorm[rn], sampleRaw: rawToSamples[rn].raw, files: Array.from(rawToSamples[rn].files).slice(0,5), mappedId: canonicalNormToId[rn] || null }));
  rawList.sort((a,b) => b.count - a.count);
  const jsonPath = path.join(__dirname, 'category_raw_report.json');
  fs.writeFileSync(jsonPath, JSON.stringify({ canonical, countsById, rawList }, null, 2), 'utf8');

  console.log('Wrote CSV:', csvPath);
  console.log('Wrote JSON:', jsonPath);
  console.log('\nCanonical counts:');
  for (const id of Object.keys(canonical)) {
    console.log(`${canonical[id]} (${id}) => ${countsById[id]} items`);
  }

  console.log('\nTop raw normalized categories:');
  rawList.slice(0,40).forEach(r => console.log(`${r.norm} => ${r.count} (maps to: ${r.mappedId || '---'}) sample: ${r.sampleRaw} files: ${r.files.join(',')}`));

  const few = Object.keys(countsById).filter(id => countsById[id] < 4).map(id => ({ id, title: canonical[id], count: countsById[id] }));
  if (few.length) {
    console.log('\n--- Categories with fewer than 4 items ---');
    few.forEach(f => console.log(`${f.title} (${f.id}) => ${f.count}`));
  } else {
    console.log('\nAll canonical categories have >= 4 items.');
  }
}

main();
