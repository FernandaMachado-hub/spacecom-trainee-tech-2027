'use strict';

const EARTH_RADIUS_M = 6371000;
const DEG_TO_RAD = Math.PI / 180;


function haversine(lat1, lon1, lat2, lon2) {

    const dLat = (lat2 - lat1) * DEG_TO_RAD;
    const dLon = (lon2 - lon1) * DEG_TO_RAD;

    const rLat1 = lat1 * DEG_TO_RAD;
    const rLat2 = lat2 * DEG_TO_RAD;

    const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(rLat1) * Math.cos(rLat2) *
    Math.sin(dLon / 2) ** 2;

    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

    const distancia = EARTH_RADIUS_M * c;

    return distancia;


}

function haversineRecords(p, q) {
    
    const dLat = (q.lat - p.lat) * DEG_TO_RAD;
    const dLon = (q.lon - p.lon) * DEG_TO_RAD;

    const a =
    Math.sin(dLat / 2) ** 2 +
    p.cosLat * q.cosLat *
    Math.sin(dLon / 2) ** 2;


    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

    return EARTH_RADIUS_M * c;


}

module.exports = {
    EARTH_RADIUS_M,
    DEG_TO_RAD,
    haversine,
    haversineRecords
};


