"""Les noms que montre le radar des avions : les compagnies aériennes et les modèles d'avions de ligne.

Entrée  : 1. le dossier du dépôt public https://github.com/vradarserver/standing-data (domaine public, CC0) ;
          2. les trajets habituels, https://vrs-standing-data.adsb.lol/routes.csv (les mêmes données, CC0).
Sortie  : public/radar/planes.json, lu par src/domain/planeRadar.ts.

    python3 -I docs/radar/avions.py <dossier standing-data> <routes.csv>

Un avion n'est montré que si sa compagnie ET son modèle sont dans ce fichier : ni avion privé, ni hélicoptère, ni militaire.
"""
import collections
import csv
import json
import pathlib
import re
import sys

OUT = pathlib.Path(__file__).resolve().parents[2] / "public" / "radar" / "planes.json"

# Les avions de ligne, choisis un par un, avec leur nom de tous les jours. Chaque nom est VÉRIFIÉ dans la source : s'il n'y
# est pas pour ce code, le programme s'arrête. Quand un code couvre plusieurs versions, le nom dit seulement ce qui est sûr.
AIRLINERS = {
    "A19N": "Airbus A319neo", "A20N": "Airbus A320neo", "A21N": "Airbus A321neo", "A306": "Airbus A300", "A30B": "Airbus A300",
    "A310": "Airbus A310", "A318": "Airbus A318", "A319": "Airbus A319", "A320": "Airbus A320", "A321": "Airbus A321",
    "A332": "Airbus A330-200", "A333": "Airbus A330-300", "A338": "Airbus A330-800", "A339": "Airbus A330-900",
    "A342": "Airbus A340-200", "A343": "Airbus A340-300", "A345": "Airbus A340-500", "A346": "Airbus A340-600",
    "A359": "Airbus A350-900", "A35K": "Airbus A350-1000", "A388": "Airbus A380", "BCS1": "Airbus A220-100", "BCS3": "Airbus A220-300",
    "A3ST": "Airbus Beluga", "A337": "Airbus Beluga XL",
    "B712": "Boeing 717", "B732": "Boeing 737-200", "B733": "Boeing 737-300", "B734": "Boeing 737-400", "B735": "Boeing 737-500",
    "B736": "Boeing 737-600", "B737": "Boeing 737-700", "B738": "Boeing 737-800", "B739": "Boeing 737-900",
    "B37M": "Boeing 737 MAX 7", "B38M": "Boeing 737 MAX 8", "B39M": "Boeing 737 MAX 9", "B3XM": "Boeing 737 MAX 10",
    "B742": "Boeing 747-200", "B743": "Boeing 747-300", "B744": "Boeing 747-400", "B748": "Boeing 747-8", "B74S": "Boeing 747SP",
    "B752": "Boeing 757-200", "B753": "Boeing 757-300", "B762": "Boeing 767-200", "B763": "Boeing 767-300", "B764": "Boeing 767-400",
    "B772": "Boeing 777-200", "B773": "Boeing 777-300", "B77L": "Boeing 777", "B77W": "Boeing 777-300ER", "B778": "Boeing 777-8",
    "B779": "Boeing 777-9", "B788": "Boeing 787-8", "B789": "Boeing 787-9", "B78X": "Boeing 787-10",
    "E110": "Embraer EMB-110", "E120": "Embraer EMB-120", "E135": "Embraer ERJ", "E145": "Embraer ERJ-145", "E45X": "Embraer ERJ-145",
    "E170": "Embraer 170", "E75L": "Embraer 175", "E75S": "Embraer 175", "E190": "Embraer 190", "E195": "Embraer 195",
    "E290": "Embraer E190-E2", "E295": "Embraer E195-E2",
    "CRJ1": "Bombardier CRJ-100", "CRJ2": "Bombardier CRJ-200", "CRJ7": "Bombardier CRJ", "CRJ9": "Bombardier CRJ-900",
    "CRJX": "Bombardier CRJ-1000",
    "AT43": "ATR 42", "AT44": "ATR 42", "AT45": "ATR 42-500", "AT46": "ATR 42-600", "AT72": "ATR 72", "AT73": "ATR 72",
    "AT75": "ATR 72-500", "AT76": "ATR 72-600",
    "DH8A": "Dash 8-100", "DH8B": "Dash 8", "DH8C": "Dash 8", "DH8D": "Dash 8-400", "DHC6": "Twin Otter", "DHC7": "Dash 7",
    "SF34": "Saab 340", "SB20": "Saab 2000", "F50": "Fokker 50", "F70": "Fokker 70", "F100": "Fokker 100",
    "B461": "BAe 146-100", "B462": "BAe 146-200", "B463": "BAe 146-300", "RJ1H": "Avro RJ-100", "RJ70": "Avro RJ-70", "RJ85": "Avro RJ-85",
    "JS31": "Jetstream 31", "JS32": "Jetstream Super 31", "JS41": "Jetstream 41", "D228": "Dornier 228", "D328": "Dornier 328",
    "J328": "Dornier 328JET", "L410": "L-410 Turbolet", "B190": "Beech 1900",
    "DC10": "McDonnell Douglas DC-10", "MD11": "McDonnell Douglas MD-11", "MD81": "McDonnell Douglas MD-81",
    "MD82": "McDonnell Douglas MD-82", "MD83": "McDonnell Douglas MD-83", "MD87": "McDonnell Douglas MD-87",
    "MD88": "McDonnell Douglas MD-88", "MD90": "McDonnell Douglas MD-90",
    "SU95": "Sukhoi Superjet 100", "C919": "Comac C919", "AJ27": "Comac C909", "MA60": "Xian MA-60",
    "A140": "Antonov An-140", "A148": "Antonov An-148", "A158": "Antonov An-158", "AN24": "Antonov An-24", "I114": "Ilyushin Il-114",
    "IL96": "Ilyushin Il-96", "T204": "Tupolev Tu-204", "YK42": "Yakovlev Yak-42",
}
# Volent souvent pour une compagnie, mais ne sont pas des avions de ligne : avions d'affaires et militaires.
NOT_AIRLINERS = {"C68A", "C700", "C17", "B52"}


