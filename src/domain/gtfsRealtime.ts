/**
 * Lecture du format « GTFS-Realtime », celui des réseaux de transport du monde entier pour dire où
 * sont leurs véhicules, et à quelle heure ils passent. Écrit pour l'app : on ne lit que ce qui sert, avec des
 * bornes, car le fichier vient d'Internet. Rien n'est deviné : un champ absent reste absent.
 */

/** Au-delà, ce n'est pas un flux de positions. */
const MAX_BYTES = 4_000_000;
const MAX_VEHICLES = 6000;
const MAX_TEXT = 120;

export type VehicleStatus = 'incoming' | 'stopped' | 'moving';

/** Un véhicule tel que le réseau l'annonce. */
export interface ReportedVehicle {
  id: string;
  lat: number;
  lon: number;
  /** Direction en degrés (0 = nord), si le réseau la donne. */
  bearing: number | null;
  /** Moment de la position, en secondes (heure Unix). */
  at: number | null;
  routeId: string | null;
  tripId: string | null;
  direction: 0 | 1 | null;
  /** Arrêt où il est, ou vers lequel il va (selon `status`). */
  stopId: string | null;
  status: VehicleStatus;
  /** Ce que le réseau écrit sur le véhicule : souvent sa destination. */
  label: string | null;
}

export interface VehicleFeed {
  /** Heure du fichier, en secondes. */
  at: number | null;
  vehicles: ReportedVehicle[];
}

/** Un morceau du fichier, lu de gauche à droite. */
class Reader {
  constructor(private readonly bytes: Uint8Array, private at: number, private readonly end: number) {}

  get more(): boolean {
    return this.at < this.end;
  }

  /** Nombre à taille variable. Les grands nombres (dates) tiennent sans perte jusqu'à 2^53. */
  varint(): number {
    let value = 0;
    let factor = 1;
    for (let i = 0; i < 10; i++) {
      if (this.at >= this.end) throw new Error('gtfs-rt: fichier coupé');
      const byte = this.bytes[this.at++];
      value += (byte & 127) * factor;
      if (byte < 128) return value;
      factor *= 128;
    }
    throw new Error('gtfs-rt: nombre illisible');
  }

  /** Une date, en secondes. Après l'an 2100, le fichier est abîmé : pas d'heure, plutôt qu'une heure impossible à écrire. */
  instant(): number | null {
    const value = this.varint();
    return value > 0 && value < 4_102_444_800 ? value : null;
  }

  /** Un nombre qui peut être négatif (un retard ; en avance : moins d'une minute). Il tient sur 32 bits. */
  signed(): number {
    let low = 0;
    for (let i = 0; i < 10; i++) {
      if (this.at >= this.end) throw new Error('gtfs-rt: fichier coupé');
      const byte = this.bytes[this.at++];
      if (i < 5) low |= (byte & 127) << (7 * i);
      if (byte < 128) return low | 0;
    }
    throw new Error('gtfs-rt: nombre illisible');
  }

  /** Champ suivant : son numéro et sa forme. */
  field(): { field: number; wire: number } {
    const key = this.varint();
    return { field: Math.floor(key / 8), wire: key % 8 };
  }

  private take(size: number): number {
    const from = this.at;
    if (size < 0 || from + size > this.end) throw new Error('gtfs-rt: fichier coupé');
    this.at = from + size;
    return from;
  }

  float(): number {
    const from = this.take(4);
    return new DataView(this.bytes.buffer, this.bytes.byteOffset + from, 4).getFloat32(0, true);
  }

  /** Le même passage, à relire depuis ici. */
  again(): Reader {
    return new Reader(this.bytes, this.at, this.end);
  }

  inner(): Reader {
    const size = this.varint();
    const from = this.take(size);
    return new Reader(this.bytes, from, from + size);
  }

  text(): string {
    const size = this.varint();
    const from = this.take(size);
    return utf8(this.bytes, from, Math.min(from + size, from + MAX_TEXT * 4)).slice(0, MAX_TEXT);
  }

  skip(wire: number) {
    if (wire === 0) this.varint();
    else if (wire === 1) this.take(8);
    else if (wire === 2) this.take(this.varint());
    else if (wire === 5) this.take(4);
    else throw new Error('gtfs-rt: champ inconnu');
  }
}

