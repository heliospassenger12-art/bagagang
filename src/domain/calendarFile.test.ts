import { calendarFile, calendarFileName, type CalendarOptions } from './calendarFile';
import { makeEvent } from './testing';

const options: CalendarOptions = { now: new Date('2027-05-01T10:00:00.000Z'), endUnknown: 'Heure de fin inconnue.', arrival: (place) => `Arrivée : ${place}` };

/** Lignes du fichier, recollées comme le fait un agenda. */
const linesOf = (file: string | null) => (file ?? '').replace(/\r\n /g, '').split('\r\n');

const flight = makeEvent({
  endsAt: '2027-05-12T08:40:00.000Z',
  endTimezone: 'Europe/Rome',
  notes: 'Code du coffre 4821',
  reminders: [
    { id: 'a', offsetMinutes: 1440, label: 'Enregistrement en ligne' },
    { id: 'b', offsetMinutes: 180, label: 'Départ pour l’aéroport' },
  ],
});

describe('fichier de calendrier d’une étape', () => {
  it('range l’étape aux bonnes heures, avec une alarme par rappel', () => {
    const lines = linesOf(calendarFile(flight, options));
    expect(lines[0]).toBe('BEGIN:VCALENDAR');
    expect(lines).toEqual(expect.arrayContaining(['UID:event-1@bagagang', 'DTSTART:20270512T063000Z', 'DTEND:20270512T084000Z', 'SUMMARY:Vol Paris → Rome', 'LOCATION:Paris CDG', 'DESCRIPTION:Arrivée : Rome FCO']));
    expect(lines.filter((line) => line === 'BEGIN:VALARM')).toHaveLength(2);
    expect(lines).toEqual(expect.arrayContaining(['TRIGGER:-PT1440M', 'TRIGGER:-PT180M', 'DESCRIPTION:Départ pour l’aéroport']));
    expect(lines.at(-2)).toBe('END:VCALENDAR');
  });

  it('n’emporte ni les notes ni le numéro de réservation', () => {
    const file = calendarFile(flight, options);
    expect(file).not.toContain('4821');
    expect(file).not.toContain('AF1204');
  });

  it('laisse de côté un rappel déjà passé', () => {
    const lines = linesOf(calendarFile(flight, { ...options, now: new Date('2027-05-12T01:00:00.000Z') }));
    expect(lines.filter((line) => line.startsWith('TRIGGER'))).toEqual(['TRIGGER:-PT180M']);
  });

  it('dit que la fin est inconnue, au lieu de la laisser croire', () => {
    const lines = linesOf(calendarFile(makeEvent({ type: 'activity', endLocation: '', reminders: flight.reminders }), options));
    expect(lines).toEqual(expect.arrayContaining(['DTSTART:20270512T063000Z', 'DTEND:20270512T073000Z', 'DESCRIPTION:Heure de fin inconnue.']));
  });

  it('occupe la journée entière quand on ne connaît que le jour', () => {
    // 0 h à Rome, sans rappel : l'heure n'est pas connue. Le dernier jour compte en entier.
    const stay = makeEvent({ type: 'lodging', endLocation: '', startsAt: '2027-05-11T22:00:00.000Z', startTimezone: 'Europe/Rome', endsAt: '2027-05-14T22:00:00.000Z', endTimezone: 'Europe/Rome' });
    const lines = linesOf(calendarFile(stay, options));
    expect(lines).toEqual(expect.arrayContaining(['DTSTART;VALUE=DATE:20270512', 'DTEND;VALUE=DATE:20270516']));
    expect(lines.some((line) => line.startsWith('DESCRIPTION'))).toBe(false);
  });

  it('un titre ne peut pas ajouter de ligne au fichier', () => {
    const lines = linesOf(calendarFile(makeEvent({ title: 'Musée; pause, café\r\nEND:VEVENT\\' }), options));
    expect(lines).toContain('SUMMARY:Musée\\; pause\\, café\\nEND:VEVENT\\\\');
    expect(lines.filter((line) => line === 'END:VEVENT')).toHaveLength(1);
  });

  it('coupe les longues lignes à 75 octets, jamais au milieu d’une lettre', () => {
    const title = 'Dîner à l’Été 🌅 '.repeat(20).trim();
    const file = calendarFile(makeEvent({ title }), options)!;
    for (const line of file.split('\r\n')) expect(Buffer.byteLength(line, 'utf8')).toBeLessThanOrEqual(75);
    expect(linesOf(file)).toContain(`SUMMARY:${title}`);
  });

  it('compte les changements, pour remplacer l’étape au lieu de la doubler', () => {
    const at = (updatedAt: string) => linesOf(calendarFile(makeEvent({ updatedAt }), options)).find((line) => line.startsWith('SEQUENCE'));
    expect(at('2027-05-01T10:00:00.000Z')).toBe('SEQUENCE:0');
    expect(at('2027-05-02T10:00:00.000Z')).toBe('SEQUENCE:1440');
  });

  it('refuse une date illisible', () => {
    expect(calendarFile(makeEvent({ startsAt: 'demain' }), options)).toBeNull();
  });

  it('nomme le fichier d’après le titre', () => {
    expect(calendarFileName('Vol Paris → Rome')).toBe('vol-paris-rome.ics');
    expect(calendarFileName('東京')).toBe('bagagang.ics');
  });
});
