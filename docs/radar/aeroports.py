"""Les aéroports du monde : code, ville, point et fuseau horaire.

Entrée  : airports.csv de https://vrs-standing-data.adsb.lol/airports.csv (domaine public, CC0).
Fuseaux : bibliothèque timezonefinder (données timezone-boundary-builder, ODbL).
Sortie  : public/radar/airports.json, lu par src/domain/worldAirports.ts.

    python3 -m venv /tmp/fuseaux && /tmp/fuseaux/bin/pip install timezonefinder
    /tmp/fuseaux/bin/python -I docs/radar/aeroports.py <dossier d'airports.csv>/airports.csv

On ne garde que les aéroports qui ont un code à trois lettres (celui d'un billet) ET un code à quatre lettres.
"""
import collections
import csv
import json
import math
import pathlib
import re
import sys
import unicodedata

from timezonefinder import TimezoneFinder

OUT = pathlib.Path(__file__).resolve().parents[2] / "public" / "radar" / "airports.json"

# Noms français des villes que la source écrit autrement. Une ville absente d'ici garde le nom de la source.
FRENCH = {
    "EAP": "Bâle-Mulhouse", "ALG": "Alger", "ORN": "Oran", "CZL": "Constantine", "TUN": "Tunis", "DJE": "Djerba", "MIR": "Monastir", "CMN": "Casablanca",
    "RAK": "Marrakech", "AGA": "Agadir", "FEZ": "Fès", "TNG": "Tanger", "RBA": "Rabat", "ESU": "Essaouira", "NDR": "Nador", "OUD": "Oujda",
    "CAI": "Le Caire", "HRG": "Hurghada", "SSH": "Charm el-Cheikh", "LXR": "Louxor", "DXB": "Dubaï", "AUH": "Abou Dabi", "DOH": "Doha",
    "BEY": "Beyrouth", "AMM": "Amman", "TLV": "Tel-Aviv", "JED": "Djeddah", "RUH": "Riyad", "MCT": "Mascate", "KWI": "Koweït",
    "PEK": "Pékin", "PKX": "Pékin-Daxing", "PVG": "Shanghai", "HKG": "Hong Kong", "ICN": "Séoul", "GMP": "Séoul-Gimpo",
    "HND": "Tokyo-Haneda", "NRT": "Tokyo-Narita", "KIX": "Osaka", "BKK": "Bangkok", "DMK": "Bangkok-Don Mueang", "HKT": "Phuket",
    "SIN": "Singapour", "KUL": "Kuala Lumpur", "DPS": "Bali", "CGK": "Jakarta", "SGN": "Hô Chi Minh-Ville", "HAN": "Hanoï",
    "MNL": "Manille", "TPE": "Taipei", "DEL": "Delhi", "BOM": "Bombay", "CMB": "Colombo", "KTM": "Katmandou", "MLE": "Malé",
    "JFK": "New York-JFK", "EWR": "New York-Newark", "LGA": "New York-LaGuardia", "LAX": "Los Angeles", "SFO": "San Francisco",
    "YUL": "Montréal", "YQB": "Québec", "YYZ": "Toronto", "YVR": "Vancouver", "MEX": "Mexico", "CUN": "Cancún", "HAV": "La Havane",
    "PUJ": "Punta Cana", "GIG": "Rio de Janeiro", "GRU": "São Paulo", "EZE": "Buenos Aires", "SCL": "Santiago du Chili",
    "PTP": "Pointe-à-Pitre", "FDF": "Fort-de-France", "CAY": "Cayenne", "RUN": "Saint-Denis de La Réunion", "MRU": "Maurice",
    "DZA": "Mayotte", "NOU": "Nouméa", "PPT": "Papeete", "SFG": "Saint-Martin", "SBH": "Saint-Barthélemy", "TNR": "Antananarivo",
    "SEZ": "Mahé", "DSS": "Dakar", "ABJ": "Abidjan", "CPT": "Le Cap", "JNB": "Johannesburg", "NBO": "Nairobi", "SID": "Sal", "RAI": "Praia",
    "FSC": "Figari", "CLY": "Calvi", "BIQ": "Biarritz", "LDE": "Tarbes-Lourdes", "PUF": "Pau", "CFE": "Clermont-Ferrand", "RNS": "Rennes",
    "BES": "Brest", "UIP": "Quimper", "LRT": "Lorient", "DNR": "Dinard", "CFR": "Caen", "DOL": "Deauville", "BVA": "Paris-Beauvais",
    "AHZ": "L’Alpe d’Huez", "CVF": "Courchevel", "LBG": "Paris-Le Bourget", "ETZ": "Metz-Nancy", "LIG": "Limoges", "PIS": "Poitiers", "LRH": "La Rochelle", "EGC": "Bergerac",
    "RDZ": "Rodez", "CCF": "Carcassonne", "PGF": "Perpignan", "BZR": "Béziers", "FNI": "Nîmes", "AVN": "Avignon", "GNB": "Grenoble",
    "CMF": "Chambéry", "NCY": "Annecy", "TUF": "Tours", "DIJ": "Dijon", "LEH": "Le Havre", "URO": "Rouen", "XCR": "Châlons-Vatry",
    "STN": "Londres-Stansted", "LTN": "Londres-Luton", "LCY": "Londres-City", "SEN": "Londres-Southend", "CIA": "Rome-Ciampino",
    "BGY": "Milan-Bergame", "TRN": "Turin", "GOA": "Gênes", "VRN": "Vérone", "TSF": "Venise-Trévise", "PMO": "Palerme", "CAG": "Cagliari",
    "OLB": "Olbia", "AHO": "Alghero", "BRI": "Bari", "BDS": "Brindisi", "NAP": "Naples", "SUF": "Lamezia Terme", "TPS": "Trapani",
    "IBZ": "Ibiza", "MAH": "Minorque", "TFS": "Tenerife-Sud", "TFN": "Tenerife-Nord", "LPA": "Grande Canarie", "ACE": "Lanzarote",
    "FUE": "Fuerteventura", "SPC": "La Palma", "GRO": "Gérone", "REU": "Reus", "SCQ": "Saint-Jacques-de-Compostelle", "GRX": "Grenade",
    "FNC": "Madère", "PDL": "Ponta Delgada (Açores)", "TER": "Terceira (Açores)", "HER": "Héraklion", "CHQ": "La Canée", "RHO": "Rhodes",
    "CFU": "Corfou", "JMK": "Mykonos", "JTR": "Santorin", "KGS": "Kos", "ZTH": "Zante", "PFO": "Paphos", "AYT": "Antalya",
    "SAW": "Istanbul-Sabiha Gökçen", "ESB": "Ankara", "ADB": "Izmir", "BJV": "Bodrum", "HHN": "Francfort-Hahn", "NUE": "Nuremberg",
    "BRE": "Brême", "HAJ": "Hanovre", "LEJ": "Leipzig", "DRS": "Dresde", "FMM": "Memmingen", "FKB": "Karlsruhe", "NRN": "Weeze",
    "SZG": "Salzbourg", "INN": "Innsbruck", "GRZ": "Graz", "GDN": "Gdańsk", "WRO": "Wrocław", "WMI": "Varsovie-Modlin", "CLJ": "Cluj",
    "BGO": "Bergen", "TRD": "Trondheim", "TOS": "Tromsø", "SVG": "Stavanger", "RVN": "Rovaniemi", "KTT": "Kittilä", "IVL": "Ivalo",
    "NYO": "Stockholm-Skavsta", "BMA": "Stockholm-Bromma", "MMX": "Malmö", "BLL": "Billund", "AAL": "Aalborg", "TMP": "Tampere",
    "TKU": "Turku", "OUL": "Oulu", "KRN": "Kiruna", "LYR": "Longyearbyen", "ORK": "Cork", "SNN": "Shannon", "GLA": "Glasgow", "BFS": "Belfast",
    "SVO": "Moscou-Cheremetievo", "LED": "Saint-Pétersbourg", "KBP": "Kiev", "TBS": "Tbilissi", "EVN": "Erevan", "GYD": "Bakou",
    "TAS": "Tachkent", "LTQ": "Le Touquet",
    # Europe : les villes desservies que la source écrit en anglais, ou par le nom du village d'à côté.
    "OST": "Ostende", "ANR": "Anvers", "BQT": "Brest (Biélorussie)", "ECN": "Nicosie-Ercan", "KLU": "Klagenfurt", "SCN": "Sarrebruck",
    "AGB": "Augsbourg", "GWT": "Sylt", "BWE": "Brunswick", "OVD": "Oviedo (Asturies)", "XRY": "Jerez", "ZAZ": "Saragosse", "LCG": "La Corogne",
    "RMU": "Murcie", "MJV": "Murcie-San Javier", "EAS": "Saint-Sébastien", "CDT": "Castellón", "PNA": "Pampelune", "ILD": "Lérida",
    "SLM": "Salamanque", "ODB": "Cordoue", "GMZ": "La Gomera", "LEU": "Andorre-La Seu d’Urgell", "JYV": "Jyväskylä", "ENF": "Enontekiö",
    "FAE": "Îles Féroé", "EMA": "East Midlands", "PIK": "Glasgow-Prestwick", "BHD": "Belfast-City", "MME": "Teesside", "HUY": "Humberside",
    "KOI": "Orcades (Kirkwall)", "LSI": "Shetland (Sumburgh)", "SCS": "Shetland (Scatsta)", "BRR": "Barra", "BEB": "Benbecula",
    "ILY": "Islay", "GCI": "Guernesey", "ACI": "Aurigny", "JER": "Jersey", "IOM": "Île de Man", "NOC": "Knock", "KIR": "Kerry",
    "KUT": "Koutaïssi", "BUS": "Batoumi", "EFL": "Céphalonie", "MJT": "Lesbos (Mytilène)", "VOL": "Volos", "LXS": "Lemnos", "JSH": "Sitia (Crète)",
    "GPA": "Patras", "AXD": "Alexandroúpoli", "PSR": "Pescara", "AOI": "Ancône", "PEG": "Pérouse", "PMF": "Parme", "REG": "Reggio de Calabre", "QSR": "Salerne",
    "CRV": "Crotone", "TAR": "Tarente", "GRQ": "Groningue", "TRF": "Oslo-Torp", "RYG": "Oslo-Rygge", "KRS": "Kristiansand", "HAU": "Haugesund",
    "EVE": "Harstad-Narvik", "MOL": "Molde", "KSU": "Kristiansund", "BNN": "Brønnøysund", "SSJ": "Sandnessjøen", "SKN": "Stokmarknes",
    "SOG": "Sogndal", "SRP": "Stord", "SZZ": "Szczecin", "IEG": "Zielona Góra", "SZY": "Olsztyn", "PXO": "Porto Santo (Madère)", "HOR": "Faial (Açores)",
    "PIX": "Pico (Açores)", "FLW": "Flores (Açores)", "SJZ": "São Jorge (Açores)", "GRW": "Graciosa (Açores)", "SMA": "Santa Maria (Açores)",
    "CVU": "Corvo (Açores)", "BBU": "Bucarest-Băneasa", "SOB": "Lac Balaton (Hévíz)", "INI": "Niš",
    "DME": "Moscou-Domodedovo", "VKO": "Moscou-Vnoukovo", "ZIA": "Moscou-Joukovski", "OVB": "Novossibirsk", "AER": "Sotchi", "SVX": "Iekaterinbourg",
    "KJA": "Krasnoïarsk", "MRV": "Mineralnye Vody", "IKT": "Irkoutsk", "UFA": "Oufa", "TJM": "Tioumen", "RVI": "Rostov-sur-le-Don",
    "GOJ": "Nijni Novgorod", "MCX": "Makhatchkala", "CEK": "Tcheliabinsk", "SGC": "Sourgout", "MMK": "Mourmansk", "ARH": "Arkhangelsk", "YKS": "Iakoutsk",
    "GSE": "Göteborg-City", "VST": "Stockholm-Västerås", "ISL": "Istanbul-Atatürk", "COV": "Adana-Mersin", "YEI": "Bursa", "RZV": "Rize-Artvin",
    "IEV": "Kiev-Jouliany", "DNK": "Dnipro", "ASB": "Achgabat", "DYU": "Douchanbé", "BSZ": "Bichkek", "OSS": "Och", "SKD": "Samarcande", "BHK": "Boukhara",
    # Le reste du monde.
    "AAE": "Annaba", "TEE": "Tébessa", "TMR": "Tamanrasset", "NBE": "Enfidha-Hammamet", "MEK": "Meknès", "TTU": "Tétouan", "GLN": "Guelmim",
    "HBE": "Alexandrie", "SPX": "Le Caire-Sphinx", "ASW": "Assouan", "ABS": "Abou Simbel", "PSD": "Port-Saïd", "BKO": "Bamako", "ZIG": "Ziguinchor",
    "KNO": "Medan", "JIB": "Djibouti", "SSG": "Malabo", "CAP": "Cap-Haïtien", "KYE": "Tripoli (Liban)", "MJI": "Tripoli (Libye)", "TIP": "Tripoli-International (Libye)",
    "NOS": "Nosy Be", "DIE": "Diego-Suarez", "TMM": "Tamatave", "TLE": "Tuléar", "ZSE": "Saint-Pierre (La Réunion)", "RRG": "Rodrigues", "ADD": "Addis-Abeba",
    "MBA": "Mombasa", "ZNZ": "Zanzibar", "EBB": "Entebbe", "BVC": "Boa Vista (Cap-Vert)",
    "DAM": "Damas", "ALP": "Alep", "LTK": "Lattaquié", "ETM": "Eilat-Ramon", "BGW": "Bagdad", "EBL": "Erbil", "IKA": "Téhéran", "THR": "Téhéran-Mehrabad",
    "BAH": "Bahreïn", "DMM": "Dammam", "MED": "Médine", "SHJ": "Charjah", "DWC": "Dubaï-Al Maktoum", "RKT": "Ras el-Khaïmah", "SAH": "Sanaa",
    "CCU": "Calcutta", "GOI": "Goa-Dabolim", "GOX": "Goa-Mopa", "NAG": "Nagpur", "IXB": "Bagdogra", "VGA": "Vijayawada", "DAC": "Dacca",
    "CAN": "Canton", "XIY": "Xi’an", "SHA": "Shanghai-Hongqiao", "LHW": "Lanzhou", "HET": "Hohhot", "KWL": "Guilin", "DLU": "Dali", "LXA": "Lhassa",
    "KHG": "Kachgar", "EHU": "Ezhou", "UYN": "Yulin", "LUM": "Mangshi", "MFM": "Macao", "KHH": "Kaohsiung", "TSA": "Taipei-Songshan", "RMQ": "Taichung",
    "CTS": "Sapporo", "NGO": "Nagoya", "OKA": "Okinawa", "ITM": "Osaka-Itami", "CJU": "Jeju", "UPG": "Makassar", "BPN": "Balikpapan", "YIA": "Yogyakarta",
    "SRG": "Semarang", "HLP": "Jakarta-Halim", "PKU": "Pekanbaru", "CEB": "Cebu", "CRK": "Clark", "DVO": "Davao", "ILO": "Iloilo", "CGY": "Cagayan de Oro",
    "MPH": "Boracay", "TAG": "Bohol", "SZB": "Kuala Lumpur-Subang", "JHB": "Johor Bahru", "USM": "Ko Samui", "PQC": "Phú Quốc", "HPH": "Haïphong",
    "GUM": "Guam", "NAN": "Nadi (Fidji)", "SJU": "San Juan (Porto Rico)", "SDQ": "Saint-Domingue", "SXM": "Saint-Martin (Juliana)", "ANU": "Antigua",
    "AUA": "Aruba", "CUR": "Curaçao", "BGI": "La Barbade", "GCM": "Grand Cayman", "GUA": "Guatemala", "SAL": "San Salvador", "SJO": "San José (Costa Rica)",
    "PTY": "Panama", "MDE": "Medellín", "EOH": "Medellín-Olaya Herrera", "CTG": "Carthagène", "BOG": "Bogota", "VVI": "Santa Cruz (Bolivie)", "NLU": "Mexico-Felipe Ángeles",
    "SJD": "Los Cabos", "BJX": "León-Guanajuato", "AEP": "Buenos Aires-Aeroparque", "BRC": "Bariloche", "COR": "Córdoba (Argentine)", "CCP": "Concepción",
    "LSC": "La Serena", "VCP": "São Paulo-Campinas", "CGH": "São Paulo-Congonhas", "SDU": "Rio de Janeiro-Santos Dumont", "BSB": "Brasilia",
    "SSA": "Salvador de Bahia", "NAT": "Natal", "IGU": "Foz do Iguaçu", "YYT": "Saint-Jean de Terre-Neuve", "YTZ": "Toronto-Billy Bishop",
    "PHL": "Philadelphie", "MSY": "La Nouvelle-Orléans", "MDW": "Chicago-Midway", "DCA": "Washington-Reagan", "IAD": "Washington-Dulles",
    "HOU": "Houston-Hobby", "DAL": "Dallas-Love Field", "SFB": "Orlando-Sanford",
}
# Pays que la source donne mal : Enfidha est en Tunisie, pas en Espagne.
COUNTRY = {"NBE": "TN"}
# Bâle-Mulhouse-Fribourg : la source n'a que « EAP », les billets impriment aussi « BSL » (côté suisse) et « MLH ».
TWINS = {"EAP": ("BSL", "MLH")}
TIDY = re.compile(r"\s*\b(International|Intl|Regional|Municipal|Airport|Airfield|Aerodrome|Air Base|Airstrip|Heliport|Field)\b\.?", re.I)


