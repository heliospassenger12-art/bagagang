"""Les agendas ouverts d'Asie, pays par pays, lus par relever.py comme ceux d'europe.py (sources, licences et pays sans agenda : README.md).

On ne garde que des faits : titre (dans sa langue), genre, lieu, jours, adresse de la page. Jamais le nom ni le téléphone d'un contact.
Cours, ateliers, lectures, séances de cinéma, concours, promotions : pas une sortie de voyage, ils sont sautés.
Les villes sont écrites en lettres latines, pour qu'on les reconnaisse sur le globe ; les salles restent comme la source les écrit.
"""
import csv, io, json, re, urllib.parse, urllib.request, zipfile
import xml.etree.ElementTree as ET
from collections import Counter, defaultdict
from datetime import date, timedelta

from ailleurs import gather, get, pages, raw
from europe import clean, kind_of, openagenda, out_of, places

OFF = re.compile(r'取消|延期|中止|售完|취소|연기 안내|매진')
# Les mots des titres, du plus précis au plus vague (chinois, japonais, coréen, et l'anglais qui s'y mêle).
WORDS = [('other', r'櫻花|梅花季|螢|賞鷹|賞蝶|星空|蓮花|花卉|海芋|魯冰花|落羽松|木棉花|芒花'), ('sport', r'馬拉松|自行車(?!市集)|鐵人三項|路跑|泳渡|BikeDay|環法|障礙賽|マラソン|선수권|마라톤'), ('market', r'市集|書展|マルシェ|マーケット|骨董|마켓|플리마켓'),
         ('expo', r'展(?!演)(?!示体験)|博覽會|전시|개인전|기획전|특별전|Exhibition|Experience'), ('show', r'音樂劇|偶戲|歌劇(?!院)|お笑い|寄席|文楽|뮤지컬|연극'), ('concert', r'音樂|演唱|音楽|コンサート|ジャズ|オーケストラ|管弦楽|リサイタル|演奏会|ライブ|WORLD TOUR|大港開唱|콘서트|음악회|연주회'),
         ('show', r'劇場|戲劇|狂言|能楽公演'), ('festival', r'藝術節|藝術季|電影節|嘉年華|FESTIVAL|Festival|フェス|페스티벌'),
         ('party', r'燈會|燈節|天燈|蜂炮|火花節|花火|跨年|聖誕|耶誕|媽祖|城隍|中元|端陽|宋江陣|戲獅甲|火旁龍|博狀元餅|萬聖|遊樂園|豐年|祭|祭り|まつり|節|季|春節|新春|축제|달집|빛')]
WORDS = [(kind, re.compile(words)) for kind, words in WORDS]
SPORTS = [('swimming', r'鐵人三項|泳渡'), ('cycling', r'自行車|BikeDay|環法'), ('athletics', r'馬拉松|路跑|障礙賽|マラソン|마라톤')]


def kind_in(name, default=None):
    kind = next((k for k, words in WORDS if words.search(name)), default)
    return kind, next((s for s, words in SPORTS if re.search(words, name)), '') if kind == 'sport' else ''


def a_run(start, end, most):
    """Une pièce jouée, une fête ou une floraison de quelques semaines : la période entière, si elle ne dépasse pas `most` jours (relever.py n'en lit que 45 à la fois et les recolle)."""
    at, stop, out = date.fromisoformat(start), date.fromisoformat(end), []
    if (stop - at).days > most: return [(start, end)]
    while at <= stop:
        out.append((at.isoformat(), min(stop, at + timedelta(40)).isoformat()))
        at += timedelta(41)
    return out


# =====================================================================  TAÏWAN
# Open Government Data License, version 1.0. 22 villes et comtés.
TAIWAN = {'臺北市': 'Taipei', '新北市': 'New Taipei', '桃園市': 'Taoyuan', '臺中市': 'Taichung', '臺南市': 'Tainan', '高雄市': 'Kaohsiung', '基隆市': 'Keelung', '新竹市': 'Hsinchu', '新竹縣': 'Hsinchu', '苗栗縣': 'Miaoli', '彰化縣': 'Changhua',
          '南投縣': 'Nantou', '雲林縣': 'Yunlin', '嘉義市': 'Chiayi', '嘉義縣': 'Chiayi', '屏東縣': 'Pingtung', '宜蘭縣': 'Yilan', '花蓮縣': 'Hualien', '臺東縣': 'Taitung', '澎湖縣': 'Penghu', '金門縣': 'Kinmen', '連江縣': 'Matsu'}
