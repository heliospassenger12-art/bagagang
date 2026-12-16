/**
 * Fonction serveur « evenements » (Supabase Edge Function, Deno) : événements locaux (concerts,
 * spectacles, matchs…) pendant le séjour, pour « Organiser le séjour ».
 *
 * Elle reçoit un point ARRONDI (≈ 1 km) et les dates du séjour (jamais un prénom, un e-mail ni une
 * position exacte), interroge l'API Discovery de Ticketmaster et renvoie une liste simplifiée.
 * Elle n'invente rien : chaque événement vient de Ticketmaster avec le lien de sa page officielle,
 * et l'app revérifie tout (src/domain/localEvents.ts).
 *
 * Réglages (Supabase → Edge Functions → Secrets), à faire par le propriétaire du projet :
 * - TICKETMASTER_API_KEY : sa clé « Consumer Key » du site développeur Ticketmaster (gratuite,
 *   5 000 appels par jour). Jamais dans l'app ni dans le dépôt.
 * SUPABASE_URL et SUPABASE_ANON_KEY sont fournis automatiquement par Supabase.
 *
 * Garde-fous : il faut être connecté ; `use_events_credit` (schema.sql) refuse hors du voyage et
 * au-delà de 30 recherches par personne et par jour.
 */
import { createClient } from 'npm:@supabase/supabase-js@2';
import { z } from 'npm:zod@4';

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

const DAY = /^\d{4}-\d{2}-\d{2}$/;
const RequestSchema = z
  .object({
    tripId: z.string().uuid(),
    latitude: z.number().min(-90).max(90),
    longitude: z.number().min(-180).max(180),
    startDate: z.string().regex(DAY),
    endDate: z.string().regex(DAY),
  })
  .refine((input) => {
    const days = (Date.parse(`${input.endDate}T00:00:00Z`) - Date.parse(`${input.startDate}T00:00:00Z`)) / 86_400_000;
    return Number.isFinite(days) && days >= 0 && days <= 60;
  });

/** Rayon de recherche autour du centre de la destination. */
const RADIUS_KM = 15;

// Géohash (le paramètre `geoPoint` de l'API ; `latlong` y est annoncé comme obsolète).
const BASE32 = '0123456789bcdefghjkmnpqrstuvwxyz';
function geohash(latitude: number, longitude: number, precision = 7): string {
  let lat: [number, number] = [-90, 90];
  let lon: [number, number] = [-180, 180];
  let hash = '';
  let bits = 0;
  let value = 0;
  let even = true;
  while (hash.length < precision) {
    const range = even ? lon : lat;
    const target = even ? longitude : latitude;
    const middle = (range[0] + range[1]) / 2;
    value <<= 1;
    if (target >= middle) {
      value |= 1;
      range[0] = middle;
    } else {
      range[1] = middle;
    }
    if (even) lon = range;
    else lat = range;
    even = !even;
    if (++bits === 5) {
      hash += BASE32[value];
      bits = 0;
      value = 0;
    }
  }
  return hash;
}

const CATEGORY: Record<string, string> = {
  Music: 'music',
  'Arts & Theatre': 'arts',
  Sports: 'sports',
  Family: 'family',
};

type TmEvent = {
  id?: unknown;
  name?: unknown;
  url?: unknown;
  dates?: {
    start?: {
      localDate?: unknown;
      localTime?: unknown;
      /** Instant UTC (heure du lieu déjà convertie par Ticketmaster). */
      dateTime?: unknown;
      dateTBD?: unknown;
      dateTBA?: unknown;
      timeTBA?: unknown;
      noSpecificTime?: unknown;
    };
    status?: { code?: unknown };
  };
  classifications?: Array<{ segment?: { name?: unknown } }>;
  _embedded?: { venues?: Array<{ name?: unknown; location?: { latitude?: unknown; longitude?: unknown } }> };
};