def km(a, b):
    r = math.pi / 180
    h = math.sin((b[0] - a[0]) * r / 2) ** 2 + math.cos(a[0] * r) * math.cos(b[0] * r) * math.sin((b[1] - a[1]) * r / 2) ** 2
    return 12742 * math.asin(math.sqrt(h))


def folded(name):
    return "".join(c for c in unicodedata.normalize("NFD", name.lower()) if not unicodedata.combining(c))


def first_part(row):
    """« Verdun/Le Rozelier » → « Verdun », « Naxos Island » → « Naxos »."""
    return re.sub(r"\s+Island$", "", re.split(r"\s*[/(]\s*", row["Location"].strip())[0])


def main(path):
    with open(path, encoding="utf-8-sig", newline="") as file:
        rows = [row for row in csv.DictReader(file) if re.fullmatch(r"[A-Z]{3}", row["IATA"]) and re.fullmatch(r"[A-Z]{4}", row["ICAO"])]
    spots = {row["IATA"]: (float(row["Latitude"]), float(row["Longitude"])) for row in rows}
    towns = collections.defaultdict(list)
    for row in rows:
        towns[row["CountryISO2"], first_part(row)].append(row["IATA"])

    def name(row):
        code, town = row["IATA"], row["Location"].strip()
        if code in FRENCH:
            return FRENCH[code]
        own = TIDY.sub("", re.sub(r"\(.*?\)", "", row["Name"])).strip(" -,") or row["Name"].strip()
        first = re.split(r"[\s/,-]", town)[0].lower()
        # La source recopie parfois la ville de la ligne d'avant : deux aéroports éloignés ne sont pas de la même ville.
        far = any(km(spots[code], spots[other]) > 90 for other in towns[row["CountryISO2"], first_part(row)])
        if not town or (far and first not in row["Name"].lower()):
            return own
        return first_part(row)

    finder = TimezoneFinder()
    out = []
    for row in rows:
        lat, lon = spots[row["IATA"]]
        zone = finder.timezone_at(lat=lat, lng=lon)
        if not zone or zone.startswith("Etc/") or abs(lat) > 84:
            continue
        for code in (row["IATA"], *TWINS.get(row["IATA"], ())):
            out.append((code, row["ICAO"], name(row)[:40], COUNTRY.get(code, row["CountryISO2"]), round(lat * 100), round(lon * 100), zone))
    # Les grands aéroports d'abord : « Montréal » désigne celui d'où l'on part vraiment, pas un ancien terrain à côté.
    out.sort(key=lambda one: (one[0] not in FRENCH, one[0]))
    # Une ville s'écrit partout pareil : « Montreal » prend les accents de « Montréal ».
    same = collections.defaultdict(list)
    for one in out:
        same[folded(one[2]), one[3]].append(one)
    for spelled in same.values():
        best = max(spelled, key=lambda one: (one[0] in FRENCH, not one[2].isascii()))[2]
        for one in spelled:
            out[out.index(one)] = (*one[:2], best, *one[3:])
    countries = sorted({one[3] for one in out})
    zones = sorted({one[6] for one in out})
    data = {
        "v": 1,
        "countries": countries,
        "zones": zones,
        # Une ligne par aéroport : code, code long, ville, pays, latitude et longitude en centièmes de degré, fuseau.
        "rows": [[a, b, c, countries.index(d), e, f, zones.index(g)] for a, b, c, d, e, f, g in out],
    }
    OUT.write_text(json.dumps(data, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    print(len(out), "aéroports,", len(zones), "fuseaux,", OUT.stat().st_size // 1024, "Ko")


main(sys.argv[1])