def read(paths):
    for path in sorted(paths):
        with open(path, encoding="utf-8-sig", newline="") as file:
            yield from csv.DictReader(file)


def folded(text):
    return re.sub(r"[^a-z0-9]", "", text.lower())


def main(folder, routes):
    data = pathlib.Path(folder)
    known, flown, by_airline = collections.defaultdict(set), collections.Counter(), collections.Counter()
    for row in read(data.glob("model-type/schema-01/*.csv")):
        known[row["ICAO"]].add(folded(row["Manufacturer"] + row["Model"]))

    # Une vraie compagnie : un code sur ses billets (IATA), un code pour les pilotes (OACI), et au moins un trajet connu.
    flights = collections.Counter(row["Callsign"][:3] for row in read([routes]))
    airlines = {}
    for row in read(data.glob("airlines/schema-01/*.csv")):
        code, name = row["ICAO"], row["Name"].strip()
        if re.fullmatch(r"[A-Z]{3}", code) and row["IATA"] and flights[code] and name:
            airlines[code] = name[:40]

    for row in read(data.glob("aircraft/schema-01/**/*.csv")):
        known[row["ModelICAO"]].add(folded(row["Manufacturer"] + row["Model"]))
        flown[row["ModelICAO"]] += 1
        by_airline[row["ModelICAO"]] += row["AirlineCode"] in airlines
    wrong = [f"{code} : « {name} »" for code, name in AIRLINERS.items() if not any(folded(name) in one for one in known[code])]
    if wrong:
        sys.exit("Noms absents de la source : " + ", ".join(wrong))
    for code, count in flown.most_common():
        if count >= 3 and by_airline[code] >= 0.4 * count and code not in AIRLINERS and code not in NOT_AIRLINERS:
            print("à regarder : le modèle", code, "vole surtout pour des compagnies", sorted(known[code])[:3])

    names = {"v": 1, "airlines": dict(sorted(airlines.items())), "types": dict(sorted(AIRLINERS.items()))}
    OUT.write_text(json.dumps(names, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    print(len(airlines), "compagnies,", len(AIRLINERS), "modèles,", OUT.stat().st_size // 1024, "Ko")


main(*sys.argv[1:])
