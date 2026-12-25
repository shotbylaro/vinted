import assert from 'node:assert';
import { readFileSync } from 'node:fs';
import { aukro, inzeraty, levne, obrazekOk, zavod, zpracuj } from './logika.js';

assert.deepEqual(zpracuj('ceny', '```json\n{"polozky":[{"nazev":"a","cena":450.4},{"nazev":"b","cena":null},{"cena":"300"},{"cena":-5}]}\n```'),
  { polozky: [{ nazev: 'a', cena: 450 }] });
assert.deepEqual(zpracuj('ceny', '{}'), { polozky: [] });
assert.equal(zpracuj('kousek', '{"nazev":"Carhartt bunda"}').hledani, 'Carhartt bunda');
assert.throws(() => zpracuj('ceny', 'nevím'));
const a = zpracuj('analyza', '{"nazev":"Bunda","stav":"super","novaCena":"5000"}');
assert.deepEqual([a.hledani, a.stav, a.jistota, a.nova.cena, a.prodej], ['Bunda', '', 'nizka', null, []]);
assert.equal(zpracuj('analyza', '{"novaCena":5490}').nova.cena, 5490);
// vymyšlená stránka hledání ve stejném formátu (skutečná data do veřejného repa nepatří)
const vec = (id, znacka, druhy, cena, navic = {}) => ({ id, productItem: {
  title: `${znacka} Model "X" ]} ${id}`, url: `/items/${id}-x`, price: { amount: cena, currencyCode: 'CZK' },
  thumbnailUrl: 'https://example.com/a.webp', itemBox: { firstLine: znacka, secondLine: druhy }, ...navic } });
const stranka = (items) => `<script>self.__next_f.push([1,${JSON.stringify('1:{"items":{"items":' + JSON.stringify(items) + '}}')}])</script>`;
const web = stranka([
  vec(1, 'Carhartt', 'M · Dobrý', '100.40'), vec(2, 'Carhartt', 'M · Dobrý', '200'), vec(3, 'Carhartt WIP', 'M / 38 · Dobrý', '300'),
  vec(4, 'Jiná', 'M · Dobrý', '400'), vec(5, 'Carhartt', 'L · Dobrý', '500'),
  vec(6, 'Carhartt', 'M · Dobrý', '600', { isPromoted: true }), vec(7, 'Carhartt', 'M · Dobrý', '700', { price: { amount: '7', currencyCode: 'EUR' } }),
]);
assert.deepEqual(inzeraty(web).map((p) => p.cena), [100, 200, 300, 400, 500]);
assert.deepEqual(inzeraty(web, { znacka: 'Carhartt', velikost: 'm' }).map((p) => p.cena), [100, 200, 300]);
assert.deepEqual(inzeraty(web, { velikost: 'L' }).length, 5);   // jen jeden kus L: nezužuje
assert.deepEqual([inzeraty(web)[0].url, inzeraty(web)[0].velikost, inzeraty(web)[0].stav], ['https://www.vinted.cz/items/1-x', 'M', 'Dobrý']);
assert.deepEqual(inzeraty('<html>captcha</html>'), []);
const auk = (p) => `<script type="application/ld+json" id="jsonld-LISTING">${JSON.stringify({ mainEntity: { itemListElement: p } })}</script>`;
const a1 = aukro(auk([500, 1, 90].map((price) => ({ name: 'x', url: 'https://aukro.cz/x', offers: { price, priceCurrency: 'CZK' } }))));
assert.deepEqual(levne(a1).map((p) => p.cena), [90, 500]);
assert.deepEqual(aukro('<html></html>'), []);
assert.equal(aukro(auk([]).replace('"mainEntity"', '"result"')).length, 0);
const hledani = `<script type="application/ld+json" id="jsonld-LISTING">${JSON.stringify({ result: { itemListElement: [{ name: 'g', url: 'https://aukro.cz/g', offers: { price: 700, priceCurrency: 'CZK' } }] } })}</script>`;
assert.equal(aukro(hledani)[0].cena, 700);
assert.equal(zpracuj('vec', '{"nazev":"Gauč"}').hledani, 'Gauč');
assert.deepEqual(zpracuj('porovnani', '{"shody":[{"i":0,"shoda":"stejny"},{"i":"1","shoda":"stejny"},{"i":2,"shoda":"mozna"},{"i":-1,"shoda":"jiny"}]}'), { shody: [{ i: 0, shoda: 'stejny' }] });
assert.ok(obrazekOk('https://images1.vinted.net/t/a.webp?s=1') && obrazekOk('https://cdn.aukro.cz/a.jpg'));
for (const u of ['http://images1.vinted.net/a', 'https://images1.vinted.net.zly.cz/a', 'https://zly.cz/images1.vinted.net', 'https://a@images1.vinted.net/a', 'https://127.0.0.1/a', null])
  assert.equal(obrazekOk(u), false, String(u));
// „Koupit do X“ na stránce musí sedět s verdiktem: za X koupit, o korunu dráž už ne
const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const [rozhodni, maxNakup] = new Function(html.match(/^const rozhodni = .*$/m)[0] + html.match(/^const maxNakup = .*$/m)[0] + 'return [rozhodni, maxNakup];')();
for (let odhad = 200; odhad <= 5000; odhad += 7) for (const posta of [0, 69]) for (const popl of [0, 0.05]) {
  const max = maxNakup(odhad, posta, popl);
  const v = (n) => { const z = odhad * (1 - popl) - n - posta; return rozhodni(z + 1e-9, (n + posta > 0 ? (z / (n + posta)) * 100 : 0) + 1e-9)[0]; };
  if (max > 0) assert.equal(v(max), 'ok', `${odhad} ${posta} ${popl}`);
  if (max >= 0) assert.notEqual(v(max + 1), 'ok', `${odhad} ${posta} ${popl}`);
}
// závod modelů: pomalého předběhne další, chyba spustí další hned, po první odpovědi se ostatní zruší
const po = (ms, v) => new Promise((r) => setTimeout(r, ms, v));
const spustene = [];
let zruseno;
assert.equal(await zavod(['pomaly', 'rychly', 'treti'], (m, stop) => { spustene.push(m); zruseno = stop; return po(m === 'pomaly' ? 200 : 10, m); }, 30), 'rychly');
assert.deepEqual([spustene, zruseno.aborted], [['pomaly', 'rychly'], true]);
const t0 = Date.now();
assert.equal(await zavod(['rozbity', 'dobry'], (m) => (m === 'rozbity' ? Promise.reject(new Error('503')) : po(5, m)), 5000), 'dobry');
assert.ok(Date.now() - t0 < 1000);
await assert.rejects(zavod(['a', 'b'], (m) => Promise.reject(new Error(m + ' 429')), 5000), /a 429 \| Error: b 429/);
console.log('ok');
