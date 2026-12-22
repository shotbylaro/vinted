#!/usr/bin/env python3
"""Nasadí funkci `vinted` do Supabase. Spouštět opakovaně jde:  python3 -I nastav.py

Funkce používá klíč školního bota; vlastní jde přidat do ~/.vinted.env jako GEMINI_VINTED_KEY=...
SUPABASE_ACCESS_TOKEN se bere z ~/.ucitelka.env. Přístupový kód se vyrobí sám.
"""
import json, os, secrets, sys, urllib.error, urllib.request
from pathlib import Path

REF = 'jjlqudkxwqvuhitiqicr'
API = f'https://api.supabase.com/v1/projects/{REF}'
SLOZKA = Path(__file__).resolve().parent / 'supabase'
SOUBOR = Path.home() / '.vinted.env'


def nacti(cesta):
    if not cesta.exists():
        return {}
    return dict(l.strip().split('=', 1) for l in cesta.read_text().splitlines() if '=' in l)


def posli(co, cesta, data, typ='application/json'):
    hlavicky = {'User-Agent': 'curl/8', 'Content-Type': typ, 'Authorization': 'Bearer ' + token}
    try:
        with urllib.request.urlopen(urllib.request.Request(API + cesta, data=data, headers=hlavicky), timeout=120):
            print(co, 'ok')
    except urllib.error.HTTPError as e:
        sys.exit(f'{co}: {e.code} {e.read().decode()[:400]}')


env = nacti(SOUBOR)
if not env.get('VINTED_KOD'):
    env['VINTED_KOD'] = secrets.token_urlsafe(9)
    with SOUBOR.open('a') as f:
        f.write(f"\nVINTED_KOD={env['VINTED_KOD']}\n")
    SOUBOR.chmod(0o600)
token = nacti(Path.home() / '.ucitelka.env')['SUPABASE_ACCESS_TOKEN']

# tabulka pro „líbí se mi“; RLS bez pravidel = přímo z internetu se k ní nikdo nedostane
posli('tabulka:', '/database/query', json.dumps({'query': 'create table if not exists vinted_libi (url text primary key, nazev text, cena int, foto text, web text, kdy timestamptz default now()); alter table vinted_libi enable row level security; grant select, insert, update, delete on public.vinted_libi to service_role;'}).encode())
posli('karty:', '/database/query', json.dumps({'query': 'create table if not exists public.karty_zaloha (id int primary key, data jsonb not null); alter table public.karty_zaloha enable row level security; grant select, insert, update on public.karty_zaloha to service_role;'}).encode())
posli('secrets:', '/secrets', json.dumps([{'name': k, 'value': env[k]} for k in ('GEMINI_VINTED_KEY', 'VINTED_KOD') if env.get(k)]).encode())
b = 'vintedBOUNDARY'
meta = json.dumps({'entrypoint_path': 'index.ts', 'name': 'vinted', 'verify_jwt': False})
telo = f'--{b}\r\nContent-Disposition: form-data; name="metadata"\r\n\r\n{meta}\r\n'
for jmeno in ('index.ts', 'logika.js'):
    telo += (f'--{b}\r\nContent-Disposition: form-data; name="file"; filename="{jmeno}"\r\n'
             f'Content-Type: application/octet-stream\r\n\r\n{(SLOZKA / jmeno).read_text()}\r\n')
telo += f'--{b}--\r\n'
posli('funkce:', '/functions/deploy?slug=vinted', telo.encode(), f'multipart/form-data; boundary={b}')
print(f'Přístupový kód do appky je v {SOUBOR} (řádek VINTED_KOD).')