TAIWAN_BOX = (21.8, 118.1, 26.5, 122.1)
county = lambda address: TAIWAN.get(re.sub(r'^\d+', '', address or '').strip().replace('台', '臺')[:3], '')
# Ministère de la Culture : ses catégories. Le cinéma, les conférences, les cours et les concours n'y sont pas.
CULTURE = {'1': 'concert', '2': 'show', '3': 'show', '4': 'show', '5': 'expo', '6': 'expo', '17': 'concert'}
NOT_CULTURE = re.compile(r'課程|體驗課|工作坊|講座|導覽|專車|商品|周邊|保證金|套票|徵件|徵選|報名|研習|大師班|會員限定|線上|直播|說明會|營隊|冬令營|夏令營|彩排|無限卡|常設')


def culture_events():
    for e in get('https://cloud.culture.tw/frontsite/trans/SearchShowAction.do?method=doFindTypeJ&category=all'):
        name = clean(e['title'])
        if str(e['category']) in CULTURE and name and not NOT_CULTURE.search(name) and not OFF.search(name): yield name, CULTURE[str(e['category'])], e


def taiwan_culture(first, last):
    events, points, stored, rows = list(culture_events()), defaultdict(Counter), places('taiwan'), []
    spot = lambda s: (round(float(s['latitude']), 5), round(float(s['longitude']), 5)) if s.get('latitude') and s.get('longitude') else None
    for _, _, e in events:
        for s in e['showInfo']:
            if spot(s): points[clean(s['locationName'])][spot(s), county(s['location'])] += 1
    for name, kind, e in events:
        # « Famille » mêle concerts, pièces et expositions : le titre tranche.
        if e['category'] in (4, '4'): kind = {'concert': 'concert', 'expo': 'expo'}.get(kind_in(name)[0], 'show')
        for s in e['showInfo']:
            hall = clean(s['locationName'])
            # Une séance sans point : celui que la même base donne ailleurs à cette salle, sinon OpenStreetMap (lieux.json).
            known = points[hall].most_common(1)[0][0] if points[hall] else (None, '')
            point = spot(s) or known[0] or stored.get(hall)
            if not point: continue
            start, end = (s['time'] or '')[:10].replace('/', '-'), (s.get('endTime') or s['time'] or '')[:10].replace('/', '-')
            if not re.fullmatch(r'\d{4}-\d\d-\d\d', start) or end < start: continue
            # Une soirée qui finit après minuit reste ce soir-là.
            if kind != 'expo' and (date.fromisoformat(end) - date.fromisoformat(start)).days == 1 and s['endTime'][11:13] < '06': end = start
            rows.append([name, kind, '', hall, county(s['location']) or known[1], *point, [(start, end)], e.get('sourceWebPromote') or e.get('webSales') or ''])
    found = gather(rows)
    for r in found:
        # Une installation ouverte par créneaux, toute la journée : ses jours, pas ses séances.
        if r[1] == 'expo' and len(r[7]) > 20: r[7] = [(min(s[0] for s in r[7]), max(s[1] for s in r[7]))]
        if not r[4]: r[4] = county(r[3]) or nearest(r, found)
    return found


def nearest(row, rows):
    near = min((o for o in rows if o[4]), key=lambda o: (o[5] - row[5]) ** 2 + (o[6] - row[6]) ** 2, default=None)
    return near[4] if near and abs(near[5] - row[5]) < 0.05 and abs(near[6] - row[6]) < 0.05 else ''


# Office du tourisme : fêtes, lanternes, floraisons, marathons. Les bons de réduction et les visites à la carte n'en sont pas.
NOT_TOURISM = re.compile(r'APP|優惠|獎勵|抽活動|抽獎|打卡|好禮|享樂|遊程|3日遊|小旅行|行事曆|領騎|制霸|課程|婚禮|徵|購物節|虛擬|贈春聯|常設|集郵|旅行$|尋寶|主題列車|茶旅|召集令|探索$|升旗')


