/**
 * Voyage de démonstration « Week-end à Rome ».
 *
 * Il remplit l'app avec un exemple réaliste pour montrer d'un coup toutes les
 * fonctionnalités, et surtout la différence privé / partagé : en passant de
 * « moi » à « Léa » avec le sélecteur « Je suis… », on ne voit pas les mêmes
 * listes, dépenses, albums ni événements.
 *
 * Les lignes sont écrites directement dans la base (sans passer par les
 * services de chaque fonctionnalité) pour pouvoir choisir les auteurs, les
 * dates et les coches. Les textes ci-dessous sont des DONNÉES d'exemple
 * (comme ce qu'un utilisateur aurait tapé), pas des textes d'interface.
 */
import { db } from '@/data/db';
import { newEntity, newId } from '@/data/ids';
import { addDays, parseISODate, todayISO, zonedWallTimeToUtc } from '@/domain/dates';
import { defaultReminders } from '@/domain/reminders';
import type {
  Album,
  BaseEntity,
  ChatMessage,
  Checklist,
  ChecklistCategory,
  ChecklistItem,
  ChecklistKind,
  Expense,
  ExpenseCategory,
  ExpenseShare,
  ID,
  ISODate,
  ISODateTime,
  PlanEvent,
  PlanEventType,
  Reminder,
  Subgroup,
  Ticket,
  TimeZone,
  Trip,
  Visibility,
} from '@/domain/types';

import { seedDemoInterests } from './discover';
import { ServiceError } from './errors';
import { seedDemoPostcards } from './postcards';
import { syncRemindersForCurrentUser } from './reminderSync';
import { ensureSimulatedTravelers } from './users';

/** Nom du voyage de démonstration (sert aussi à le retrouver pour ne pas le créer deux fois). */
export const DEMO_TRIP_NAME = 'Week-end à Rome';

const ROME: TimeZone = 'Europe/Rome';
const PARIS: TimeZone = 'Europe/Paris';

/** Premier vendredi situé au moins trois semaines après aujourd'hui. */
function nextFridayInThreeWeeks(today: ISODate): ISODate {
  let day = addDays(today, 21);
  // getDay() : 0 = dimanche … 5 = vendredi. Sept essais suffisent toujours.
  for (let step = 0; step < 7 && parseISODate(day).getDay() !== 5; step += 1) {
    day = addDays(day, 1);
  }
  return day;
}

/** Instant UTC d'une heure « au mur » dans un fuseau donné (ex. 07:10 à Paris). */
function instant(day: ISODate, hour: number, minute: number, tz: TimeZone): ISODateTime {
  const [year, month, dayOfMonth] = day.split('-').map(Number);
  return zonedWallTimeToUtc({ year, month, day: dayOfMonth, hour, minute }, tz);
}

/** Champs communs d'une ligne créée « il y a N minutes » (pour étaler les messages dans le temps). */
function entityMinutesAgo(minutes: number, now: number): BaseEntity {
  const at = new Date(now - minutes * 60_000).toISOString();
  return { id: newId(), createdAt: at, updatedAt: at };
}

/**
 * Parts égales en centimes, somme EXACTE : 100 entre 3 → 34 / 33 / 33
 * (les premiers reçoivent les centimes restants).
 */
function equalShares(amountMinor: number, userIds: readonly ID[]): ExpenseShare[] {
  const base = Math.floor(amountMinor / userIds.length);
  const remainder = amountMinor - base * userIds.length;
  return userIds.map((userId, index) => ({
    userId,
    amountMinor: base + (index < remainder ? 1 : 0),
    weight: 1,
  }));
}

function remindersFor(type: PlanEventType): Reminder[] {
  return defaultReminders(type).map((preset) => ({ id: newId(), ...preset }));
}

interface DemoItem {
  label: string;
  category: ChecklistCategory;
  quantity?: number;
  /** Personne qui a coché la ligne (absent = pas encore fait). */
  doneBy?: ID;
}

/**
 * Crée le voyage de démonstration pour `ownerId` (en général le propriétaire
 * du téléphone) avec Léa, Malik et Chloé. S'il existe déjà, on le renvoie tel
 * quel plutôt que d'en créer un second.
 */
