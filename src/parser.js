
'use strict';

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

        if (s.length >= 2 && s.charCodeAt(0) === 34 && s.charCodeAt(s.length - 1) === 34) {
            return s.slice(1, -1);
        }

    return s;
}

function parseDataset(text) {
    if (text.charCodeAt(0) === 0xfeff) {
        text = text.slice(1);
    }

    const lines = text.split('\n');
    
    const header = unquote(lines[0].trim())
        .split(';')
        .map((h) => unquote(h.trim()));
        
    const col = {};

    for (const name of REQUIRED_COLUMNS) {
        const i = header.indexOf(name);

        if (i === -1) {
            throw new Error(`Coluna obrigatória ausente no cabeçalho: ${name}`);
        }

        col[name] = i;
    }

    
    const byTimestamp = new Map();
    const restrCache = new Map();

    let maxAbsLat = 0;
    let rows = 0;
   
    for (let n = 1; n < lines.length; n++) {
        const line = lines[n].trim();

        if (line === '') continue;

        const f = line.split(';');
        
        const id = Number(unquote(f[col.idMonitorado]));
        const timestamp = unquote(f[col.timestamp]);
        const lat = parseFloat(unquote(f[col.latitude]));
        const lon = parseFloat(unquote(f[col.longitude]));
        
        if (
            !Number.isFinite(id) ||
            !Number.isFinite(lat) ||
            !Number.isFinite(lon) ||
            timestamp === '') {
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
                    const v = Number(part.trim());

                    if (part.trim() !== '' && Number.isFinite(v)) {
                        restr.add(v);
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
        
        let bucket = byTimestamp.get(timestamp);

        if (!bucket) {
            bucket = [];
            byTimestamp.set(timestamp, bucket);
        }

        bucket.push(rec);

        const abs = Math.abs(lat);

        if (abs > maxAbsLat) {
            maxAbsLat = abs;
        }

        rows++;
    }
    
    return {
        byTimestamp,
        maxAbsLat,
        rows
    };

}

module.exports = { parseDataset };
