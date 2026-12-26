import { departuresQuestion, mergeBoards, minutesUntil, readDepartures, readStopBoard } from './stopTimes';

const visit = (line: string, trip: string, to: string, call: object) => ({
  MonitoredVehicleJourney: {
    LineRef: { value: `bordeaux:Line:${line}:LOC` },
    FramedVehicleJourneyRef: { DatedVehicleJourneyRef: `bordeaux:ServiceJourney:${trip}` },
    DirectionName: [{ value: 'Autre nom' }],
    DestinationName: [{ value: to }],
    MonitoredCall: call,
  },
});
const answer = (visits: object[]) => ({ Siri: { ServiceDelivery: { ResponseTimestamp: '2026-12-26T00:34:20Z', StopMonitoringDelivery: [{ MonitoredStopVisit: visits }] } } });

describe('prochains passages (SIRI)', () => {
  // Trois passages vus à « Porte de Bourgogne » dans la nuit du 26/12/2026.
  const board = readStopBoard(
    answer([
      visit('503', 'b_268437425_25', 'Barrière Judaïque', { ExpectedArrivalTime: '2026-12-26T00:59:39Z', AimedArrivalTime: '2026-12-26T00:59:37Z' }),
      visit('58', 'b_268437469_25', 'CAMPUS VILLAGE 5', { AimedArrivalTime: '2026-12-26T00:57:44Z' }),
      visit('58', 'x', 'CAMPUS VILLAGE 5', { AimedArrivalTime: '2026-12-26T01:10:00Z', ArrivalStatus: 'cancelled' }),
      visit('58', 'y', 'CAMPUS VILLAGE 5', {}),
    ]),
  );

  it('sépare le temps réel de l’horaire prévu et range par heure', () => {
    expect(board.at).toBe(Date.parse('2026-12-26T00:34:20Z'));
    expect(board.calls).toEqual([
      { lineId: '58', tripId: 'b_268437469_25', destination: 'CAMPUS VILLAGE 5', at: Date.parse('2026-12-26T00:57:44Z'), live: false },
      { lineId: '503', tripId: 'b_268437425_25', destination: 'Barrière Judaïque', at: Date.parse('2026-12-26T00:59:39Z'), live: true },
    ]);
  });

  it('réunit les quais sans doublon et oublie les passages d’avant', () => {
    const now = Date.parse('2026-12-26T00:58:30Z');
    expect(mergeBoards([board, board], now).map((call) => call.lineId)).toEqual(['503']);
    expect(minutesUntil(board.calls[1].at, now)).toBe(1);
    expect(minutesUntil(now - 5000, now)).toBe(0);
  });

  it('ne plante pas sur une réponse inattendue', () => {
    for (const odd of [null, 'x', [], {}, { Siri: 3 }, answer([{ MonitoredVehicleJourney: null }])]) expect(readStopBoard(odd).calls).toEqual([]);
  });
});

describe('le planificateur norvégien', () => {
  const call = (id: string, expected: string, more: object = {}) => ({ expectedDepartureTime: expected, aimedDepartureTime: expected, realtime: true, cancellation: false, destinationDisplay: { frontText: 'Lian' }, serviceJourney: { id, line: { id: 'ATB:Line:2_9' } }, ...more });

  it('demande tous les quais en une fois', () => {
    expect(JSON.parse(departuresQuestion(['NSR:Quay:1', 'a"b'])).variables).toEqual({ q: ['NSR:Quay:1', 'a"b'] });
  });

  it('garde les départs, sans les supprimés, et dit lesquels sont en temps réel', () => {
    const { calls } = readDepartures({
      data: { quays: [null, { id: 'q', estimatedCalls: [call('t2', '2026-12-26T23:40:00+01:00', { realtime: false }), call('t1', '2026-12-26T23:30:00+01:00'), call('t3', '2026-12-26T23:35:00+01:00', { cancellation: true }), { realtime: true }] }] },
    });
    expect(calls).toEqual([
      { lineId: 'ATB:Line:2_9', tripId: 't1', destination: 'Lian', quay: 'q', at: Date.parse('2026-12-26T22:30:00Z'), live: true },
      { lineId: 'ATB:Line:2_9', tripId: 't2', destination: 'Lian', quay: 'q', at: Date.parse('2026-12-26T22:40:00Z'), live: false },
    ]);
  });

  it('une erreur n’est pas « aucun départ »', () => {
    expect(() => readDepartures({ errors: [{ message: 'non' }] })).toThrow();
    expect(readDepartures({ data: { quays: [] } }).calls).toEqual([]);
  });
});
