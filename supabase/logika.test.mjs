import assert from 'node:assert';
import { zpracuj } from './logika.js';

assert.deepEqual(zpracuj('ceny', '```json\n{"polozky":[{"nazev":"a","cena":450.4},{"nazev":"b","cena":null},{"cena":"300"},{"cena":-5}]}\n```'),
  { polozky: [{ nazev: 'a', cena: 450 }] });
assert.deepEqual(zpracuj('ceny', '{}'), { polozky: [] });
assert.equal(zpracuj('kousek', '{"nazev":"Carhartt bunda"}').hledani, 'Carhartt bunda');
assert.throws(() => zpracuj('ceny', 'nevím'));
console.log('ok');