def taiwan_tourism(first, last):
    pack = zipfile.ZipFile(io.BytesIO(raw('https://media.taiwan.net.tw/XMLReleaseAll_public/v2.0/Zh_tw/Event-json.zip')))
    with pack.open('EventList.json') as body: events = json.loads(body.read(60_000_000).decode('utf-8-sig'))['Events']
    rows, seen = [], set()
    for e in sorted(events, key=lambda e: e['StartDateTime'] or ''):
        name, start, end = clean(e['EventName']), (e['StartDateTime'] or '')[:10], (e['EndDateTime'] or e['StartDateTime'] or '')[:10]
        if not name or not e.get('PositionLat') or not start or end < first or NOT_TOURISM.search(name) or OFF.search(name): continue
        address = e.get('PostalAddress') or {}
        # Le comté et l'État déclarent souvent la même fête : une seule fois.
        key = (re.sub(r'[\W_]|^\d{4}(-\d{4})?|系列|活動', '', re.sub(r'^\s*\d{4}', '', name)).lower(), address.get('City'), start[:7])
        if key in seen: continue
        seen.add(key)
        kind, sport = kind_in(name, 'other')
        rows.append([name, kind, sport, clean(address.get('StreetAddress')) or clean(address.get('Town')), county(address.get('City')), e['PositionLat'], e['PositionLon'], [(start, end)] if kind == 'expo' else a_run(start, end, 75), e.get('WebsiteURL') or ''])
    return gather(rows)


# =====================================================================  HONG KONG
# Leisure and Cultural Services Department (data.gov.hk) : salles et stades publics, titres en anglais, tous les jours de chaque spectacle.
HONG_KONG = {'inc4sc1': 'concert', 'inc4sc12': 'concert', 'inc4sc9': 'concert', 'inc4sc2': 'show', 'inc4sc3': 'show', 'inc4sc6': 'show', 'inc4sc7': 'show', 'inc4sc4': 'expo', 'inc4sc8': None, 'inc7sc8': None}
LCSD = 'https://www.lcsd.gov.hk/datagovhk/event/'
SPONSOR = re.compile(r'(?: -)? (?:The Wharf Group Proudly|ICBC \(Asia\)) Sponsors\b|BANK OF CHINA \(HONG KONG\) PRESENTS ')


def english(title):
    title = clean(SPONSOR.sub('', clean(clean(title))))
    return title[1:-1] if re.fullmatch(r'"[^"]+"|“[^”]+”|\([^()]+\)', title) else title


bare_hall = lambda name: re.sub(r'\s*\([^)]*\)', '', clean(name))


def hong_kong_venues(): return {v.get('id'): (clean(v.findtext('venuee')), v.findtext('latitude'), v.findtext('longitude'), clean(v.findtext('venuec'))) for v in ET.fromstring(raw(LCSD + 'venues.xml'))}


def hong_kong(first, last):
    venues, stored = hong_kong_venues(), places('hongkong')
    dates = {e.get('id'): [d.text for d in e if re.fullmatch(r'20\d{6}', d.text or '')] for e in ET.fromstring(raw(LCSD + 'eventDates.xml'))}
    rows = []
    for e in ET.fromstring(raw(LCSD + 'events.xml')):
        name, code = english(e.findtext('titlee')), e.findtext('cat2')
        if code not in HONG_KONG or len(name) < 3 or e.findtext('venueid') not in venues or out_of(name) or re.search(r'18dART|talk|scheme|rehearsal|cancel|postpone|audition|drawing|schools?\b.*festival|competition|graduation|student recital|^concert$', name, re.I): continue
        kind, sport = (HONG_KONG[code], '') if HONG_KONG[code] else kind_of(name)
        if code == 'inc4sc8' and re.search(r'championship|tournament', name, re.I): kind = 'sport'
        if not kind: continue
        hall, lat, lon, _ = venues[e.findtext('venueid')]
        point = (lat, lon) if lat and lon else stored.get(bare_hall(hall))
        if point: rows.append([name, kind, sport, hall, 'Hong Kong', *point, [(f'{d[:4]}-{d[4:6]}-{d[6:]}',) * 2 for d in dates.get(e.get('id'), []) if d < '2099'], e.findtext('urle') or e.findtext('tagenturle') or ''])
    return gather(rows)


# =====================================================================  CORÉE DU SUD
# Séoul : « informations culturelles » de la ville, licence KOGL type 1. Le bouton public du portail, sans compte.
SEOUL = {'전시/미술': 'expo', '클래식': 'concert', '콘서트': 'concert', '국악': 'concert', '독주/독창회': 'concert', '뮤지컬/오페라': 'show', '연극': 'show', '무용': 'show'}
NOT_SEOUL = re.compile(r'해설|워크숍|모집|교육|강연|온라인|팝업|POP-UP|도슨트|공모|상설|큐레이션|열람실')