/** Un événement Ticketmaster → la forme attendue par l'app (ou `null` s'il manque l'essentiel). */
function simplify(event: TmEvent) {
  // Annulé, reporté ou date pas encore fixée : la date affichée ne vaut plus, on ne propose pas.
  const status = event.dates?.status?.code;
  if (status === 'cancelled' || status === 'canceled' || status === 'postponed' || status === 'rescheduled') return null;
  const start = event.dates?.start;
  if (start?.dateTBD === true || start?.dateTBA === true) return null;
  const day = start?.localDate;
  if (typeof event.id !== 'string' || typeof event.name !== 'string' || typeof event.url !== 'string' || typeof day !== 'string') return null;
  // Heure pas encore annoncée : l'heure fournie n'est qu'un bouche-trou, l'app ne placera pas l'événement.
  const noTime = start?.timeTBA === true || start?.noSpecificTime === true;
  const localTime = noTime ? null : start?.localTime;
  const dateTime = noTime ? null : start?.dateTime;
  const segment = event.classifications?.[0]?.segment?.name;
  const venue = event._embedded?.venues?.[0];
  return {
    id: event.id,
    title: event.name,
    day,
    time: typeof localTime === 'string' ? localTime.slice(0, 5) : null,
    // Instant exact (le fuseau du lieu peut différer de celui du voyage).
    startsAt: typeof dateTime === 'string' ? dateTime : null,
    venue: typeof venue?.name === 'string' ? venue.name : '',
    latitude: venue?.location?.latitude ?? null,
    longitude: venue?.location?.longitude ?? null,
    url: event.url,
    category: (typeof segment === 'string' && CATEGORY[segment]) || 'other',
  };
}

function reply(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), { status, headers: { ...CORS, 'Content-Type': 'application/json' } });
}

Deno.serve(async (request: Request) => {
  if (request.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  if (request.method !== 'POST') return reply(405, { error: 'method' });

  const authorization = request.headers.get('Authorization');
  if (!authorization) return reply(401, { error: 'auth' });

  const parsed = RequestSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return reply(400, { error: 'invalid' });
  const input = parsed.data;

  const apiKey = Deno.env.get('TICKETMASTER_API_KEY');
  if (!apiKey) return reply(503, { error: 'not-configured' });

  // Avec le jeton de la personne : la base vérifie qu'elle participe au voyage et compte ses recherches.
  const supabase = createClient(Deno.env.get('SUPABASE_URL') ?? '', Deno.env.get('SUPABASE_ANON_KEY') ?? '', {
    global: { headers: { Authorization: authorization } },
  });
  const { data: allowed, error: creditError } = await supabase.rpc('use_events_credit', { p_trip_id: input.tripId });
  if (creditError) return reply(401, { error: 'auth' });
  if (allowed !== true) return reply(429, { error: 'limit' });

  // Fin : minuit UTC le lendemain du dernier jour (les heures locales sont revérifiées par l'app).
  const end = new Date(Date.parse(`${input.endDate}T00:00:00Z`) + 2 * 86_400_000).toISOString().slice(0, 10);
  const start = new Date(Date.parse(`${input.startDate}T00:00:00Z`) - 86_400_000).toISOString().slice(0, 10);
  const params = new URLSearchParams({
    apikey: apiKey,
    geoPoint: geohash(input.latitude, input.longitude),
    radius: String(RADIUS_KM),
    unit: 'km',
    startDateTime: `${start}T00:00:00Z`,
    endDateTime: `${end}T00:00:00Z`,
    sort: 'date,asc',
    size: '200', // le maximum permis par Ticketmaster ; l'app en garde quelques-uns par jour
  });

  try {
    const response = await fetch(`https://app.ticketmaster.com/discovery/v2/events.json?${params}`, {
      signal: AbortSignal.timeout(10_000),
    });
    if (response.status === 429) return reply(503, { error: 'busy' });
    if (response.status === 401 || response.status === 403) return reply(503, { error: 'not-configured' });
    if (!response.ok) return reply(502, { error: 'source', status: response.status });
    const body = (await response.json()) as { _embedded?: { events?: TmEvent[] } };
    const events = (body._embedded?.events ?? []).map(simplify).filter((event) => event !== null);
    return reply(200, { source: 'ticketmaster', events });
  } catch {
    return reply(502, { error: 'source' });
  }
});
