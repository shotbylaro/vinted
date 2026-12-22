// Čisté zpracování odpovědí modelu: co nejde ověřit jako číslo, zahodí se (nic se nedomýšlí).
const text = (x) => (typeof x === 'string' ? x.trim().slice(0, 120) : '');
const castka = (x) => (typeof x === 'number' && Number.isFinite(x) && x > 0 && x < 1e6 ? Math.round(x) : null);

export function zpracuj(rezim, odpoved) {
  const j = JSON.parse(String(odpoved).replace(/^\s*```(?:json)?|```\s*$/g, ''));
  if (rezim === 'kousek') return { nazev: text(j.nazev), hledani: text(j.hledani) || text(j.nazev), popis: text(j.popis) };
  const polozky = (Array.isArray(j.polozky) ? j.polozky : [])
    .map((p) => ({ nazev: text(p?.nazev), cena: castka(p?.cena) }))
    .filter((p) => p.cena !== null).slice(0, 60);
  return { polozky };
}
