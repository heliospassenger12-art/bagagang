/**
 * Un lieu dont la fiche d'OpenStreetMap dit ELLE-MÊME qu'il est fermé : on ne le propose pas.
 *
 * Elle le dit de deux façons : ses horaires (« off », « 24/7 closed "closed permanently" ») ou son nom (« Le Bellevue (fermé) »).
 * On ne devine rien : une phrase ne compte que si TOUS ses mots sont connus d'ici. Un mot de plus (saison, rendez-vous, mardi, « privé »,
 * un point d'interrogation, une date de réouverture proche…) et le lieu reste, avec ses horaires écrits tels quels.
 * Les fermetures que la carte ne dit pas sont tenues à la main dans `docs/fermes/fermes.json`. Logique PURE.
 */
import { datedClosures } from './osmHours';
import type { PlaceKind } from './places';

const words = (text: string): ReadonlySet<string> => new Set(text.split(/\s+/).filter(Boolean));

/** « Fermé », dans les langues où la carte l'écrit. Sans accent, « ferme » serait une ferme : les accents restent. */
const SHUT = words(`
  closed shut defunct demolished fermé fermée fermés fermées fermeture démoli démolie détruit détruite geschlossen geschloßen geschl geschlosse abgerissen
  chiuso chiusa chiusi chiuse cerrado cerrada cerrados cerradas clausurado clausurada demolido demolida fechado fechada encerrado encerrada
  tancat tancada gesloten nieczynny nieczynna nieczynne zamknięty zamknięta zamknięte zavřeno zavřený uzavřeno uzavřený uzavřena zatvorené zatvorená zatvoreno
  zaprto zárva bezárt lezárva закрыт закрыта закрыто закрыты зачинено закрито затворен затворено închis închisă stängt stängd stengt lukket nedlagt nedlagd
  suljettu kapalı uždaryta uždarytas slēgts slēgta suletud tutup đóng تعطیل
  閉業 閉鎖 閉鎖中 閉店 閉店しました 閉館 閉館中 閉園 休業中 已停业 停业 已停業 停業 停業中 歇業 已歇業 关闭 已关闭 關閉 已關閉 暂停营业 暫停營業 폐업 폐점 폐쇄`);
/** Pourquoi, ou pour combien de temps : ces mots n'ouvrent rien. Dans un commentaire seul, « under renovation » suffit. */
const WORKS = words(`
  renovation renovations renovated renovating refurbishment refurbishing remodel remodeling remodelling reconstruction rebuilding construction works repairs repair
  travaux rénovation rénovations umbau umbauarbeiten umbauten renovierung renovierungsarbeiten sanierung sanierungsarbeiten ristrutturazione restauro obras reforma
  reformas remodelação verbouwing remont remontu remoncie rekonstrukce felújítás ремонт реконструкцию renovering renovasi tadilat`);
const AROUND = words(`
  temporarily temporary temporarly tempory permanently permanent perm currently now indefinitely business down forever until further notice is it has at the a an
  moment this place location due to for because of under damage fire water since in by order still
  définitivement définitive temporairement temporaire provisoirement provisoire actuellement momentanément pour cause de des en cours depuis jusqu à nouvel ordre
  établissement est le la l incendie liquidation judiciaire au public
  dauerhaft endgültig derzeit zurzeit zur zeit z vorübergehend temporär aktuell momentan vorerst vorläufig gerade komplett auf bis weiteres wegen aufgrund aus nach seit ab
  ist hat für immer unbestimmte unbekannte technischen personellen gesundheitlichen gründen krankheit krankheitsbedingt insolvenz insolvent brand brandschaden
  wasserschaden geschäftsaufgabe betriebsaufgabe filiale betrieb
  definitivamente temporaneamente permanentemente attualmente momentaneamente per lavori fino nuovo avviso cessata attività è ora sisma
  temporalmente actualmente por cese hasta nuevo aviso está al público manera indefinida negocio
  temporariamente atualmente para até novo aviso encontra se
  tijdelijk definitief momenteel voorlopig voorgoed wegens sinds tot nader
  tymczasowo czasowo trwale stałe na do odwołania obecnie w z powodu od dočasně trvale důvodu odvolání ideiglenesen véglegesen átmenetileg miatt
  временно навсегда на с до temporar definitiv permanen tillfälligt tillsvidare midlertidig på grund av toistaiseksi pysyvästi väliaikaisesti
  geçici olarak kalıcı đã cửa شده`);
const SINCE = words('since seit ab depuis desde dal sinds od с');
const UNTIL = words('until till bis jusqu hasta até fino tot do до');
/** « (closed April 2025) » : un mois ne compte qu'à côté de son année. */
const MONTHS = words(`
  jan january janvier januar feb february février februar mar march mars märz apr april avril may mai jun june juin juni jul july juillet juli aug august août
  sep sept september septembre oct october octobre okt oktober nov november novembre dec december décembre dez dezember`);
