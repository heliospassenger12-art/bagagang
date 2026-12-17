"""verified.json -> src/data/airportInfo.ts (seules les infos vérifiées)."""
import json, re, sys
ROOT = '/tmp/claude-0/s/436122959025/scratchpad/aero-src'
COUNTRY = {'GVA': 'CH', 'BRU': 'BE', 'FCO': 'IT', 'LIS': 'PT', 'BCN': 'ES', 'MAD': 'ES', 'AMS':'NL','BER':'DE','VIE':'AT','BRN':'CH','LHR':'GB','LGW':'GB','DUB':'IE','CPH':'DK','OSL':'NO','ARN':'SE','HEL':'FI','KEF':'IS','TLL':'EE','RIX':'LV','VNO':'LT','WAW':'PL','PRG':'CZ','BTS':'SK','BUD':'HU','LJU':'SI','ZAG':'HR','SJJ':'BA','BEG':'RS','TGD':'ME','TIA':'AL','SKP':'MK','PRN':'XK','SOF':'BG','OTP':'RO','RMO':'MD','ATH':'GR','MLA':'MT','LCA':'CY','LUX':'LU','FRA':'DE','MUC':'DE','HAM':'DE','DUS':'DE','CGN':'DE','STR':'DE','MAN':'GB','EDI':'GB','BHX':'GB','MXP':'IT','LIN':'IT','VCE':'IT','NAP':'IT','BLQ':'IT','FLR':'IT','PSA':'IT','CTA':'IT','AGP':'ES','PMI':'ES','VLC':'ES','SVQ':'ES','ALC':'ES','BIO':'ES','OPO':'PT','FAO':'PT','ZRH':'CH','KRK':'PL','SKG':'GR','SPU':'HR','DBV':'HR','IST':'TR','GOT':'SE','CRL':'BE','EIN':'NL'}
data = json.load(open(f'{ROOT}/verified.json', encoding='utf-8'))
def dial(label, code):
    if not label: return None
    s = re.sub(r'\(\s*0\s*\)', '', label.strip())
    d = re.sub(r'\D', '', s)
    if s.startswith('+'): return '+' + d if 6 <= len(d) <= 15 else None
    if s.startswith('00'): return '+' + d[2:]
    if COUNTRY.get(code, 'FR') == 'FR' and re.fullmatch(r'0[1-9]\d{8}', d): return '+33' + d[1:]
    return None
def frdur(v):
    """Durée affichée en français ; les chiffres restent ceux de la page officielle."""
    v = clean(v)
    v = re.sub(r'^knapp\s+', 'près de ', v)
    v = re.sub(r'^~\s*', 'environ ', v)
    v = re.sub(r'^(approx\.|approximately|about|ca\.)\s*', 'environ ', v)
    v = re.sub(r'(\d)\s*-\s*(\d)', r'\1 à \2', v)
    v = re.sub(r'\s*(minutes|minute|mins|Minuten|Min\.)$', ' min', v)
    return v
def frprice(v):
    v = clean(v)
    # « 1,200 » à l'anglaise = mille deux cents : écrit « 1 200 » à la française.
    v = re.sub(r'(\d),(\d{3})(?!\d)', r'\1 \2', v)
    v = re.sub(r'^(approx\.|approximately|about|ca\.)\s*', 'environ ', v)
    return v.replace('Albanian Lek', 'leks')
def js(v): return json.dumps(v, ensure_ascii=False)
def clean(s):
    return re.sub(r'\s+', ' ', s).strip() if isinstance(s, str) else s
lines = ['/**', ' * Infos OFFICIELLES des aéroports, recopiées depuis leurs sites du 15 au 17 décembre 2026\n * (Milan-Malpensa, Milan-Linate et Split le 16, Rome-Fiumicino, Zagreb, Bruxelles, Nantes, Ajaccio, Bastia et Varsovie le 17 :\n * pages lues par le lecteur web, citations exactes vérifiées).',
         ' * Fichier GÉNÉRÉ : chaque prix, durée ou numéro a été retrouvé mot pour mot sur la page source',
         ' * (`sources`). Ne rien ajouter de mémoire : relire le site officiel et mettre à jour `checkedAt`.', ' */',
         "import type { AirportInfo } from '@/domain/airportInfo';", '', 'export const AIRPORT_INFO: readonly AirportInfo[] = [']
for code, r in sorted(data.items()):
    if not r.get('website') or not r['website'].startswith('https://'): continue
    if not (r.get('transfers') or r.get('taxi') or r.get('parking') or r.get('phone')) or not r.get('sources'): continue
    ph = r.get('phone'); tx = r.get('taxi')
    transfers = []
    for t in r.get('transfers') or []:
        if not t.get('url') or t.get('kind') not in ('train', 'bus', 'shuttle', 'tram', 'metro'): continue
        transfers.append('      {' + ', '.join([
            f"kind: {js(t['kind'])}", f"name: {js(clean(t.get('name')))}", f"operator: {js(clean(t.get('operator')) or None) if t.get('operator') else 'null'}",
            f"to: {js(clean(t.get('to') or ''))}", f"price: {js(frprice(t['price'])) if t.get('price') else 'null'}",
            f"duration: {js(frdur(t['duration'])) if t.get('duration') else 'null'}", f"summary: {js(clean(t.get('fr') or ''))}", f"url: {js(t['url'])}"]) + ' },')
    taxi = 'null'
    if tx:
        tl = clean(tx.get('phone')) if tx.get('phone') else None
        taxi = '{ ' + f"summary: {js(clean(tx.get('fr') or ''))}, price: {js(frprice(tx['price'])) if tx.get('price') else 'null'}, phoneLabel: {js(tl) if tl else 'null'}, phoneDial: {js(dial(tl, code)) if tl and dial(tl, code) else 'null'}" + ' }'
    pl = clean(ph.get('value')) if ph else None
    pk = r.get('parking')
    lines += ['  {', f"    code: {js(code)},", f"    website: {js(r['website'])},",
              f"    phoneLabel: {js(pl) if pl else 'null'},", f"    phoneDial: {js(dial(pl, code)) if pl and dial(pl, code) else 'null'},",
              f"    parkingUrl: {js(pk['url']) if pk and pk.get('url') else 'null'},", f"    parkingNote: {js(clean(pk.get('fr'))) if pk and pk.get('fr') else 'null'},",
              '    transfers: [', *transfers, '    ],', f'    taxi: {taxi},',
              f"    rideHailing: {js(clean(r['rideHailing'].get('fr'))) if r.get('rideHailing') else 'null'},",
              f"    carRental: {js(clean(r['carRental'].get('fr'))) if r.get('carRental') else 'null'},",
              f"    checkedAt: '{'2026-12-17' if r['code'] in ('FCO', 'ZAG', 'BRU', 'NTE', 'AJA', 'BIA', 'WAW') else '2026-12-16' if r['code'] in ('MXP', 'LIN', 'SPU') else '2026-12-15'}',", f"    sources: {js([s for s in r.get('sources') or [] if s.startswith('https://')])},", '  },']
lines.append('];')
open('/home/user/escale/src/data/airportInfo.ts', 'w', encoding='utf-8').write('\n'.join(lines) + '\n')
print('ok', len(data))
