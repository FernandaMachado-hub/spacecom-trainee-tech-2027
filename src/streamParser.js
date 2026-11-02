
'use strict';

const fs = require('fs');
const readline = require('readline');
const { DEG_TO_RAD } = require('./haversine');

const REQUIRED_COLUMNS = [
  'idMonitorado',
  'faccaoMonitorado',
  'timestamp',
  'latitude',
  'longitude',
  'medidaProtetiva',
  'idsRestricaoMedida'
];

function unquote(s) {
  if (s === undefined) return '';

  if (
    s.length >= 2 &&
    s.charCodeAt(0) === 34 &&
    s.charCodeAt(s.length - 1) === 34
  ) {
    return s.slice(1, -1);
  }

  return s;
}

async function* streamDataset(filePath) {

  const stream = fs.createReadStream(filePath, {
    encoding: 'utf8'
  });

  const rl = readline.createInterface({
    input: stream,
    crlfDelay: Infinity
  });

  const restrCache = new Map();

  let col = null;
  let currentTimestamp = null;
  let currentPoints = [];
  let rows = 0;
  let previousTimestamp = null;

  try {
    for await (const rawLine of rl) {

      const line = rawLine.trim();

      if (line === '') continue;

      // Lê e valida o cabeçalho
      if (col === null) {

        const header = unquote(
          line.replace(/^\uFEFF/, '')
        )
          .split(';')
          .map(h => unquote(h.trim()));

        col = {};

        for (const name of REQUIRED_COLUMNS) {
          const i = header.indexOf(name);

          if (i === -1) {
            throw new Error(
              `Coluna obrigatória ausente: ${name}`
            );
          }

          col[name] = i;
        }

        continue;
      }

      const f = line.split(';');

      const id = Number(unquote(f[col.idMonitorado]));
      const timestamp = unquote(f[col.timestamp]);
      const lat = parseFloat(unquote(f[col.latitude]));
      const lon = parseFloat(unquote(f[col.longitude]));

      if (
        !Number.isFinite(id) ||
        !Number.isFinite(lat) ||
        !Number.isFinite(lon) ||
        timestamp === ''
      ) {
        continue;
      }

      const isVictim =
        unquote(f[col.medidaProtetiva]).toLowerCase() === 'true';

      let restr = null;

      if (isVictim) {

        const raw = unquote(f[col.idsRestricaoMedida]);

        restr = restrCache.get(raw);

        if (!restr) {

          restr = new Set();

          for (const part of raw.split(',')) {
            const value = Number(part.trim());

            if (
              part.trim() !== '' &&
              Number.isFinite(value)
            ) {
              restr.add(value);
            }
          }

          restrCache.set(raw, restr);
        }
      }

      const rec = {
        id,
        faction: unquote(f[col.faccaoMonitorado]).trim(),
        lat,
        lon,
        cosLat: Math.cos(lat * DEG_TO_RAD),
        isVictim,
        restr
      };

      // Verifica se os horários estão agrupados
      if (
        previousTimestamp !== null &&
        timestamp < previousTimestamp
      ) {
        throw new Error(
          `Horários fora de ordem: ${timestamp} após ${previousTimestamp}`
        );
      }

      previousTimestamp = timestamp;

      // Entrega o grupo anterior quando muda o horário
      if (
        currentTimestamp !== null &&
        timestamp !== currentTimestamp
      ) {
        yield {
          timestamp: currentTimestamp,
          points: currentPoints
        };

        currentPoints = [];
      }

      currentTimestamp = timestamp;
      currentPoints.push(rec);
      rows++;
    }

    // Entrega o último horário
    if (currentTimestamp !== null) {
      yield {
        timestamp: currentTimestamp,
        points: currentPoints
      };
    }

    return rows;

  } finally {
    rl.close();
    stream.destroy();
  }
}

module.exports = {
  streamDataset
};