def seoul(first, last):
    ask = urllib.request.Request('https://datafile.seoul.go.kr/bigfile/iot/sheet/csv/download.do', data=b'srvType=S&infId=OA-15486&serviceKind=1&pageNo=1', headers={'User-Agent': 'catalog-builder'})
    with urllib.request.urlopen(ask, timeout=90) as answer: body = answer.read(80_000_000).decode('cp949', 'replace')
    events = [{k.replace('?', ' '): v or '' for k, v in e.items() if k} for e in csv.DictReader(io.StringIO(body))]
    # Le point d'une salle sert parfois, par erreur, à une autre d'un autre arrondissement : on ne croit que l'arrondissement qui l'emploie le plus.
    homes = defaultdict(Counter)
    for e in events: homes[e['위도(Y좌표)'], e['경도(X좌표)']][e['자치구']] += 1
    rows = []
    for e in events:
        name, start, end, group, point = clean(e['공연/행사명']), e['시작일'][:10], e['종료일'][:10], e['분류'], (e['위도(Y좌표)'], e['경도(X좌표)'])
        if end < first or not point[0] or NOT_SEOUL.search(name) or OFF.search(name) or '서울 전역' in e['장소'] or homes[point].most_common(1)[0][0] != e['자치구']: continue
        kind = SEOUL.get(group) or (kind_in(name, 'other' if '스케이트장' in name else 'festival')[0] if group.startswith('축제') else kind_in(name)[0] if group == '기타' else None)
        if kind == 'sport': kind = 'other'
        if kind: rows.append([name, kind, '', clean(e['장소']), 'Séoul', *point, [(start, end)] if kind == 'expo' else a_run(start, end, 120), next((u for u in (e['홈페이지 주소'], e['문화포털상세URL']) if u.startswith('http')), '')])
    return gather(rows)


# Tout le pays : les fêtes déclarées par les mairies (jeu normalisé 15013104 de data.go.kr, licence KOGL). Les spectacles (15013106) : le portail coupe la lecture.
KOREA = {'서울': 'Séoul', '부산': 'Busan', '대구': 'Daegu', '인천': 'Incheon', '광주': 'Gwangju', '대전': 'Daejeon', '울산': 'Ulsan', '세종': 'Sejong', '경기': 'Gyeonggi', '강원': 'Gangwon', '충청북': 'Chungcheong du Nord', '충북': 'Chungcheong du Nord', '충청남': 'Chungcheong du Sud',
         '충남': 'Chungcheong du Sud', '전라북': 'Jeolla du Nord', '전북': 'Jeolla du Nord', '전라남': 'Jeolla du Sud', '전남': 'Jeolla du Sud', '경상북': 'Gyeongsang du Nord', '경북': 'Gyeongsang du Nord', '경상남': 'Gyeongsang du Sud', '경남': 'Gyeongsang du Sud', '제주': 'Jeju'}


def korea(first, last):
    about = get('https://www.data.go.kr/download/columList.json?pk=15013104&ext=json')
    table = about['tableVO']
    asked = [('publicDataPk', 15013104), *(('colNmList', c) for c in table['colNmList']), ('totalCount', about['totalCount']), ('svcTableNm', table['svcTableNm']), ('perPage', 10000), ('page', 1)]
    best = {}
    for e in get('https://www.data.go.kr/download/standard.json?' + urllib.parse.urlencode(asked)):
        name, start, end = clean(e['FSTVL_NM']), e['FSTVL_START_DATE'] or '', e['FSTVL_END_DATE'] or ''
        if end < first or end < start or not e.get('LATITUDE') or not e.get('LONGITUDE') or OFF.search(name): continue
        home = next((v for k, v in KOREA.items() if (e['RDNMADR'] or e['LNMADR'] or e['INSTT_NM'] or '').startswith(k)), '')
        key = (re.sub(r'\W|제\d+회|20\d\d', '', name), home, start)
        if key not in best or best[key][0] < (e['REFERENCE_DATE'] or ''):
            best[key] = (e['REFERENCE_DATE'] or '', [name, kind_in(name, 'festival')[0], '', clean(e['OPAR']), home, e['LATITUDE'], e['LONGITUDE'], a_run(start, end, 75), e['HOMEPAGE_URL'] or ''])
    return gather(row for _, row in best.values())


# =====================================================================  JAPON
# Kawasaki (entre Tokyo et Yokohama) : l'appli d'événements de la ville (données ouvertes, conditions de la ville). Beaucoup de garderies et de cours : seulement ce qui s'annonce comme un spectacle, une fête ou une exposition.
NOT_KAWASAKI = re.compile(r'募集|講座|教室|ワークショップ|こども文化センター|親子|おやこ|リトミック|レッスン|運営|研修|コンテスト|報告|歌う会|大会|フォーラム|学ぶ|オンライン|体験|ご案内|ピアノ開放|映画|小学生|包括ケア|市民活動|生涯学習|音楽の日')