export async function createDemoTrip(ownerId: ID): Promise<Trip> {
  const owner = db.get('users', ownerId);
  if (!owner) throw new ServiceError('not-found', `users/${ownerId}`);

  const existing = db.list('trips', (trip) => trip.name === DEMO_TRIP_NAME && trip.createdBy === ownerId)[0];
  if (existing) return existing;

  const [lea, malik, chloe] = await ensureSimulatedTravelers();
  const memberIds = Array.from(new Set([ownerId, lea.id, malik.id, chloe.id]));
  const now = Date.now();
  const nowIso = new Date(now).toISOString();
  const today = todayISO();
  const friday = nextFridayInThreeWeeks(today);
  const sunday = addDays(friday, 2);

  // --- Le voyage -----------------------------------------------------------
  const trip: Trip = {
    ...newEntity(),
    name: DEMO_TRIP_NAME,
    destination: 'Rome, Italie',
    startDate: friday,
    endDate: sunday,
    type: 'weekend',
    coverKey: 'city',
    baseCurrency: 'EUR',
    timezone: ROME,
    memberIds,
    createdBy: ownerId,
  };
  db.insert('trips', trip);
  const tripId = trip.id;

  // --- Listes ---------------------------------------------------------------
  const addChecklist = (
    title: string,
    kind: ChecklistKind,
    listOwnerId: ID,
    visibility: Visibility,
    items: DemoItem[],
  ): void => {
    const checklist: Checklist = {
      ...newEntity(),
      tripId,
      title,
      kind,
      templateKey: null,
      ownerId: listOwnerId,
      visibility,
      sharedWith: [],
    };
    db.insert('checklists', checklist);
    items.forEach((item, index) => {
      const row: ChecklistItem = {
        ...newEntity(),
        checklistId: checklist.id,
        tripId,
        label: item.label,
        category: item.category,
        quantity: item.quantity ?? 1,
        done: !!item.doneBy,
        doneBy: item.doneBy ?? null,
        doneAt: item.doneBy ? nowIso : null,
        addedBy: listOwnerId,
        sortIndex: index,
      };
      db.insert('checklistItems', row);
    });
  };

  // Liste partagée : chacun coche ce qu'il apporte, on voit qui a fait quoi.
  addChecklist('Affaires communes', 'packing', ownerId, 'group', [
    { label: 'Enceinte Bluetooth', category: 'electronics', doneBy: malik.id },
    { label: 'Multiprise et adaptateurs', category: 'electronics' },
    { label: 'Guide de Rome', category: 'misc', doneBy: lea.id },
    { label: 'Trousse de secours', category: 'health', doneBy: ownerId },
    { label: 'Crème solaire', category: 'toiletries', doneBy: chloe.id },
    { label: 'Gourdes', category: 'gear', quantity: 4 },
    { label: 'Jeu de cartes', category: 'misc' },
    { label: 'Réservations imprimées (Colisée, navette)', category: 'documents' },
  ]);
  // Liste privée du propriétaire du téléphone : invisible pour Léa, Malik et Chloé.
  addChecklist('Ma valise', 'packing', ownerId, 'private', [
    { label: 'Carte d’identité', category: 'documents', doneBy: ownerId },
    { label: 'Chargeur de téléphone', category: 'electronics', doneBy: ownerId },
    { label: 'Chaussures confortables', category: 'clothes' },
    { label: 'T-shirts', category: 'clothes', quantity: 3 },
    { label: 'Lunettes de soleil', category: 'gear' },
    { label: 'Brosse à dents', category: 'toiletries' },
  ]);
  // Liste privée de Léa : visible seulement en choisissant « Je suis Léa ».
  addChecklist(`Surprise pour l’anniversaire de ${malik.name}`, 'todo', lea.id, 'private', [
    { label: 'Réserver la trattoria du samedi soir', category: 'tasks', doneBy: lea.id },
    { label: 'Commander le gâteau', category: 'tasks' },
    { label: `Prévenir ${chloe.name} discrètement`, category: 'tasks' },
  ]);

  // --- Dépenses -------------------------------------------------------------
  const addExpense = (input: {
    title: string;
    amountMinor: number;
    currency?: string;
    rateToBase?: number;
    paidBy: ID;
    among: readonly ID[];
    category: ExpenseCategory;
    daysAgo: number;
    note?: string;
    visibility?: Visibility;
  }): void => {
    const visibility = input.visibility ?? 'group';
    const expense: Expense = {
      ...newEntity(),
      tripId,
      kind: 'expense',
      title: input.title,
      amountMinor: input.amountMinor,
      currency: input.currency ?? 'EUR',
      rateToBase: input.rateToBase ?? 1,
      paidBy: input.paidBy,
      splitMode: 'equal',
      shares: equalShares(input.amountMinor, input.among),
      category: input.category,
      date: addDays(today, -input.daysAgo),
      note: input.note ?? '',
      // Une dépense commune appartient à celui qui l'a saisie (ici, celui qui a payé).
      ownerId: input.paidBy,
      visibility,
      sharedWith: [],
    };
    db.insert('expenses', expense);
  };

  addExpense({
    title: 'Appartement dans le Trastevere (2 nuits)',
    amountMinor: 42000,
    paidBy: ownerId,
    among: memberIds,
    category: 'lodging',
    daysAgo: 12,
  });
  addExpense({
    title: 'Vols Paris – Rome',
    amountMinor: 61240,
    paidBy: lea.id,
    among: memberIds,
    category: 'transport',
    daysAgo: 10,
    note: 'Aller vendredi matin, retour dimanche soir.',
  });
  addExpense({
    title: 'Visite guidée du Colisée',
    amountMinor: 9600,
    currency: 'USD',
    // Taux figé le jour du paiement : 1 dollar = 0,92 euro.
    rateToBase: 0.92,
    paidBy: malik.id,
    among: memberIds,
    category: 'activities',
    daysAgo: 6,
    note: 'Réservée sur un site américain, payée en dollars.',
  });
  addExpense({
    title: 'Navette aéroport (aller-retour)',
    amountMinor: 5500,
    paidBy: chloe.id,
    among: memberIds,
    category: 'transport',
    daysAgo: 4,
  });
  addExpense({
    title: 'Apéro de préparation du voyage',
    amountMinor: 3790,
    paidBy: ownerId,
    // Chloé n'était pas là : la dépense n'est partagée qu'entre trois personnes.
    among: [ownerId, lea.id, malik.id],
    category: 'groceries',
    daysAgo: 2,
  });
  addExpense({
    title: 'Billets coupe-file pour les musées du Vatican',
    amountMinor: 8450,
    paidBy: malik.id,
    among: memberIds,
    category: 'activities',
    daysAgo: 1,
  });
  // Dépense personnelle : elle n'entre pas dans les comptes du groupe.
  addExpense({
    title: 'Guide de voyage et adaptateur',
    amountMinor: 2490,
    paidBy: ownerId,
    among: [ownerId],
    category: 'shopping',
    daysAgo: 3,
    visibility: 'private',
  });
  // Remboursement : Malik a rendu 40 € à Léa.
  const settlement: Expense = {
    ...newEntity(),
    tripId,
    kind: 'settlement',
    title: 'Remboursement',
    amountMinor: 4000,
    currency: 'EUR',
    rateToBase: 1,
    paidBy: malik.id,
    splitMode: 'amounts',
    shares: [{ userId: lea.id, amountMinor: 4000, weight: 1 }],
    category: 'other',
    date: addDays(today, -1),
    note: '',
    ownerId: malik.id,
    visibility: 'group',
    sharedWith: [],
  };
  db.insert('expenses', settlement);

  // --- Albums (sans photo : à remplir pendant le voyage) --------------------
  const groupAlbum: Album = {
    ...newEntity(),
    tripId,
    name: 'Rome tous ensemble',
    description: 'Chacun ajoute ses photos du week-end.',
    coverMediaId: null,
    coverKey: 'city',
    ownerId,
    visibility: 'group',
    sharedWith: [],
  };
  const privateAlbum: Album = {
    ...newEntity(),
    tripId,
    name: 'Mes photos perso',
    description: 'Visible par moi uniquement, tant que je ne le partage pas.',
    coverMediaId: null,
    coverKey: 'food',
    ownerId,
    visibility: 'private',
    sharedWith: [],
  };
  db.insert('albums', groupAlbum);
  db.insert('albums', privateAlbum);

  // --- Planning -------------------------------------------------------------
  const flight: PlanEvent = {
    ...newEntity(),
    tripId,
    type: 'flight',
    title: 'Vol Paris → Rome',
    startsAt: instant(friday, 7, 10, PARIS),
    startTimezone: PARIS,
    endsAt: instant(friday, 9, 15, ROME),
    endTimezone: ROME,
    location: 'Paris-Charles-de-Gaulle (CDG), terminal 2F',
    endLocation: 'Rome-Fiumicino (FCO)',
    reference: 'AF1204',
    notes: 'Rendez-vous à 5 h 30 devant les bornes d’enregistrement.',
    ticketId: null,
    reminders: remindersFor('flight'),
    // Points GPS : l'aéroport de départ et celui d'arrivée (le trajet se dessine sur l'itinéraire).
    latitude: 49.0097,
    longitude: 2.5479,
    endLatitude: 41.8003,
    endLongitude: 12.2389,
    ownerId: lea.id,
    visibility: 'group',
    sharedWith: [],
  };
  const lodging: PlanEvent = {
    ...newEntity(),
    tripId,
    type: 'lodging',
    title: 'Arrivée à l’appartement du Trastevere',
    startsAt: instant(friday, 15, 0, ROME),
    startTimezone: ROME,
    endsAt: instant(sunday, 11, 0, ROME),
    endTimezone: ROME,
    location: 'Via della Scala 31, Rome',
    endLocation: '',
    reference: 'HM4X9QK2',
    notes: 'Boîte à clés : le code est dans le message de l’hôte. À partager au groupe une fois confirmé.',
    ticketId: null,
    reminders: remindersFor('lodging'),
    latitude: 41.8896,
    longitude: 12.47,
    ownerId,
    visibility: 'private',
    sharedWith: [],
  };
  db.insert('planEvents', flight);
  db.insert('planEvents', lodging);

  // Visites placées sur la carte : l'itinéraire de Rome est parlant dès l'ouverture (samedi et dimanche).
  const saturday = addDays(friday, 1);
  const visit = (
    title: string,
    day: ISODate,
    from: [number, number],
    to: [number, number],
    location: string,
    point: [number, number],
    owner: ID,
    visibility: 'private' | 'group',
    notes: string,
  ): PlanEvent => ({
    ...newEntity(),
    tripId,
    type: 'activity',
    title,
    startsAt: instant(day, from[0], from[1], ROME),
    startTimezone: ROME,
    endsAt: instant(day, to[0], to[1], ROME),
    endTimezone: ROME,
    location,
    endLocation: '',
    reference: '',
    notes,
    ticketId: null,
    reminders: remindersFor('activity'),
    latitude: point[0],
    longitude: point[1],
    ownerId: owner,
    visibility,
    sharedWith: [],
  });
  const visits: PlanEvent[] = [
    visit(
      'Visite du Colisée',
      saturday,
      [10, 0],
      [12, 0],
      'Colisée, Piazza del Colosseo',
      [41.8902, 12.4922],
      malik.id,
      'group',
      'Entrée par la porte « Sperone Valadier ». Prévoir de l’eau.',
    ),
    // Privée : seule l'identité propriétaire la voit, et la numérotation des autres n'en garde aucune trace.
    visit(
      'Pause au Panthéon',
      saturday,
      [15, 0],
      [15, 45],
      'Panthéon, Piazza della Rotonda',
      [41.8986, 12.4769],
      ownerId,
      'private',
      'Idée perso : un café en terrasse sur la place avant de rejoindre les autres.',
    ),
    visit(
      'Fontaine de Trevi',
      saturday,
      [17, 30],
      [18, 15],
      'Fontaine de Trevi, Piazza di Trevi',
      [41.9009, 12.4833],
      chloe.id,
      'group',
      'Une pièce par personne, par-dessus l’épaule.',
    ),
    visit(
      'Musées du Vatican',
      sunday,
      [9, 0],
      [12, 0],
      'Musées du Vatican, Viale Vaticano',
      [41.9065, 12.4536],
      malik.id,
      'group',
      'Billets coupe-file à l’ouverture, chapelle Sixtine en dernier.',
    ),
  ];
  for (const event of visits) db.insert('planEvents', event);

  // Sous-groupes : samedi à 14 h, Malik et Léa font un escape game pendant que le propriétaire
  // du téléphone et Chloé vont au marché de Testaccio (deux programmes en même temps).
  const escapeTeam: Subgroup = {
    ...newEntity(),
    tripId,
    name: 'Équipe escape game',
    memberIds: [malik.id, lea.id],
    color: 'violet',
    createdBy: malik.id,
  };
  const marketTeam: Subgroup = {
    ...newEntity(),
    tripId,
    name: 'Équipe marché',
    memberIds: [ownerId, chloe.id],
    color: 'green',
    createdBy: chloe.id,
  };
  db.insert('subgroups', escapeTeam);
  db.insert('subgroups', marketTeam);
  db.insert('planEvents', {
    ...visit(
      'Escape game',
      saturday,
      [14, 0],
      [15, 0],
      'Rione Monti, Via Panisperna',
      [41.8961, 12.4907],
      malik.id,
      'group',
      'Salle réservée pour 2 joueurs. Arriver 10 minutes avant.',
    ),
    attendeeMode: 'subgroup',
    attendeeSubgroupId: escapeTeam.id,
    // Copie des membres : ceux qui ne voient pas le sous-groupe savent quand même qui y va.
    attendeeIds: escapeTeam.memberIds,
  });
  db.insert('planEvents', {
    ...visit(
      'Marché de Testaccio',
      saturday,
      [14, 0],
      [15, 0],
      'Nuovo Mercato di Testaccio, Via Aldo Manuzio',
      [41.8768, 12.4761],
      chloe.id,
      'group',
      'Supplì et fromages à goûter ; le marché ferme vers 15 h 30.',
    ),
    attendeeMode: 'subgroup',
    attendeeSubgroupId: marketTeam.id,
    attendeeIds: marketTeam.memberIds,
  });

  // --- Billet (sans fichier : seulement les informations et un QR code) -----
  const ticket: Ticket = {
    ...newEntity(),
    tripId,
    type: 'train',
    title: 'Leonardo Express · aéroport → Roma Termini',
    file: null,
    fileKind: null,
    fileName: '',
    barcode: { format: 'qr', value: 'ESCALE-DEMO-LEONARDO-EXPRESS-48213' },
    startsAt: instant(friday, 10, 8, ROME),
    timezone: ROME,
    location: 'Gare de Fiumicino Aeroporto',
    reference: 'LEX-48213',
    seat: 'Placement libre',
    passengerName: owner.name,
    notes: 'Billet valable sur le train de 10 h 08 ou le suivant.',
    planEventId: null,
    ownerId,
    visibility: 'private',
    sharedWith: [],
  };
  db.insert('tickets', ticket);

  // --- Chat -----------------------------------------------------------------
  const everyone = memberIds;
  const othersOnly = memberIds.filter((id) => id !== ownerId);
  const addMessage = (
    minutesAgo: number,
    senderId: ID,
    text: string,
    extra: Partial<Pick<ChatMessage, 'reactions' | 'replyToId' | 'readBy'>> = {},
  ): ChatMessage => {
    const message: ChatMessage = {
      ...entityMinutesAgo(minutesAgo, now),
      tripId,
      senderId,
      kind: 'text',
      text,
      mediaFile: null,
      mediaThumbnailFile: null,
      mediaWidth: null,
      mediaHeight: null,
      durationMs: null,
      replyToId: extra.replyToId ?? null,
      reactions: extra.reactions ?? {},
      readBy: extra.readBy ?? everyone,
      status: 'sent',
      attachment: null,
    };
    return db.insert('messages', message);
  };

  addMessage(2950, lea.id, 'Hello la team ! J’ai mis le vol dans le planning, tout le monde le voit 🛫');
  addMessage(2944, malik.id, 'Top ! Je prends l’enceinte, c’est coché dans la liste commune.', {
    reactions: { '👍': [lea.id, ownerId] },
  });
  addMessage(2931, chloe.id, 'Je m’occupe de la crème solaire, ils annoncent 27 °C à Rome ☀️');
  addMessage(2890, ownerId, 'Parfait. L’appartement du Trastevere est réservé, j’ai ajouté la dépense.', {
    reactions: { '❤️': [lea.id, chloe.id] },
  });
  addMessage(1620, lea.id, 'Merci ! Les vols sont payés aussi : 153,10 € chacun.');
  addMessage(1604, malik.id, 'J’ai réservé la visite guidée du Colisée pour samedi 10 h. Payée en dollars, la conversion est faite.');
  const dinnerQuestion = addMessage(1590, chloe.id, 'Génial 😍 On mange où vendredi soir ?');
  addMessage(1571, ownerId, 'Je propose une trattoria à deux rues de l’appart, je regarde les avis.', {
    replyToId: dinnerQuestion.id,
  });
  addMessage(1563, lea.id, 'Oui ! Et une glace chez Giolitti, c’est obligatoire 🍦', {
    reactions: { '😂': [malik.id], '👍': [ownerId] },
  });
  addMessage(240, malik.id, `Je viens de rembourser 40 € à ${lea.name} pour les vols, c’est noté dans les dépenses.`, {
    reactions: { '🙏': [lea.id] },
  });
  // Les deux derniers messages ne sont pas encore lus par le propriétaire du téléphone.
  addMessage(95, chloe.id, 'Navette réservée pour le retour : départ de l’appart dimanche à 16 h 30.', {
    readBy: othersOnly,
  });
  addMessage(12, lea.id, 'N’oubliez pas vos pièces d’identité 😅', { readBy: othersOnly });

  // Goûts d'exemple pour « Découvrir » (Léa : visites, Malik : plats typiques, Chloé : privés).
  seedDemoInterests(tripId, { lea: lea.id, malik: malik.id, chloe: chloe.id });

  // Deux cartes postales d'exemple (une privée, une partagée avec le groupe).
  try {
    await seedDemoPostcards(trip.id, ownerId);
  } catch {
    // Les cartes d'exemple sont un bonus : le voyage de démonstration se charge quand même.
  }

  // Le planning contient des rappels : on met à jour les notifications du téléphone.
  await syncRemindersForCurrentUser();
  return trip;
}
