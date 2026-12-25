// Čisté zpracování odpovědí modelu: co nejde ověřit jako číslo, zahodí se (nic se nedomýšlí).
const text = (x) => (typeof x === 'string' ? x.trim().slice(0, 120) : '');
const castka = (x) => (typeof x === 'number' && Number.isFinite(x) && x > 0 && x < 1e6 ? Math.round(x) : null);

// Vrátí celé JSON pole začínající na pozici `od` (závorky uvnitř textů se nepočítají).
function pole(s, od) {
  let hloubka = 0, vTextu = false;
  for (let i = od; i < s.length; i++) {
    const c = s[i];
    if (vTextu) { if (c === '\\') i++; else if (c === '"') vTextu = false; }
    else if (c === '"') vTextu = true;
    else if (c === '[' || c === '{') hloubka++;
    else if ((c === ']' || c === '}') && --hloubka === 0) return s.slice(od, i + 1);
  }
  return '';
}

// Inzeráty z veřejné stránky hledání na Vintedu. Čistě kódem, žádný model.
// shortcut: čte vnitřní formát stránky; když ho Vinted změní, vrátí [] a zůstane cesta přes screenshot
export function inzeraty(html, { znacka = '', model = '', velikost = '' } = {}) {
  let data = '';
  for (const m of String(html).matchAll(/self\.__next_f\.push\(\[1,("[^"\\]*(?:\\.[^"\\]*)*")\]\)/g)) {
    try { data += JSON.parse(m[1]); } catch { /* jiný druh kusu */ }
  }
  let nalezene = [];
  for (let i = data.indexOf('"items":[{"id"'); i >= 0 && !nalezene.length; i = data.indexOf('"items":[{"id"', i + 1)) {
    try { nalezene = JSON.parse(pole(data, i + 8)).map((a) => a?.productItem).filter(Boolean); } catch { /* zkus další */ }
  }
  let vyber = nalezene
    .filter((p) => !p.isPromoted && typeof p.url === 'string' && p.url.startsWith('/items/'))
    .map((p) => {
      const dily = text(p.itemBox?.secondLine).split(' · ');   // "M · Velmi dobrý", u doplňků jen stav
      return {
        nazev: text(p.title),
        cena: p.price?.currencyCode === 'CZK' ? castka(Number(p.price.amount)) : null,
        url: 'https://www.vinted.cz' + p.url,
        web: 'Vinted',
        foto: typeof p.thumbnailUrl === 'string' ? p.thumbnailUrl : '',
        znacka: text(p.itemBox?.firstLine),
        stav: dily.pop(),
        velikost: dily.join(' · '),
        shoda: 'podobny',   // textové hledání nepozná, že je to tentýž kus
      };
    })
    .filter((p) => p.cena !== null);
  // zužuj jen tehdy, když zbydou aspoň 3 (jinak by nebylo z čeho počítat)
  const zuz = (co, sedi) => {
    if (!co) return;
    const u = vyber.filter((p) => sedi(p, co.toLowerCase()));
    if (u.length >= 3) vyber = u;
  };
  zuz(znacka, (p, x) => p.znacka.toLowerCase().includes(x));
  zuz(model, (p, x) => p.nazev.toLowerCase().includes(x));
  zuz(velikost, (p, x) => p.velikost.split(' / ')[0].toLowerCase() === x);
  return vyber.slice(0, 16);
}

// Nabídky z Aukra: standardní JSON-LD ve stránce hledání. U aukcí je to aktuální příhoz, ne konečná cena.
export function aukro(html) {
  try {
    const j = JSON.parse(String(html).match(/<script type="application\/ld\+json" id="jsonld-LISTING">(.*?)<\/script>/s)[1]);
    // kategorie mají mainEntity, víceslovné hledání result
    return (j.mainEntity ?? j.result).itemListElement.map((x) => ({
      nazev: text(x.name), cena: x.offers?.priceCurrency === 'CZK' ? castka(Number(x.offers.price)) : null,
      url: String(x.url), foto: typeof x.image === 'string' ? x.image : '', web: 'Aukro',
    })).filter((p) => p.cena !== null && p.url.startsWith('https://aukro.cz/'));
  } catch { return []; }
}

// Od nejlevnějšího; pod 50 Kč jsou vyvolávací ceny a drobnosti, které by jen mátly.
export const levne = (...seznamy) => seznamy.flatMap((s) => s.slice(0, 16)).filter((p) => p.cena >= 50).sort((a, b) => a.cena - b.cena);

// Server stahuje jen náhledy z obrázkových serverů Vintedu a Aukra, nic jiného.
export function obrazekOk(url) {
  try {
    const u = new URL(url);
    return u.protocol === 'https:' && !u.port && !u.username && /^(images\d*\.vinted\.net|cdn\.aukro\.cz)$/.test(u.hostname);
  } catch { return false; }
}

export function zpracuj(rezim, odpoved) {
  const j = JSON.parse(String(odpoved).replace(/^\s*```(?:json)?|```\s*$/g, ''));
  if (rezim === 'vec') {
    return { nazev: text(j.nazev), popis: text(j.popis), hledani: text(j.hledani) || text(j.nazev), cenaNove: castka(j.cenaNove) };
  }
  if (rezim === 'analyza') {
    const jeden = (x, povolene, jinak) => (povolene.includes(x) ? x : jinak);
    const nova = castka(j.novaCena);
    return {
      ...Object.fromEntries(['nazev', 'znacka', 'typ', 'model', 'velikost', 'barva', 'material'].map((k) => [k, text(j[k])])),
      stav: jeden(j.stav, ['nove', 'velmi_dobry', 'dobry', 'nosene'], ''),
      jistota: jeden(j.jistota, ['vysoka', 'stredni', 'nizka'], 'nizka'),
      hledani: text(j.hledani) || text(j.nazev),
      nova: { cena: nova, url: '', zdroj: nova ? 'odhad AI z paměti, neověřeno' : '' },
      prodej: [],     // doplní funkce hledáním na Vintedu
      poznamka: '',
    };
  }
  if (rezim === 'porovnani') {
    const shody = (Array.isArray(j.shody) ? j.shody : [])
      .filter((x) => Number.isInteger(x?.i) && x.i >= 0 && ['stejny', 'podobny', 'jiny'].includes(x.shoda))
      .map((x) => ({ i: x.i, shoda: x.shoda }));
    return { shody };
  }
  if (rezim === 'kousek') return { nazev: text(j.nazev), hledani: text(j.hledani) || text(j.nazev), popis: text(j.popis) };
  const polozky = (Array.isArray(j.polozky) ? j.polozky : [])
    .map((p) => ({ nazev: text(p?.nazev), cena: castka(p?.cena) }))
    .filter((p) => p.cena !== null).slice(0, 60);
  return { polozky };
}

// Závod s náskokem: spustí první; další přidá po `prodleva` ms nebo hned po chybě. Vrátí první úspěch a ostatní zruší.
export function zavod(kdo, zkus, prodleva) {
  return new Promise((ano, ne) => {
    const stop = new AbortController(), chyby = [];
    let dalsi = 0, casovac, hotovo = false;
    const spust = () => {
      clearTimeout(casovac);
      if (hotovo || dalsi >= kdo.length) return;
      const m = kdo[dalsi++];
      if (dalsi < kdo.length) casovac = setTimeout(spust, prodleva);
      zkus(m, stop.signal).then((v) => {
        if (hotovo) return;
        hotovo = true; clearTimeout(casovac); stop.abort(); ano(v);
      }, (e) => {
        if (hotovo) return;
        console.error(String(e)); chyby.push(String(e));
        if (chyby.length === kdo.length) { hotovo = true; ne(new Error(chyby.join(' | '))); } else spust();
      });
    };
    spust();
  });
}