def kawasaki(first, last):
    make = lambda n: f'https://eventapp.city.kawasaki.jp/data/api/v1/events?format=JSON&page={n}'
    listed = lambda page: page if isinstance(page, list) else next((v for v in page.values() if isinstance(v, list)), [])
    rows, page = [], 1
    while page <= 30 and (events := listed(get(make(page)))):
        for e in events:
            name = clean(e['title'])
            if not e.get('place_lat') or not re.search(r'音楽|文化|祭り|観光', e.get('type1') or '') or '中止' in (e.get('status_ext') or '') or NOT_KAWASAKI.search(name) or OFF.search(name): continue
            kind = kind_in(name)[0]
            where = clean(e.get('place_adr'))
            # Une adresse sans nom de salle : on n'écrit que la ville.
            where = '' if re.match(r'神奈川県', where) and ' ' not in where else re.sub(r'^.*?\d[\d－ー-]*\S*\s+', '', where)
            if 'こども文化センター' in where: continue
            if kind and kind != 'sport': rows.append([name, kind, '', where, 'Kawasaki', e['place_lat'], e['place_lon'], [(d['date'],) * 2 for d in e['date_list'] if d.get('date')], e.get('open_url') or ''])
        if len(events) < 100: break
        page += 1
    return gather(rows)


# Tokyo Big Sight, le parc des expositions, CC BY 4.0 : seulement les salons ouverts au public, jamais ceux des professionnels ni de l'emploi.
def big_sight(first, last):
    point, rows = places('bigsight').get('東京ビッグサイト'), []
    for e in csv.DictReader(io.StringIO(raw('https://www.opendata.metro.tokyo.lg.jp/tokyobigsight/tokyobigsighteventinformation.csv').decode('cp932', 'replace'))):
        name = clean(e['展示会名'])
        if e['来場対象者'].strip() != '一般' or re.search(r'就活|就職|転職|資産|株|投資|キャリ|不動産', name) or OFF.search(name): continue
        iso = lambda value: '{}-{:0>2}-{:0>2}'.format(*value.strip().split('/'))
        rows.append([name, 'market', '', '東京ビッグサイト', 'Tokyo', *point, [(iso(e['会期(開始)']), iso(e['会期(終了)']))], e['URL'] or ''])
    return gather(rows)


# =====================================================================  AILLEURS EN ASIE
# OpenAgenda (Licence Ouverte) : une poignée d'événements, souvent ceux des Instituts français et des Alliances françaises.
ASIA_CODES = ['AE', 'AM', 'AZ', 'BD', 'BH', 'BN', 'BT', 'CN', 'GE', 'HK', 'ID', 'IN', 'JO', 'JP', 'KG', 'KH', 'KR', 'KW', 'KZ', 'LA', 'LK', 'MN', 'MO', 'MV', 'MY', 'NP', 'OM', 'PH', 'PK', 'QA', 'SA', 'SG', 'TH', 'TJ', 'TM', 'TR', 'TW', 'UZ', 'VN']


CITIES = {'Beyoğlu': 'Istanbul', 'Xihu District': 'Hangzhou', 'Nanjing City': 'Nankin', 'Qinhuai District': 'Nankin', 'Arrondissement de Chūō': 'Tokyo'}


def openagenda_asia(first, last):
    rows = [r for r in openagenda(first, last, ASIA_CODES) if not re.search(r'chantier|cursus|colloque|repenser', r[0], re.I)]
    return [[*r[:4], CITIES.get(r[4], r[4]), *r[5:]] for r in rows]


# nom, lecteur, zone (sud, ouest, nord, est), minimum (un sixième de ce que la source donnait en janvier 2027)
ASIA = [
    ('Taïwan, culture', taiwan_culture, TAIWAN_BOX, 107), ('Taïwan, tourisme', taiwan_tourism, TAIWAN_BOX, 36),
    ('Hong Kong', hong_kong, (22.1, 113.8, 22.6, 114.5), 38),
    ('Séoul', seoul, (37.4, 126.7, 37.75, 127.25), 22), ('Corée du Sud', korea, (33.0, 124.5, 38.7, 131.0), 1),
    ('Kawasaki', kawasaki, (35.45, 139.4, 35.7, 139.85), 2), ('Tokyo Big Sight', big_sight, (35.6, 139.7, 35.7, 139.9), 1),
    ('OpenAgenda, Asie', openagenda_asia, (-11, 25, 56, 146), 1),
]
