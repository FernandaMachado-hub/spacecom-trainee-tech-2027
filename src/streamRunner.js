
'use strict';

const fs = require('fs');
const path = require('path');

const { streamDataset } = require('./streamParser');
const { detectEncounters } = require('./detector');

async function main() {
  const input = process.argv[2];

  if (!input) {
    console.log('Uso: node src/streamRunner.js dataset1.txt');
    return;
  }

  const encounters = [];
  let rows = 0;
  let groups = 0;

  const start = performance.now();

  for await (const group of streamDataset(input)) {
    const { timestamp, points } = group;

    let maxAbsLat = 0;

    for (const point of points) {
      maxAbsLat = Math.max(maxAbsLat, Math.abs(point.lat));
    }

    const byTimestamp = new Map([
      [timestamp, points]
    ]);

    const found = detectEncounters(byTimestamp, maxAbsLat);

    encounters.push(...found);
    rows += points.length;
    groups++;
  }

  fs.mkdirSync('outputs', { recursive: true });

  const base = path.basename(input, path.extname(input));
  const match = base.match(/^dataset(\d+)$/i);

  const filename = match
    ? `respostas${match[1]}.json`
    : `${base}.json`;

  const output = path.join('outputs', filename);

  fs.writeFileSync(
    output,
    JSON.stringify(encounters, null, 2),
    'utf8'
  );

  const elapsed = ((performance.now() - start) / 1000).toFixed(2);

  console.log('Arquivo:', input);
  console.log('Registros:', rows);
  console.log('Horários:', groups);
  console.log('Encontros:', encounters.length);
  console.log('Tempo:', elapsed, 'segundos');
  console.log('Resultado:', output);
}

main().catch(error => {
  console.error('Erro:', error.message);
  process.exitCode = 1;
});