/** Texte UTF-8 (le moteur de l'iPhone n'a pas toujours `TextDecoder`). */
function utf8(bytes: Uint8Array, from: number, to: number): string {
  let out = '';
  for (let i = from; i < to; ) {
    const a = bytes[i++];
    if (a < 0x80) out += String.fromCharCode(a);
    else if (a >= 0xc2 && a < 0xe0 && i < to) out += String.fromCharCode(((a & 31) << 6) | (bytes[i++] & 63));
    else if (a >= 0xe0 && a < 0xf0 && i + 1 < to) out += String.fromCharCode(((a & 15) << 12) | ((bytes[i++] & 63) << 6) | (bytes[i++] & 63));
    else if (a >= 0xf0 && a < 0xf5 && i + 2 < to) out += String.fromCodePoint(Math.min(0x10ffff, ((a & 7) << 18) | ((bytes[i++] & 63) << 12) | ((bytes[i++] & 63) << 6) | (bytes[i++] & 63)));
    else out += '\ufffd';
  }
  return out;
}

const STATUS: readonly VehicleStatus[] = ['incoming', 'stopped', 'moving'];

function readTrip(reader: Reader, into: ReportedVehicle) {
  while (reader.more) {
    const { field, wire } = reader.field();
    if (field === 1 && wire === 2) into.tripId = reader.text() || null;
    else if (field === 5 && wire === 2) into.routeId = reader.text() || null;
    else if (field === 6 && wire === 0) into.direction = reader.varint() === 1 ? 1 : 0;
    else reader.skip(wire);
  }
}

function readPosition(reader: Reader, into: ReportedVehicle) {
  while (reader.more) {
    const { field, wire } = reader.field();
    if (wire === 5 && field >= 1 && field <= 3) {
      const value = reader.float();
      if (field === 1) into.lat = value;
      else if (field === 2) into.lon = value;
      else into.bearing = Number.isFinite(value) ? ((value % 360) + 360) % 360 : null;
    } else reader.skip(wire);
  }
}

function readVehicle(reader: Reader, entityId: string): ReportedVehicle | null {
  const out: ReportedVehicle = {
    id: entityId, lat: NaN, lon: NaN, bearing: null, at: null, routeId: null, tripId: null, direction: null, stopId: null, status: 'moving', label: null,
  };
  while (reader.more) {
    const { field, wire } = reader.field();
    if (field === 1 && wire === 2) readTrip(reader.inner(), out);
    else if (field === 2 && wire === 2) readPosition(reader.inner(), out);
    else if (field === 4 && wire === 0) out.status = STATUS[reader.varint()] ?? 'moving';
    else if (field === 5 && wire === 0) out.at = reader.instant();
    else if (field === 7 && wire === 2) out.stopId = reader.text() || null;
    else if (field === 8 && wire === 2) {
      const about = reader.inner();
      while (about.more) {
        const inside = about.field();
        if (inside.field === 1 && inside.wire === 2) out.id = about.text() || out.id;
        else if (inside.field === 2 && inside.wire === 2) out.label = about.text().trim() || null;
        else about.skip(inside.wire);
      }
    } else reader.skip(wire);
  }
  // Certains réseaux mettent 0,0 quand le GPS du véhicule ne répond pas.
  const placed = Math.abs(out.lat) <= 90 && Math.abs(out.lon) <= 180 && (Math.abs(out.lat) > 0.01 || Math.abs(out.lon) > 0.01);
  return placed && out.id ? out : null;
}

/** Parcourt un fichier : son heure, puis chaque élément, tant que `take` en veut. Lève une erreur si ce n'en est pas un. */
function readFeed(bytes: Uint8Array, take: (entity: Reader) => boolean): number | null {
  if (bytes.byteLength > MAX_BYTES) throw new Error('gtfs-rt: fichier trop gros');
  const reader = new Reader(bytes, 0, bytes.byteLength);
  let at: number | null = null;
  let known = false;
  while (reader.more) {
    const { field, wire } = reader.field();
    if (field === 1 && wire === 2) {
      known = true;
      const header = reader.inner();
      while (header.more) {
        const inside = header.field();
        if (inside.field === 3 && inside.wire === 0) at = header.instant();
        else header.skip(inside.wire);
      }
    } else if (field === 2 && wire === 2) {
      if (!take(reader.inner())) break;
    } else reader.skip(wire);
  }
  if (!known) throw new Error('gtfs-rt: fichier inattendu');
  return at;
}

/** Les véhicules d'un fichier de positions. Lève une erreur si ce n'en est pas un. */
export function readVehicleFeed(bytes: Uint8Array): VehicleFeed {
  const vehicles = new Map<string, ReportedVehicle>();
  const at = readFeed(bytes, (entity) => {
    let id = '';
    let gone = false;
    let found: ReportedVehicle | null = null;
    while (entity.more) {
      const { field, wire } = entity.field();
      if (field === 1 && wire === 2) id = entity.text();
      else if (field === 2 && wire === 0) gone = entity.varint() === 1;
      else if (field === 4 && wire === 2) found = readVehicle(entity.inner(), id);
      else entity.skip(wire);
    }
    if (found && !gone) {
      // Deux annonces pour le même véhicule : la plus récente.
      const twin = vehicles.get(found.id);
      if (!twin || (found.at ?? 0) >= (twin.at ?? 0)) vehicles.set(found.id, found);
    }
    return vehicles.size < MAX_VEHICLES;
  });
  return { at, vehicles: [...vehicles.values()] };
}