/** Hors d'une parenthèse, ce sont aussi de vrais noms : la savane « Cerrado », « La Chiusa », la ville de Chiusi. */
const ALSO_A_NAME = words('cerrado cerrada chiusa chiusi chiuse shut tutup lukket');

const split = (text: string): string[] => text.toLowerCase().split(/[^\p{L}\p{N}]+/u).filter(Boolean);

/**
 * Tous les mots disent « fermé ». `stated` : on le sait déjà (horaires « off "…" »), le reste n'a pas à le redire.
 * `dated` : une année seule est celle de la fermeture (« fermé 2022 » dans un nom), et non l'année où c'est fermé.
 */
function allSayShut(text: string, year: number, { stated = false, dated = false } = {}): boolean {
  if (/[?？]/.test(text)) return false;
  const said = split(text);
  if (!stated && !said.some((word) => SHUT.has(word) || WORKS.has(word))) return false;
  const until = said.some((word) => UNTIL.has(word));
  const years = said.filter((word) => /^(?:19|20)\d\d$/.test(word));
  // « fermé 2020-2022 » : rouvert, peut-être.
  if (years.length > 1) return false;
  return said.every((word, index) => {
    // Une année : passée, c'est depuis quand ; à venir, elle doit être assez loin pour qu'aucun voyage n'y arrive bientôt.
    if (/^(?:19|20)\d\d$/.test(word)) return until ? Number(word) >= year + 2 : Number(word) <= year && (dated || SINCE.has(said[index - 1] ?? ''));
    return SHUT.has(word) || WORKS.has(word) || AROUND.has(word) || SINCE.has(word) || UNTIL.has(word) || (years.length > 0 && dated && MONTHS.has(word));
  });
}

/**
 * « Le Bellevue (fermé) », « CLOSED - Joe's », « geschlossen: Gasthaus Riemer », ou un nom qui n'est que cela. `dated` : « (fermé 2022) » compte aussi ;
 * pour une ancienne mine ou une ruine, c'est la date de l'histoire.
 */
function nameSaysClosed(name: string, year: number, dated: boolean): boolean {
  if (!split(name).some((word) => SHUT.has(word))) return false;
  const shut = (part: string, sure: (word: string) => boolean) => split(part).some((word) => SHUT.has(word) && sure(word)) && allSayShut(part, year, { dated });
  const inside = [...name.matchAll(/[([（【]([^()[\]（）【】]+)[)\]）】]?/g)].map((found) => found[1]!);
  if (inside.some((part) => shut(part, () => true))) return true;
  const parts = name.split(/\s+[-–—=/|]+\s+|\s*:\s+|\s*\*+\s*/).filter((part) => part.trim() !== '');
  return [parts[0], parts.at(-1)].some((part) => shut(part ?? '', (word) => !ALSO_A_NAME.has(word)));
}

/** « off », « Mo-Su closed », « 24/7 off "wegen Umbau" » : aucun jour n'est ouvert. */
const NEVER_OPEN = /^(?:(?:24\/7|Mo\s*-\s*Su(?:\s*,\s*PH)?|PH\s*,\s*Mo\s*-\s*Su|Jan\s*-\s*Dec)\s*:?\s*)?(?:off|closed)\s*(?:[;,]\s*PH\s*(?:off|closed)\s*)?(?:(?:\|\||[;,])?\s*"([^"]*)"?)?\s*;?$/i;
/** Plus long qu'une saison, et pas près de finir. */
const LONG_DAYS = 300;
const SOON_DAYS = 60;
const DAY_MS = 86_400_000;

function hoursSayClosed(hours: string, now: number): boolean {
  const text = hours.replace(/\s+/g, ' ').trim();
  if (text === '') return false;
  const year = new Date(now).getUTCFullYear();
  const never = NEVER_OPEN.exec(text);
  if (never) return allSayShut(never[1] ?? '', year, { stated: true });
  // Une phrase au lieu d'horaires : « "temporarily closed" ».
  if (/^"?[^"]*"?$/.test(text) && allSayShut(text, year)) return true;
  return datedClosures(text).some(({ from, to }) => {
    const [start, end] = [Date.parse(from), Date.parse(to)];
    return start <= now && end - now > SOON_DAYS * DAY_MS && end - start > LONG_DAYS * DAY_MS;
  });
}

/** Ce qui se voit du dehors, ou que l'on traverse, n'a pas besoin d'être ouvert ; un stade n'ouvre que pour ses matchs. */
const SEEN_FROM_OUTSIDE: ReadonlySet<PlaceKind> = new Set<PlaceKind>(['monument', 'church', 'viewpoint', 'neighborhood', 'beach', 'harbor', 'stadium']);

/** Ce lieu dit lui-même qu'il est fermé, pour longtemps ou pour de bon. */
export function saysClosed(name: string, hours: string, kind: PlaceKind, now: number = Date.now()): boolean {
  const outside = SEEN_FROM_OUTSIDE.has(kind);
  return nameSaysClosed(name, new Date(now).getUTCFullYear(), !outside) || (!outside && hoursSayClosed(hours, now));
}
