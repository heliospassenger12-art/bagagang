/**
 * Lecture du format « GTFS-Realtime », celui des réseaux de transport du monde entier pour dire où
 * sont leurs véhicules. Écrit pour l'app : on ne lit que ce qui sert (les positions), avec des bornes,
 * car le fichier vient d'Internet. Rien n'est deviné : un champ absent reste absent.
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
  private readonly view: DataView;

  constructor(private readonly bytes: Uint8Array, private at: number, private readonly end: number) {
    this.view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  }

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
    return this.view.getFloat32(this.take(4), true);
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
    else if (field === 5 && wire === 0) out.at = reader.varint() || null;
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

/** Les véhicules d'un fichier de positions. Lève une erreur si ce n'en est pas un. */
export function readVehicleFeed(bytes: Uint8Array): VehicleFeed {
  if (bytes.byteLength > MAX_BYTES) throw new Error('gtfs-rt: fichier trop gros');
  const reader = new Reader(bytes, 0, bytes.byteLength);
  const vehicles = new Map<string, ReportedVehicle>();
  let at: number | null = null;
  let known = false;
  while (reader.more && vehicles.size < MAX_VEHICLES) {
    const { field, wire } = reader.field();
    if (field === 1 && wire === 2) {
      known = true;
      const header = reader.inner();
      while (header.more) {
        const inside = header.field();
        if (inside.field === 3 && inside.wire === 0) at = header.varint() || null;
        else header.skip(inside.wire);
      }
    } else if (field === 2 && wire === 2) {
      const entity = reader.inner();
      let id = '';
      let gone = false;
      let found: ReportedVehicle | null = null;
      while (entity.more) {
        const inside = entity.field();
        if (inside.field === 1 && inside.wire === 2) id = entity.text();
        else if (inside.field === 2 && inside.wire === 0) gone = entity.varint() === 1;
        else if (inside.field === 4 && inside.wire === 2) found = readVehicle(entity.inner(), id);
        else entity.skip(inside.wire);
      }
      if (found && !gone) {
        // Deux annonces pour le même véhicule : la plus récente.
        const twin = vehicles.get(found.id);
        if (!twin || (found.at ?? 0) >= (twin.at ?? 0)) vehicles.set(found.id, found);
      }
    } else reader.skip(wire);
  }
  if (!known) throw new Error('gtfs-rt: fichier inattendu');
  return { at, vehicles: [...vehicles.values()] };
}
