import assert from 'node:assert';
import { zpracuj } from './logika.js';

assert.deepEqual(zpracuj('ceny', '```json\n{"polozky":[{"nazev":"a","cena":450.4},{"nazev":"b","cena":null},{"cena":"300"},{"cena":-5}]}\n```'),
  { polozky: [{ nazev: 'a', cena: 450 }] });
assert.deepEqual(zpracuj('ceny', '{}'), { polozky: [] });
assert.equal(zpracuj('kousek', '{"nazev":"Carhartt bunda"}').hledani, 'Carhartt bunda');
assert.throws(() => zpracuj('ceny', 'nevím'));
const a = zpracuj('analyza', '{"nazev":"Bunda","stav":"super","novaCena":"5000"}');
assert.deepEqual([a.hledani, a.stav, a.jistota, a.nova.cena, a.prodej], ['Bunda', '', 'nizka', null, []]);
assert.equal(zpracuj('analyza', '{"novaCena":5490}').nova.cena, 5490);
console.log('ok');