/** Un passage annoncé à un quai. */
export interface ReportedCall {
  tripId: string | null;
  routeId: string | null;
  quay: string;
  /** Heure du passage, en secondes (heure Unix). */
  at: number;
  /** Dernier quai cité de la course : c'est là qu'elle va, si le réseau la cite en entier. */
  end: string | null;
  /** Son sens (0 ou 1), si le réseau le dit. */
  direction: number | null;
}

/** Le bout d'une course : son dernier quai, et l'heure à laquelle elle doit y arriver (secondes). */
export interface ReportedEnd {
  quay: string;
  at: number | null;
  /** Vrai si la course ne cite que ce quai-là : le dernier qui lui reste, ou celui d'où elle va partir. */
  alone?: boolean;
}

export interface CallFeed {
  /** Heure du fichier, en secondes. */
  at: number | null;
  calls: ReportedCall[];
  /** Où va chaque course du réseau. */
  ends: ReadonlyMap<string, ReportedEnd>;
}

/** Course supprimée, arrêt sauté ou sans données : pas de passage. */
const GONE_TRIPS = new Set([3, 7]);
const GONE_CALLS = new Set([1, 2]);

/** L'heure d'une arrivée ou d'un départ ; un simple retard, sans heure, ne suffit pas pour en dire une. */
function readTime(reader: Reader): number | null {
  let time: number | null = null;
  while (reader.more) {
    const { field, wire } = reader.field();
    if (field === 2 && wire === 0) time = reader.instant();
    else reader.skip(wire);
  }
  return time;
}

/** L'heure d'un passage : celle de l'arrivée, sinon celle du départ. */
function timeOf(events: readonly (Reader | null)[]): number | null {
  for (const event of events) {
    const time = event && readTime(event.again());
    if (time) return time;
  }
  return null;
}

/** Un ensemble de quais : seul compte d'en être. */
interface Quays {
  has(quay: string): boolean;
}

/** Une course : ses passages aux quais cherchés, et où elle va. */
function readTripCalls(reader: Reader, quays: Quays, open: Quays, into: ReportedCall[], ends: Map<string, ReportedEnd>) {
  let tripId: string | null = null;
  let routeId: string | null = null;
  let direction: number | null = null;
  let gone = false;
  let cited = 0;
  let end: string | null = null;
  let last: (Reader | null)[] = [];
  const mine: { quay: string; at: number }[] = [];
  while (reader.more) {
    const { field, wire } = reader.field();
    if (field === 1 && wire === 2) {
      const trip = reader.inner();
      while (trip.more) {
        const inside = trip.field();
        if (inside.field === 1 && inside.wire === 2) tripId = trip.text() || null;
        else if (inside.field === 5 && inside.wire === 2) routeId = trip.text() || null;
        else if (inside.field === 4 && inside.wire === 0) gone = GONE_TRIPS.has(trip.varint());
        else if (inside.field === 6 && inside.wire === 0) direction = trip.varint() === 1 ? 1 : 0;
        else trip.skip(inside.wire);
      }
    } else if (field === 2 && wire === 2) {
      const call = reader.inner();
      let quay = '';
      let skipped = false;
      let arrival: Reader | null = null;
      let departure: Reader | null = null;
      while (call.more) {
        const inside = call.field();
        if (inside.field === 4 && inside.wire === 2) quay = call.text();
        else if (inside.field === 2 && inside.wire === 2) arrival = call.inner();
        else if (inside.field === 3 && inside.wire === 2) departure = call.inner();
        else if (inside.field === 5 && inside.wire === 0) skipped = GONE_CALLS.has(call.varint());
        else call.skip(inside.wire);
      }
      if (!skipped && open.has(quay)) {
        cited += 1;
        end = quay;
        last = [arrival, departure];
      }
      if (!skipped && quays.has(quay)) {
        const at = timeOf([arrival, departure]);
        if (at) mine.push({ quay, at });
      }
    } else reader.skip(wire);
  }
  if (gone) return;
  if (tripId !== null && end !== null) ends.set(tripId, cited === 1 ? { quay: end, at: timeOf(last), alone: true } : { quay: end, at: timeOf(last) });
  // Au bout de la ligne, on descend : ce n'est pas un départ. Mais une course dont on ne cite qu'un arrêt n'est souvent pas
  // encore partie : c'est son sens qui dira si elle y commence ou si elle y finit.
  const alone = cited === 1 && direction !== null;
  for (const { quay, at } of mine) if (quay !== end || alone) into.push({ tripId, routeId, quay, at, end: alone ? null : end, direction });
}

