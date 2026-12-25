# Vinted checker

Vyfoť kousek v sekáči. Appka ho pozná, najde stejné a podobné inzeráty na Vintedu a Aukru, porovná jejich fotky s tvou a řekne, do jaké ceny se vyplatí koupit.

Běží zdarma: statická stránka (GitHub Pages), jedna funkce v Supabase a bezplatný klíč Google Gemini.

## Co umí a co ne

- Tentýž model se hledá textem a pak porovnáním fotek. Ne vždy se najde a „stejný“ je odhad AI, podívej se na fotku.
- Ceny jsou nabídkové. Skutečně se prodává spíš levněji.
- Cena nového je odhad AI z paměti, neověřený. Vyhledávání na webu v Gemini zdarma není.
- Aukro se ukazuje, ale do výpočtu se nepočítá (u aukcí je to jen aktuální příhoz).
- Bezplatný Gemini má denní limit a fotky může Google použít k vylepšování služeb. Foť oblečení, ne lidi.
- Hledání čte veřejné stránky Vintedu a Aukra: jeden dotaz na web, bez obcházení blokací. Když změní stránku, zbývá cesta přes screenshot. Podmínky obou služeb si zkontroluj, je to nástroj pro osobní potřebu.

## Vlastní nasazení

1. Založ projekt na [supabase.com](https://supabase.com) a klíč na [aistudio.google.com](https://aistudio.google.com).
2. V `nastav.py` přepiš `REF` na ID svého projektu a v `index.html` a `cokoliv.html` adresu `API`.
3. Do `~/.vinted.env` dej `GEMINI_VINTED_KEY=...`, do `~/.ucitelka.env` `SUPABASE_ACCESS_TOKEN=...`.
4. `python3 -I nastav.py` nasadí funkci a vyrobí přístupový kód (`VINTED_KOD` v `~/.vinted.env`).
5. Stránky dej na GitHub Pages. Na iPhonu otevři v Safari a přidej na plochu.

Testy: `node supabase/logika.test.mjs`

Licence MIT.
