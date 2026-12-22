// Čisté zpracování odpovědí modelu: co nejde ověřit jako číslo, zahodí se (nic se nedomýšlí).
const text = (x) => (typeof x === 'string' ? x.trim().slice(0, 120) : '');
const castka = (x) => (typeof x === 'number' && Number.isFinite(x) && x > 0 && x < 1e6 ? Math.round(x) : null);

export function zpracuj(rezim, odpoved) {
  const j = JSON.parse(String(odpoved).replace(/^\s*```(?:json)?|```\s*$/g, ''));
  if (rezim === 'analyza') {
    const jeden = (x, povolene, jinak) => (povolene.includes(x) ? x : jinak);
    const nova = castka(j.novaCena);
    return {
      ...Object.fromEntries(['nazev', 'znacka', 'typ', 'model', 'velikost', 'barva', 'material'].map((k) => [k, text(j[k])])),
      stav: jeden(j.stav, ['nove', 'velmi_dobry', 'dobry', 'nosene'], ''),
      jistota: jeden(j.jistota, ['vysoka', 'stredni', 'nizka'], 'nizka'),
      hledani: text(j.hledani) || text(j.nazev),
      nova: { cena: nova, url: '', zdroj: nova ? 'odhad AI z paměti, neověřeno' : '' },
      // shortcut: bez placeného klíče není hledání na webu (429), inzeráty jdou jen přes screenshot
      prodej: [],
      poznamka: 'Prodejní ceny appka sama nenajde. Otevři hledání na Vintedu, udělej screenshot a nahraj ho.',
    };
  }
  if (rezim === 'kousek') return { nazev: text(j.nazev), hledani: text(j.hledani) || text(j.nazev), popis: text(j.popis) };
  const polozky = (Array.isArray(j.polozky) ? j.polozky : [])
    .map((p) => ({ nazev: text(p?.nazev), cena: castka(p?.cena) }))
    .filter((p) => p.cena !== null).slice(0, 60);
  return { polozky };
}