/**
 * Les passages annoncés à ces quais, dans un fichier de passages de tout le réseau. `open` : les quais où l'on monte et
 * descend ; une course finit au dernier d'entre eux, même si le bus va ensuite faire demi-tour plus loin. Lève une
 * erreur si ce n'est pas un tel fichier.
 */
export function readCallFeed(bytes: Uint8Array, quays: Quays, open: Quays): CallFeed {
  const calls: ReportedCall[] = [];
  const ends = new Map<string, ReportedEnd>();
  const at = readFeed(bytes, (entity) => {
    let gone = false;
    let trip: Reader | null = null;
    while (entity.more) {
      const { field, wire } = entity.field();
      if (field === 2 && wire === 0) gone = entity.varint() === 1;
      else if (field === 3 && wire === 2) trip = entity.inner();
      else entity.skip(wire);
    }
    if (trip && !gone) readTripCalls(trip, quays, open, calls, ends);
    return true;
  });
  return { at, calls, ends };
}

/** Une heure annoncée (secondes, heure Unix) et le retard que dit le réseau (secondes ; négatif : en avance). */
export interface ReportedTime {
  at: number;
  delay: number;
}

/** Un arrêt d'une course. Au premier, pas d'arrivée ; au dernier, pas de départ. */
export interface ReportedStop {
  stopId: string;
  arrival: ReportedTime | null;
  departure: ReportedTime | null;
}

export interface ReportedTrip {
  id: string;
  /** Son jour de départ, « 20261226 » : un train de nuit porte le même numéro deux soirs de suite. */
  day: string | null;
  /** Les arrêts qu'elle fait vraiment, dans l'ordre. */
  stops: ReportedStop[];
}

export interface TripFeed {
  /** Heure du fichier, en secondes. */
  at: number | null;
  trips: ReportedTrip[];
}

const MAX_TRIPS = 8000;
const MAX_STOPS = 200;

function readReportedTime(reader: Reader): ReportedTime | null {
  let at: number | null = null;
  let delay = 0;
  while (reader.more) {
    const { field, wire } = reader.field();
    if (field === 1 && wire === 0) delay = reader.signed();
    else if (field === 2 && wire === 0) at = reader.instant();
    else reader.skip(wire);
  }
  return at === null ? null : { at, delay };
}

function readTripStop(reader: Reader): ReportedStop | null {
  const stop: ReportedStop = { stopId: '', arrival: null, departure: null };
  let skipped = false;
  while (reader.more) {
    const { field, wire } = reader.field();
    if (field === 4 && wire === 2) stop.stopId = reader.text();
    else if (field === 2 && wire === 2) stop.arrival = readReportedTime(reader.inner());
    else if (field === 3 && wire === 2) stop.departure = readReportedTime(reader.inner());
    else if (field === 5 && wire === 0) skipped = GONE_CALLS.has(reader.varint());
    else reader.skip(wire);
  }
  return !skipped && stop.stopId && (stop.arrival || stop.departure) ? stop : null;
}

/** Une course entière ; `null` : supprimée, ou réduite à moins de deux arrêts. */
function readWholeTrip(reader: Reader): ReportedTrip | null {
  const trip: ReportedTrip = { id: '', day: null, stops: [] };
  while (reader.more) {
    const { field, wire } = reader.field();
    if (field === 1 && wire === 2) {
      const about = reader.inner();
      while (about.more) {
        const inside = about.field();
        if (inside.field === 1 && inside.wire === 2) trip.id = about.text();
        else if (inside.field === 3 && inside.wire === 2) trip.day = about.text() || null;
        else if (inside.field === 4 && inside.wire === 0) {
          if (GONE_TRIPS.has(about.varint())) return null;
        } else about.skip(inside.wire);
      }
    } else if (field === 2 && wire === 2 && trip.stops.length < MAX_STOPS) {
      const stop = readTripStop(reader.inner());
      if (stop) trip.stops.push(stop);
    } else reader.skip(wire);
  }
  return trip.id && trip.stops.length > 1 ? trip : null;
}

/** Toutes les courses d'un fichier de passages, arrêt par arrêt. Lève une erreur si ce n'en est pas un. */
export function readTripFeed(bytes: Uint8Array): TripFeed {
  const trips: ReportedTrip[] = [];
  const at = readFeed(bytes, (entity) => {
    let gone = false;
    let trip: ReportedTrip | null = null;
    while (entity.more) {
      const { field, wire } = entity.field();
      if (field === 2 && wire === 0) gone = entity.varint() === 1;
      else if (field === 3 && wire === 2) trip = readWholeTrip(entity.inner());
      else entity.skip(wire);
    }
    if (trip && !gone) trips.push(trip);
    return trips.length < MAX_TRIPS;
  });
  return { at, trips };
}
