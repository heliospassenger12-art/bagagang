// Fuseau de chaque ville, et par pays : nom français, fuseau le plus courant, monnaie. node docs/villes/fuseaux.js <dossier de travail> <tz-lookup> <country-to-currency>
const fs = require('fs');
const [dir, tzPath, moneyPath] = process.argv.slice(2);
const zoneAt = require(tzPath);
const money = require(moneyPath);
const rows = JSON.parse(fs.readFileSync(`${dir}/geonames.json`, 'utf8'));
const french = new Intl.DisplayNames(['fr'], { type: 'region' });
const zones = {};
const people = {};
for (const [id, , country, , pop, lat, lon] of rows) {
  const zone = zoneAt(lat, lon);
  zones[id] = zone;
  people[country] = people[country] || {};
  people[country][zone] = (people[country][zone] || 0) + pop + 1;
}
const countries = {};
for (const [country, sums] of Object.entries(people)) {
  countries[country] = [french.of(country), Object.entries(sums).sort((a, b) => b[1] - a[1])[0][0], (money.default || money)[country] || ''];
}
fs.writeFileSync(`${dir}/fuseaux.json`, JSON.stringify(zones));
fs.writeFileSync(`${dir}/pays.json`, JSON.stringify(countries));
console.log(Object.keys(countries).length, 'pays', countries.FR, countries.US, countries.RE);
