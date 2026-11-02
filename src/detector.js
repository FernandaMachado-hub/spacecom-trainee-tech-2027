'use strict';

const {
  DEG_TO_RAD,
  haversineRecords
} = require('./haversine');

const RADIUS_M = 20;
const LAT_CELL_DEG = 0.0002;

const defaultOptions = {
  victimsInGeneric: false
};


function classify(a, b, options) {

  if (a.isVictim && a.restr.has(b.id)) {
    return 'protetiva';
  }

  if (b.isVictim && b.restr.has(a.id)) {
    return 'protetiva';
  }

  if (a.isVictim || b.isVictim) {
    return options.victimsInGeneric && !(a.isVictim && b.isVictim)
      ? 'generico'
      : null;
  }

  if (a.faction !== '' && a.faction === b.faction) {
    return 'faccao';
  }

  return 'generico';
}

function detectEncounters(byTimestamp, maxAbsLat, userOptions = {}) {

  const options = { ...defaultOptions, ...userOptions };

  const cosMax = Math.max(
    Math.cos(maxAbsLat * DEG_TO_RAD),
    1e-9
  );

  const lonCellDeg = LAT_CELL_DEG / cosMax;

  const encounters = [];

  const timestamps = [...byTimestamp.keys()].sort();

 
  for (const ts of timestamps) {

    const points = byTimestamp.get(ts);

    if (points.length < 2) {
      continue;
    }

    const grid = new Map();

    for (let i = 0; i < points.length; i++) {

      const p = points[i];

      const cy = Math.floor(p.lat / LAT_CELL_DEG);
      const cx = Math.floor(p.lon / lonCellDeg);

      const key = (cy + 500000) * 2000000 + (cx + 1000000);

      let cell = grid.get(key);

      if (!cell) {
        cell = { cy, cx, idx: [] };
        grid.set(key, cell);
      }

      cell.idx.push(i);
    }

    const seen = new Set();
    const found = [];

    
    const tryPair = (a, b) => {

      if (a.id === b.id) {
        return;
      }

      const lo = a.id < b.id ? a : b;
      const hi = a.id < b.id ? b : a;

      const d = haversineRecords(lo, hi);

      if (!(d < RADIUS_M)) {
        return;
      }

      
      const tipo = classify(lo, hi, options);

      if (tipo === null) {
        return;
      }

      
      const pairKey = lo.id + '|' + hi.id;

      if (seen.has(pairKey)) {
        return;
      }

      seen.add(pairKey);

      
      found.push({
        tipo,
        monitoradosEncontro: [lo.id, hi.id],
        timestamp: ts,
        posicoes: {
          [lo.id]: { lat: lo.lat, lon: lo.lon },
          [hi.id]: { lat: hi.lat, lon: hi.lon }
        },
        distanciaMetros: d
      });

    }; 
    const forward = [
      [0, 1],
      [1, -1],
      [1, 0],
      [1, 1]
    ];

    for (const cell of grid.values()) {

      const idx = cell.idx;

      
      for (let i = 0; i < idx.length; i++) {
        for (let j = i + 1; j < idx.length; j++) {
          tryPair(points[idx[i]], points[idx[j]]);
        }
      }

      
      for (const [dy, dx] of forward) {

        const key = (cell.cy + dy + 500000) * 2000000
                  + (cell.cx + dx + 1000000);

        const other = grid.get(key);

        if (!other) {
          continue;
        }

        for (const i of idx) {
          for (const j of other.idx) {
            tryPair(points[i], points[j]);
          }
        }

      } 

    } 

   
    found.sort((x, y) =>
      x.monitoradosEncontro[0] - y.monitoradosEncontro[0] ||
      x.monitoradosEncontro[1] - y.monitoradosEncontro[1]
    );

   
    for (const encontro of found) {
      encounters.push(encontro);
    }

  }

  return encounters;

}

module.exports = {
  detectEncounters,
  classify,
  RADIUS_M
};

